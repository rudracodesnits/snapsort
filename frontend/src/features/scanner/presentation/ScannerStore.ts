/**
 * SnapSort AI — Scanner Zustand Store
 * Manages scanning state and screenshot gallery
 */

import { Alert, AppState } from 'react-native';
import { scanAccess, explainAccess, reconcile } from '../data/access';
import { rows, run } from '@core/database/library';
import { processOCR, pauseOCR } from '../../ocr';
import { useHomeStore } from '../../home/presentation/HomeStore';
import { create } from 'zustand';
import { Screenshot, ScanProgress } from '@core/types';
import { SCANNER } from '@core/constants';
import { IScannerRepository, ScreenshotFilters } from '../domain';
import { ScannerRepositoryImpl } from '../data';

let cancelled = false;
export function cancelScan() {
  cancelled = true;
  pauseOCR();
}
interface ScannerState {
  // Data
  screenshots: Screenshot[];
  totalCount: number;
  currentPage: number;
  hasMore: boolean;
  isLoading: boolean;
  isRefreshing: boolean;

  // Scanning
  scanProgress: ScanProgress;
  scanCursor: string | null;

  // Selection
  selectedIds: Set<string>;
  isSelectionMode: boolean;

  // Filters
  currentFilters: ScreenshotFilters;

  // Actions
  loadScreenshots: (page?: number) => Promise<void>;
  loadMore: () => Promise<void>;
  refreshScreenshots: () => Promise<void>;
  startScan: (automatic?: boolean, background?: () => boolean) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  toggleArchive: (id: string) => Promise<void>;
  deleteSelected: () => Promise<number>;
  toggleSelection: (id: string) => void;
  clearSelection: () => void;
  setSelectionMode: (mode: boolean) => void;
  setFilters: (filters: ScreenshotFilters) => void;
}

const repository: IScannerRepository = new ScannerRepositoryImpl();

