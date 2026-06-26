/**
 * SnapSort AI — Category Detail Screen
 * Lists screenshots for a specific category with selection mode and actions
 */

import React, { useCallback, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  RefreshControl,
  Pressable,
  StatusBar,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  FadeInDown,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { LAYOUT } from '@core/constants';
import { Category, Screenshot } from '@core/types';
import {
  ScreenshotThumbnail,
  AnimatedHeader,
  EmptyState,
  ScreenshotGridSkeleton,
  TitleSmall,
  BodySmall,
} from '@shared/components';
import { useScannerStore } from '../../scanner/presentation/ScannerStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = LAYOUT.GRID_GAP;
const NUM_COLUMNS = LAYOUT.GRID_COLUMNS;
const ITEM_WIDTH = (SCREEN_WIDTH - GRID_GAP * (NUM_COLUMNS + 1)) / NUM_COLUMNS;
const ITEM_HEIGHT = ITEM_WIDTH * 1.6;

const AnimatedFlashList = Animated.createAnimatedComponent(
  FlashList as unknown as new () => FlashList<Screenshot>,
);

interface CategoryDetailScreenProps {
  category: Category;
  onBackPress: () => void;
  onScreenshotPress?: (screenshot: Screenshot) => void;
}

export const CategoryDetailScreen: React.FC<CategoryDetailScreenProps> = ({
  category,
  onBackPress,
  onScreenshotPress,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);

  const {
    screenshots,
    totalCount,
    isLoading,
    isRefreshing,
    loadMore,
    refreshScreenshots,
    toggleFavorite,
    isSelectionMode,
    selectedIds,
    toggleSelection,
    clearSelection,
    setSelectionMode,
    deleteSelected,
    setFilters,
  } = useScannerStore();

  useEffect(() => {
    // Set category filter and load screenshots
    setFilters({ categoryId: category.id });
    
    return () => {
      // Clear filters when leaving the screen
      setFilters({});
    };
  }, [category.id, setFilters]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const handleScreenshotPress = useCallback(
    (screenshot: Screenshot) => {
      if (isSelectionMode) {
        toggleSelection(screenshot.id);
      } else {
        onScreenshotPress?.(screenshot);
      }
    },
    [isSelectionMode, toggleSelection, onScreenshotPress],
  );

  const handleScreenshotLongPress = useCallback(
    (screenshot: Screenshot) => {
      if (!isSelectionMode) {
        setSelectionMode(true);
        toggleSelection(screenshot.id);
      }
    },
    [isSelectionMode, setSelectionMode, toggleSelection],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: Screenshot; index: number }) => (
      <Animated.View entering={FadeInDown.delay(index * 30).duration(300)}>
        <ScreenshotThumbnail
          uri={item.uri}
          width={ITEM_WIDTH}
          height={ITEM_HEIGHT}
          onPress={() => handleScreenshotPress(item)}
          onLongPress={() => handleScreenshotLongPress(item)}
          selected={selectedIds.has(item.id)}
          selectionMode={isSelectionMode}
          showCategory={false}
          isFavorite={item.isFavorite}
          isDuplicate={item.isDuplicate}
          style={styles.gridItem}
        />
      </Animated.View>
    ),
    [handleScreenshotPress, handleScreenshotLongPress, selectedIds, isSelectionMode],
  );

  const keyExtractor = useCallback((item: Screenshot) => item.id, []);

  const headerLeftAction = useMemo(() => {
    return (
      <Pressable onPress={onBackPress} hitSlop={8} style={styles.backButton}>
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <Path
            d="M15 19L8 12L15 5"
            stroke={theme.colors.onBackground}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Pressable>
    );
  }, [onBackPress, theme.colors.onBackground]);

  const headerRightAction = useMemo(() => {
    if (isSelectionMode) {
      return (
        <Pressable onPress={clearSelection} hitSlop={8}>
          <TitleSmall color={theme.colors.primary}>Cancel</TitleSmall>
        </Pressable>
      );
    }
    return null;
  }, [isSelectionMode, clearSelection, theme.colors.primary]);

  if (isLoading && screenshots.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <StatusBar
          barStyle={theme.isDark ? 'light-content' : 'dark-content'}
          backgroundColor={theme.colors.background}
        />
        <View style={{ paddingTop: insets.top + 80 }}>
          <ScreenshotGridSkeleton count={12} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar
        barStyle={theme.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />

      <AnimatedHeader
        scrollY={scrollY}
        title={category.name}
        subtitle={`${totalCount} screenshots`}
        leftAction={headerLeftAction}
        rightAction={headerRightAction}
      />

      {screenshots.length === 0 ? (
        <EmptyState
          variant="no-results"
          title="No Screenshots"
          description={`No screenshots organized under ${category.name} yet.`}
        />
      ) : (
        <AnimatedFlashList
          data={screenshots}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          numColumns={NUM_COLUMNS}
          estimatedItemSize={ITEM_HEIGHT}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          contentContainerStyle={{
            paddingTop: 140 + insets.top,
            paddingHorizontal: GRID_GAP,
            paddingBottom: insets.bottom + 80,
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={refreshScreenshots}
              tintColor={theme.colors.primary}
              progressViewOffset={140 + insets.top}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Selection toolbar */}
      {isSelectionMode && (
        <Animated.View
          entering={FadeInDown.springify()}
          style={[
            styles.selectionBar,
            {
              backgroundColor: theme.colors.primaryContainer,
              paddingBottom: insets.bottom + 8,
            },
          ]}
        >
          <BodySmall color={theme.colors.onPrimaryContainer}>
            {selectedIds.size} selected
          </BodySmall>
          <View style={styles.selectionActions}>
            <Pressable
              onPress={() => {
                const ids = Array.from(selectedIds);
                ids.forEach((id) => toggleFavorite(id));
                clearSelection();
              }}
              style={styles.selectionAction}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
                  stroke={theme.colors.onPrimaryContainer}
                  strokeWidth={2}
                  fill="none"
                />
              </Svg>
            </Pressable>
            <Pressable onPress={deleteSelected} style={styles.selectionAction}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M3 6H5H21M8 6V4C8 3.448 8.448 3 9 3H15C15.552 3 16 3.448 16 4V6M19 6V20C19 20.552 18.552 21 18 21H6C5.448 21 5 20.552 5 20V6"
                  stroke={theme.colors.error}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </Svg>
            </Pressable>
          </View>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gridItem: {
    margin: GRID_GAP / 2,
  },
  backButton: {
    padding: 4,
    marginRight: 8,
  },
  selectionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    zIndex: 100,
  },
  selectionActions: {
    flexDirection: 'row',
    gap: 20,
  },
  selectionAction: {
    padding: 8,
  },
});
