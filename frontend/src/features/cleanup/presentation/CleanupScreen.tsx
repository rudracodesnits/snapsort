import { useFocusEffect } from '@react-navigation/native';
/**
 * SnapSort AI — Cleanup Dashboard Screen
 * Storage usage visualization and cleanup recommendations with cleaner hierarchy
 */

import { Review } from './Review';
import React from 'react';
import { View, StyleSheet, ScrollView, StatusBar } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { formatBytes } from '@core/utils';
import { RecommendedDeletion } from '@core/types';
import {
  SurfaceCard,
  GlassCard,
  Button,
  ProgressRing,
  HeadlineMedium,
  TitleMedium,
  TitleSmall,
  BodyMedium,
  BodySmall,
  LabelMedium,
  Overline,
} from '@shared/components';
import { useCleanupStore } from '../index';

export const CleanupScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { stats, loadStats } = useCleanupStore();
  const [review, setReview] = React.useState<string[]>([]);

  useFocusEffect(
    React.useCallback(() => {
      loadStats();
    }, [loadStats]),
  );

  const getRecommendationConfig = (type: RecommendedDeletion['type']) => {
    switch (type) {
      case 'duplicate':
        return {
          color: theme.colors.warning,
          icon: (
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M8 16H6C4.9 16 4 15.1 4 14V6C4 4.9 4.9 4 6 4H14C15.1 4 16 4.9 16 6V8M10 20H18C19.1 20 20 19.1 20 18V10C20 8.9 19.1 8 18 8H10C8.9 8 8 8.9 8 10V18C8 19.1 8.9 20 10 20Z"
                stroke={theme.colors.warning}
                strokeWidth={2}
                strokeLinecap="round"
              />
            </Svg>
          ),
        };
      case 'old':
        return {
          color: theme.colors.info,
          icon: (
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 8V12L15 15M21 12C21 16.97 16.97 21 12 21C7.03 21 3 16.97 3 12C3 7.03 7.03 3 12 3C16.97 3 21 7.03 21 12Z"
                stroke={theme.colors.info}
                strokeWidth={2}
                strokeLinecap="round"
              />
            </Svg>
          ),
        };
      case 'large':
        return {
          color: theme.colors.error,
          icon: (
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M3 15L9 9L13 13L21 5M21 5H15M21 5V11"
                stroke={theme.colors.error}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          ),
        };
      default:
        return { color: theme.colors.primary, icon: null };
    }
  };

  if (!stats) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <StatusBar
          barStyle={theme.isDark ? 'light-content' : 'dark-content'}
          backgroundColor={theme.colors.background}
        />
        <View style={styles.loadingContainer}>
          <ProgressRing progress={0.5} size={44} showPercentage={false} />
          <BodyMedium color={theme.colors.onSurfaceVariant}>Analyzing storage...</BodyMedium>
        </View>
      </View>
    );
  }

  const totalSavings = stats.recommendedDeletions.reduce(
    (sum: number, r: RecommendedDeletion) => sum + r.potentialSavingsBytes,
    0,
  );

  const storagePercent =
    stats.totalSizeBytes > 0 ? Math.min(totalSavings / stats.totalSizeBytes, 1) : 0;

  const categorizedPercent =
    stats.totalScreenshots > 0 ? stats.categorizedCount / stats.totalScreenshots : 0;

  const ocrPercent =
    stats.totalScreenshots > 0 ? stats.ocrProcessedCount / stats.totalScreenshots : 0;

  const storageRingColor =
    storagePercent > 0.75
      ? theme.colors.error
      : storagePercent > 0.5
        ? theme.colors.warning
        : theme.colors.primary;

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
            paddingBottom: insets.bottom + 88,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <HeadlineMedium>Cleanup</HeadlineMedium>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            Storage analysis and recommendations
          </BodySmall>
        </View>

        {/* ── Storage overview card ── */}
        <Animated.View entering={FadeInDown.delay(80).springify()}>
          <GlassCard animated style={styles.overviewCard}>
            <View style={styles.overviewRow}>
              <View style={styles.ringContainer}>
                <ProgressRing
                  progress={storagePercent}
                  size={76}
                  strokeWidth={7}
                  color={storageRingColor}
                  showPercentage={false}
                />
                <View style={styles.ringLabel}>
                  <LabelMedium color={storageRingColor} style={{ fontWeight: '700' }}>
                    {Math.round(storagePercent * 100)}%
                  </LabelMedium>
                </View>
              </View>
              <View style={styles.overviewText}>
                <BodySmall color={theme.colors.onSurfaceVariant}>Indexed · % for review</BodySmall>
                <TitleMedium style={{ fontWeight: '700', marginTop: 2 }}>
                  {formatBytes(stats.totalSizeBytes)}
                </TitleMedium>
                <BodySmall color={theme.colors.onSurfaceVariant}>
                  {stats.totalScreenshots.toLocaleString()} screenshots
                </BodySmall>
                {totalSavings > 0 && (
                  <View
                    style={[styles.savingsBadge, { backgroundColor: `${theme.colors.success}14` }]}
                  >
                    <LabelMedium color={theme.colors.success} style={{ fontWeight: '600' }}>
                      Save up to {formatBytes(totalSavings)}
                    </LabelMedium>
                  </View>
                )}
              </View>
            </View>
          </GlassCard>
        </Animated.View>

        {/* ── Stats grid ── */}
        <View style={styles.statsGrid}>
          {[
            {
              label: 'Duplicates',
              value: stats.duplicateCount,
              sub: formatBytes(stats.duplicateSizeBytes),
              color: theme.colors.warning,
            },
            {
              label: 'Old Files',
              value: stats.oldScreenshotsCount,
              sub: formatBytes(stats.oldScreenshotsSizeBytes),
              color: theme.colors.info,
            },
            {
              label: 'Categorized',
              value: `${Math.round(categorizedPercent * 100)}%`,
              sub: 'sorted',
              color: theme.colors.success,
            },
            {
              label: 'OCR Done',
              value: `${Math.round(ocrPercent * 100)}%`,
              sub: 'indexed',
              color: theme.colors.secondary,
            },
          ].map((item, i) => (
            <Animated.View
              key={item.label}
              entering={FadeInDown.delay(160 + i * 60).springify()}
              style={styles.statItem}
            >
              <SurfaceCard elevation={1} padding={14} style={styles.statCard}>
                <Overline color={theme.colors.onSurfaceVariant}>{item.label}</Overline>
                <TitleMedium color={item.color} style={styles.statValue}>
                  {item.value}
                </TitleMedium>
                <BodySmall color={theme.colors.onSurfaceVariant}>{item.sub}</BodySmall>
              </SurfaceCard>
            </Animated.View>
          ))}
        </View>

        {/* ── Recommendations ── */}
        {stats.recommendedDeletions.length > 0 && (
          <View style={styles.recommendationsSection}>
            <Overline color={theme.colors.onSurfaceVariant} style={styles.sectionLabel}>
              Recommendations
            </Overline>

            {stats.recommendedDeletions.map((rec: RecommendedDeletion, index: number) => {
              const config = getRecommendationConfig(rec.type);
              return (
                <Animated.View
                  key={`rec-${index}`}
                  entering={FadeInDown.delay(300 + index * 80).springify()}
                >
                  <SurfaceCard elevation={1} padding={14} style={styles.recCard}>
                    <View style={styles.recRow}>
                      <View
                        style={[styles.recIconCircle, { backgroundColor: `${config.color}14` }]}
                      >
                        {config.icon}
                      </View>
                      <View style={styles.recText}>
                        <TitleSmall style={{ fontWeight: '600' }}>{rec.reason}</TitleSmall>
                        <BodySmall color={theme.colors.onSurfaceVariant}>
                          Save {formatBytes(rec.potentialSavingsBytes)}
                        </BodySmall>
                      </View>
                      <Button
                        title="Review"
                        onPress={() => setReview(rec.screenshotIds)}
                        variant="tonal"
                        size="small"
                      />
                    </View>
                  </SurfaceCard>
                </Animated.View>
              );
            })}

            <Button
              title={`Review all · ${formatBytes(totalSavings)}`}
              onPress={() => setReview(stats.recommendedDeletions.flatMap((r) => r.screenshotIds))}
              variant="filled"
              fullWidth
              style={styles.cleanAllButton}
            />
          </View>
        )}
      </ScrollView>
      {review.length > 0 && (
        <Review
          ids={review}
          close={() => {
            setReview([]);
            void loadStats();
          }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 16,
  },
  header: {
    gap: 4,
  },
  overviewCard: {
    padding: 20,
  },
  overviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  ringContainer: {
    position: 'relative',
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabel: {
    position: 'absolute',
  },
  overviewText: {
    flex: 1,
    gap: 3,
  },
  savingsBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statItem: {
    width: '47.5%',
  },
  statCard: {
    gap: 3,
  },
  statValue: {
    fontWeight: '700',
    marginVertical: 2,
  },
  recommendationsSection: {
    gap: 10,
  },
  sectionLabel: {
    marginLeft: 2,
    marginBottom: 2,
  },
  recCard: {},
  recRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recText: {
    flex: 1,
    gap: 2,
  },
  cleanAllButton: {
    marginTop: 4,
  },
});
