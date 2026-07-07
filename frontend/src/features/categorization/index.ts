/**
 * SnapSort AI — Smart Categorization Feature
 * Rule + keyword-based classifier engine with category management
 */

import { create } from 'zustand';
import { Category, CategorySlug, Screenshot, Result } from '@core/types';
import { CATEGORIES } from '@core/constants';
import { success, failure } from '@core/utils';
import { apiClient } from '../../core/api';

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
export class CategorizationEngine {
  private categoryKeywords: Record<CategorySlug, string[]>;

  constructor() {
    this.categoryKeywords = Object.entries(CATEGORIES).reduce(
      (acc, [slug, config]) => {
        acc[slug as CategorySlug] = [...config.keywords];
        return acc;
      },
      {} as Record<CategorySlug, string[]>,
    );
  }

  /**
   * Categorize text into the best-matching category
   */
  categorize(text: string): { category: CategorySlug; confidence: number } {
    if (!text || text.trim().length === 0) {
      return { category: 'uncategorized', confidence: 0 };
    }

    const normalizedText = text.toLowerCase();
    const scores: Record<CategorySlug, number> = {} as Record<CategorySlug, number>;

    // Score each category based on keyword matches
    for (const [slug, keywords] of Object.entries(this.categoryKeywords)) {
      let score = 0;

      for (const keyword of keywords) {
        const regex = new RegExp(`\\b${this.escapeRegex(keyword)}\\b`, 'gi');
        const matches = normalizedText.match(regex);
        if (matches) {
          // Weight by keyword specificity (longer keywords are more specific)
          score += matches.length * (keyword.length / 5);
        }
      }

      scores[slug as CategorySlug] = score;
    }

    // Apply rule-based heuristics
    this.applyRules(normalizedText, scores);

    // Find the best category
    let bestCategory: CategorySlug = 'uncategorized';
    let bestScore = 0;

    for (const [slug, score] of Object.entries(scores)) {
      if (score > bestScore && slug !== 'uncategorized') {
        bestScore = score;
        bestCategory = slug as CategorySlug;
      }
    }

    // Normalize confidence to 0-1 range
    const maxPossibleScore = 20; // arbitrary cap
    const confidence = Math.min(bestScore / maxPossibleScore, 1);

    // If confidence is too low, mark as uncategorized
    if (confidence < 0.1) {
      return { category: 'uncategorized', confidence: 0 };
    }

    return { category: bestCategory, confidence };
  }

  /**
   * Apply rule-based heuristics for better accuracy
   */
  private applyRules(text: string, scores: Record<CategorySlug, number>): void {
    // OTP detection: look for digit patterns like "123456"
    if (/\b\d{4,8}\b/.test(text) && /otp|verification|code|verify/i.test(text)) {
      scores.otp += 10;
    }

    // Receipt detection: look for currency patterns
    if (/[$₹€£]\s*\d+[.,]\d{2}/.test(text) || /total|subtotal|tax|payment/i.test(text)) {
      scores.receipts += 8;
    }

    // Code detection: look for programming patterns
    if (
      /(?:function|const|let|var|import|export|class|def|return)\s/i.test(text) ||
      /[{}[\]();]/.test(text) && /=>|==|!=|console|print/.test(text)
    ) {
      scores.code_snippets += 10;
    }

    // Ticket detection: look for PNR, booking, dates
    if (/PNR|booking\s*id|confirmation|seat\s*no/i.test(text)) {
      scores.tickets += 8;
    }

    // Document detection: look for formal document patterns
    if (/certificate|license|passport|identity|aadhaar|pan\s*card/i.test(text)) {
      scores.documents += 8;
    }
  }

  /**
   * Escape special regex characters
   */
  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}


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
      const catRes = await apiClient.get<{ success: boolean; data: Category[] }>('/categories');
      const categoryData = (catRes.data || []).find(c => c.slug === category);

      if (categoryData) {
        await apiClient.put(`/screenshots/${screenshot.id}`, { categoryId: categoryData.id });
      }

      return success(category);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Categorization failed'));
    }
  }

  async getAllCategories(): Promise<Result<Category[]>> {
    try {
      const catRes = await apiClient.get<{ success: boolean; data: Category[] }>('/categories');
      return success(catRes.data || []);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get categories'));
    }
  }

  async getCategoryById(id: string): Promise<Result<Category | null>> {
    try {
      const catRes = await apiClient.get<{ success: boolean; data: Category }>(`/categories/${id}`);
      return success(catRes.data || null);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get category'));
    }
  }

  async getCategoryCounts(): Promise<Result<Record<string, number>>> {
    try {
      // In a real API, there might be a direct endpoint for counts, but for now we rely on analytics
      const statsRes = await apiClient.get<{ success: boolean; data: { categoryDistribution?: Record<string, number> } }>('/analytics/stats');
      return success(statsRes.data?.categoryDistribution || {});
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get counts'));
    }
  }

  async updateScreenshotCategory(
    screenshotId: string,
    categoryId: string,
  ): Promise<Result<void>> {
    try {
      await apiClient.put(`/screenshots/${screenshotId}`, { categoryId });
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
      const catRes = await apiClient.get<{ success: boolean; data: Category[] }>('/categories');
      const allCategories = catRes.data || [];

      for (const { id, ocrText } of screenshots) {
        const { category } = this.engine.categorize(ocrText);
        const categoryData = allCategories.find(c => c.slug === category);

        if (categoryData && category !== 'uncategorized') {
          await apiClient.put(`/screenshots/${id}`, { categoryId: categoryData.id });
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

