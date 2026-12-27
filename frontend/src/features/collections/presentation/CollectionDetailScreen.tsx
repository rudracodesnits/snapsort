import { useFocusEffect } from '@react-navigation/native';
/**
 * SnapSort AI — Collection Detail Screen
 * Lists screenshots in a specific collection, with options to remove or favorite items
 */

import React, { useCallback, useMemo } from 'react';
import { View, StyleSheet, Dimensions, RefreshControl, Pressable, StatusBar } from 'react-native';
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
import { Collection, Screenshot } from '@core/types';
import {
  ScreenshotThumbnail,
  AnimatedHeader,
  EmptyState,
  ScreenshotGridSkeleton,
  TitleSmall,
  BodySmall,
} from '@shared/components';
import { useCollectionStore } from '../index';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = LAYOUT.GRID_GAP;
const NUM_COLUMNS = LAYOUT.GRID_COLUMNS;
const ITEM_WIDTH = (SCREEN_WIDTH - GRID_GAP * (NUM_COLUMNS + 1)) / NUM_COLUMNS;
const ITEM_HEIGHT = ITEM_WIDTH * 1.6;

const AnimatedFlashList = Animated.createAnimatedComponent(
  FlashList as unknown as new () => FlashList<Screenshot>,
);

interface CollectionDetailScreenProps {
  collection: Collection;
  onBackPress: () => void;
  onScreenshotPress?: (screenshot: Screenshot) => void;
}

export const CollectionDetailScreen: React.FC<CollectionDetailScreenProps> = ({
  collection,
  onBackPress,
  onScreenshotPress,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);

  const { collectionScreenshots, isLoading, loadCollectionScreenshots, removeFromCollection } =
    useCollectionStore();

  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = React.useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadCollectionScreenshots(collection.id, 1);
      setSelectedIds(new Set());
      setIsSelectionMode(false);
    }, [collection.id, loadCollectionScreenshots]),
  );

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const handleScreenshotPress = useCallback(
    (screenshot: Screenshot) => {
      if (isSelectionMode) {
        setSelectedIds((prev) => {
          const updated = new Set(prev);
          if (updated.has(screenshot.id)) {
            updated.delete(screenshot.id);
          } else {
            updated.add(screenshot.id);
          }
          if (updated.size === 0) {
            setIsSelectionMode(false);
          }
          return updated;
        });
      } else {
        onScreenshotPress?.(screenshot);
      }
    },
    [isSelectionMode, onScreenshotPress],
  );

  const handleScreenshotLongPress = useCallback(
    (screenshot: Screenshot) => {
      if (!isSelectionMode) {
        setIsSelectionMode(true);
        setSelectedIds(new Set([screenshot.id]));
      }
    },
    [isSelectionMode],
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
          showCategory={!!item.categoryId}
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

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setIsSelectionMode(false);
  }, []);

  const handleRemoveSelected = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    await removeFromCollection(collection.id, ids);
    clearSelection();
    loadCollectionScreenshots(collection.id, 1);
  };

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

  if (isLoading && collectionScreenshots.length === 0) {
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
        title={collection.name}
        subtitle={`${collectionScreenshots.length} screenshots`}
        leftAction={headerLeftAction}
        rightAction={headerRightAction}
      />

      {collectionScreenshots.length === 0 ? (
        <EmptyState
          variant="no-results"
          title="Empty Collection"
          description="There are no screenshots in this collection yet."
        />
      ) : (
        <AnimatedFlashList
          data={collectionScreenshots}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          numColumns={NUM_COLUMNS}
          estimatedItemSize={ITEM_HEIGHT}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          onEndReached={() => {
            const n = collectionScreenshots.length;
            if (!isLoading && n && n % 30 === 0)
              void loadCollectionScreenshots(collection.id, n / 30 + 1);
          }}
          onEndReachedThreshold={0.5}
          contentContainerStyle={{
            paddingTop: 140 + insets.top,
            paddingHorizontal: GRID_GAP,
            paddingBottom: insets.bottom + 80,
          }}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={() => loadCollectionScreenshots(collection.id, 1)}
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
          <BodySmall color={theme.colors.onPrimaryContainer}>{selectedIds.size} selected</BodySmall>
          <View style={styles.selectionActions}>
            {collection.type === 'user' && (
              <Pressable onPress={handleRemoveSelected} style={styles.selectionAction}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M19 7L5 7M10 11V17M14 11V17M4 7L20 7M6 7L6 20C6 20.552 6.448 21 7 21L17 21C17.552 21 18 20.552 18 20L18 7"
                    stroke={theme.colors.error}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </Pressable>
            )}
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
