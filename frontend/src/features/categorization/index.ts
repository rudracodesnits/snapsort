/**
 * SnapSort AI — Smart Categorization Feature
 * Rule + keyword-based classifier engine with category management
 */

import { create } from 'zustand';
import { Category, CategorySlug, Screenshot, Result } from '@core/types';
import { CategorizationEngine } from './engine';
export { CategorizationEngine };
import { success, failure } from '@core/utils';
import { categories, stats, assign } from '@core/database/library';

// ─── Domain ─────────────────────────────────────────────────────────

export interface ICategorizationRepository {
  categorizeScreenshot(screenshot: Screenshot, ocrText: string): Promise<Result<CategorySlug>>;
  getAllCategories(): Promise<Result<Category[]>>;
  getCategoryById(id: string): Promise<Result<Category | null>>;
  getCategoryCounts(): Promise<Result<Record<string, number>>>;
  updateScreenshotCategory(screenshotId: string, categoryId: string): Promise<Result<void>>;
  batchCategorize(screenshots: Array<{ id: string; ocrText: string }>): Promise<Result<number>>;
}

// ─── Categorization Engine ──────────────────────────────────────────

/**
 * Rule-based + keyword classification engine
 * Analyzes OCR text to determine the most likely category
 */
// ─── Categorization Repository ──────────────────────────────────────

export class CategorizationRepositoryImpl implements ICategorizationRepository {
  private engine: CategorizationEngine;

  constructor() {
    this.engine = new CategorizationEngine();
  }

  async categorizeScreenshot(
    screenshot: Screenshot,
    ocrText: string,
  ): Promise<Result<CategorySlug>> {
    try {
      const { category } = this.engine.categorize(ocrText);
      const catRes = { data: categories() };
      const categoryData = (catRes.data || []).find((c) => c.slug === category);

      if (categoryData) {
        assign(screenshot.id, categoryData.id);
      }

      return success(category);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Categorization failed'));
    }
  }

  async getAllCategories(): Promise<Result<Category[]>> {
    try {
      const catRes = { data: categories() };
      return success(catRes.data || []);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get categories'));
    }
  }

  async getCategoryById(id: string): Promise<Result<Category | null>> {
    try {
      const catRes = { data: categories() };
      return success(catRes.data.find((c) => c.id === id) || null);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get category'));
    }
  }

  async getCategoryCounts(): Promise<Result<Record<string, number>>> {
    try {
      return success(stats().categoryDistribution);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get counts'));
    }
  }

  async updateScreenshotCategory(screenshotId: string, categoryId: string): Promise<Result<void>> {
    try {
      assign(screenshotId, categoryId, true);
      return success(undefined);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to update category'));
    }
  }

  async batchCategorize(
    screenshots: Array<{ id: string; ocrText: string }>,
  ): Promise<Result<number>> {
    try {
      let categorized = 0;
      const catRes = { data: categories() };
      const allCategories = catRes.data || [];

      for (const { id, ocrText } of screenshots) {
        const { category } = this.engine.categorize(ocrText);
        const categoryData = allCategories.find((c) => c.slug === category);

        if (categoryData && category !== 'uncategorized') {
          assign(id, categoryData.id);
          categorized++;
        }
      }

      return success(categorized);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Batch categorization failed'));
    }
  }
}

// ─── Categorization Store ───────────────────────────────────────────

interface CategorizationState {
  categories: Category[];
  isLoading: boolean;
  selectedCategory: Category | null;

  loadCategories: () => Promise<void>;
  selectCategory: (category: Category | null) => void;
}

const categorizationRepo = new CategorizationRepositoryImpl();

export const useCategorizationStore = create<CategorizationState>((set) => ({
  categories: [],
  isLoading: false,
  selectedCategory: null,

  loadCategories: async () => {
    set({ isLoading: true });
    const result = await categorizationRepo.getAllCategories();
    if (result.success) {
      set({ categories: result.data });
    }
    set({ isLoading: false });
  },

  selectCategory: (category) => set({ selectedCategory: category }),
}));

// Export Presentation Components
export { CategoryScreen } from './presentation/CategoryScreen';
export { CategoryDetailScreen } from './presentation/CategoryDetailScreen';
