/**
 * SnapSort AI — AI Search Feature Module
 * FTS5-based full-text search with smart suggestions and category filtering
 */

import { create } from 'zustand';
import { localSearch } from './local';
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
        if (lowerQuery.split(/\s+/).includes(keyword.toLowerCase())) {
          intentKeywords.push(keyword);
          if (!categoryFilter) {
            categoryFilter = slug as CategorySlug;
          }
        }
      }
    }

    // Clean up the text query — remove common search prefixes
    textQuery = textQuery
      .replace(
        /^(find|show|search|get|look for|display|list)\s+(all\s+)?(screenshots?\s+)?(containing|with|from|of|about)?\s*/i,
        '',
      )
      .trim();

    return { textQuery, categoryFilter, intentKeywords };
  }

  async search(query: SearchQuery): Promise<SearchResult[]> {
    const parsed = this.parseQuery(query.text);
    return localSearch(query, parsed.textQuery, parsed.categoryFilter);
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
  performSearch: (more?: boolean) => Promise<void>;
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

  setQuery: (query: string) => set({ query, results: [], hasSearched: false }),

  performSearch: async (more = false) => {
    if (more && get().isSearching) return;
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
      offset: more ? get().results.length : 0,
    };

    const result = await searchRepository.search(searchQuery);

    if (result.success) {
      if (query === get().query)
        set({ results: more ? [...get().results, ...result.data] : result.data });
      if (!more && !/[0-9@]|otp|password|pin\b/i.test(query)) searchRepository.addToHistory(query);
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
