/**
 * SnapSort AI — AI Search Feature Module
 * FTS5-based full-text search with smart suggestions and category filtering
 */

import { create } from 'zustand';
import { getDatabase } from '@core/database';
import { Screenshot, SearchResult, SearchQuery, Result, CategorySlug } from '@core/types';
import { SEARCH, CATEGORIES } from '@core/constants';
import { success, failure } from '@core/utils';
import { SearchHistoryStorage } from '@core/storage';

// ─── Domain ─────────────────────────────────────────────────────────

export interface ISearchRepository {
  search(query: SearchQuery): Promise<Result<SearchResult[]>>;
  getSuggestions(partialQuery: string): Promise<Result<string[]>>;
  getRecentSearches(): string[];
  addToHistory(query: string): void;
  clearHistory(): void;
}

// ─── Search Engine ──────────────────────────────────────────────────

/**
 * SQLite FTS5-based search engine with smart query parsing
 */
export class SearchEngine {
  /**
   * Parse a natural language query into structured search parameters
   */
  parseQuery(rawQuery: string): {
    textQuery: string;
    categoryFilter: CategorySlug | null;
    intentKeywords: string[];
  } {
    let textQuery = rawQuery.trim();
    let categoryFilter: CategorySlug | null = null;
    const intentKeywords: string[] = [];

    // Detect category intent from query
    const lowerQuery = textQuery.toLowerCase();

    for (const [slug, config] of Object.entries(CATEGORIES)) {
      if (slug === 'uncategorized') continue;

      // Check if query mentions the category name
      if (lowerQuery.includes(config.name.toLowerCase())) {
        categoryFilter = slug as CategorySlug;
        break;
      }

      // Check if query matches category keywords
      for (const keyword of config.keywords) {
        if (lowerQuery.includes(keyword.toLowerCase())) {
          intentKeywords.push(keyword);
          if (!categoryFilter) {
            categoryFilter = slug as CategorySlug;
          }
        }
      }
    }

    // Clean up the text query — remove common search prefixes
    textQuery = textQuery
      .replace(/^(find|show|search|get|look for|display|list)\s+(all\s+)?(screenshots?\s+)?(containing|with|from|of|about)?\s*/i, '')
      .trim();

    return { textQuery, categoryFilter, intentKeywords };
  }

