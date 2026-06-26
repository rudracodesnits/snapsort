import { create } from 'zustand';
import { AnalyticsRepositoryImpl, AnalyticsStats } from '../data/AnalyticsRepositoryImpl';

interface AnalyticsState {
  stats: AnalyticsStats | null;
  isLoading: boolean;
  error: string | null;

  loadStats: () => Promise<void>;
}

const repository = new AnalyticsRepositoryImpl();

export const useAnalyticsStore = create<AnalyticsState>((set) => ({
  stats: null,
  isLoading: true,
  error: null,

  loadStats: async () => {
    set({ isLoading: true, error: null });
    const result = await repository.getStats();
    
    if (result.success) {
      set({ stats: result.data, isLoading: false, error: null });
    } else {
      set({ isLoading: false, error: result.error.message });
    }
  },
}));
