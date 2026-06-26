/**
 * SnapSort AI — Scanner Screen
 * Main gallery view with FlashList, pull-to-refresh, and selection mode
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  RefreshControl,
  Pressable,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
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
  Toast,
  GlassCard,
} from '@shared/components';
import { useScannerStore } from './ScannerStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = LAYOUT.GRID_GAP;
const NUM_COLUMNS = LAYOUT.GRID_COLUMNS;
const ITEM_WIDTH = (SCREEN_WIDTH - GRID_GAP * (NUM_COLUMNS + 1)) / NUM_COLUMNS;
const ITEM_HEIGHT = ITEM_WIDTH * 1.6;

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
    toggleFavorite,
    toggleSelection,
    clearSelection,
    setSelectionMode,
    deleteSelected,
  } = useScannerStore();

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVariant, setToastVariant] = useState<'success' | 'error' | 'warning' | 'info'>('info');

  const showToast = useCallback((msg: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setToastMessage(msg);
    setToastVariant(variant);
    setToastVisible(true);
  }, []);

  const handleDeleteSelected = useCallback(async () => {
    const count = selectedIds.size;
    await deleteSelected();
    showToast(`Successfully deleted ${count} screenshot${count !== 1 ? 's' : ''}`, 'success');
  }, [deleteSelected, selectedIds.size, showToast]);

  useEffect(() => {
    loadScreenshots(1);
  }, [loadScreenshots]);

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

  const subtitle = useMemo(() => {
    return `${totalCount.toLocaleString()} screenshots`;
  }, [totalCount]);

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

  const renderScanFAB = () => {
    if (scanProgress.isScanning) {
      return (
        <FloatingActionButton
          onPress={() => {}}
          icon={
            <ProgressRing
              progress={
                scanProgress.totalFound > 0
                  ? scanProgress.processed / scanProgress.totalFound
                  : 0.5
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
        onPress={startScan}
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
            <Animated.View entering={FadeInDown.duration(400).springify()}>
              <GlassCard animated style={styles.scanningCard}>
                <View style={styles.scanningHeader}>
                  <ProgressRing
                    progress={
                      scanProgress.totalFound > 0
                        ? scanProgress.processed / scanProgress.totalFound
                        : 0.1
                    }
                    size={80}
                    strokeWidth={6}
                    color={theme.colors.primary}
                    showPercentage={true}
                  />
                  <View style={styles.scanningText}>
                    <TitleSmall style={{ fontSize: 18, fontWeight: '600', color: theme.colors.onSurface }}>
                      Analyzing Gallery
                    </TitleSmall>
                    <BodySmall color={theme.colors.onSurfaceVariant}>
                      Finding screenshots and analyzing content...
                    </BodySmall>
                  </View>
                </View>
                <View style={styles.scanningDetails}>
                  <View style={styles.detailRow}>
                    <BodySmall color={theme.colors.onSurfaceVariant}>Screenshots Found</BodySmall>
                    <TitleSmall style={{ color: theme.colors.onSurface }}>{scanProgress.totalFound}</TitleSmall>
                  </View>
                  <View style={styles.detailRow}>
                    <BodySmall color={theme.colors.onSurfaceVariant}>Processed</BodySmall>
                    <TitleSmall style={{ color: theme.colors.onSurface }}>{scanProgress.processed}</TitleSmall>
                  </View>
                </View>
              </GlassCard>
            </Animated.View>
          </View>
        ) : (
          <EmptyState
            variant="scan-required"
            actionLabel="Scan Gallery"
            onAction={startScan}
          />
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
        title="SnapSort AI"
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

      {/* Scan FAB */}
      {renderScanFAB()}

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
                showToast(`Favorited ${ids.length} item${ids.length !== 1 ? 's' : ''}`, 'success');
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
            <Pressable onPress={handleDeleteSelected} style={styles.selectionAction}>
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
  container: {
    flex: 1,
  },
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
    paddingTop: 12,
  },
  selectionActions: {
    flexDirection: 'row',
    gap: 20,
  },
  selectionAction: {
    padding: 8,
  },
  scanningContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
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
  scanningDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingTop: 16,
  },
  detailRow: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
});
