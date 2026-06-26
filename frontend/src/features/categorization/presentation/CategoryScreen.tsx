/**
 * SnapSort AI — Category Screen
 * Grid view of all categories with screenshot counts
 */

import React, { useCallback, useEffect } from 'react';
import { View, StyleSheet, Pressable, ScrollView, StatusBar } from 'react-native';
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { Category } from '@core/types';
import {
  GlassCard,
  HeadlineMedium,
  TitleSmall,
  BodySmall,
  CategoryCardSkeleton,
} from '@shared/components';
import { useCategorizationStore } from '../index';

const AnimatedProgressBar: React.FC<{
  targetWidth: number;
  color: string;
  delay?: number;
}> = ({ targetWidth, color, delay = 0 }) => {
  const widthVal = useSharedValue(0);

  useEffect(() => {
    widthVal.value = 0;
    widthVal.value = withDelay(
      delay,
      withTiming(targetWidth, { duration: 800 })
    );
  }, [targetWidth, delay, widthVal]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      width: `${widthVal.value}%`,
    };
  });

  return (
    <Animated.View
      style={[
        styles.progressFill,
        { backgroundColor: color },
        animatedStyle,
      ]}
    />
  );
};

interface CategoryScreenProps {
  onCategoryPress?: (category: Category) => void;
}

export const CategoryScreen: React.FC<CategoryScreenProps> = ({
  onCategoryPress,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { categories, isLoading, loadCategories } = useCategorizationStore();

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const totalScreenshots = categories.reduce(
    (sum: number, cat: Category) => sum + cat.screenshotCount,
    0,
  );

  const renderCategoryCard = useCallback(
    (category: Category, index: number) => (
      <Animated.View
        key={category.id}
        entering={FadeInDown.delay(index * 60).springify()}
      >
        <Pressable
          onPress={() => onCategoryPress?.(category)}
          style={styles.categoryPressable}
          testID={`category-${category.slug}`}
        >
          <GlassCard style={styles.categoryCard}>
            <View style={styles.categoryCardContent}>
              {/* Color icon circle */}
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: `${category.color}18` },
                ]}
              >
                <View
                  style={[
                    styles.iconDot,
                    { backgroundColor: category.color },
                  ]}
                />
              </View>

              {/* Text */}
              <View style={styles.categoryTextContainer}>
                <TitleSmall>{category.name}</TitleSmall>
                <BodySmall color={theme.colors.onSurfaceVariant}>
                  {category.screenshotCount} screenshot
                  {category.screenshotCount !== 1 ? 's' : ''}
                </BodySmall>
              </View>

              {/* Arrow */}
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M9 18L15 12L9 6"
                  stroke={theme.colors.onSurfaceVariant}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>

            {/* Progress bar */}
            <View
              style={[
                styles.progressBg,
                { backgroundColor: theme.colors.surfaceVariant },
              ]}
            >
              <AnimatedProgressBar
                targetWidth={totalScreenshots > 0 ? (category.screenshotCount / totalScreenshots) * 100 : 0}
                color={category.color}
                delay={index * 80}
              />
            </View>
          </GlassCard>
        </Pressable>
      </Animated.View>
    ),
    [theme, totalScreenshots, onCategoryPress],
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
            paddingBottom: insets.bottom + 80,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <HeadlineMedium>Categories</HeadlineMedium>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            {totalScreenshots} total screenshots organized
          </BodySmall>
        </View>

        {isLoading ? (
          <CategoryCardSkeleton count={6} />
        ) : (
          <View style={styles.categoryList}>
            {categories
              .filter((c: Category) => c.screenshotCount > 0 || c.slug !== 'uncategorized')
              .map((category: Category, index: number) => renderCategoryCard(category, index))}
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
  scrollContent: {
    paddingHorizontal: 16,
  },
  header: {
    gap: 4,
    marginBottom: 20,
  },
  categoryList: {
    gap: 12,
  },
  categoryPressable: {
    borderRadius: 20,
  },
  categoryCard: {
    gap: 12,
  },
  categoryCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  categoryTextContainer: {
    flex: 1,
    gap: 2,
  },
  progressBg: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
