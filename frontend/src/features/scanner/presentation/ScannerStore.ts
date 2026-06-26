/**
 * SnapSort AI — Scanner Zustand Store
 * Manages scanning state and screenshot gallery
 */

import { create } from 'zustand';
import { Screenshot, ScanProgress } from '@core/types';
import { SCANNER } from '@core/constants';
import { IScannerRepository, ScreenshotFilters } from '../domain';
import { ScannerRepositoryImpl } from '../data';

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
  startScan: () => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  toggleArchive: (id: string) => Promise<void>;
  deleteSelected: () => Promise<void>;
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

  currentFilters: {},

  loadScreenshots: async (page = 1) => {
    set({ isLoading: true });
    try {
      const result = await repository.getScreenshots(
        page,
        SCANNER.PAGE_SIZE,
        get().currentFilters,
      );

      if (result.success) {
        set({
          screenshots: page === 1
            ? result.data.data
            : [...get().screenshots, ...result.data.data],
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

  startScan: async () => {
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

    let cursor: string | undefined;
    let totalFound = 0;
    let batchNumber = 0;

    try {
      let hasMore = true;

      while (hasMore) {
        batchNumber++;
        const result = await repository.scanGallery(SCANNER.BATCH_SIZE, cursor);

        if (!result.success) {
          console.error('[ScannerStore] Scan batch failed:', result.error);
          break;
        }

        const { screenshots, hasMore: more, endCursor } = result.data;
        totalFound += screenshots.length;

        // Save to database
        if (screenshots.length > 0) {
          await repository.saveScreenshots(screenshots);
        }

        set({
          scanProgress: {
            ...get().scanProgress,
            totalFound,
            processed: totalFound,
            currentBatch: batchNumber,
          },
          scanCursor: endCursor,
        });

        hasMore = more;
        cursor = endCursor ?? undefined;
      }
    } catch (error) {
      console.error('[ScannerStore] Scan failed:', error);
    } finally {
      set({
        scanProgress: {
          ...get().scanProgress,
          isScanning: false,
          estimatedTimeRemaining: 0,
        },
      });

      // Reload screenshots after scan
      await get().loadScreenshots(1);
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
      set({
        screenshots: get().screenshots.map((s) =>
          s.id === id ? { ...s, isArchived: result.data } : s,
        ),
      });
    }
  },

  deleteSelected: async () => {
    const selectedIds = Array.from(get().selectedIds);
    if (selectedIds.length === 0) return;

    const result = await repository.deleteScreenshots(selectedIds);
    if (result.success) {
      set({
        screenshots: get().screenshots.filter((s) => !get().selectedIds.has(s.id)),
        totalCount: get().totalCount - result.data,
        selectedIds: new Set(),
        isSelectionMode: false,
      });
    }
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
    set({ currentFilters: filters });
    get().loadScreenshots(1);
  },
}));
