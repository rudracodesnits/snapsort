/**
 * SnapSort AI — Home Zustand Store
 * Manages Home Screen dashboard data, recent screenshots, and quick stats
 */

import { create } from 'zustand';
import { getDatabase } from '@core/database';
import { Screenshot } from '@core/types';
import { ScreenshotDAO } from '../../scanner/data';

export interface HomeStats {
  totalCount: number;
  totalSize: number;
  duplicateCount: number;
  duplicateSize: number;
  uncategorizedCount: number;
  categoriesCount: Array<{
    id: string;
    name: string;
    color: string;
    count: number;
  }>;
}

interface HomeState {
  recentScreenshots: Screenshot[];
  stats: HomeStats | null;
  isLoading: boolean;
  error: string | null;

  loadHomeData: () => Promise<void>;
}

const screenshotDAO = new ScreenshotDAO();

export const useHomeStore = create<HomeState>((set) => ({
  recentScreenshots: [],
  stats: null,
  isLoading: true,
  error: null,

  loadHomeData: async () => {
    set({ isLoading: true, error: null });
    try {
      const db = getDatabase();

      // 1. Get recent screenshots using DAO (latest 10)
      const paginatedResult = await screenshotDAO.getPaginated(1, 10);
      const recentScreenshots = paginatedResult.data;

      // 2. Get storage & duplicate stats
      const totalRes = db.execute(
        `SELECT COUNT(*) as count, COALESCE(SUM(size_bytes), 0) as total_size FROM screenshots`
      );
      const totalRow = totalRes.rows?.item(0);
      const totalCount = totalRow?.count || 0;
      const totalSize = totalRow?.total_size || 0;

      const dupRes = db.execute(
        `SELECT COUNT(*) as count, COALESCE(SUM(size_bytes), 0) as total_size FROM screenshots WHERE is_duplicate = 1`
      );
      const dupRow = dupRes.rows?.item(0);
      const duplicateCount = dupRow?.count || 0;
      const duplicateSize = dupRow?.total_size || 0;

      // 3. Get uncategorized count
      // Find category ID for uncategorized
      const uncatCatRes = db.execute(`SELECT id FROM categories WHERE slug = 'uncategorized'`);
      const uncatCatId = uncatCatRes.rows && uncatCatRes.rows.length > 0 ? uncatCatRes.rows.item(0).id : null;
      
      const uncatRes = db.execute(
        `SELECT COUNT(*) as count FROM screenshots WHERE category_id IS NULL OR category_id = ?`,
        [uncatCatId]
      );
      const uncategorizedCount = uncatRes.rows?.item(0)?.count || 0;

      // 4. Get category counts with details
      const catRes = db.execute(`
        SELECT c.id, c.name, c.color, COUNT(s.id) as count
        FROM categories c
        JOIN screenshots s ON c.id = s.category_id
        WHERE c.slug != 'uncategorized'
        GROUP BY c.id
        ORDER BY count DESC
        LIMIT 4
      `);

      const categoriesCount: HomeStats['categoriesCount'] = [];
      if (catRes.rows) {
        for (let i = 0; i < catRes.rows.length; i++) {
          const row = catRes.rows.item(i);
          categoriesCount.push({
            id: row.id,
            name: row.name,
            color: row.color,
            count: row.count || 0,
          });
        }
      }

      set({
        recentScreenshots,
        stats: {
          totalCount,
          totalSize,
          duplicateCount,
          duplicateSize,
          uncategorizedCount,
          categoriesCount,
        },
        isLoading: false,
      });
    } catch (err) {
      console.error('[HomeStore] Failed to load dashboard data:', err);
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  },
}));
