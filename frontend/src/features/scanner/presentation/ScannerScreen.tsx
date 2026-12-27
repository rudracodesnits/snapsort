import { useFocusEffect } from '@react-navigation/native';
/**
 * SnapSort AI — Scanner (Gallery) Screen
 * Redesigned gallery with cleaner header, better selection toolbar, and improved states
 */

import React, { useCallback, useMemo, useState } from 'react';
import { View, StyleSheet, Dimensions, RefreshControl, Pressable, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FlashList } from '@shopify/flash-list';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  FadeInDown,
  FadeInUp,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { LAYOUT } from '@core/constants';
import { getCategoryColor } from '@core/utils';
import { RootStackParamList } from '../../../app/navigation/types';
import { Screenshot } from '@core/types';
import {
  ScreenshotThumbnail,
  AnimatedHeader,
  EmptyState,
  FloatingActionButton,
  ProgressRing,
  TitleSmall,
  BodySmall,
  LabelMedium,
  Overline,
  Toast,
  GlassCard,
} from '@shared/components';
import { openPhotoSettings } from '../data/access';
import { Organize } from './Organize';
import { useOCR } from '../../ocr';
import { membership } from '@core/database/library';
import { cancelScan, useScannerStore } from './ScannerStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = LAYOUT.GRID_GAP;
const NUM_COLUMNS = LAYOUT.GRID_COLUMNS;
const ITEM_WIDTH = (SCREEN_WIDTH - GRID_GAP * (NUM_COLUMNS + 1)) / NUM_COLUMNS;
const ITEM_HEIGHT = ITEM_WIDTH * 1.6;
const HEADER_HEIGHT = 120;

const AnimatedFlashList = Animated.createAnimatedComponent(
  FlashList as unknown as new () => FlashList<Screenshot>,
);

