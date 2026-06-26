import { getDb } from '../../database';
import { randomUUID } from 'crypto';

export class CollectionsService {
  async getAll() {
    const db = getDb();
    const rows = await db.all(`
      SELECT c.*, COUNT(ci.id) as screenshot_count
      FROM collections c
      LEFT JOIN collection_items ci ON c.id = ci.collection_id
      GROUP BY c.id
      ORDER BY
        CASE c.type
          WHEN 'favorites' THEN 0
          WHEN 'archived' THEN 1
          WHEN 'auto' THEN 2
          ELSE 3
        END,
        c.created_at DESC
    `);
    
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      icon: row.icon,
      coverImageUri: row.cover_image_uri,
      screenshotCount: row.screenshot_count || 0,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  async getById(id: string) {
    const db = getDb();
    const row = await db.get(
      `SELECT c.*, COUNT(ci.id) as screenshot_count
       FROM collections c
       LEFT JOIN collection_items ci ON c.id = ci.collection_id
       WHERE c.id = ?
       GROUP BY c.id`,
      [id],
    );

    if (!row) return null;

    return {
      id: row.id,
      name: row.name,
      type: row.type,
      icon: row.icon,
      coverImageUri: row.cover_image_uri,
      screenshotCount: row.screenshot_count || 0,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async create(data: { name: string; type?: string; icon?: string }) {
    const db = getDb();
    const id = randomUUID();
    const now = Date.now();
    const type = data.type || 'user';
    const icon = data.icon || null;

    await db.run(
      `INSERT INTO collections (id, name, type, icon, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, data.name, type, icon, now, now],
    );

    return this.getById(id);
  }

  async update(id: string, updates: { name?: string; icon?: string; coverImageUri?: string }) {
    const db = getDb();
    const sets: string[] = [];
    const params: any[] = [];

    if (updates.name !== undefined) {
      sets.push('name = ?');
      params.push(updates.name);
    }
    if (updates.icon !== undefined) {
      sets.push('icon = ?');
      params.push(updates.icon);
    }
    if (updates.coverImageUri !== undefined) {
      sets.push('cover_image_uri = ?');
      params.push(updates.coverImageUri);
    }

    if (sets.length === 0) return this.getById(id);

    sets.push('updated_at = ?');
    params.push(Date.now());
    params.push(id);

    await db.run(`UPDATE collections SET ${sets.join(', ')} WHERE id = ?`, params);
    return this.getById(id);
  }

  async delete(id: string) {
    const db = getDb();
    // Delete collection items first (foreign keys will handle it, but to be safe)
    await db.run('DELETE FROM collection_items WHERE collection_id = ?', [id]);
    const result = await db.run('DELETE FROM collections WHERE id = ?', [id]);
    return (result.changes || 0) > 0;
  }

  async addItems(collectionId: string, screenshotIds: string[]) {
    const db = getDb();
    let added = 0;
    
    for (const screenshotId of screenshotIds) {
      try {
        const id = randomUUID();
        await db.run(
          `INSERT OR IGNORE INTO collection_items (id, collection_id, screenshot_id, added_at)
           VALUES (?, ?, ?, ?)`,
          [id, collectionId, screenshotId, Date.now()],
        );
        added++;
      } catch (err) {
        // ignore duplicates
      }
    }


    // Update cover image to the latest added screenshot
    await db.run(
      `UPDATE collections SET
         cover_image_uri = (
           SELECT s.uri FROM collection_items ci
           JOIN screenshots s ON ci.screenshot_id = s.id
           WHERE ci.collection_id = ?
           ORDER BY ci.added_at DESC
           LIMIT 1
         ),
         updated_at = ?
       WHERE id = ?`,
      [collectionId, Date.now(), collectionId],
    );

    return added;
  }

  async removeItems(collectionId: string, screenshotIds: string[]) {
    const db = getDb();
    const placeholders = screenshotIds.map(() => '?').join(',');
    const result = await db.run(
      `DELETE FROM collection_items
       WHERE collection_id = ? AND screenshot_id IN (${placeholders})`,
      [collectionId, ...screenshotIds],
    );

    return result.changes || 0;
  }

  async getScreenshots(collectionId: string) {
    const db = getDb();
    const rows = await db.all(
      `SELECT s.*, o.extracted_text as ocr_text
       FROM collection_items ci
       JOIN screenshots s ON ci.screenshot_id = s.id
       LEFT JOIN ocr_results o ON s.id = o.screenshot_id
       WHERE ci.collection_id = ?
       ORDER BY ci.added_at DESC`,
      [collectionId],
    );

    return rows.map((row) => ({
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
    }));
  }
}
