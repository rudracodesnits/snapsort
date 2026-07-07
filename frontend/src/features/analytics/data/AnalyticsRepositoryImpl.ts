import { apiClient } from '@core/api';
import { Result } from '@core/types';
import { success, failure } from '@core/utils';

export interface CategoryDistribution {
  [slug: string]: number;
}

export interface AnalyticsStats {
  totalScreenshots: number;
  totalSizeBytes: number;
  duplicateCount: number;
  duplicateSizeBytes: number;
  ocrProcessedCount: number;
  ocrPendingCount: number;
  categoryDistribution: CategoryDistribution;
}

export interface IAnalyticsRepository {
  getStats(): Promise<Result<AnalyticsStats>>;
}

export class AnalyticsRepositoryImpl implements IAnalyticsRepository {
  async getStats(): Promise<Result<AnalyticsStats>> {
    try {
      const response = await apiClient.get<{ success: boolean; data: AnalyticsStats }>('/analytics/stats');
      return success(response.data);
    } catch (error) {
      console.error('[AnalyticsRepository] Failed to get stats:', error);
      return failure(error instanceof Error ? error : new Error('Failed to load analytics'));
    }
  }
}
