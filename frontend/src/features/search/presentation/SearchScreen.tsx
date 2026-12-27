/**
 * SnapSort AI — Search Screen
 * Redesigned search with improved suggestion chips, history, and result cards
 */

import { Text } from 'react-native';
import React, { useCallback, useEffect, useMemo } from 'react';
import { View, StyleSheet, Pressable, FlatList, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { useDebouncedCallback } from '@core/hooks';
import { SearchResult } from '@core/types';
import { getCategoryColor } from '@core/utils';
import {
  SearchBar,
  SurfaceCard,
  ScreenshotThumbnail,
  EmptyState,
  SearchResultSkeleton,
  TitleSmall,
  BodyMedium,
  BodySmall,
  LabelMedium,
  LabelSmall,
  Overline,
} from '@shared/components';
import { RootStackParamList } from '../../../app/navigation/types';
import { useSearchStore } from '../index';

const SUGGESTIONS = [
  'React code snippets',
  'Show all receipts',
  'OTP screenshots',
  'Amazon shopping',
  'Study material',
  'Booking tickets',
];

export const SearchScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const {
    query,
    results,
    suggestions,
    recentSearches,
    isSearching,
    hasSearched,
    setQuery,
    performSearch,
    loadSuggestions,
    loadRecentSearches,
    clearSearch,
    removeFromHistory,
  } = useSearchStore();

  useEffect(() => {
    loadRecentSearches();
  }, [loadRecentSearches]);

  const debouncedSuggestions = useDebouncedCallback((q: string) => {
    if (q.length >= 2) {
      loadSuggestions(q);
      if (useSearchStore.getState().query === q && !useSearchStore.getState().hasSearched)
        void performSearch();
    }
  }, 300);

  const handleQueryChange = useCallback(
    (text: string) => {
      setQuery(text);
      debouncedSuggestions(text);
    },
    [setQuery, debouncedSuggestions],
  );

  const handleSubmit = useCallback(
    (text: string) => {
      setQuery(text);
      performSearch();
    },
    [setQuery, performSearch],
  );

  const handleSuggestionPress = useCallback(
    (suggestion: string) => {
      setQuery(suggestion);
      performSearch();
    },
    [setQuery, performSearch],
  );

  const renderSearchResult = useCallback(
    ({ item, index }: { item: SearchResult; index: number }) => (
      <Animated.View
        entering={FadeInDown.delay(Math.min(index, 5) * 45).duration(280)}
        style={{ marginBottom: 10 }}
      >
        <SurfaceCard
          onPress={() => navigation.navigate('ScreenshotDetail', { screenshot: item.screenshot })}
          elevation={1}
          padding={12}
          style={styles.resultCard}
        >
          <View style={styles.resultRow}>
            <ScreenshotThumbnail
              uri={item.screenshot.uri}
              width={72}
              height={72}
              showCategory={!!item.screenshot.categoryId}
              categoryColor={getCategoryColor(item.screenshot.categoryId)}
              style={{ borderRadius: 10 }}
            />
            <View style={styles.resultContent}>
              <TitleSmall numberOfLines={1}>{item.screenshot.filename}</TitleSmall>
              {item.matchedText && (
                <BodySmall color={theme.colors.onSurfaceVariant} numberOfLines={2}>
                  {item.highlightRanges.length ? (
                    <>
                      {item.matchedText.slice(0, item.highlightRanges[0].start)}
                      <Text style={{ fontWeight: 'bold', color: theme.colors.primary }}>
                        {item.matchedText.slice(
                          item.highlightRanges[0].start,
                          item.highlightRanges[0].end,
                        )}
                      </Text>
                      {item.matchedText.slice(item.highlightRanges[0].end)}
                    </>
                  ) : (
                    item.matchedText
                  )}
                </BodySmall>
              )}
              <View style={styles.resultMeta}>
                <View style={[styles.matchBadge, { backgroundColor: theme.colors.primaryMuted }]}>
                  <LabelSmall color={theme.colors.primary} style={{ fontWeight: '600' }}>
                    {Math.round(item.relevanceScore * 100)}% match
                  </LabelSmall>
                </View>
                {item.matchedCategory && (
                  <LabelSmall color={theme.colors.onSurfaceVariant}>
                    {item.matchedCategory}
                  </LabelSmall>
                )}
              </View>
            </View>
          </View>
        </SurfaceCard>
      </Animated.View>
    ),
    [theme, navigation],
  );

  const renderHeader = useMemo(() => {
    if (isSearching) {
      return <SearchResultSkeleton count={5} />;
    }

    if (hasSearched && results.length === 0) {
      return (
        <EmptyState
          variant="no-results"
          title="No Results Found"
          description={`Nothing matched "${query}". Try a different search.`}
        />
      );
    }

    if (!hasSearched) {
      return (
        <View style={styles.preSearch}>
          {/* Recent searches */}
          {recentSearches.length > 0 && (
            <Animated.View entering={FadeIn.delay(50).duration(300)} style={styles.recentSection}>
              <View style={styles.sectionRow}>
                <Overline color={theme.colors.onSurfaceVariant}>Recent</Overline>
                <Pressable onPress={() => useSearchStore.getState().clearSearch()}>
                  <LabelMedium color={theme.colors.primary}>Clear</LabelMedium>
                </Pressable>
              </View>

              {recentSearches.slice(0, 5).map((recent: string, i: number) => (
                <Pressable
                  key={`recent-${i}`}
                  onPress={() => handleSubmit(recent)}
                  style={styles.historyItem}
                  accessibilityRole="button"
                >
                  <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M12 8V12L15 15M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                      stroke={theme.colors.onSurfaceVariant}
                      strokeWidth={1.5}
                      strokeLinecap="round"
                    />
                  </Svg>
                  <BodyMedium color={theme.colors.onSurface} style={{ flex: 1 }}>
                    {recent}
                  </BodyMedium>
                  <Pressable
                    onPress={() => removeFromHistory(recent)}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${recent} from history`}
                  >
                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M18 6L6 18M6 6L18 18"
                        stroke={theme.colors.onSurfaceVariant}
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                    </Svg>
                  </Pressable>
                </Pressable>
              ))}
            </Animated.View>
          )}

          {/* Suggestion chips */}
          <Animated.View
            entering={FadeIn.delay(100).duration(300)}
            style={styles.suggestionsSection}
          >
            <Overline color={theme.colors.onSurfaceVariant} style={{ marginBottom: 10 }}>
              Try searching for
            </Overline>
            <View style={styles.chipRow}>
              {SUGGESTIONS.map((suggestion: string, i: number) => (
                <Pressable
                  key={`suggestion-${i}`}
                  onPress={() => handleSubmit(suggestion)}
                  accessibilityRole="button"
                  style={[
                    styles.chip,
                    {
                      backgroundColor: theme.colors.surfaceContainer,
                      borderColor: theme.colors.outlineVariant,
                    },
                  ]}
                >
                  <LabelMedium color={theme.colors.onSurface}>{suggestion}</LabelMedium>
                </Pressable>
              ))}
            </View>
          </Animated.View>
        </View>
      );
    }

    return null;
  }, [
    isSearching,
    hasSearched,
    results.length,
    query,
    recentSearches,
    theme,
    handleSubmit,
    removeFromHistory,
  ]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar
        barStyle={theme.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />

      {/* Search input */}
      <View style={[styles.searchHeader, { paddingTop: insets.top + 14 }]}>
        <SearchBar
          value={query}
          onChangeText={handleQueryChange}
          onSubmit={handleSubmit}
          onClear={clearSearch}
          placeholder="Search screenshots by content..."
          testID="search-input"
        />
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', paddingBottom: 12 }}>
        {['Favorites', 'Large', 'Duplicates', 'Last week'].map((term) => (
          <Pressable
            key={term}
            onPress={() => handleSubmit(term)}
            style={{ backgroundColor: theme.colors.surfaceVariant, borderRadius: 16, padding: 8 }}
          >
            <LabelSmall>{term}</LabelSmall>
          </Pressable>
        ))}
      </View>
      {/* Inline autocomplete suggestions */}
      {suggestions.length > 0 && query.length >= 2 && !hasSearched && (
        <View
          style={[
            styles.autocompleteContainer,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
        >
          {suggestions.map((s: string, i: number) => (
            <Pressable
              key={`inline-${i}`}
              onPress={() => handleSuggestionPress(s)}
              style={[
                styles.autocompleteItem,
                i < suggestions.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.colors.divider,
                },
              ]}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M21 21L16.65 16.65M19 11C19 15.4183 15.4183 19 11 19C6.58172 19 3 15.4183 3 11C3 6.58172 6.58172 3 11 3C15.4183 3 19 6.58172 19 11Z"
                  stroke={theme.colors.onSurfaceVariant}
                  strokeWidth={1.5}
                  strokeLinecap="round"
                />
              </Svg>
              <BodyMedium color={theme.colors.onSurface} numberOfLines={1} style={{ flex: 1 }}>
                {s}
              </BodyMedium>
            </Pressable>
          ))}
        </View>
      )}

      <FlatList
        data={hasSearched ? results : []}
        onEndReached={() => {
          if (results.length && results.length % 20 === 0) void performSearch(true);
        }}
        renderItem={renderSearchResult}
        keyExtractor={(item) => item.screenshot.id}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 80,
        }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchHeader: {
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  preSearch: {
    paddingTop: 8,
    gap: 24,
  },
  recentSection: {
    gap: 4,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  suggestionsSection: {},
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  autocompleteContainer: {
    marginHorizontal: 20,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 4,
  },
  autocompleteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  resultCard: {},
  resultRow: {
    flexDirection: 'row',
    gap: 12,
  },
  resultContent: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  resultMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  matchBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
});
