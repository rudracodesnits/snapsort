/**
 * SnapSort AI — SkeletonLoader Component
 * Shimmer effect loading placeholder
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '@core/theme';

interface SkeletonLoaderProps {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  width,
  height,
  borderRadius = 8,
  style,
}) => {
  const theme = useTheme();
  const shimmerProgress = useSharedValue(0);

  useEffect(() => {
    shimmerProgress.value = withRepeat(
      withTiming(1, {
        duration: 1200,
        easing: Easing.bezier(0.4, 0, 0.6, 1),
      }),
      -1,
      false,
    );
  }, [shimmerProgress]);

  const animatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      shimmerProgress.value,
      [0, 0.5, 1],
      [0.3, 0.7, 0.3],
    );

    return { opacity };
  });

  return (
    <Animated.View
      style={[
        {
          width: typeof width === 'number' ? width : undefined,
          height,
          borderRadius,
          backgroundColor: theme.colors.skeletonBase,
        },
        typeof width === 'string' && {
          width: width as unknown as number, // percentage widths
        },
        animatedStyle,
        style,
      ]}
    />
  );
};

/**
 * Pre-built skeleton layouts for common patterns
 */

interface SkeletonGroupProps {
  count?: number;
  style?: ViewStyle;
}

export const ScreenshotGridSkeleton: React.FC<SkeletonGroupProps> = ({
  count = 9,
  style,
}) => {
  return (
    <View style={[styles.grid, style]}>
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonLoader
          key={`skeleton-grid-${index}`}
          width={110}
          height={195}
          borderRadius={12}
          style={styles.gridItem}
        />
      ))}
    </View>
  );
};

export const CategoryCardSkeleton: React.FC<SkeletonGroupProps> = ({
  count = 4,
  style,
}) => {
  return (
    <View style={[styles.cardList, style]}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={`skeleton-category-${index}`} style={styles.categoryCard}>
          <SkeletonLoader width={48} height={48} borderRadius={24} />
          <View style={styles.categoryCardText}>
            <SkeletonLoader width={100} height={16} borderRadius={8} />
            <SkeletonLoader width={60} height={12} borderRadius={6} />
          </View>
        </View>
      ))}
    </View>
  );
};

export const SearchResultSkeleton: React.FC<SkeletonGroupProps> = ({
  count = 5,
  style,
}) => {
  return (
    <View style={[styles.resultList, style]}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={`skeleton-result-${index}`} style={styles.resultItem}>
          <SkeletonLoader width={80} height={80} borderRadius={12} />
          <View style={styles.resultText}>
            <SkeletonLoader width={180} height={16} borderRadius={8} />
            <SkeletonLoader width={120} height={12} borderRadius={6} />
            <SkeletonLoader width={140} height={12} borderRadius={6} />
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    padding: 4,
  },
  gridItem: {
    flex: 1,
    minWidth: 100,
  },
  cardList: {
    gap: 12,
    padding: 16,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  categoryCardText: {
    gap: 8,
  },
  resultList: {
    gap: 16,
    padding: 16,
  },
  resultItem: {
    flexDirection: 'row',
    gap: 12,
  },
  resultText: {
    flex: 1,
    gap: 8,
    justifyContent: 'center',
  },
});
