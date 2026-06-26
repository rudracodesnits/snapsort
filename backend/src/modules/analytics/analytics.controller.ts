import { Request, Response, NextFunction } from 'express';
import { getDb } from '../../database';

export class AnalyticsController {
  async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const db = getDb();

      // Total screenshots and size
      const totalRow = await db.get(
        `SELECT COUNT(*) as count, COALESCE(SUM(size_bytes), 0) as total_size
         FROM screenshots`
      );
      const totalScreenshots = totalRow?.count || 0;
      const totalSizeBytes = totalRow?.total_size || 0;

      // Duplicate stats
      const dupRow = await db.get(
        `SELECT COUNT(*) as count, COALESCE(SUM(size_bytes), 0) as total_size
         FROM screenshots WHERE is_duplicate = 1`
      );
      const duplicateCount = dupRow?.count || 0;
      const duplicateSizeBytes = dupRow?.total_size || 0;

      // OCR Stats
      const ocrRow = await db.get(
        `SELECT COUNT(*) as count FROM ocr_results`
      );
      const ocrProcessedCount = ocrRow?.count || 0;
      const ocrPendingCount = Math.max(0, totalScreenshots - ocrProcessedCount);

      // Category breakdown
      const categoriesList = await db.all(
        `SELECT c.slug, c.name, COUNT(s.id) as count
         FROM categories c
         LEFT JOIN screenshots s ON c.id = s.category_id
         GROUP BY c.id`
      );

      const categoryDistribution = categoriesList.reduce((acc: any, curr: any) => {
        acc[curr.slug] = curr.count || 0;
        return acc;
      }, {});

      res.json({
        success: true,
        data: {
          totalScreenshots,
          totalSizeBytes,
          duplicateCount,
          duplicateSizeBytes,
          ocrProcessedCount,
          ocrPendingCount,
          categoryDistribution,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}