  /**
   * Execute a search against the FTS5 index and category data
   */
  async search(query: SearchQuery): Promise<SearchResult[]> {
    const db = getDatabase();
    const results: SearchResult[] = [];

    const { textQuery, categoryFilter: parsedCategory } = this.parseQuery(query.text);
    const effectiveCategory = query.categoryFilter ?? parsedCategory;

    if (textQuery.length < SEARCH.MIN_QUERY_LENGTH && !effectiveCategory) {
      return [];
    }

    // Full-text search on OCR text
    if (textQuery.length >= SEARCH.MIN_QUERY_LENGTH) {
      // Use FTS5 match with prefix search
      const ftsQuery = textQuery
        .split(/\s+/)
        .map((word) => `${word}*`)
        .join(' ');

      const ftsResult = db.execute(
        `SELECT screenshot_id, extracted_text, rank
         FROM ocr_fts
         WHERE ocr_fts MATCH ?
         ORDER BY rank
         LIMIT ?`,
        [ftsQuery, query.limit],
      );

      const ftsScreenshotIds = new Set<string>();
      const ftsData: Record<string, { text: string; rank: number }> = {};

      if (ftsResult.rows) {
        for (let i = 0; i < ftsResult.rows.length; i++) {
          const row = ftsResult.rows.item(i);
          ftsScreenshotIds.add(row.screenshot_id);
          ftsData[row.screenshot_id] = {
            text: row.extracted_text,
            rank: Math.abs(row.rank),
          };
        }
      }

      if (ftsScreenshotIds.size > 0) {
        const ids = Array.from(ftsScreenshotIds);
        const placeholders = ids.map(() => '?').join(',');
        let sql = `SELECT s.*, o.extracted_text as ocr_text
                    FROM screenshots s
                    LEFT JOIN ocr_results o ON s.id = o.screenshot_id
                    WHERE s.id IN (${placeholders})`;

        const queryParams: unknown[] = [...ids];

        // Apply category filter
        if (effectiveCategory) {
          const catDb = db.execute(
            'SELECT id FROM categories WHERE slug = ?',
            [effectiveCategory],
          );
          if (catDb.rows && catDb.rows.length > 0) {
            sql += ' AND s.category_id = ?';
            queryParams.push(catDb.rows.item(0).id);
          }
        }

        // Apply date range
        if (query.dateRange) {
          sql += ' AND s.created_at >= ? AND s.created_at <= ?';
          queryParams.push(query.dateRange.start, query.dateRange.end);
        }

        // Apply favorite filter
        if (query.isFavorite !== null) {
          sql += ' AND s.is_favorite = ?';
          queryParams.push(query.isFavorite ? 1 : 0);
        }

        sql += ` ORDER BY ${query.sortBy === 'relevance' ? '1' : `s.${query.sortBy}`} ${query.sortOrder}`;
        sql += ` LIMIT ? OFFSET ?`;
        queryParams.push(query.limit, query.offset);

        const dataResult = db.execute(sql, queryParams);

        if (dataResult.rows) {
          for (let i = 0; i < dataResult.rows.length; i++) {
            const row = dataResult.rows.item(i);
            const screenshot = this.mapRow(row);
            const fts = ftsData[screenshot.id];

            results.push({
              screenshot,
              relevanceScore: fts ? 1 / (1 + fts.rank) : 0.5,
              matchedText: fts?.text?.substring(0, 200) ?? null,
              matchedCategory: effectiveCategory,
              highlightRanges: this.getHighlightRanges(
                fts?.text ?? '',
                textQuery,
              ),
            });
          }
        }
      }
    } else if (effectiveCategory) {
      // Category-only search
      const catDb = db.execute(
        'SELECT id FROM categories WHERE slug = ?',
        [effectiveCategory],
      );

      if (catDb.rows && catDb.rows.length > 0) {
        const categoryId = catDb.rows.item(0).id;
        const dataResult = db.execute(
          `SELECT s.*, o.extracted_text as ocr_text
           FROM screenshots s
           LEFT JOIN ocr_results o ON s.id = o.screenshot_id
           WHERE s.category_id = ?
           ORDER BY s.created_at DESC
           LIMIT ? OFFSET ?`,
          [categoryId, query.limit, query.offset],
        );

        if (dataResult.rows) {
          for (let i = 0; i < dataResult.rows.length; i++) {
            const row = dataResult.rows.item(i);
            results.push({
              screenshot: this.mapRow(row),
              relevanceScore: 1,
              matchedText: null,
              matchedCategory: effectiveCategory,
              highlightRanges: [],
            });
          }
        }
      }
    }

    // Sort by relevance
    results.sort((a, b) => b.relevanceScore - a.relevanceScore);

    return results;
  }

  /**
   * Generate search suggestions based on partial input
   */
  async getSuggestions(partialQuery: string): Promise<string[]> {
    if (partialQuery.length < 2) return [];

    const suggestions: string[] = [];

    // Category name suggestions
    for (const config of Object.values(CATEGORIES)) {
      if (config.name.toLowerCase().includes(partialQuery.toLowerCase())) {
        suggestions.push(`Show all ${config.name}`);
      }
    }

    // Smart suggestions
    const smartPrefixes = [
      `Find screenshots containing ${partialQuery}`,
      `Show ${partialQuery} screenshots`,
    ];
    suggestions.push(...smartPrefixes);

    return suggestions.slice(0, SEARCH.MAX_SUGGESTIONS);
  }

