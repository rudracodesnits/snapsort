import { getDb } from '../../database';

export interface ScreenshotData {
  id: string;
  uri: string;
  filename: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
  createdAt: number;
  modifiedAt: number;
  hash?: string | null;
  categoryId?: string | null;
  isFavorite?: boolean;
  isArchived?: boolean;
  isDuplicate?: boolean;
  duplicateGroupId?: string | null;
  thumbnailUri?: string | null;
  ocrText?: string | null;
}

export class ScreenshotsService {
  async getAll(filters?: {
    categoryId?: string;
    isFavorite?: boolean;
    isArchived?: boolean;
    isDuplicate?: boolean;
    limit?: number;
    offset?: number;
  }) {
    const db = getDb();
    let query = `
      SELECT s.*, o.extracted_text as ocr_text
      FROM screenshots s
      LEFT JOIN ocr_results o ON s.id = o.screenshot_id
    `;
    const conditions: string[] = [];
    const params: any[] = [];

    if (filters?.categoryId) {
      conditions.push('s.category_id = ?');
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

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY s.created_at DESC';

    if (filters?.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
      if (filters?.offset !== undefined) {
        query += ' OFFSET ?';
        params.push(filters.offset);
      }
    }

    const rows = await db.all(query, params);
    return rows.map(this.mapRow);
  }

  async getCount(filters?: {
    categoryId?: string;
    isFavorite?: boolean;
    isArchived?: boolean;
    isDuplicate?: boolean;
  }): Promise<number> {
    const db = getDb();
    let query = 'SELECT COUNT(*) as count FROM screenshots s';
    const conditions: string[] = [];
    const params: any[] = [];

    if (filters?.categoryId) {
      conditions.push('s.category_id = ?');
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

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    const result = await db.get(query, params);
    return result?.count || 0;
  }

  async existsByUri(uri: string): Promise<boolean> {
    const db = getDb();
    const row = await db.get('SELECT id FROM screenshots WHERE uri = ? LIMIT 1', [uri]);
    return !!row;
  }

  async getById(id: string) {
    const db = getDb();
    const row = await db.get(
      `SELECT s.*, o.extracted_text as ocr_text
       FROM screenshots s
       LEFT JOIN ocr_results o ON s.id = o.screenshot_id
       WHERE s.id = ?`,
      [id],
    );
    return row ? this.mapRow(row) : null;
  }

  async create(data: ScreenshotData) {
    const db = getDb();
    await db.run(
      `INSERT INTO screenshots (
        id, uri, filename, width, height, size_bytes,
        created_at, modified_at, hash, category_id,
        is_favorite, is_archived, is_duplicate,
        duplicate_group_id, thumbnail_uri
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        data.uri,
        data.filename,
        data.width || 0,
        data.height || 0,
        data.sizeBytes || 0,
        data.createdAt,
        data.modifiedAt,
        data.hash || null,
        data.categoryId || null,
        data.isFavorite ? 1 : 0,
        data.isArchived ? 1 : 0,
        data.isDuplicate ? 1 : 0,
        data.duplicateGroupId || null,
        data.thumbnailUri || null,
      ],
    );
    if (data.ocrText) {
      await db.run(
        `INSERT OR REPLACE INTO ocr_results (
          id, screenshot_id, extracted_text, processed_at
        ) VALUES (?, ?, ?, ?)`,
        [data.id + '_ocr', data.id, data.ocrText, Date.now()]
      );
    }
    return this.getById(data.id);
  }

  async update(id: string, updates: Partial<ScreenshotData>) {
    const db = getDb();
    const sets: string[] = [];
    const params: any[] = [];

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

    for (const [key, col] of Object.entries(fieldMap)) {
      if (key in updates) {
        sets.push(`${col} = ?`);
        const val = updates[key as keyof ScreenshotData];
        params.push(typeof val === 'boolean' ? (val ? 1 : 0) : val);
      }
    }

    if (sets.length > 0) {
      params.push(id);
      await db.run(`UPDATE screenshots SET ${sets.join(', ')} WHERE id = ?`, params);
    }

    if ('ocrText' in updates) {
      const ocrText = updates.ocrText;
      if (ocrText) {
        await db.run(
          `INSERT OR REPLACE INTO ocr_results (
            id, screenshot_id, extracted_text, processed_at
          ) VALUES (?, ?, ?, ?)`,
          [id + '_ocr', id, ocrText, Date.now()]
        );
      } else {
        await db.run('DELETE FROM ocr_results WHERE screenshot_id = ?', [id]);
      }
    }

    return this.getById(id);
  }

  async delete(id: string) {
    const db = getDb();
    const result = await db.run('DELETE FROM screenshots WHERE id = ?', [id]);
    return (result.changes || 0) > 0;
  }

  async toggleFavorite(id: string) {
    const db = getDb();
    await db.run(
      'UPDATE screenshots SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END WHERE id = ?',
      [id],
    );
    const updated = await this.getById(id);
    return updated?.isFavorite || false;
  }

  async toggleArchive(id: string) {
    const db = getDb();
    await db.run(
      'UPDATE screenshots SET is_archived = CASE WHEN is_archived = 1 THEN 0 ELSE 1 END WHERE id = ?',
      [id],
    );
    const updated = await this.getById(id);
    return updated?.isArchived || false;
  }

  private mapRow(row: any) {
    return {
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
    };
  }
}
