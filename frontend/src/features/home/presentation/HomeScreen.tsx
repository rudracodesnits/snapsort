import { useFocusEffect } from '@react-navigation/native';
/**
 * SnapSort AI — Home Dashboard Screen
 * Premium dashboard: smart greeting, search trigger, stats row, quick actions, recent screenshots
 */

import React, { useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  RefreshControl,
  FlatList,
} from 'react-native';
import { useNavigation, CompositeNavigationProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { formatBytes } from '@core/utils';
import {
  GlassCard,
  SurfaceCard,
  HeadlineMedium,
  TitleMedium,
  TitleSmall,
  BodyMedium,
  BodySmall,
  LabelLarge,
  LabelMedium,
  Overline,
  Numeric,
  ScreenshotThumbnail,
  FloatingActionButton,
  ProgressRing,
} from '@shared/components';
import { useHomeStore } from './HomeStore';
import { cancelScan, useScannerStore } from '../../scanner/presentation/ScannerStore';
import { RootStackParamList, MainTabParamList } from '../../../app/navigation/types';
import { Screenshot } from '@core/types';

type HomeNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'HomeTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

// Returns a time-aware greeting
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

export const HomeScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<HomeNavigationProp>();

  const { stats, recentScreenshots, isLoading, loadHomeData } = useHomeStore();
  const { startScan, scanProgress } = useScannerStore();

  const greeting = useMemo(() => getGreeting(), []);

  useFocusEffect(
    React.useCallback(() => {
      loadHomeData();
    }, [loadHomeData]),
  );

  const handleRefresh = useCallback(async () => {
    await loadHomeData();
  }, [loadHomeData]);

  const handleRecentScreenshotPress = useCallback(
    (screenshot: Screenshot) => {
      navigation.navigate('ScreenshotDetail', { screenshot });
    },
    [navigation],
  );

  // ─── Quick Actions ────────────────────────────────────────────────

  const QUICK_ACTIONS = [
    {
      title: 'Scan Gallery',
      description: 'Index new screenshots',
      icon: (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path
            d="M3 7V5C3 3.895 3.895 3 5 3H7M17 3H19C20.105 3 21 3.895 21 5V7M21 17V19C21 20.105 20.105 21 19 21H17M7 21H5C3.895 21 3 20.105 3 19V17"
            stroke={theme.colors.primary}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Path
            d="M12 8V16M8 12H16"
            stroke={theme.colors.primary}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      ),
      accentColor: theme.colors.primary,
      onPress: () => {
        navigation.navigate('GalleryTab');
        startScan();
      },
    },
    {
      title: 'Cleanup',
      description: 'Remove duplicates & junk',
      icon: (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path
            d="M19 7L5 7M10 11V17M14 11V17M6 7L6 20C6 20.552 6.448 21 7 21L17 21C17.552 21 18 20.552 18 20L18 7"
            stroke={theme.colors.error}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      ),
      accentColor: theme.colors.error,
      onPress: () => navigation.navigate('CleanupTab'),
    },
    {
      title: 'Collections',
      description: 'Browse organized folders',
      icon: (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path
            d="M19 11H5M19 11C20.105 11 21 11.895 21 13V19C21 20.105 20.105 21 19 21H5C3.895 21 3 20.105 3 19V13C3 11.895 3.895 11 5 11M19 11V5C19 3.895 18.105 3 17 3H7C5.895 3 5 3.895 5 5V11"
            stroke={theme.colors.secondary}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      ),
      accentColor: theme.colors.secondary,
      onPress: () => navigation.navigate('CollectionsTab'),
    },
    {
      title: 'Analytics',
      description: 'View classification data',
      icon: (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path
            d="M18 20V10M12 20V4M6 20V14"
            stroke={theme.colors.tertiary}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </Svg>
      ),
      accentColor: theme.colors.tertiary,
      onPress: () => navigation.navigate('Analytics'),
    },
  ];

  // ─── Render ───────────────────────────────────────────────────────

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
            paddingTop: insets.top + 20,
            paddingBottom: insets.bottom + 100,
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
        {/* ── Header with greeting ── */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
          <TitleSmall color={theme.colors.onSurfaceVariant}>{greeting}</TitleSmall>
          <HeadlineMedium style={styles.appName}>SnapSort</HeadlineMedium>
        </Animated.View>

        {/* ── Search trigger ── */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <Pressable
            onPress={() => navigation.navigate('Search')}
            accessibilityRole="search"
            accessibilityLabel="Search screenshots"
            style={[
              styles.searchTrigger,
              {
                backgroundColor: theme.colors.surfaceContainer,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
          >
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
              <Path
                d="M21 21L16.65 16.65M19 11C19 15.4183 15.4183 19 11 19C6.58172 19 3 15.4183 3 11C3 6.58172 6.58172 3 11 3C15.4183 3 19 6.58172 19 11Z"
                stroke={theme.colors.onSurfaceVariant}
                strokeWidth={2}
                strokeLinecap="round"
              />
            </Svg>
            <BodyMedium color={theme.colors.onSurfaceVariant} style={styles.searchPlaceholder}>
              Search by text in screenshots...
            </BodyMedium>
          </Pressable>
        </Animated.View>

        {/* ── Stats row ── */}
        {stats && (
          <Animated.View entering={FadeInDown.delay(120).duration(400)} style={styles.statsRow}>
            <SurfaceCard style={styles.statCard} elevation={1} padding={14}>
              <Overline color={theme.colors.onSurfaceVariant}>Total</Overline>
              <Numeric style={styles.statNumber}>{stats.totalCount}</Numeric>
              <BodySmall color={theme.colors.onSurfaceVariant}>screenshots</BodySmall>
            </SurfaceCard>

            <SurfaceCard style={styles.statCard} elevation={1} padding={14}>
              <Overline color={theme.colors.onSurfaceVariant}>Storage</Overline>
              <TitleMedium style={[styles.statValue, { color: theme.colors.primary }]}>
                {formatBytes(stats.totalSize)}
              </TitleMedium>
              <BodySmall color={theme.colors.onSurfaceVariant}>used</BodySmall>
            </SurfaceCard>

            {stats.duplicateCount > 0 ? (
              <SurfaceCard style={styles.statCard} elevation={1} padding={14}>
                <Overline color={theme.colors.onSurfaceVariant}>Duplicates</Overline>
                <TitleMedium style={[styles.statValue, { color: theme.colors.error }]}>
                  {stats.duplicateCount}
                </TitleMedium>
                <Pressable onPress={() => navigation.navigate('CleanupTab')}>
                  <LabelMedium color={theme.colors.error} style={{ fontWeight: '600' }}>
                    Clean →
                  </LabelMedium>
                </Pressable>
              </SurfaceCard>
            ) : (
              <SurfaceCard style={styles.statCard} elevation={1} padding={14}>
                <Overline color={theme.colors.onSurfaceVariant}>To sort</Overline>
                <TitleMedium style={[styles.statValue, { color: theme.colors.onSurface }]}>
                  {stats.uncategorizedCount}
                </TitleMedium>
                <BodySmall color={theme.colors.onSurfaceVariant}>to sort</BodySmall>
              </SurfaceCard>
            )}
          </Animated.View>
        )}

        {/* ── AI suggestion card ── */}
        {stats && stats.uncategorizedCount > 0 && (
          <Animated.View entering={FadeInDown.delay(180).duration(400)}>
            <GlassCard animated style={styles.suggestionCard}>
              <View style={styles.suggestionRow}>
                <View
                  style={[styles.suggestionIcon, { backgroundColor: theme.colors.primaryMuted }]}
                >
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
                  <TitleSmall style={{ fontWeight: '600' }}>Review inbox</TitleSmall>
                  <BodySmall color={theme.colors.onSurfaceVariant}>
                    {stats.uncategorizedCount} screenshots await classification
                  </BodySmall>
                </View>
              </View>
              <Pressable
                onPress={() =>
                  navigation.navigate('CategoryDetail', {
                    category: {
                      id: 'cat_uncat',
                      slug: 'uncategorized',
                      name: 'Review inbox',
                      icon: 'folder',
                      color: theme.colors.primary,
                      isSystem: true,
                      createdAt: 0,
                      screenshotCount: stats.uncategorizedCount,
                    },
                  })
                }
                style={[styles.suggestionButton, { backgroundColor: theme.colors.primary }]}
              >
                <LabelLarge color="#FFFFFF" style={{ fontWeight: '600' }}>
                  Review
                </LabelLarge>
              </Pressable>
            </GlassCard>
          </Animated.View>
        )}

        {/* ── Quick Actions ── */}
        <View style={styles.section}>
          <Overline color={theme.colors.onSurfaceVariant} style={styles.sectionLabel}>
            Quick Actions
          </Overline>
          <View style={styles.actionsGrid}>
            {QUICK_ACTIONS.map((action, index) => (
              <Animated.View
                key={action.title}
                entering={FadeInDown.delay(200 + index * 60).duration(360)}
                style={styles.actionItemWrapper}
              >
                <SurfaceCard
                  onPress={action.onPress}
                  elevation={1}
                  padding={14}
                  style={styles.actionCard}
                >
                  <View
                    style={[styles.actionIconRing, { backgroundColor: `${action.accentColor}12` }]}
                  >
                    {action.icon}
                  </View>
                  <TitleSmall style={{ fontWeight: '600' }}>{action.title}</TitleSmall>
                  <BodySmall color={theme.colors.onSurfaceVariant} numberOfLines={1}>
                    {action.description}
                  </BodySmall>
                </SurfaceCard>
              </Animated.View>
            ))}
          </View>
        </View>

        {/* ── Recent Screenshots ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Overline color={theme.colors.onSurfaceVariant}>Recent</Overline>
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
                  entering={FadeInRight.delay(index * 50).duration(280)}
                  style={{ marginRight: 10 }}
                >
                  <ScreenshotThumbnail
                    uri={item.uri}
                    width={102}
                    height={168}
                    onPress={() => handleRecentScreenshotPress(item)}
                    showCategory={!!item.categoryId}
                    isFavorite={item.isFavorite}
                    isDuplicate={item.isDuplicate}
                  />
                </Animated.View>
              )}
              contentContainerStyle={{ paddingLeft: 2 }}
            />
          ) : (
            <SurfaceCard style={styles.emptyRecentCard} elevation={0}>
              <BodySmall color={theme.colors.onSurfaceVariant} align="center">
                No screenshots indexed yet.{'\n'}Run a gallery scan to populate your library.
              </BodySmall>
            </SurfaceCard>
          )}
        </View>
      </ScrollView>

      {/* Quick Scan FAB */}
      {scanProgress.isScanning ? (
        <FloatingActionButton
          onPress={() => cancelScan()}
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
  container: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 20,
  },
  header: {
    gap: 2,
  },
  appName: {
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  searchTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    gap: 10,
  },
  searchPlaceholder: {
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    gap: 3,
  },
  statNumber: {
    lineHeight: 34,
  },
  statValue: {
    fontWeight: '700',
    marginVertical: 2,
  },
  suggestionCard: {
    gap: 14,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  suggestionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionText: {
    flex: 1,
    gap: 3,
  },
  suggestionButton: {
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    gap: 12,
  },
  sectionLabel: {
    marginLeft: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionItemWrapper: {
    width: '48%',
  },
  actionCard: {
    gap: 8,
  },
  actionIconRing: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyRecentCard: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
});
