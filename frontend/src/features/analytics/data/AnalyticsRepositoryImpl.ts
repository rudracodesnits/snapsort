import { stats } from '@core/database/library';
import { Result } from '@core/types';
import { success, failure } from '@core/utils';

export interface CategoryDistribution {
  [slug: string]: number;
}

export interface AnalyticsStats {
  monthly: { month: string; bytes: number }[];
  breakdown: { slug: string; name: string; bytes: number }[];
  groupCount: number;
  removedBytes: number;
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
      return success(stats());
    } catch (error) {
      console.error('[AnalyticsRepository] Failed to get stats:', error);
      return failure(error instanceof Error ? error : new Error('Failed to load analytics'));
    }
  }
}
