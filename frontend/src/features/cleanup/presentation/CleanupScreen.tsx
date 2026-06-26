/**
 * SnapSort AI — Cleanup Dashboard Screen
 * Storage usage visualization and cleanup recommendations
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView, StatusBar } from 'react-native';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { formatBytes } from '@core/utils';
import { RecommendedDeletion } from '@core/types';
import {
  GlassCard,
  Button,
  ProgressRing,
  HeadlineMedium,
  HeadlineSmall,
  TitleMedium,
  TitleSmall,
  BodyMedium,
  BodySmall,
  LabelMedium,
} from '@shared/components';
import { useCleanupStore } from '../index';

export const CleanupScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {
    stats,
    isCleaningUp,
    loadStats,
    executeRecommendation,
    executeFullCleanup,
  } = useCleanupStore();

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const getRecommendationIcon = (type: RecommendedDeletion['type']) => {
    switch (type) {
      case 'duplicate':
        return (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
              d="M8 16H6C4.9 16 4 15.1 4 14V6C4 4.9 4.9 4 6 4H14C15.1 4 16 4.9 16 6V8M10 20H18C19.1 20 20 19.1 20 18V10C20 8.9 19.1 8 18 8H10C8.9 8 8 8.9 8 10V18C8 19.1 8.9 20 10 20Z"
              stroke={theme.colors.warning}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
        );
      case 'old':
        return (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
              d="M12 8V12L15 15M21 12C21 16.97 16.97 21 12 21C7.03 21 3 16.97 3 12C3 7.03 7.03 3 12 3C16.97 3 21 7.03 21 12Z"
              stroke={theme.colors.info}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
        );
      case 'large':
        return (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
              d="M3 15L9 9L13 13L21 5M21 5H15M21 5V11"
              stroke={theme.colors.error}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        );
      default:
        return null;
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
          <ProgressRing progress={0.5} size={48} showPercentage={false} />
          <BodyMedium color={theme.colors.onSurfaceVariant}>
            Analyzing storage...
          </BodyMedium>
        </View>
      </View>
    );
  }

  const totalSavings = stats.recommendedDeletions.reduce(
    (sum: number, r: RecommendedDeletion) => sum + r.potentialSavingsBytes,
    0,
  );

  const storagePercent = stats.totalSizeBytes > 0
    ? Math.min(stats.totalSizeBytes / (1024 * 1024 * 1024), 1) // Relative to 1GB
    : 0;

  const categorizedPercent = stats.totalScreenshots > 0
    ? stats.categorizedCount / stats.totalScreenshots
    : 0;

  const ocrPercent = stats.totalScreenshots > 0
    ? stats.ocrProcessedCount / stats.totalScreenshots
    : 0;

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
        <HeadlineMedium style={styles.title}>Cleanup</HeadlineMedium>

        {/* Storage Overview Card */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <GlassCard animated style={styles.overviewCard}>
            <View style={styles.overviewContent}>
              <ProgressRing
                progress={storagePercent}
                size={80}
                strokeWidth={8}
                color={
                  storagePercent > 0.8
                    ? theme.colors.error
                    : theme.colors.primary
                }
              />
              <View style={styles.overviewText}>
                <HeadlineSmall>
                  {formatBytes(stats.totalSizeBytes)}
                </HeadlineSmall>
                <BodySmall color={theme.colors.onSurfaceVariant}>
                  {stats.totalScreenshots.toLocaleString()} screenshots
                </BodySmall>
                {totalSavings > 0 && (
                  <LabelMedium color={theme.colors.success}>
                    Save up to {formatBytes(totalSavings)}
                  </LabelMedium>
                )}
              </View>
            </View>
          </GlassCard>
        </Animated.View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.statItem}>
            <GlassCard padding={14}>
              <LabelMedium color={theme.colors.onSurfaceVariant}>
                Duplicates
              </LabelMedium>
              <TitleMedium color={theme.colors.warning}>
                {stats.duplicateCount}
              </TitleMedium>
              <BodySmall color={theme.colors.onSurfaceVariant}>
                {formatBytes(stats.duplicateSizeBytes)}
              </BodySmall>
            </GlassCard>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(250).springify()} style={styles.statItem}>
            <GlassCard padding={14}>
              <LabelMedium color={theme.colors.onSurfaceVariant}>
                Old
              </LabelMedium>
              <TitleMedium color={theme.colors.info}>
                {stats.oldScreenshotsCount}
              </TitleMedium>
              <BodySmall color={theme.colors.onSurfaceVariant}>
                {formatBytes(stats.oldScreenshotsSizeBytes)}
              </BodySmall>
            </GlassCard>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.statItem}>
            <GlassCard padding={14}>
              <LabelMedium color={theme.colors.onSurfaceVariant}>
                Categorized
              </LabelMedium>
              <TitleMedium color={theme.colors.success}>
                {Math.round(categorizedPercent * 100)}%
              </TitleMedium>
              <ProgressRing
                progress={categorizedPercent}
                size={32}
                strokeWidth={3}
                showPercentage={false}
                color={theme.colors.success}
              />
            </GlassCard>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(350).springify()} style={styles.statItem}>
            <GlassCard padding={14}>
              <LabelMedium color={theme.colors.onSurfaceVariant}>
                OCR
              </LabelMedium>
              <TitleMedium color={theme.colors.secondary}>
                {Math.round(ocrPercent * 100)}%
              </TitleMedium>
              <ProgressRing
                progress={ocrPercent}
                size={32}
                strokeWidth={3}
                showPercentage={false}
                color={theme.colors.secondary}
              />
            </GlassCard>
          </Animated.View>
        </View>

        {/* Recommendations */}
        {stats.recommendedDeletions.length > 0 && (
          <View style={styles.recommendationsSection}>
            <TitleSmall style={styles.sectionTitle}>
              Recommendations
            </TitleSmall>

            {stats.recommendedDeletions.map((rec: RecommendedDeletion, index: number) => (
              <Animated.View
                key={`rec-${index}`}
                entering={FadeInRight.delay(400 + index * 100).springify()}
              >
                <GlassCard style={styles.recommendationCard}>
                  <View style={styles.recContent}>
                    <View style={styles.recIcon}>
                      {getRecommendationIcon(rec.type)}
                    </View>
                    <View style={styles.recText}>
                      <TitleSmall>{rec.reason}</TitleSmall>
                      <BodySmall color={theme.colors.onSurfaceVariant}>
                        Save {formatBytes(rec.potentialSavingsBytes)}
                      </BodySmall>
                    </View>
                    <Button
                      title="Clean"
                      onPress={() => executeRecommendation(rec)}
                      variant="tonal"
                      size="small"
                      loading={isCleaningUp}
                    />
                  </View>
                </GlassCard>
              </Animated.View>
            ))}

            <Button
              title={`Clean All (Save ${formatBytes(totalSavings)})`}
              onPress={executeFullCleanup}
              variant="filled"
              fullWidth
              loading={isCleaningUp}
              style={styles.cleanAllButton}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  title: {
    marginBottom: 20,
  },
  overviewCard: {
    marginBottom: 16,
  },
  overviewContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  overviewText: {
    flex: 1,
    gap: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statItem: {
    width: '47%',
  },
  recommendationsSection: {
    gap: 12,
  },
  sectionTitle: {
    marginBottom: 4,
  },
  recommendationCard: {
    marginBottom: 8,
  },
  recContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recText: {
    flex: 1,
    gap: 2,
  },
  cleanAllButton: {
    marginTop: 8,
  },
});
