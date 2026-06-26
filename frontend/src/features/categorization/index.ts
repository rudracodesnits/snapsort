/**
 * SnapSort AI — Smart Categorization Feature
 * Rule + keyword-based classifier engine with category management
 */

import { create } from 'zustand';
import { getDatabase } from '@core/database';
import { Category, CategorySlug, Screenshot, Result } from '@core/types';
import { CATEGORIES } from '@core/constants';
import { success, failure } from '@core/utils';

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

// ─── Category DAO ───────────────────────────────────────────────────

export class CategoryDAO {
  async getAll(): Promise<Category[]> {
    const db = getDatabase();
    const result = db.execute(`
      SELECT c.*, COUNT(s.id) as screenshot_count
      FROM categories c
      LEFT JOIN screenshots s ON c.id = s.category_id
      GROUP BY c.id
      ORDER BY c.name ASC
    `);

    const categories: Category[] = [];
    if (result.rows) {
      for (let i = 0; i < result.rows.length; i++) {
        const row = result.rows.item(i);
        categories.push({
          id: row.id,
          name: row.name,
          slug: row.slug,
          icon: row.icon,
          color: row.color,
          isSystem: Boolean(row.is_system),
          screenshotCount: row.screenshot_count ?? 0,
          createdAt: row.created_at,
        });
      }
    }
    return categories;
  }

  async getById(id: string): Promise<Category | null> {
    const db = getDatabase();
    const result = db.execute(
      `SELECT c.*, COUNT(s.id) as screenshot_count
       FROM categories c
       LEFT JOIN screenshots s ON c.id = s.category_id
       WHERE c.id = ?
       GROUP BY c.id`,
      [id],
    );

    if (result.rows && result.rows.length > 0) {
      const row = result.rows.item(0);
      return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        icon: row.icon,
        color: row.color,
        isSystem: Boolean(row.is_system),
        screenshotCount: row.screenshot_count ?? 0,
        createdAt: row.created_at,
      };
    }
    return null;
  }

  async getBySlug(slug: string): Promise<Category | null> {
    const db = getDatabase();
    const result = db.execute(
      'SELECT * FROM categories WHERE slug = ?',
      [slug],
    );

    if (result.rows && result.rows.length > 0) {
      const row = result.rows.item(0);
      return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        icon: row.icon,
        color: row.color,
        isSystem: Boolean(row.is_system),
        screenshotCount: 0,
        createdAt: row.created_at,
      };
    }
    return null;
  }

  async getCounts(): Promise<Record<string, number>> {
    const db = getDatabase();
    const result = db.execute(`
      SELECT category_id, COUNT(*) as count
      FROM screenshots
      WHERE category_id IS NOT NULL
      GROUP BY category_id
    `);

    const counts: Record<string, number> = {};
    if (result.rows) {
      for (let i = 0; i < result.rows.length; i++) {
        const row = result.rows.item(i);
        counts[row.category_id] = row.count;
      }
    }
    return counts;
  }
}

// ─── Categorization Repository ──────────────────────────────────────

export class CategorizationRepositoryImpl implements ICategorizationRepository {
  private engine: CategorizationEngine;
  private categoryDAO: CategoryDAO;

  constructor() {
    this.engine = new CategorizationEngine();
    this.categoryDAO = new CategoryDAO();
  }

  async categorizeScreenshot(
    screenshot: Screenshot,
    ocrText: string,
  ): Promise<Result<CategorySlug>> {
    try {
      const { category } = this.engine.categorize(ocrText);
      const categoryData = await this.categoryDAO.getBySlug(category);

      if (categoryData) {
        const db = getDatabase();
        db.execute(
          'UPDATE screenshots SET category_id = ? WHERE id = ?',
          [categoryData.id, screenshot.id],
        );
      }

      return success(category);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Categorization failed'));
    }
  }

  async getAllCategories(): Promise<Result<Category[]>> {
    try {
      const categories = await this.categoryDAO.getAll();
      return success(categories);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get categories'));
    }
  }

  async getCategoryById(id: string): Promise<Result<Category | null>> {
    try {
      const category = await this.categoryDAO.getById(id);
      return success(category);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get category'));
    }
  }

  async getCategoryCounts(): Promise<Result<Record<string, number>>> {
    try {
      const counts = await this.categoryDAO.getCounts();
      return success(counts);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Failed to get counts'));
    }
  }

  async updateScreenshotCategory(
    screenshotId: string,
    categoryId: string,
  ): Promise<Result<void>> {
    try {
      const db = getDatabase();
      db.execute(
        'UPDATE screenshots SET category_id = ? WHERE id = ?',
        [categoryId, screenshotId],
      );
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
      const db = getDatabase();

      for (const { id, ocrText } of screenshots) {
        const { category } = this.engine.categorize(ocrText);
        const categoryData = await this.categoryDAO.getBySlug(category);

        if (categoryData && category !== 'uncategorized') {
          db.execute(
            'UPDATE screenshots SET category_id = ? WHERE id = ?',
            [categoryData.id, id],
          );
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

