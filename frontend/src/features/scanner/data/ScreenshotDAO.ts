/**
 * SnapSort AI — Screenshot Data Access Object
 * SQLite operations for screenshots table
 */

import { getDatabase, withTransaction } from '@core/database';
import { Screenshot, PaginatedResponse } from '@core/types';
import { ScreenshotFilters } from '../domain';

/**
 * Maps a database row to a Screenshot entity
 */
export const mapRow = (row: Record<string, unknown>): Screenshot => ({
  id: row.id as string,
  uri: row.uri as string,
  filename: row.filename as string,
  width: row.width as number,
  height: row.height as number,
  sizeBytes: row.size_bytes as number,
  createdAt: row.created_at as number,
  modifiedAt: row.modified_at as number,
  hash: (row.hash as string) ?? null,
  categoryId: (row.category_id as string) ?? null,
  isFavorite: Boolean(row.is_favorite),
  isArchived: Boolean(row.is_archived),
  isDuplicate: Boolean(row.is_duplicate),
  duplicateGroupId: (row.duplicate_group_id as string) ?? null,
  ocrText: (row.ocr_text as string) ?? null,
  thumbnailUri: (row.thumbnail_uri as string) ?? null,
});

export class ScreenshotDAO {
  /**
   * Insert multiple screenshots in a single transaction
   */
  async insertBatch(screenshots: Screenshot[]): Promise<number> {
    if (screenshots.length === 0) return 0;

    return withTransaction((db) => {
      let inserted = 0;

      for (const s of screenshots) {
        const existing = db.execute('SELECT * FROM screenshots WHERE uri=?', [s.uri]).rows?.item(0);
        if (existing) {
          if (
            existing.modified_at === s.modifiedAt &&
            existing.size_bytes === s.sizeBytes &&
            existing.filename === s.filename
          )
            continue;
          if (existing.duplicate_group_id) {
            db.execute(
              'UPDATE screenshots SET is_duplicate=0,duplicate_group_id=NULL WHERE duplicate_group_id=?',
              [existing.duplicate_group_id],
            );
            db.execute('DELETE FROM duplicate_groups WHERE id=?', [existing.duplicate_group_id]);
          }
          db.execute('DELETE FROM image_hashes WHERE screenshot_id=?', [existing.id]);
          if (!existing.manual_text)
            db.execute('DELETE FROM ocr_results WHERE screenshot_id=?', [existing.id]);
          db.execute(
            'UPDATE screenshots SET filename=?, width=?,height=?,size_bytes=?,modified_at=?,hash=NULL,is_duplicate=0,duplicate_group_id=NULL,attempts=0,category_id=CASE WHEN manual_category OR manual_text THEN category_id END WHERE id=?',
            [s.filename, s.width, s.height, s.sizeBytes, s.modifiedAt, existing.id],
          );
          inserted++;
          continue;
        }
        db.execute(
          `INSERT INTO screenshots (
              id, uri, filename, width, height, size_bytes,
              created_at, modified_at, hash, category_id,
              is_favorite, is_archived, is_duplicate,
              duplicate_group_id, thumbnail_uri
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            s.id,
            s.uri,
            s.filename,
            s.width,
            s.height,
            s.sizeBytes,
            s.createdAt,
            s.modifiedAt,
            s.hash,
            s.categoryId,
            s.isFavorite ? 1 : 0,
            s.isArchived ? 1 : 0,
            s.isDuplicate ? 1 : 0,
            s.duplicateGroupId,
            s.thumbnailUri,
          ],
        );
        inserted++;
      }

      return inserted;
    });
  }

  /**
   * Get paginated screenshots with optional filters
   */
  async getPaginated(
    page: number,
    pageSize: number,
    filters?: ScreenshotFilters,
  ): Promise<PaginatedResponse<Screenshot>> {
    const db = getDatabase();
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters?.categoryId) {
      conditions.push("coalesce(s.category_id,'cat_uncat') = ?");
      params.push(filters.categoryId);
    }

    if (filters?.isFavorite !== undefined) {
      conditions.push('s.is_favorite = ?');
      params.push(filters.isFavorite ? 1 : 0);
    }

    if (filters?.isArchived !== undefined) {
      conditions.push('s.is_archived = ?');
      params.push(filters.isArchived ? 1 : 0);
    }

    if (filters?.isDuplicate !== undefined) {
      conditions.push('s.is_duplicate = ?');
      params.push(filters.isDuplicate ? 1 : 0);
    }

    if (filters?.dateRange) {
      conditions.push('s.created_at >= ? AND s.created_at <= ?');
      params.push(filters.dateRange.start, filters.dateRange.end);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortBy =
      filters?.sortBy === 'size'
        ? 'size_bytes'
        : filters?.sortBy === 'name'
          ? 'filename'
          : 'created_at';
    const sortOrder = filters?.sortOrder === 'asc' ? 'asc' : 'desc';
    const orderClause = `ORDER BY s.${sortBy} ${sortOrder.toUpperCase()}, s.id`;

    const offset = (page - 1) * pageSize;

    // Get total count
    const countResult = db.execute(
      `SELECT COUNT(*) as count FROM library s ${whereClause}`,
      params,
    );
    const totalItems = countResult.rows?.item(0)?.count ?? 0;

    // Get page data with OCR text joined
    const dataResult = db.execute(
      `SELECT s.*, o.extracted_text as ocr_text
       FROM library s
       LEFT JOIN ocr_results o ON s.id = o.screenshot_id
       ${whereClause}
       ${orderClause}
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset],
    );

    const data: Screenshot[] = [];
    const rows = dataResult.rows;
    if (rows) {
      for (let i = 0; i < rows.length; i++) {
        data.push(mapRow(rows.item(i)));
      }
    }

    const totalPages = Math.ceil(totalItems / pageSize);

    return {
      data,
      meta: {
        page,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  /**
   * Get a single screenshot by ID
   */
  async getById(id: string): Promise<Screenshot | null> {
    const db = getDatabase();
    const result = db.execute(
      `SELECT s.*, o.extracted_text as ocr_text
       FROM library s
       LEFT JOIN ocr_results o ON s.id = o.screenshot_id
       WHERE s.id = ?`,
      [id],
    );

    if (result.rows && result.rows.length > 0) {
      return mapRow(result.rows.item(0));
    }
    return null;
  }

  /**
   * Update a screenshot
   */
  async update(id: string, updates: Partial<Screenshot>): Promise<void> {
    const db = getDatabase();
    const setClauses: string[] = [];
    const params: unknown[] = [];

    const fieldMap: Record<string, string> = {
      uri: 'uri',
      filename: 'filename',
      width: 'width',
      height: 'height',
      sizeBytes: 'size_bytes',
      hash: 'hash',
      categoryId: 'category_id',
      isFavorite: 'is_favorite',
      isArchived: 'is_archived',
      isDuplicate: 'is_duplicate',
      duplicateGroupId: 'duplicate_group_id',
      thumbnailUri: 'thumbnail_uri',
    };

    for (const [key, column] of Object.entries(fieldMap)) {
      if (key in updates) {
        setClauses.push(`${column} = ?`);
        const value = updates[key as keyof Screenshot];
        params.push(typeof value === 'boolean' ? (value ? 1 : 0) : value);
      }
    }

    if ('categoryId' in updates) setClauses.push('manual_category=1');
    if (setClauses.length === 0) return;

    params.push(id);
    db.execute(`UPDATE screenshots SET ${setClauses.join(', ')} WHERE id = ?`, params);
  }

  /**
   * Get total count
   */
  async getTotalCount(): Promise<number> {
    const db = getDatabase();
    const result = db.execute('SELECT COUNT(*) as count FROM library');
    return result.rows?.item(0)?.count ?? 0;
  }

  /**
   * Toggle favorite
   */
  async toggleFavorite(id: string): Promise<boolean> {
    const db = getDatabase();
    db.execute(
      'UPDATE screenshots SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END WHERE id = ?',
      [id],
    );
    const result = db.execute('SELECT is_favorite FROM library WHERE id = ?', [id]);
    return Boolean(result.rows?.item(0)?.is_favorite);
  }

  /**
   * Toggle archive
   */
  async toggleArchive(id: string): Promise<boolean> {
    const db = getDatabase();
    db.execute(
      'UPDATE screenshots SET is_archived = CASE WHEN is_archived = 1 THEN 0 ELSE 1 END WHERE id = ?',
      [id],
    );
    const result = db.execute('SELECT is_archived FROM library WHERE id = ?', [id]);
    return Boolean(result.rows?.item(0)?.is_archived);
  }

  /**
   * Check if URI exists
   */
  async existsByUri(uri: string): Promise<boolean> {
    const db = getDatabase();
    const result = db.execute('SELECT COUNT(*) as count FROM library WHERE uri = ?', [uri]);
    return (result.rows?.item(0)?.count ?? 0) > 0;
  }

  /**
   * Get screenshots without OCR results
   */
  async getUnprocessed(limit: number): Promise<Screenshot[]> {
    const db = getDatabase();
    const result = db.execute(
      `SELECT s.* FROM library s
       LEFT JOIN ocr_results o ON s.id = o.screenshot_id
       WHERE o.id IS NULL
       ORDER BY s.created_at DESC
       LIMIT ?`,
      [limit],
    );

    const screenshots: Screenshot[] = [];
    if (result.rows) {
      for (let i = 0; i < result.rows.length; i++) {
        screenshots.push(mapRow(result.rows.item(i)));
      }
    }
    return screenshots;
  }

  /**
   * Get screenshots by category
   */
  async getByCategory(categoryId: string, limit: number = 100): Promise<Screenshot[]> {
    const db = getDatabase();
    const result = db.execute(
      `SELECT s.*, o.extracted_text as ocr_text
       FROM library s
       LEFT JOIN ocr_results o ON s.id = o.screenshot_id
       WHERE s.category_id = ?
       ORDER BY s.created_at DESC
       LIMIT ?`,
      [categoryId, limit],
    );

    const screenshots: Screenshot[] = [];
    if (result.rows) {
      for (let i = 0; i < result.rows.length; i++) {
        screenshots.push(mapRow(result.rows.item(i)));
      }
    }
    return screenshots;
  }

  /**
   * Get storage statistics
   */
  async getStorageStats(): Promise<{
    totalSize: number;
    count: number;
    avgSize: number;
  }> {
    const db = getDatabase();
    const result = db.execute(
      `SELECT
        COALESCE(SUM(size_bytes), 0) as total_size,
        COUNT(*) as count,
        COALESCE(AVG(size_bytes), 0) as avg_size
       FROM library`,
    );

    const row = result.rows?.item(0);
    return {
      totalSize: row?.total_size ?? 0,
      count: row?.count ?? 0,
      avgSize: row?.avg_size ?? 0,
    };
  }
}
