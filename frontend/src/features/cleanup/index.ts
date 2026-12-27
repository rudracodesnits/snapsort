/**
 * SnapSort AI — Cleanup Dashboard Feature
 * Storage analytics, duplicate detection stats, and smart cleanup recommendations
 */

import { create } from 'zustand';
import { CleanupStats, RecommendedDeletion, Result, Screenshot } from '@core/types';
import { CLEANUP } from '@core/constants';
import { formatBytes, success, failure } from '@core/utils';
import {stats,rows} from '@core/database/library'
import {removeMedia} from '../scanner/data/removeMedia'
import {SettingsStorage} from '@core/storage'
import {mapRow} from '../scanner/data/ScreenshotDAO'

// ─── Domain ─────────────────────────────────────────────────────────

export interface ICleanupRepository {
  getCleanupStats(): Promise<Result<CleanupStats>>;
  executeCleanup(screenshotIds: string[]): Promise<Result<number>>;
}

// ─── Storage Analyzer ───────────────────────────────────────────────

/**
 * Analyzes storage usage and generates statistics
 */
export class StorageAnalyzer {
  async analyze(): Promise<CleanupStats> {
    const backendStats=stats()
    const allScreenshots=rows(`SELECT s.*,g.representative_id,g.similarity_score FROM library s LEFT JOIN duplicate_groups g ON g.id=s.duplicate_group_id`).map(r=>({...mapRow(r),eligible:!r.is_archived&&!r.is_favorite&&(!r.is_duplicate||(r.similarity_score===1&&r.representative_id!==r.id&&r.representative_id!=null))}))
    const totalScreenshots = backendStats.totalScreenshots || 0;
    const totalSizeBytes = backendStats.totalSizeBytes || 0;
    const duplicateCount = backendStats.duplicateCount || 0;
    const duplicateSizeBytes = backendStats.duplicateSizeBytes || 0;

    const oldThreshold = Date.now() - (SettingsStorage.get().oldDays??CLEANUP.OLD_SCREENSHOT_DAYS) * 24 * 60 * 60 * 1000;
    const oldScreenshots = allScreenshots.filter(s => s.createdAt < oldThreshold && !s.isFavorite);
    const oldScreenshotsCount = oldScreenshots.length;
    const oldScreenshotsSizeBytes = oldScreenshots.reduce((acc, s) => acc + (s.sizeBytes || 0), 0);

    const categorizedCount = allScreenshots.filter(s => s.categoryId && s.categoryId !== 'cat_uncat').length;
    const uncategorizedCount = allScreenshots.length - categorizedCount;

    const ocrProcessedCount = backendStats.ocrProcessedCount || 0;
    const ocrPendingCount = backendStats.ocrPendingCount || 0;

    const recommendedDeletions = this.generateRecommendations(allScreenshots.filter(s=>s.eligible), oldThreshold);

    return {
      totalScreenshots,
      totalSizeBytes,
      duplicateCount,
      duplicateSizeBytes,
      oldScreenshotsCount,
      oldScreenshotsSizeBytes,
      categorizedCount,
      uncategorizedCount,
      ocrProcessedCount,
      ocrPendingCount,
      recommendedDeletions,
    };
  }

  private generateRecommendations(
    screenshots: Screenshot[],
    oldThreshold: number,
  ): RecommendedDeletion[] {
    const recommendations: RecommendedDeletion[] = [];

    // Recommend deleting duplicates
    const dupScreenshots = screenshots.filter(s => s.isDuplicate && !s.isFavorite).slice(0, 100);
    if (dupScreenshots.length > 0) {
      const ids = dupScreenshots.map(s => s.id);
      const savings = dupScreenshots.reduce((acc, s) => acc + (s.sizeBytes || 0), 0);
      recommendations.push({
        type: 'duplicate',
        screenshotIds: ids,
        reason: `${ids.length} exact copies for review`,
        potentialSavingsBytes: savings,
      });
    }

    // Recommend deleting old screenshots
    const oldScreens = screenshots.filter(s => !s.isDuplicate && s.createdAt < oldThreshold && !s.isFavorite).slice(0, 100);
    if (oldScreens.length > 0) {
      const ids = oldScreens.map(s => s.id);
      const savings = oldScreens.reduce((acc, s) => acc + (s.sizeBytes || 0), 0);
      recommendations.push({
        type: 'old',
        screenshotIds: ids,
        reason: `${ids.length} screenshots older than ${(SettingsStorage.get().oldDays??CLEANUP.OLD_SCREENSHOT_DAYS)} days`,
        potentialSavingsBytes: savings,
      });
    }

    // Recommend deleting large files
    const largeScreens = screenshots
      .filter(s => !s.isDuplicate && s.createdAt>=oldThreshold && (s.sizeBytes || 0) > CLEANUP.LARGE_FILE_BYTES && !s.isFavorite)
      .sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0))
      .slice(0, 50);
      
    if (largeScreens.length > 0) {
      const ids = largeScreens.map(s => s.id);
      const savings = largeScreens.reduce((acc, s) => acc + (s.sizeBytes || 0), 0);
      recommendations.push({
        type: 'large',
        screenshotIds: ids,
        reason: `${ids.length} large screenshots (>${formatBytes(CLEANUP.LARGE_FILE_BYTES)})`,
        potentialSavingsBytes: savings,
      });
    }

    return recommendations;
  }
}

// ─── Cleanup Repository ─────────────────────────────────────────────

export class CleanupRepositoryImpl implements ICleanupRepository {
  private analyzer: StorageAnalyzer;

  constructor() {
    this.analyzer = new StorageAnalyzer();
  }

  async getCleanupStats(): Promise<Result<CleanupStats>> {
    try {
      const stats = await this.analyzer.analyze();
      return success(stats);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get stats'));
    }
  }

  async executeCleanup(screenshotIds: string[]): Promise<Result<number>> {
    try {
      return success(await removeMedia(screenshotIds));
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Cleanup failed'));
    }
  }
}

// ─── Cleanup Store ──────────────────────────────────────────────────

interface CleanupState {
  stats: CleanupStats | null;
  isLoading: boolean;
  isCleaningUp: boolean;

  loadStats: () => Promise<void>;
  executeRecommendation: (recommendation: RecommendedDeletion) => Promise<void>;
  executeFullCleanup: () => Promise<void>;
}

const cleanupRepo = new CleanupRepositoryImpl();

export const useCleanupStore = create<CleanupState>((set, get) => ({
  stats: null,
  isLoading: false,
  isCleaningUp: false,

  loadStats: async () => {
    set({ isLoading: true });
    const result = await cleanupRepo.getCleanupStats();
    if (result.success) {
      set({ stats: result.data });
    }
    set({ isLoading: false });
  },

  executeRecommendation: async (recommendation: RecommendedDeletion) => {
    set({ isCleaningUp: true });
    await cleanupRepo.executeCleanup(recommendation.screenshotIds);
    await get().loadStats();
    set({ isCleaningUp: false });
  },

  executeFullCleanup: async () => {
    const { stats } = get();
    if (!stats) return;

    set({ isCleaningUp: true });
    const allIds = stats.recommendedDeletions.flatMap((r) => r.screenshotIds);
    await cleanupRepo.executeCleanup(allIds);
    await get().loadStats();
    set({ isCleaningUp: false });
  },
}));