export const ScannerScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const {
    screenshots,
    totalCount,
    isLoading,
    isRefreshing,
    scanProgress,
    isSelectionMode,
    selectedIds,
    loadScreenshots,
    loadMore,
    refreshScreenshots,
    startScan,

    toggleSelection,
    clearSelection,
    setSelectionMode,
    deleteSelected,
  } = useScannerStore();

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVariant, setToastVariant] = useState<'success' | 'error' | 'warning' | 'info'>(
    'info',
  );

  const showToast = useCallback(
    (msg: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') => {
      setToastMessage(msg);
      setToastVariant(variant);
      setToastVisible(true);
    },
    [],
  );

  const ocr = useOCR();
  const handleDeleteSelected = useCallback(async () => {
    const count = await deleteSelected();
    if (count) showToast(`Moved ${count} to trash`, 'success');
  }, [deleteSelected, showToast]);

  useFocusEffect(
    React.useCallback(() => {
      loadScreenshots(1);
    }, [loadScreenshots]),
  );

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
        navigation.navigate('ScreenshotDetail', { screenshot });
      }
    },
    [isSelectionMode, toggleSelection, navigation],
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
      <Animated.View entering={FadeInDown.delay(Math.min(index * 25, 200)).duration(280)}>
        <ScreenshotThumbnail
          uri={item.uri}
          width={ITEM_WIDTH}
          height={ITEM_HEIGHT}
          onPress={() => handleScreenshotPress(item)}
          onLongPress={() => handleScreenshotLongPress(item)}
          selected={selectedIds.has(item.id)}
          selectionMode={isSelectionMode}
          showCategory={!!item.categoryId}
          categoryColor={getCategoryColor(item.categoryId)}
          isFavorite={item.isFavorite}
          isDuplicate={item.isDuplicate}
          style={styles.gridItem}
          testID={`screenshot-${item.id}`}
        />
      </Animated.View>
    ),
    [handleScreenshotPress, handleScreenshotLongPress, selectedIds, isSelectionMode],
  );

  const keyExtractor = useCallback((item: Screenshot) => item.id, []);

  const subtitle = useMemo(() => `${totalCount.toLocaleString()} screenshots`, [totalCount]);

  const headerRightAction = useMemo(() => {
    if (isSelectionMode) {
      return (
        <Pressable
          onPress={clearSelection}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Cancel selection"
        >
          <LabelMedium color={theme.colors.primary} style={{ fontWeight: '600' }}>
            Cancel
          </LabelMedium>
        </Pressable>
      );
    }
    return (
      <Pressable
        onPress={() => {
          const store = useScannerStore.getState();
          store.setFilters({
            sortBy: store.currentFilters.sortBy === 'size' ? 'created_at' : 'size',
          });
        }}
      >
        <LabelMedium color={theme.colors.primary}>Sort ↕</LabelMedium>
      </Pressable>
    );
  }, [isSelectionMode, clearSelection, theme.colors.primary]);

  const renderScanFAB = () => {
    if (scanProgress.isScanning) {
      return (
        <FloatingActionButton
          onPress={cancelScan}
          icon={
            <ProgressRing
              progress={
                scanProgress.totalFound > 0 ? scanProgress.processed / scanProgress.totalFound : 0.5
              }
              size={28}
              strokeWidth={3}
              color="#FFFFFF"
              showPercentage={false}
            />
          }
          testID="fab-scanning"
        />
      );
    }

    return (
      <FloatingActionButton
        onPress={() => startScan()}
        icon={
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path
              d="M3 7V5C3 3.895 3.895 3 5 3H7M17 3H19C20.105 3 21 3.895 21 5V7M21 17V19C21 20.105 20.105 21 19 21H17M7 21H5C3.895 21 3 20.105 3 19V17M12 8V16M8 12H16"
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
        }
        testID="fab-scan"
      />
    );
  };

  if (!isLoading && screenshots.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <StatusBar
          barStyle={theme.isDark ? 'light-content' : 'dark-content'}
          backgroundColor={theme.colors.background}
        />
        {scanProgress.isScanning ? (
          <View style={styles.scanningContainer}>
            <Animated.View
              entering={FadeInDown.duration(400).springify()}
              style={styles.scanningInner}
            >
              <GlassCard animated style={styles.scanningCard}>
                <View style={styles.scanningHeader}>
                  <ProgressRing
                    progress={
                      scanProgress.totalFound > 0
                        ? scanProgress.processed / scanProgress.totalFound
                        : 0.1
                    }
                    size={72}
                    strokeWidth={6}
                    color={theme.colors.primary}
                    showPercentage={false}
                  />
                  <View style={styles.scanningText}>
                    <TitleSmall style={{ fontWeight: '600' }}>Analyzing Gallery</TitleSmall>
                    <BodySmall color={theme.colors.onSurfaceVariant}>
                      Batch {scanProgress.currentBatch} · Tap Stop to pause
                    </BodySmall>
                  </View>
                </View>
                <Pressable onPress={cancelScan}>
                  <TitleSmall color={theme.colors.primary}>Stop</TitleSmall>
                </Pressable>
                <View
                  style={[styles.scanningStats, { borderTopColor: theme.colors.outlineVariant }]}
                >
                  <View style={styles.statItem}>
                    <Overline color={theme.colors.onSurfaceVariant}>Found</Overline>
                    <TitleSmall>{scanProgress.totalFound}</TitleSmall>
                  </View>
                  <View
                    style={[styles.statDivider, { backgroundColor: theme.colors.outlineVariant }]}
                  />
                  <View style={styles.statItem}>
                    <Overline color={theme.colors.onSurfaceVariant}>Processed</Overline>
                    <TitleSmall>{scanProgress.processed}</TitleSmall>
                  </View>
                </View>
              </GlassCard>
            </Animated.View>
          </View>
        ) : (
          <>
            <EmptyState
              title="Add screenshots"
              description="Scan your gallery or choose screenshots when Android asks. If no prompt appears, check photo permissions below."
              variant="scan-required"
              actionLabel="Scan Gallery"
              onAction={() => startScan()}
            />
            <Pressable
              accessibilityRole="button"
              style={{ alignItems: 'center', padding: 20 }}
              onPress={openPhotoSettings}
            >
              <TitleSmall color={theme.colors.primary}>Android photo permissions</TitleSmall>
            </Pressable>
          </>
        )}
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
        title="Gallery"
        subtitle={subtitle}
        rightAction={headerRightAction}
      />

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
          paddingTop: HEADER_HEIGHT + insets.top + 8,
          paddingHorizontal: GRID_GAP,
          paddingBottom: insets.bottom + 88,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshScreenshots}
            tintColor={theme.colors.primary}
            progressViewOffset={HEADER_HEIGHT + insets.top}
          />
        }
        showsVerticalScrollIndicator={false}
      />

      {ocr.running && (
        <Pressable
          onPress={cancelScan}
          style={{
            position: 'absolute',
            bottom: 22,
            left: 16,
            padding: 12,
            borderRadius: 14,
            backgroundColor: theme.colors.surface,
          }}
        >
          <LabelMedium>Reading text · {ocr.done} done · Pause</LabelMedium>
        </Pressable>
      )}
      {/* Scan FAB */}
      {!isSelectionMode && renderScanFAB()}

      {/* Selection toolbar — elevated bar at bottom */}
      {isSelectionMode && (
        <Animated.View
          entering={FadeInUp.duration(220).springify()}
          style={[
            styles.selectionBar,
            {
              backgroundColor: theme.colors.surface,
              borderTopColor: theme.colors.outlineVariant,
              paddingBottom: insets.bottom + 8,
            },
          ]}
        >
          <TitleSmall color={theme.colors.onSurface}>{selectedIds.size} selected</TitleSmall>
          <View style={styles.selectionActions}>
            <Organize
              ids={Array.from(selectedIds)}
              done={() => {
                clearSelection();
                void loadScreenshots();
              }}
            />
            {/* Favorite */}
            <Pressable
              onPress={() => {
                const ids = Array.from(selectedIds);
                membership('col_favorites', ids, true);
                void loadScreenshots();
                clearSelection();
                showToast(
                  `Favorited ${ids.length} screenshot${ids.length !== 1 ? 's' : ''}`,
                  'success',
                );
              }}
              style={styles.selectionActionBtn}
              accessibilityRole="button"
              accessibilityLabel="Add to favorites"
            >
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
                  stroke={theme.colors.primary}
                  strokeWidth={1.8}
                  fill="none"
                />
              </Svg>
            </Pressable>

            {/* Delete */}
            <Pressable
              onPress={handleDeleteSelected}
              style={[
                styles.selectionActionBtn,
                { backgroundColor: `${theme.colors.error}12`, borderRadius: 10 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Delete selected"
            >
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M3 6H5H21M8 6V4C8 3.448 8.448 3 9 3H15C15.552 3 16 3.448 16 4V6M19 6V20C19 20.552 18.552 21 18 21H6C5.448 21 5 20.552 5 20V6"
                  stroke={theme.colors.error}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                />
              </Svg>
            </Pressable>
          </View>
        </Animated.View>
      )}

      <Toast
        message={toastMessage}
        variant={toastVariant}
        visible={toastVisible}
        onDismiss={() => setToastVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  gridItem: {
    margin: GRID_GAP / 2,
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
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  selectionActions: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  selectionActionBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanningContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  scanningInner: {
    width: '100%',
  },
  scanningCard: {
    width: '100%',
    padding: 24,
    gap: 20,
  },
  scanningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  scanningText: {
    flex: 1,
    gap: 6,
  },
  scanningStats: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statDivider: {
    width: 1,
    height: 32,
    marginHorizontal: 16,
  },
});
