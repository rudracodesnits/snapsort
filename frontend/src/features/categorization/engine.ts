import { CategorySlug } from '@core/types';
import { CATEGORIES } from '@core/constants';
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
    if (/\b(?:gate|exam|syllabus|question paper|lecture)\b/.test(text)) scores.study_material += 6;
    if (/\b(?:whatsapp|telegram|instagram|messenger)\b/.test(text)) scores.social_media += 5;
    if (/\b(?:amazon|flipkart|myntra)\b/.test(text) && /order|cart|delivery/.test(text))
      scores.shopping += 9;
    if (/\b(?:upi|utr|paid|debited|credited)\b/.test(text) && /₹|inr|rs\.?|transaction/.test(text))
      scores.receipts += 9;
    if (
      /[$₹€£]\s*\d+[.,]\d{2}/.test(text) ||
      (/\b(total|subtotal|tax|payment)\b/i.test(text) && !/payment method|tax syllabus/.test(text))
    ) {
      scores.receipts += 8;
    }

    // Code detection: look for programming patterns
    if (
      /\b(?:function|const|let|var|import|export|class|def|return)\s+\w+\s*(?:[=({:]|from\b)/i.test(
        text,
      ) ||
      (/[{}[\]();]/.test(text) && /=>|==|!=|console|print/.test(text))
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
