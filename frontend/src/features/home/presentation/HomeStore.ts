/**
 * SnapSort AI — Home Zustand Store
 * Manages Home Screen dashboard data, recent screenshots, and quick stats
 */

import { create } from 'zustand';
import { Screenshot, Category } from '@core/types';
import { apiClient } from '@core/api';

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
      // 1. Get recent screenshots
      const screenshotsRes = await apiClient.get<{ success: boolean; data: Screenshot[] }>('/screenshots');
      const recentScreenshots = (screenshotsRes.data || []).slice(0, 10);

      interface AnalyticsStats {
        totalScreenshots: number;
        totalSizeBytes: number;
        duplicateCount: number;
        duplicateSizeBytes: number;
        categoryDistribution: Record<string, number>;
      }
      const statsRes = await apiClient.get<{ success: boolean; data: AnalyticsStats }>('/analytics/stats');
      const backendStats = statsRes.data;

      // 3. Get categories to build the categoriesCount UI list
      const catRes = await apiClient.get<{ success: boolean; data: Category[] }>('/categories');
      const categoriesData = catRes.data || [];

      // Uncategorized count
      const uncategorizedCount = backendStats.categoryDistribution['uncategorized'] || 0;

      // Filter and map categories for top 4
      const categoryStats = categoriesData
        .filter(c => c.slug !== 'uncategorized')
        .map(c => ({
          id: c.id,
          name: c.name,
          color: c.color,
          count: backendStats.categoryDistribution[c.slug] || 0,
        }))
        .filter(c => c.count > 0)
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
