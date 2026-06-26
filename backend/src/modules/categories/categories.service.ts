import { getDb } from '../../database';

export class CategoriesService {
  async getAll() {
    const db = getDb();
    const rows = await db.all(`
      SELECT c.*, COUNT(s.id) as screenshot_count
      FROM categories c
      LEFT JOIN screenshots s ON c.id = s.category_id
      GROUP BY c.id
      ORDER BY c.name ASC
    `);
    
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      icon: row.icon,
      color: row.color,
      isSystem: Boolean(row.is_system),
      screenshotCount: row.screenshot_count || 0,
      createdAt: row.created_at,
    }));
  }

  async getById(id: string) {
    const db = getDb();
    const row = await db.get(
      `SELECT c.*, COUNT(s.id) as screenshot_count
       FROM categories c
       LEFT JOIN screenshots s ON c.id = s.category_id
       WHERE c.id = ?
       GROUP BY c.id`,
      [id],
    );

    if (!row) return null;

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      icon: row.icon,
      color: row.color,
      isSystem: Boolean(row.is_system),
      screenshotCount: row.screenshot_count || 0,
      createdAt: row.created_at,
    };
  }
}