  private mapRow(row: Record<string, unknown>): Screenshot {
    return {
      id: row.id as string,
      uri: row.uri as string,
      filename: row.filename as string,
      width: row.width as number,
      height: row.height as number,
      sizeBytes: row.size_bytes as number,
      createdAt: row.created_at as number,
      modifiedAt: row.modified_at as number,
      hash: (row.hash as string) ?? null,
      categoryId: (row.category_id as string) ?? null,
      isFavorite: Boolean(row.is_favorite),
      isArchived: Boolean(row.is_archived),
      isDuplicate: Boolean(row.is_duplicate),
      duplicateGroupId: (row.duplicate_group_id as string) ?? null,
      ocrText: (row.ocr_text as string) ?? null,
      thumbnailUri: (row.thumbnail_uri as string) ?? null,
    };
  }

  private getHighlightRanges(
    text: string,
    query: string,
  ): Array<{ start: number; end: number }> {
    const ranges: Array<{ start: number; end: number }> = [];
    const lowerText = text.toLowerCase();
    const lowerQuery = query.toLowerCase();
    const words = lowerQuery.split(/\s+/);

    for (const word of words) {
      let startIndex = 0;
      while (startIndex < lowerText.length) {
        const index = lowerText.indexOf(word, startIndex);
        if (index === -1) break;
        ranges.push({ start: index, end: index + word.length });
        startIndex = index + 1;
      }
    }

    return ranges;
  }
}

// ─── Search Repository ──────────────────────────────────────────────

export class SearchRepositoryImpl implements ISearchRepository {
  private engine: SearchEngine;

  constructor() {
    this.engine = new SearchEngine();
  }

  async search(query: SearchQuery): Promise<Result<SearchResult[]>> {
    try {
      const results = await this.engine.search(query);
      return success(results);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Search failed'));
    }
  }

  async getSuggestions(partialQuery: string): Promise<Result<string[]>> {
    try {
      const suggestions = await this.engine.getSuggestions(partialQuery);
      return success(suggestions);
    } catch (error) {
      return failure(error instanceof Error ? error : new Error('Suggestions failed'));
    }
  }

  getRecentSearches(): string[] {
    return SearchHistoryStorage.get();
  }

  addToHistory(query: string): void {
    SearchHistoryStorage.add(query);
  }

  clearHistory(): void {
    SearchHistoryStorage.clear();
  }
}

// ─── Search Store ───────────────────────────────────────────────────

interface SearchState {
  query: string;
  results: SearchResult[];
  suggestions: string[];
  recentSearches: string[];
  isSearching: boolean;
  hasSearched: boolean;

  setQuery: (query: string) => void;
  performSearch: () => Promise<void>;
  loadSuggestions: (partial: string) => Promise<void>;
  loadRecentSearches: () => void;
  clearSearch: () => void;
  removeFromHistory: (query: string) => void;
}

const searchRepository = new SearchRepositoryImpl();

export const useSearchStore = create<SearchState>((set, get) => ({
  query: '',
  results: [],
  suggestions: [],
  recentSearches: [],
  isSearching: false,
  hasSearched: false,

  setQuery: (query: string) => set({ query }),

  performSearch: async () => {
    const { query } = get();
    if (query.trim().length < SEARCH.MIN_QUERY_LENGTH) return;

    set({ isSearching: true, hasSearched: true });

    const searchQuery: SearchQuery = {
      text: query,
      categoryFilter: null,
      dateRange: null,
      isFavorite: null,
      sortBy: 'relevance',
      sortOrder: 'desc',
      limit: SEARCH.RESULTS_PAGE_SIZE,
      offset: 0,
    };

    const result = await searchRepository.search(searchQuery);

    if (result.success) {
      set({ results: result.data });
      searchRepository.addToHistory(query);
    }

    set({ isSearching: false });
  },

  loadSuggestions: async (partial: string) => {
    const result = await searchRepository.getSuggestions(partial);
    if (result.success) {
      set({ suggestions: result.data });
    }
  },

  loadRecentSearches: () => {
    const recent = searchRepository.getRecentSearches();
    set({ recentSearches: recent });
  },

  clearSearch: () => {
    set({
      query: '',
      results: [],
      suggestions: [],
      hasSearched: false,
    });
  },

  removeFromHistory: (query: string) => {
    SearchHistoryStorage.remove(query);
    set({ recentSearches: searchRepository.getRecentSearches() });
  },
}));
