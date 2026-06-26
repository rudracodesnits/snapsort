/**
 * SnapSort AI — Cleanup Dashboard Feature
 * Storage analytics, duplicate detection stats, and smart cleanup recommendations
 */

import { create } from 'zustand';
import { getDatabase } from '@core/database';
import { CleanupStats, RecommendedDeletion, Result } from '@core/types';
import { CLEANUP } from '@core/constants';
import { formatBytes, success, failure } from '@core/utils';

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
    const db = getDatabase();

    // Total stats
    const totalResult = db.execute(
      `SELECT COUNT(*) as count, COALESCE(SUM(size_bytes), 0) as total_size
       FROM screenshots`,
    );
    const totalRow = totalResult.rows?.item(0);
    const totalScreenshots = totalRow?.count ?? 0;
    const totalSizeBytes = totalRow?.total_size ?? 0;

    // Duplicate stats
    const dupResult = db.execute(
      `SELECT COUNT(*) as count, COALESCE(SUM(size_bytes), 0) as total_size
       FROM screenshots WHERE is_duplicate = 1`,
    );
    const dupRow = dupResult.rows?.item(0);
    const duplicateCount = dupRow?.count ?? 0;
    const duplicateSizeBytes = dupRow?.total_size ?? 0;

    // Old screenshots (> 90 days)
    const oldThreshold = Date.now() - CLEANUP.OLD_SCREENSHOT_DAYS * 24 * 60 * 60 * 1000;
    const oldResult = db.execute(
      `SELECT COUNT(*) as count, COALESCE(SUM(size_bytes), 0) as total_size
       FROM screenshots WHERE created_at < ? AND is_favorite = 0`,
      [oldThreshold],
    );
    const oldRow = oldResult.rows?.item(0);
    const oldScreenshotsCount = oldRow?.count ?? 0;
    const oldScreenshotsSizeBytes = oldRow?.total_size ?? 0;

    // Categorized vs uncategorized
    const catResult = db.execute(
      `SELECT
         COUNT(CASE WHEN category_id IS NOT NULL THEN 1 END) as categorized,
         COUNT(CASE WHEN category_id IS NULL THEN 1 END) as uncategorized
       FROM screenshots`,
    );
    const catRow = catResult.rows?.item(0);
    const categorizedCount = catRow?.categorized ?? 0;
    const uncategorizedCount = catRow?.uncategorized ?? 0;

    // OCR stats
    const ocrResult = db.execute(
      `SELECT
         COUNT(DISTINCT o.screenshot_id) as processed,
         (SELECT COUNT(*) FROM screenshots) - COUNT(DISTINCT o.screenshot_id) as pending
       FROM ocr_results o`,
    );
    const ocrRow = ocrResult.rows?.item(0);
    const ocrProcessedCount = ocrRow?.processed ?? 0;
    const ocrPendingCount = ocrRow?.pending ?? 0;

    // Generate recommendations
    const recommendedDeletions = await this.generateRecommendations(db);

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

  private async generateRecommendations(
    db: ReturnType<typeof getDatabase>,
  ): Promise<RecommendedDeletion[]> {
    const recommendations: RecommendedDeletion[] = [];

    // Recommend deleting duplicates
    const dupIds = db.execute(
      `SELECT id, size_bytes FROM screenshots
       WHERE is_duplicate = 1 AND is_favorite = 0
       LIMIT 100`,
    );
    if (dupIds.rows && dupIds.rows.length > 0) {
      const ids: string[] = [];
      let savings = 0;
      for (let i = 0; i < dupIds.rows.length; i++) {
        ids.push(dupIds.rows.item(i).id);
        savings += dupIds.rows.item(i).size_bytes;
      }
      recommendations.push({
        type: 'duplicate',
        screenshotIds: ids,
        reason: `${ids.length} duplicate screenshots found`,
        potentialSavingsBytes: savings,
      });
    }

    // Recommend deleting old screenshots
    const oldThreshold = Date.now() - CLEANUP.OLD_SCREENSHOT_DAYS * 24 * 60 * 60 * 1000;
    const oldIds = db.execute(
      `SELECT id, size_bytes FROM screenshots
       WHERE created_at < ? AND is_favorite = 0
       LIMIT 100`,
      [oldThreshold],
    );
    if (oldIds.rows && oldIds.rows.length > 0) {
      const ids: string[] = [];
      let savings = 0;
      for (let i = 0; i < oldIds.rows.length; i++) {
        ids.push(oldIds.rows.item(i).id);
        savings += oldIds.rows.item(i).size_bytes;
      }
      recommendations.push({
        type: 'old',
        screenshotIds: ids,
        reason: `${ids.length} screenshots older than ${CLEANUP.OLD_SCREENSHOT_DAYS} days`,
        potentialSavingsBytes: savings,
      });
    }

    // Recommend deleting large files
    const largeIds = db.execute(
      `SELECT id, size_bytes FROM screenshots
       WHERE size_bytes > ? AND is_favorite = 0
       ORDER BY size_bytes DESC
       LIMIT 50`,
      [CLEANUP.LARGE_FILE_BYTES],
    );
    if (largeIds.rows && largeIds.rows.length > 0) {
      const ids: string[] = [];
      let savings = 0;
      for (let i = 0; i < largeIds.rows.length; i++) {
        ids.push(largeIds.rows.item(i).id);
        savings += largeIds.rows.item(i).size_bytes;
      }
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
      const db = getDatabase();
      const placeholders = screenshotIds.map(() => '?').join(',');
      const result = db.execute(
        `DELETE FROM screenshots WHERE id IN (${placeholders})`,
        screenshotIds,
      );
      return success(result.rowsAffected ?? 0);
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
