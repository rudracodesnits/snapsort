import { Request, Response, NextFunction } from 'express';
import { getDb } from '../../database';

export class SearchController {
  async search(req: Request, res: Response, next: NextFunction) {
    try {
      const queryText = req.query.q as string;
      if (!queryText) {
        return res.json({ success: true, data: [] });
      }

      const db = getDb();
      const likeParam = `%${queryText}%`;

      const rows = await db.all(
        `SELECT s.*, o.extracted_text as ocr_text,
         CASE 
           WHEN s.filename LIKE ? THEN 2.0
           WHEN o.extracted_text LIKE ? THEN 1.0
           ELSE 0.5
         END as score
         FROM screenshots s
         LEFT JOIN ocr_results o ON s.id = o.screenshot_id
         WHERE o.extracted_text LIKE ? OR s.filename LIKE ?
         ORDER BY score DESC, s.created_at DESC
         LIMIT 50`,
        [likeParam, likeParam, likeParam, likeParam],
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
        relevanceScore: row.score || 1.0,
        matchedText: row.ocr_text ? row.ocr_text.substring(0, 200) : null,
      }));

      res.json({ success: true, data: results });
    } catch (error) {
      next(error);
    }
  }
}
