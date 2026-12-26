/**
 * SnapSort AI — AI Search Feature Module
 * FTS5-based full-text search with smart suggestions and category filtering
 */

import { create } from 'zustand';
import { apiClient } from '@core/api';
import { SearchResult, SearchQuery, Result, CategorySlug } from '@core/types';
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
   * Execute a search against the backend search endpoint with parsed intent filters
   */
  async search(query: SearchQuery): Promise<SearchResult[]> {
    try {
      const parsed = this.parseQuery(query.text);
      const effectiveQuery = parsed.textQuery || query.text.trim();
      const effectiveCategory = query.categoryFilter ?? parsed.categoryFilter ?? undefined;

      const response = await apiClient.get<{ success: boolean; data: SearchResult[] }>('/search', {
        q: effectiveQuery,
        category: effectiveCategory,
        isFavorite: query.isFavorite ?? undefined,
        limit: query.limit,
      });
      const results = response.data || [];

      return results.map((r) => ({
        ...r,
        matchedCategory: r.matchedCategory ?? effectiveCategory ?? null,
        highlightRanges: this.getHighlightRanges(r.screenshot.ocrText || '', effectiveQuery),
      }));
    } catch (error) {
      console.error('[SearchEngine] Search failed:', error);
      return [];
    }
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
