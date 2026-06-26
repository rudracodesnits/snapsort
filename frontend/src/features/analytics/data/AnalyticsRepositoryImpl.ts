import { getDatabase } from '@core/database';
import { Result } from '@core/types';
import { success, failure } from '@core/utils';

export interface CategoryDistribution {
  [slug: string]: number;
}

export interface AnalyticsStats {
  totalScreenshots: number;
  totalSizeBytes: number;
  duplicateCount: number;
  duplicateSizeBytes: number;
  ocrProcessedCount: number;
  ocrPendingCount: number;
  categoryDistribution: CategoryDistribution;
}

export interface IAnalyticsRepository {
  getStats(): Promise<Result<AnalyticsStats>>;
}

export class AnalyticsRepositoryImpl implements IAnalyticsRepository {
  async getStats(): Promise<Result<AnalyticsStats>> {
    try {
      const db = getDatabase();

      // Total screenshots and size
      const totalRes = db.execute(
        `SELECT COUNT(*) as count, COALESCE(SUM(size_bytes), 0) as total_size FROM screenshots`
      );
      const totalRow = totalRes.rows?.item(0);
      const totalScreenshots = totalRow?.count || 0;
      const totalSizeBytes = totalRow?.total_size || 0;

      // Duplicate stats
      const dupRes = db.execute(
        `SELECT COUNT(*) as count, COALESCE(SUM(size_bytes), 0) as total_size FROM screenshots WHERE is_duplicate = 1`
      );
      const dupRow = dupRes.rows?.item(0);
      const duplicateCount = dupRow?.count || 0;
      const duplicateSizeBytes = dupRow?.total_size || 0;

      // OCR Stats
      const ocrRes = db.execute(`SELECT COUNT(*) as count FROM ocr_results`);
      const ocrRow = ocrRes.rows?.item(0);
      const ocrProcessedCount = ocrRow?.count || 0;
      const ocrPendingCount = Math.max(0, totalScreenshots - ocrProcessedCount);

      // Category breakdown
      const catRes = db.execute(`
        SELECT c.slug, c.name, COUNT(s.id) as count
        FROM categories c
        LEFT JOIN screenshots s ON c.id = s.category_id
        GROUP BY c.id
      `);

      const categoryDistribution: CategoryDistribution = {};
      if (catRes.rows) {
        for (let i = 0; i < catRes.rows.length; i++) {
          const row = catRes.rows.item(i);
          categoryDistribution[row.slug] = row.count || 0;
        }
      }

      return success({
        totalScreenshots,
        totalSizeBytes,
        duplicateCount,
        duplicateSizeBytes,
        ocrProcessedCount,
        ocrPendingCount,
        categoryDistribution,
      });
    } catch (error) {
      console.error('[AnalyticsRepository] Failed to get stats:', error);
      return failure(error instanceof Error ? error : new Error('Failed to load analytics'));
    }
  }
}
