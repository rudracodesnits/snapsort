/**
 * SnapSort AI — Home Dashboard Screen
 * High-fidelity dashboard containing search trigger, storage analytics, recent screenshots, and quick actions
 */

import React, { useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  RefreshControl,
  FlatList,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { formatBytes } from '@core/utils';
import {
  GlassCard,
  HeadlineMedium,
  TitleMedium,
  TitleSmall,
  BodyMedium,
  BodySmall,
  LabelLarge,
  LabelMedium,
  ScreenshotThumbnail,
  FloatingActionButton,
  ProgressRing,
} from '@shared/components';
import { useHomeStore } from './HomeStore';
import { useScannerStore } from '../../scanner/presentation/ScannerStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const QUICK_ACTION_WIDTH = (SCREEN_WIDTH - 44) / 2; // Two columns with padding

export const HomeScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();

  const { stats, recentScreenshots, isLoading, loadHomeData } = useHomeStore();
  const { startScan, scanProgress } = useScannerStore();

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  const handleRefresh = useCallback(async () => {
    await loadHomeData();
  }, [loadHomeData]);

  const handleRecentScreenshotPress = useCallback((screenshot: any) => {
    navigation.navigate('ScreenshotDetail', { screenshot });
  }, [navigation]);

  const renderQuickAction = (
    title: string,
    description: string,
    icon: React.ReactNode,
    onPress: () => void,
    index: number
  ) => (
    <Animated.View
      key={title}
      entering={FadeInDown.delay(index * 100).duration(400)}
    >
      <Pressable onPress={onPress}>
        <GlassCard style={StyleSheet.flatten([styles.quickActionCard, { width: QUICK_ACTION_WIDTH }])}>
          <View style={[styles.quickActionIconContainer, { backgroundColor: `${theme.colors.primary}12` }]}>
            {icon}
          </View>
          <View style={styles.quickActionTextContainer}>
            <TitleSmall style={{ fontWeight: '600' }}>{title}</TitleSmall>
            <BodySmall color={theme.colors.onSurfaceVariant} numberOfLines={1}>{description}</BodySmall>
          </View>
        </GlassCard>
      </Pressable>
    </Animated.View>
  );

  const mockSearchBar = (
    <Pressable
      onPress={() => navigation.navigate('Search')}
      style={[styles.searchBar, { backgroundColor: theme.colors.surfaceContainer, borderColor: theme.colors.outlineVariant }]}
    >
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={styles.searchIcon}>
        <Path
          d="M21 21L16.65 16.65M19 11C19 15.4183 15.4183 19 11 19C6.58172 19 3 15.4183 3 11C3 6.58172 6.58172 3 11 3C15.4183 3 19 6.58172 19 11Z"
          stroke={theme.colors.onSurfaceVariant}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </Svg>
      <BodyMedium color={theme.colors.onSurfaceVariant}>
        Search by text in screenshots...
      </BodyMedium>
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar
        barStyle={theme.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 96,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Greetings */}
        <View style={styles.header}>
          <HeadlineMedium style={styles.welcomeText}>Hello, SnapSorter</HeadlineMedium>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            Keep your screenshot library clean and organized
          </BodySmall>
        </View>

        {/* Search Bar mock trigger */}
        {mockSearchBar}

        {/* Storage Summary */}
        <Animated.View entering={FadeInDown.delay(100).duration(450)}>
          <GlassCard style={styles.storageCard} animated={Boolean(stats && stats.duplicateCount > 0)}>
            <View style={styles.storageHeader}>
              <View style={styles.storageProgress}>
                <ProgressRing
                  progress={stats ? Math.min(1, stats.totalCount / 500) : 0.1} // Assume 500 is a normal batch
                  size={60}
                  strokeWidth={5}
                  color={theme.colors.primary}
                  showPercentage={false}
                />
                <View style={styles.progressInnerLabel}>
                  <LabelMedium style={{ fontWeight: '700' }}>{stats?.totalCount || 0}</LabelMedium>
                </View>
              </View>
              <View style={styles.storageText}>
                <TitleMedium>Screenshot Storage</TitleMedium>
                <BodySmall color={theme.colors.onSurfaceVariant}>
                  Total Size: {stats ? formatBytes(stats.totalSize) : '0 B'}
                </BodySmall>
              </View>
            </View>

            {stats && stats.duplicateCount > 0 && (
              <View style={[styles.alertBanner, { backgroundColor: `${theme.colors.error}12` }]}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M12 9V14M12 17.01H12.01M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z"
                    stroke={theme.colors.error}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
                <BodySmall color={theme.colors.error} style={{ flex: 1, marginLeft: 8 }}>
                  Found {stats.duplicateCount} duplicate screenshots ({formatBytes(stats.duplicateSize)})
                </BodySmall>
                <Pressable onPress={() => navigation.navigate('CleanupTab', { screen: 'Duplicates' })}>
                  <LabelLarge color={theme.colors.error} style={{ fontWeight: '600' }}>Clean Now</LabelLarge>
                </Pressable>
              </View>
            )}
          </GlassCard>
        </Animated.View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <LabelLarge style={styles.sectionTitle} color={theme.colors.primary}>
            Quick Actions
          </LabelLarge>
          <View style={styles.quickActionsGrid}>
            {renderQuickAction(
              'Analyze Gallery',
              'Scan new screenshots',
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M3 7V5C3 3.895 3.895 3 5 3H7M17 3H19C20.105 3 21 3.895 21 5V7M21 17V19C21 20.105 20.105 21 19 21H17M7 21H5C3.895 21 3 20.105 3 19V17M12 8V16M8 12H16"
                  stroke={theme.colors.primary}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </Svg>,
              () => {
                navigation.navigate('GalleryTab'); // Switches to Gallery Tab
                startScan();
              },
              0
            )}
            {renderQuickAction(
              'Smart Cleanup',
              'Remove junk & old pics',
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M19 7L5 7M10 11V17M14 11V17M4 7L20 7M6 7L6 20C6 20.552 6.448 21 7 21L17 21C17.552 21 18 20.552 18 20L18 7"
                  stroke={theme.colors.primary}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </Svg>,
              () => navigation.navigate('CleanupTab'),
              1
            )}
            {renderQuickAction(
              'Visual Analytics',
              'Check classification data',
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M18 20V10M12 20V4M6 20V14"
                  stroke={theme.colors.primary}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </Svg>,
              () => navigation.navigate('Analytics'),
              2
            )}

            {renderQuickAction(
              'Explore Collections',
              'View auto-generated folders',
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M19 11H5M19 11C20.105 11 21 11.895 21 13V19C21 20.105 20.105 21 19 21H5C3.895 21 3 20.105 3 19V13C3 11.895 3.895 11 5 11M19 11V5C19 3.895 18.105 3 17 3H7C5.895 3 5 3.895 5 5V11"
                  stroke={theme.colors.primary}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </Svg>,
              () => navigation.navigate('CollectionsTab'),
              3
            )}
          </View>
        </View>

        {/* AI Suggestions / Action Card */}
        {stats && stats.uncategorizedCount > 0 && (
          <Animated.View entering={FadeInDown.delay(200).duration(450)}>
            <GlassCard style={styles.suggestionCard}>
              <View style={styles.suggestionHeader}>
                <View style={[styles.suggestionIconRing, { backgroundColor: `${theme.colors.primary}15` }]}>
                  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M9.813 15.904L9 21L14.187 18.084M15 3.5C18.5 7.5 19 9 20.5 10.5M4 14.5C6 15 7.5 16 9.813 15.904M9.813 15.904L14.813 11.404C15.813 10.404 15.813 8.813 14.813 7.813C13.813 6.813 12.22 6.813 11.22 7.813L6.22 12.313"
                      stroke={theme.colors.primary}
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                  </Svg>
                </View>
                <View style={styles.suggestionText}>
                  <TitleSmall style={{ fontWeight: '600' }}>AI Categorization Suggestion</TitleSmall>
                  <BodySmall color={theme.colors.onSurfaceVariant}>
                    You have {stats.uncategorizedCount} uncategorized screenshots. Let SnapSort index and sort them.
                  </BodySmall>
                </View>
              </View>
              <Pressable
                onPress={() => {
                  navigation.navigate('GalleryTab');
                  startScan();
                }}
                style={[styles.suggestionButton, { backgroundColor: theme.colors.primary }]}
              >
                <LabelLarge color="#FFFFFF" style={{ fontWeight: '600' }}>Sort Screenshots Now</LabelLarge>
              </Pressable>
            </GlassCard>
          </Animated.View>
        )}

        {/* Recent Screenshots Horizontal Carousel */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <LabelLarge style={styles.sectionTitle} color={theme.colors.primary}>
              Recent Screenshots
            </LabelLarge>
            <Pressable onPress={() => navigation.navigate('GalleryTab')}>
              <LabelMedium color={theme.colors.primary}>View All</LabelMedium>
            </Pressable>
          </View>

          {recentScreenshots.length > 0 ? (
            <FlatList
              horizontal
              data={recentScreenshots}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              renderItem={({ item, index }) => (
                <Animated.View
                  entering={FadeInRight.delay(index * 60).duration(300)}
                  style={{ marginRight: 12 }}
                >
                  <ScreenshotThumbnail
                    uri={item.uri}
                    width={110}
                    height={180}
                    onPress={() => handleRecentScreenshotPress(item)}
                    showCategory={!!item.categoryId}
                    isFavorite={item.isFavorite}
                    isDuplicate={item.isDuplicate}
                  />
                </Animated.View>
              )}
              contentContainerStyle={{ paddingLeft: 4 }}
            />
          ) : (
            <GlassCard style={styles.emptyRecentCard}>
              <BodySmall color={theme.colors.onSurfaceVariant} align="center">
                No screenshots indexed yet. Run a gallery analysis scan to populate your library.
              </BodySmall>
            </GlassCard>
          )}
        </View>
      </ScrollView>

      {/* Quick Scan FAB */}
      {scanProgress.isScanning ? (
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
        />
      ) : (
        <FloatingActionButton
          onPress={() => {
            navigation.navigate('GalleryTab');
            startScan();
          }}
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
        />
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 20,
  },
  header: {
    gap: 4,
    marginBottom: 4,
  },
  welcomeText: {
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    elevation: 1,
  },
  searchIcon: {
    marginRight: 10,
  },
  storageCard: {
    gap: 16,
  },
  storageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  storageProgress: {
    position: 'relative',
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressInnerLabel: {
    position: 'absolute',
  },
  storageText: {
    flex: 1,
    gap: 2,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
  },
  section: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingRight: 4,
  },
  sectionTitle: {
    fontWeight: '600',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickActionCard: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
  },
  quickActionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickActionTextContainer: {
    flex: 1,
    gap: 2,
  },
  suggestionCard: {
    gap: 16,
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  suggestionIconRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  suggestionText: {
    flex: 1,
    gap: 4,
  },
  suggestionButton: {
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyRecentCard: {
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
