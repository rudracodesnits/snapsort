import { Request, Response, NextFunction } from 'express';
import { getDb } from '../../database';

export class SearchController {
  async search(req: Request, res: Response, next: NextFunction) {
    try {
      const queryText = ((req.query.q as string) || '').trim();
      const category = ((req.query.category as string) || '').trim();
      const isFavorite = req.query.isFavorite === 'true' ? true : req.query.isFavorite === 'false' ? false : undefined;
      const rawLimit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
      const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 200) : 50;

      if (!queryText && !category && isFavorite === undefined) {
        return res.json({ success: true, data: [] });
      }

      const db = getDb();
      const conditions: string[] = [];
      const whereParams: unknown[] = [];

      if (queryText) {
        const likeParam = `%${queryText}%`;
        conditions.push('(o.extracted_text LIKE ? OR s.filename LIKE ?)');
        whereParams.push(likeParam, likeParam);
      }

      if (category) {
        conditions.push('(s.category_id = ? OR c.slug = ?)');
        whereParams.push(category, category);
      }

      if (isFavorite !== undefined) {
        conditions.push('s.is_favorite = ?');
        whereParams.push(isFavorite ? 1 : 0);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const scoreLike = queryText ? `%${queryText}%` : '';

      const scoreSql = queryText
        ? `CASE
             WHEN s.filename LIKE ? THEN 2.0
             WHEN o.extracted_text LIKE ? THEN 1.0
             ELSE 0.5
           END`
        : '1.0';
      const scoreParams = queryText ? [scoreLike, scoreLike] : [];

      const rows = await db.all(
        `SELECT s.*, o.extracted_text as ocr_text, c.slug as category_slug,
         ${scoreSql} as score
         FROM screenshots s
         LEFT JOIN ocr_results o ON s.id = o.screenshot_id
         LEFT JOIN categories c ON s.category_id = c.id
         ${whereClause}
         ORDER BY score DESC, s.created_at DESC
         LIMIT ?`,
        [...scoreParams, ...whereParams, limit],
      );

      const results = rows.map((row) => ({
        screenshot: {
          id: row.id,
          uri: row.uri,
          filename: row.filename,
          width: row.width,
          height: row.height,
          sizeBytes: row.size_bytes,
          createdAt: row.created_at,
          modifiedAt: row.modified_at,
          hash: row.hash,
          categoryId: row.category_id,
          isFavorite: Boolean(row.is_favorite),
          isArchived: Boolean(row.is_archived),
          isDuplicate: Boolean(row.is_duplicate),
          duplicateGroupId: row.duplicate_group_id,
          thumbnailUri: row.thumbnail_uri,
          ocrText: row.ocr_text || null,
        },
        matchedCategory: row.category_slug || null,
        relevanceScore: row.score || 1.0,
        matchedText: row.ocr_text ? row.ocr_text.substring(0, 200) : null,
      }));

      res.json({ success: true, data: results });
    } catch (error) {
      next(error);
    }
  }
}
