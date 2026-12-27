/**
 * SnapSort AI — Analytics Dashboard Screen
 * Insights into gallery composition, OCR coverage, and category distribution
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView, StatusBar, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { CATEGORIES } from '@core/constants';
import { formatBytes } from '@core/utils';
import {
  GlassCard,
  SurfaceCard,
  HeadlineMedium,
  TitleMedium,
  BodySmall,
  LabelMedium,
  Overline,
  ProgressRing,
  EmptyState,
} from '@shared/components';
import { useAnalyticsStore } from './AnalyticsStore';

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
        <View style={styles.loadingContainer}>
          <ProgressRing progress={0.6} size={44} showPercentage={false} />
          <BodySmall color={theme.colors.onSurfaceVariant}>Loading analytics...</BodySmall>
        </View>
      </View>
    );
  }

  const ocrTotal = stats.ocrProcessedCount + stats.ocrPendingCount;
  const ocrProgress = ocrTotal > 0 ? stats.ocrProcessedCount / ocrTotal : 1;

  const categorizedCount = Object.entries(stats.categoryDistribution)
    .filter(([slug]) => slug !== 'uncategorized')
    .reduce((sum, [, count]) => sum + count, 0);

  const categorizedPercent =
    stats.totalScreenshots > 0 ? categorizedCount / stats.totalScreenshots : 0;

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
        {/* Header */}
        <Animated.View entering={FadeInDown.duration(320)} style={styles.header}>
          {onBackPress && (
            <Pressable
              onPress={onBackPress}
              hitSlop={8}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M15 19L8 12L15 5"
                  stroke={theme.colors.onSurface}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </Pressable>
          )}
          <View style={styles.headerText}>
            <HeadlineMedium>Analytics</HeadlineMedium>
            <BodySmall color={theme.colors.onSurfaceVariant}>Insights into your gallery</BodySmall>
          </View>
        </Animated.View>

        {/* ── Hero storage card ── */}
        <Animated.View entering={FadeInDown.delay(80).springify()}>
          <GlassCard animated style={styles.heroCard}>
            <Overline color={theme.colors.onSurfaceVariant}>Total Indexed Storage</Overline>
            <TitleMedium color={theme.colors.primary} style={styles.heroValue}>
              {formatBytes(stats.totalSizeBytes)}
            </TitleMedium>
            <BodySmall color={theme.colors.onSurfaceVariant}>
              {stats.totalScreenshots.toLocaleString()} screenshots in library
            </BodySmall>
          </GlassCard>
        </Animated.View>

        {/* ── Metric cards row ── */}
        <View style={styles.metricsRow}>
          <Animated.View entering={FadeInDown.delay(160).springify()} style={{ flex: 1 }}>
            <SurfaceCard elevation={1} padding={14} style={styles.metricCard}>
              <Overline color={theme.colors.onSurfaceVariant}>Duplicates</Overline>
              <TitleMedium color={theme.colors.error} style={styles.metricValue}>
                {formatBytes(stats.duplicateSizeBytes)}
              </TitleMedium>
              <BodySmall color={theme.colors.onSurfaceVariant}>
                {stats.duplicateCount} items
              </BodySmall>
            </SurfaceCard>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(220).springify()} style={{ flex: 1 }}>
            <SurfaceCard elevation={1} padding={14} style={[styles.metricCard, styles.ocrCard]}>
              <View style={styles.ocrText}>
                <Overline color={theme.colors.onSurfaceVariant}>OCR Indexed</Overline>
                <TitleMedium color={theme.colors.success} style={styles.metricValue}>
                  {Math.round(ocrProgress * 100)}%
                </TitleMedium>
                <BodySmall color={theme.colors.onSurfaceVariant}>
                  {stats.ocrProcessedCount}/{ocrTotal}
                </BodySmall>
              </View>
              <ProgressRing
                progress={ocrProgress}
                size={48}
                strokeWidth={5}
                color={theme.colors.success}
                showPercentage={false}
              />
            </SurfaceCard>
          </Animated.View>
        </View>

        {/* ── Categorization coverage ── */}
        <Animated.View entering={FadeInDown.delay(260).springify()}>
          <SurfaceCard elevation={1} padding={14}>
            <View style={styles.coverageRow}>
              <View style={styles.coverageText}>
                <Overline color={theme.colors.onSurfaceVariant}>Categorized</Overline>
                <TitleMedium style={styles.metricValue}>
                  {Math.round(categorizedPercent * 100)}%
                </TitleMedium>
                <BodySmall color={theme.colors.onSurfaceVariant}>of library sorted</BodySmall>
              </View>
              <ProgressRing
                progress={categorizedPercent}
                size={52}
                strokeWidth={5}
                color={theme.colors.secondary}
                showPercentage={false}
              />
            </View>
          </SurfaceCard>
        </Animated.View>

        <SurfaceCard elevation={1} padding={14}>
          <Overline>Storage by month captured</Overline>
          {stats.monthly.map((m) => (
            <View key={m.month} style={styles.categoryRow}>
              <LabelMedium style={{ flex: 1 }}>{m.month}</LabelMedium>
              <BodySmall>{formatBytes(m.bytes)}</BodySmall>
            </View>
          ))}
          <BodySmall>
            {stats.groupCount} duplicate groups · {formatBytes(stats.removedBytes)} moved to trash
          </BodySmall>
          <BodySmall>Trash may still use device space.</BodySmall>
        </SurfaceCard>
        {/* ── Category breakdown ── */}
        <Animated.View entering={FadeInDown.delay(320).springify()}>
          <Overline color={theme.colors.onSurfaceVariant} style={styles.sectionLabel}>
            Category Breakdown
          </Overline>
          <SurfaceCard elevation={1} padding={14}>
            {!stats.totalScreenshots ? (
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
                    const config =
                      CATEGORIES[slug as keyof typeof CATEGORIES] || CATEGORIES.uncategorized;
                    const percentage =
                      stats.totalScreenshots > 0 ? (count / stats.totalScreenshots) * 100 : 0;

                    return (
                      <View key={slug} style={styles.categoryRow}>
                        <View style={[styles.catDot, { backgroundColor: config.color }]} />
                        <LabelMedium color={theme.colors.onSurface} style={{ flex: 1 }}>
                          {stats.breakdown.find((b) => b.slug === slug)?.name ?? config.name} ·{' '}
                          {formatBytes(stats.breakdown.find((b) => b.slug === slug)?.bytes ?? 0)}
                        </LabelMedium>
                        <BodySmall color={theme.colors.onSurfaceVariant}>
                          {count.toLocaleString()}
                        </BodySmall>
                        <BodySmall
                          color={theme.colors.onSurfaceVariant}
                          style={styles.percentLabel}
                        >
                          {Math.round(percentage)}%
                        </BodySmall>
                      </View>
                    );
                  })}
              </View>
            )}
          </SurfaceCard>
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  heroCard: {
    padding: 20,
    gap: 6,
  },
  heroValue: {
    fontWeight: '700',
    fontSize: 26,
    lineHeight: 34,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    gap: 4,
  },
  ocrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ocrText: {
    flex: 1,
    gap: 4,
  },
  metricValue: {
    fontWeight: '700',
    marginVertical: 2,
  },
  coverageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  coverageText: {
    flex: 1,
    gap: 4,
  },
  sectionLabel: {
    marginLeft: 2,
    marginTop: 4,
    marginBottom: -4,
  },
  categoryList: {
    gap: 14,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  percentLabel: {
    width: 32,
    textAlign: 'right',
  },
});
