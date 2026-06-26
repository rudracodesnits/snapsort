import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView, StatusBar, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { CATEGORIES } from '@core/constants';
import {
  GlassCard,
  HeadlineMedium,
  TitleMedium,
  BodySmall,
  LabelLarge,
  ProgressRing,
  EmptyState,
} from '@shared/components';
import { useAnalyticsStore } from './AnalyticsStore';

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

interface AnalyticsScreenProps {
  onBackPress?: () => void;
}

export const AnalyticsScreen: React.FC<AnalyticsScreenProps> = ({ onBackPress }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { stats, isLoading, loadStats } = useAnalyticsStore();

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (isLoading || !stats) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      </View>
    );
  }

  const ocrTotal = stats.ocrProcessedCount + stats.ocrPendingCount;
  const ocrProgress = ocrTotal > 0 ? stats.ocrProcessedCount / ocrTotal : 1;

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
            paddingBottom: insets.bottom + 80,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInUp.springify()} style={styles.header}>
          {onBackPress && (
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
          )}
          <View style={styles.headerTextContainer}>
            <HeadlineMedium>Dashboard</HeadlineMedium>
            <BodySmall color={theme.colors.onSurfaceVariant}>
              Insights into your gallery and processing status
            </BodySmall>
          </View>
        </Animated.View>


        <View style={styles.dashboardGrid}>
          {/* Main Storage Card */}
          <Animated.View entering={FadeInDown.delay(100).springify()}>
            <GlassCard animated padding={20}>
              <View style={styles.storageRow}>
                <View style={styles.storageInfo}>
                  <BodySmall color={theme.colors.onSurfaceVariant}>Total Indexed Storage</BodySmall>
                  <HeadlineMedium style={{ color: theme.colors.primary, marginTop: 4 }}>
                    {formatBytes(stats.totalSizeBytes)}
                  </HeadlineMedium>
                  <BodySmall color={theme.colors.onSurfaceVariant}>
                    {stats.totalScreenshots.toLocaleString()} screenshots
                  </BodySmall>
                </View>
              </View>
            </GlassCard>
          </Animated.View>

          {/* Metric Cards Row */}
          <View style={styles.row}>
            {/* Duplicates */}
            <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.halfCard}>
              <GlassCard padding={16} intensity="light">
                <BodySmall color={theme.colors.onSurfaceVariant}>Duplicate Waste</BodySmall>
                <TitleMedium style={{ color: theme.colors.error, marginVertical: 4 }}>
                  {formatBytes(stats.duplicateSizeBytes)}
                </TitleMedium>
                <BodySmall color={theme.colors.onSurfaceVariant}>
                  {stats.duplicateCount.toLocaleString()} items
                </BodySmall>
              </GlassCard>
            </Animated.View>

            {/* OCR */}
            <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.halfCard}>
              <GlassCard padding={16} intensity="light" style={styles.ocrCard}>
                <View style={styles.ocrTextContainer}>
                  <BodySmall color={theme.colors.onSurfaceVariant}>OCR Indexed</BodySmall>
                  <TitleMedium style={{ color: theme.colors.success, marginVertical: 4 }}>
                    {Math.round(ocrProgress * 100)}%
                  </TitleMedium>
                </View>
                <ProgressRing
                  progress={ocrProgress}
                  size={44}
                  strokeWidth={4}
                  color={theme.colors.success}
                  showPercentage={false}
                />
              </GlassCard>
            </Animated.View>
          </View>

          {/* Category Breakdown */}
          <Animated.View entering={FadeInDown.delay(400).springify()}>
            <LabelLarge style={styles.sectionTitle} color={theme.colors.onSurface}>
              Category Breakdown
            </LabelLarge>
            <GlassCard padding={20}>
              {Object.keys(stats.categoryDistribution).length === 0 ? (
                <EmptyState
                  variant="no-results"
                  title="No Data"
                  description="No screenshots have been categorized yet."
                />
              ) : (
                <View style={styles.categoryList}>
                  {Object.entries(stats.categoryDistribution)
                    .sort(([, a], [, b]) => b - a)
                    .filter(([, count]) => count > 0)
                    .map(([slug, count]) => {
                      const config = CATEGORIES[slug as keyof typeof CATEGORIES] || CATEGORIES.uncategorized;
                      const percentage = stats.totalScreenshots > 0
                        ? (count / stats.totalScreenshots) * 100
                        : 0;

                      return (
                        <View key={slug} style={styles.categoryRow}>
                          <View style={styles.categoryInfo}>
                            <View style={[styles.dot, { backgroundColor: config.color }]} />
                            <LabelLarge color={theme.colors.onSurface}>{config.name}</LabelLarge>
                          </View>
                          <View style={styles.categoryStats}>
                            <BodySmall color={theme.colors.onSurfaceVariant}>
                              {count.toLocaleString()}
                            </BodySmall>
                            <BodySmall style={{ width: 40, textAlign: 'right' }} color={theme.colors.onSurfaceVariant}>
                              {Math.round(percentage)}%
                            </BodySmall>
                          </View>
                        </View>
                      );
                    })}
                </View>
              )}
            </GlassCard>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  headerTextContainer: {
    flex: 1,
    gap: 2,
  },
  dashboardGrid: {
    gap: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 16,
  },
  halfCard: {
    flex: 1,
  },
  storageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  storageInfo: {
    flex: 1,
  },
  ocrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ocrTextContainer: {
    flex: 1,
  },
  sectionTitle: {
    marginLeft: 4,
    marginBottom: 12,
  },
  categoryList: {
    gap: 16,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  categoryStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