export const useScannerStore = create<ScannerState>((set, get) => ({
  screenshots: [],
  totalCount: 0,
  currentPage: 1,
  hasMore: true,
  isLoading: false,
  isRefreshing: false,

  scanProgress: {
    isScanning: false,
    totalFound: 0,
    processed: 0,
    currentBatch: 0,
    totalBatches: 0,
    startedAt: null,
    estimatedTimeRemaining: null,
  },
  scanCursor: null,

  selectedIds: new Set(),
  isSelectionMode: false,

  currentFilters: { isArchived: false },

  loadScreenshots: async (page = 1) => {
    set({ isLoading: true });
    try {
      const result = await repository.getScreenshots(page, SCANNER.PAGE_SIZE, get().currentFilters);

      if (result.success) {
        set({
          screenshots: page === 1 ? result.data.data : [...get().screenshots, ...result.data.data],
          totalCount: result.data.meta.totalItems,
          currentPage: page,
          hasMore: result.data.meta.hasNextPage,
        });
      }
    } catch (error) {
      console.error('[ScannerStore] loadScreenshots failed:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  loadMore: async () => {
    const { hasMore, isLoading, currentPage } = get();
    if (!hasMore || isLoading) return;
    await get().loadScreenshots(currentPage + 1);
  },

  refreshScreenshots: async () => {
    set({ isRefreshing: true });
    await get().loadScreenshots(1);
    set({ isRefreshing: false });
  },

  startScan: async (automatic = false, background) => {
    const state = get();
    if (state.scanProgress.isScanning) return;

    set({
      scanProgress: {
        ...state.scanProgress,
        isScanning: true,
        totalFound: 0,
        processed: 0,
        startedAt: Date.now(),
      },
    });

    cancelled = false;
    try {
      const grant = await scanAccess(automatic === true);
      if (grant === 'none') {
        await reconcile();
        if (!automatic) explainAccess();
        return;
      }
      // Recheck older photos after selection changes, including partial → full.
      if (grant === 'partial' || !automatic) run('DELETE FROM scan_state');
      const state = rows<{ cursor: string; watermark: number }>('SELECT * FROM scan_state')[0];
      let cursor = state?.cursor ?? '0';
      let count = 0;
      let matched = 0;
      const started = Math.floor(Date.now() / 1000) - 2;
      for (let batch = 1; !cancelled; batch++) {
        if (background ? !background() : AppState.currentState === 'background') return;
        const result = await repository.scanGallery(SCANNER.BATCH_SIZE, cursor);
        if (!result.success) throw result.error;
        const { screenshots, hasMore, endCursor } = result.data;
        if (cancelled) return;
        const saved = await repository.saveScreenshots(screenshots);
        if (!saved.success) throw saved.error;
        count += saved.data;
        matched += screenshots.length;
        cursor = endCursor ?? '0';
        run('INSERT OR REPLACE INTO scan_state VALUES(1,?,?)', [cursor, state?.watermark ?? 0]);
        set({
          scanProgress: {
            ...get().scanProgress,
            totalFound: count,
            processed: count,
            currentBatch: batch,
          },
          scanCursor: cursor,
        });
        if (!hasMore) {
          await reconcile();
          // Repeat the overlap after interrupted runs or selected-photo access.
          run('UPDATE scan_state SET cursor=?,watermark=?', [
            '0',
            grant === 'partial'
              ? 0
              : state?.cursor && state.cursor !== '0'
                ? state.watermark
                : started,
          ]);
          if (!automatic && !cancelled && !matched) {
            if (grant === 'partial')
              explainAccess(
                'No screenshots found in the selected photos. Tap Scan to select more, or open Permissions → Photos and videos to change access.',
              );
            else
              Alert.alert(
                'No screenshots found',
                'Check the screenshot album name and add it under Settings → Include albums, then scan again.',
              );
          }
          if (!cancelled && !background)
            void processOCR(automatic !== true).then(async () => {
              await get().loadScreenshots();
              await useHomeStore.getState().loadHomeData();
            });
          break;
        }
      }
    } catch {
      if (!background) explainAccess('Scan paused. Check photo access and tap Scan again.');
    } finally {
      set({
        scanProgress: {
          ...get().scanProgress,
          isScanning: false,
          estimatedTimeRemaining: 0,
        },
      });

      if (!background) {
        await get().loadScreenshots(1);
        await useHomeStore.getState().loadHomeData();
      }
    }
  },

  toggleFavorite: async (id: string) => {
    const result = await repository.toggleFavorite(id);
    if (result.success) {
      set({
        screenshots: get().screenshots.map((s) =>
          s.id === id ? { ...s, isFavorite: result.data } : s,
        ),
      });
    }
  },

  toggleArchive: async (id: string) => {
    const result = await repository.toggleArchive(id);
    if (result.success) {
      await get().loadScreenshots();
    }
  },

  deleteSelected: async () => {
    const selectedIds = Array.from(get().selectedIds);
    if (!selectedIds.length) return 0;
    const result = await repository.deleteScreenshots(selectedIds);
    if (!result.success || !result.data) return 0;
    get().clearSelection();
    await get().loadScreenshots();
    return result.data;
  },

  toggleSelection: (id: string) => {
    const selectedIds = new Set(get().selectedIds);
    if (selectedIds.has(id)) {
      selectedIds.delete(id);
    } else {
      selectedIds.add(id);
    }
    set({
      selectedIds,
      isSelectionMode: selectedIds.size > 0,
    });
  },

  clearSelection: () => {
    set({ selectedIds: new Set(), isSelectionMode: false });
  },

  setSelectionMode: (mode: boolean) => {
    set({
      isSelectionMode: mode,
      selectedIds: mode ? get().selectedIds : new Set(),
    });
  },

  setFilters: (filters: ScreenshotFilters) => {
    set({ currentFilters: { isArchived: false, ...filters } });
    get().loadScreenshots(1);
  },
}));
