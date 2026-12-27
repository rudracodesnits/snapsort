/**
 * SnapSort AI — Home Zustand Store
 * Manages Home Screen dashboard data, recent screenshots, and quick stats
 */

import { create } from 'zustand';
import { Screenshot } from '@core/types';
import { stats as libraryStats, categories } from '@core/database/library';
import { ScreenshotDAO } from '../../scanner/data/ScreenshotDAO';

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

export const useHomeStore = create<HomeState>((set) => ({
  recentScreenshots: [],
  stats: null,
  isLoading: true,
  error: null,

  loadHomeData: async () => {
    set({ isLoading: true, error: null });
    try {
      const recentScreenshots = (
        await new ScreenshotDAO().getPaginated(1, 10, { isArchived: false })
      ).data;
      const backendStats = libraryStats();
      const categoriesData = categories();
      // Uncategorized count
      const uncategorizedCount = backendStats.categoryDistribution['uncategorized'] || 0;

      // Filter and map categories for top 4
      const categoryStats = categoriesData
        .filter((c) => c.slug !== 'uncategorized')
        .map((c) => ({
          id: c.id,
          name: c.name,
          color: c.color,
          count: backendStats.categoryDistribution[c.slug] || 0,
        }))
        .filter((c) => c.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 4);

      const stats: HomeStats = {
        totalCount: backendStats.totalScreenshots || 0,
        totalSize: backendStats.totalSizeBytes || 0,
        duplicateCount: backendStats.duplicateCount || 0,
        duplicateSize: backendStats.duplicateSizeBytes || 0,
        uncategorizedCount,
        categoriesCount: categoryStats,
      };

      set({
        recentScreenshots,
        stats,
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
