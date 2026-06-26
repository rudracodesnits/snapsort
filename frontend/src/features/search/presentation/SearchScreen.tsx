/**
 * SnapSort AI — Search Screen
 * Animated search with suggestions, history, and results
 */

import React, { useCallback, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  FlatList,
  StatusBar,
} from 'react-native';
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
  ScreenshotThumbnail,
  EmptyState,
  SearchResultSkeleton,
  TitleSmall,
  BodyMedium,
  BodySmall,
  LabelMedium,
  GlassCard,
} from '@shared/components';
import { RootStackParamList } from '../../../app/navigation/types';
import { useSearchStore } from '../index';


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
        entering={FadeInDown.delay(index * 50).duration(300)}
        style={{ marginBottom: 12 }}
      >
        <Pressable
          onPress={() => navigation.navigate('ScreenshotDetail', { screenshot: item.screenshot })}
        >
          <GlassCard style={styles.resultCard} padding={12} borderRadius={16}>
            <View style={styles.resultItem}>
              <ScreenshotThumbnail
                uri={item.screenshot.uri}
                width={80}
                height={80}
                style={styles.resultThumbnail}
                showCategory={!!item.screenshot.categoryId}
                categoryColor={getCategoryColor(item.screenshot.categoryId)}
              />
              <View style={styles.resultContent}>
                <TitleSmall style={{ color: theme.colors.onSurface }} numberOfLines={1}>
                  {item.screenshot.filename}
                </TitleSmall>
                {item.matchedText && (
                  <BodySmall
                    color={theme.colors.onSurfaceVariant}
                    numberOfLines={2}
                  >
                    {item.matchedText}
                  </BodySmall>
                )}
                <View style={styles.resultMeta}>
                  <LabelMedium color={theme.colors.primary}>
                    {Math.round(item.relevanceScore * 100)}% match
                  </LabelMedium>
                  {item.matchedCategory && (
                    <LabelMedium color={theme.colors.onSurfaceVariant}>
                      • {item.matchedCategory}
                    </LabelMedium>
                  )}
                </View>
              </View>
            </View>
          </GlassCard>
        </Pressable>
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
          description={`No screenshots match "${query}". Try different keywords.`}
        />
      );
    }

    if (!hasSearched) {
      return (
        <View style={styles.preSearch}>
          {/* Recent searches */}
          {recentSearches.length > 0 && (
            <Animated.View entering={FadeIn.delay(100)}>
              <View style={styles.sectionHeader}>
                <TitleSmall>Recent Searches</TitleSmall>
                <Pressable onPress={() => useSearchStore.getState().clearSearch()}>
                  <LabelMedium color={theme.colors.primary}>Clear</LabelMedium>
                </Pressable>
              </View>
              {recentSearches.slice(0, 5).map((recent: string, i: number) => (
                <Pressable
                  key={`recent-${i}`}
                  onPress={() => handleSubmit(recent)}
                  style={styles.historyItem}
                >
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M12 8V12L15 15M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                      stroke={theme.colors.onSurfaceVariant}
                      strokeWidth={1.5}
                      strokeLinecap="round"
                    />
                  </Svg>
                  <BodyMedium
                    color={theme.colors.onSurface}
                    style={styles.historyText}
                  >
                    {recent}
                  </BodyMedium>
                  <Pressable
                    onPress={() => removeFromHistory(recent)}
                    hitSlop={8}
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
          <View style={styles.suggestionsSection}>
            <TitleSmall style={styles.sectionTitle}>Try searching for</TitleSmall>
            <View style={styles.suggestionChips}>
              {[
                'Find React code snippets',
                'Show all receipts',
                'OTP screenshots',
                'Amazon shopping',
                'Study material',
                'Booking tickets',
              ].map((suggestion: string, i: number) => (
                <Pressable
                  key={`suggestion-${i}`}
                  onPress={() => handleSubmit(suggestion)}
                  style={[
                    styles.suggestionChip,
                    { backgroundColor: theme.colors.surfaceContainer },
                  ]}
                >
                  <LabelMedium color={theme.colors.onSurface}>
                    {suggestion}
                  </LabelMedium>
                </Pressable>
              ))}
            </View>
          </View>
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

      <View style={[styles.searchContainer, { paddingTop: insets.top + 12 }]}>
        <SearchBar
          value={query}
          onChangeText={handleQueryChange}
          onSubmit={handleSubmit}
          onClear={clearSearch}
          placeholder='Search "receipts from Amazon"'
          testID="search-input"
        />
      </View>

      {/* Inline suggestions */}
      {suggestions.length > 0 && query.length >= 2 && !hasSearched && (
        <View style={[styles.inlineSuggestions, { backgroundColor: theme.colors.surfaceElevated }]}>
          {suggestions.map((s: string, i: number) => (
            <Pressable
              key={`inline-${i}`}
              onPress={() => handleSuggestionPress(s)}
              style={styles.inlineSuggestionItem}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M21 21L16.65 16.65M19 11C19 15.4183 15.4183 19 11 19C6.58172 19 3 15.4183 3 11C3 6.58172 6.58172 3 11 3C15.4183 3 19 6.58172 19 11Z"
                  stroke={theme.colors.onSurfaceVariant}
                  strokeWidth={1.5}
                  strokeLinecap="round"
                />
              </Svg>
              <BodyMedium color={theme.colors.onSurface} numberOfLines={1}>
                {s}
              </BodyMedium>
            </Pressable>
          ))}
        </View>
      )}

      <FlatList
        data={hasSearched ? results : []}
        renderItem={renderSearchResult}
        keyExtractor={(item) => item.screenshot.id}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 80,
        }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  preSearch: {
    paddingTop: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  historyText: {
    flex: 1,
  },
  suggestionsSection: {
    marginTop: 24,
  },
  suggestionChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  inlineSuggestions: {
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  inlineSuggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  resultItem: {
    flexDirection: 'row',
    gap: 12,
  },
  resultCard: {
    width: '100%',
  },
  resultThumbnail: {
    borderRadius: 12,
  },
  resultContent: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  resultMeta: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
});
