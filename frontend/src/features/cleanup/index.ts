/**
 * SnapSort AI — Cleanup Dashboard Feature
 * Storage analytics, duplicate detection stats, and smart cleanup recommendations
 */

import { create } from 'zustand';
import { CleanupStats, RecommendedDeletion, Result } from '@core/types';
import { CLEANUP } from '@core/constants';
import { formatBytes, success, failure } from '@core/utils';
import { stats, rows } from '@core/database/library';

import { SettingsStorage } from '@core/storage';

// ─── Domain ─────────────────────────────────────────────────────────

export interface ICleanupRepository {
  getCleanupStats(): Promise<Result<CleanupStats>>;
}

// ─── Storage Analyzer ───────────────────────────────────────────────

/**
 * Analyzes storage usage and generates statistics
 */
export class StorageAnalyzer {
  async analyze(): Promise<CleanupStats> {
    const {
      totalScreenshots,
      totalSizeBytes,
      duplicateCount,
      duplicateSizeBytes,
      ocrProcessedCount,
      ocrPendingCount,
      categoryDistribution,
    } = stats();
    const days = SettingsStorage.get().oldDays ?? CLEANUP.OLD_SCREENSHOT_DAYS;
    const threshold = Date.now() - days * 86400000;
    const uncategorizedCount = categoryDistribution.uncategorized ?? 0;
    const categorizedCount = totalScreenshots - uncategorizedCount;
    const [{ oldScreenshotsCount, oldScreenshotsSizeBytes }] = rows<{
      oldScreenshotsCount: number;
      oldScreenshotsSizeBytes: number;
    }>(
      'SELECT count(*) AS oldScreenshotsCount,coalesce(sum(size_bytes),0) AS oldScreenshotsSizeBytes FROM library WHERE created_at<? AND is_favorite=0 AND is_archived=0',
      [threshold],
    );
    const recommendedDeletions: RecommendedDeletion[] = [];
    function recommend(
      type: RecommendedDeletion['type'],
      reason: string,
      where: string,
      args: number[],
    ) {
      const items = rows<{ id: string; size_bytes: number }>(
        `SELECT s.id,s.size_bytes FROM library s LEFT JOIN duplicate_groups g ON g.id=s.duplicate_group_id WHERE is_favorite=0 AND is_archived=0 AND ${where} ORDER BY size_bytes DESC LIMIT 100`,
        args,
      );
      if (items.length)
        recommendedDeletions.push({
          type,
          reason:
            items.length +
            ' ' +
            (items.length === 1 ? reason.replace('candidates', 'candidate') : reason),
          screenshotIds: items.map((i) => i.id),
          potentialSavingsBytes: items.reduce((sum, i) => sum + i.size_bytes, 0),
        });
    }
    recommend(
      'duplicate',
      'exact duplicate candidates',
      'is_duplicate=1 AND g.similarity_score=1 AND s.id<>g.representative_id AND g.representative_id IN (SELECT id FROM library)',
      [],
    );
    recommend('old', `older than ${days} days`, 'is_duplicate=0 AND s.created_at<?', [threshold]);
    recommend(
      'large',
      'larger than ' + formatBytes(CLEANUP.LARGE_FILE_BYTES),
      'is_duplicate=0 AND s.created_at>=? AND size_bytes>?',
      [threshold, CLEANUP.LARGE_FILE_BYTES],
    );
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
}
// ─── Cleanup Store ──────────────────────────────────────────────────

interface CleanupState {
  stats: CleanupStats | null;
  isLoading: boolean;
  loadStats: () => Promise<void>;
}
const cleanupRepo = new CleanupRepositoryImpl();

export const useCleanupStore = create<CleanupState>((set) => ({
  stats: null,
  isLoading: false,

  loadStats: async () => {
    set({ isLoading: true });
    const result = await cleanupRepo.getCleanupStats();
    if (result.success) {
      set({ stats: result.data });
    }
    set({ isLoading: false });
  },
}));
