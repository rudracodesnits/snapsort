import {useFocusEffect} from '@react-navigation/native'
/**
 * SnapSort AI — Category Screen
 * Grid view of all categories with improved visual hierarchy and progress indicators
 */

import React, { useCallback } from 'react';
import { View, StyleSheet, ScrollView, StatusBar } from 'react-native';
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../app/navigation/types';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { Category } from '@core/types';
import {
  SurfaceCard,
  HeadlineMedium,
  TitleSmall,
  BodySmall,
  LabelMedium,
  CategoryCardSkeleton,
} from '@shared/components';
import { useCategorizationStore } from '../index';

const AnimatedProgressBar: React.FC<{
  targetWidth: number;
  color: string;
  delay?: number;
}> = ({ targetWidth, color, delay = 0 }) => {
  const widthVal = useSharedValue(0);

  useFocusEffect(React.useCallback(() => {
    widthVal.value = 0;
    widthVal.value = withDelay(delay, withTiming(targetWidth, { duration: 700 }));
  }, [targetWidth, delay, widthVal]));

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${widthVal.value}%`,
  }));

  return (
    <Animated.View
      style={[styles.progressFill, { backgroundColor: color }, animatedStyle]}
    />
  );
};

interface CategoryScreenProps {}

export const CategoryScreen: React.FC<CategoryScreenProps> = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { categories, isLoading, loadCategories } = useCategorizationStore();

  useFocusEffect(useCallback(()=>{void loadCategories()},[loadCategories]));

  const totalScreenshots = categories.reduce(
    (sum: number, cat: Category) => sum + cat.screenshotCount,
    0,
  );

  const renderCategoryCard = useCallback(
    (category: Category, index: number) => (
      <Animated.View
        key={category.id}
        entering={FadeInDown.delay(index * 55).springify()}
      >
        <SurfaceCard
          onPress={() => navigation.navigate('CategoryDetail', { category })}
          elevation={1}
          padding={14}
          style={styles.categoryCard}
          testID={`category-${category.slug}`}
        >
          <View style={styles.cardRow}>
            {/* Color icon */}
            <View style={[styles.iconCircle, { backgroundColor: `${category.color}16` }]}>
              <View style={[styles.iconDot, { backgroundColor: category.color }]} />
            </View>

            {/* Text block */}
            <View style={styles.textBlock}>
              <TitleSmall style={{ fontWeight: '600' }}>{category.name}</TitleSmall>
              <BodySmall color={theme.colors.onSurfaceVariant}>
                {category.screenshotCount} screenshot{category.screenshotCount !== 1 ? 's' : ''}
              </BodySmall>
            </View>

            {/* Count badge + arrow */}
            <View style={styles.rightSlot}>
              <LabelMedium
                color={theme.colors.onSurfaceVariant}
                style={styles.percentLabel}
              >
                {totalScreenshots > 0
                  ? `${Math.round((category.screenshotCount / totalScreenshots) * 100)}%`
                  : '0%'}
              </LabelMedium>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M9 18L15 12L9 6"
                  stroke={theme.colors.onSurfaceVariant}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          </View>

          {/* Progress bar */}
          <View style={[styles.progressBg, { backgroundColor: theme.colors.outlineVariant }]}>
            <AnimatedProgressBar
              targetWidth={
                totalScreenshots > 0
                  ? (category.screenshotCount / totalScreenshots) * 100
                  : 0
              }
              color={category.color}
              delay={index * 70}
            />
          </View>
        </SurfaceCard>
      </Animated.View>
    ),
    [theme, totalScreenshots, navigation],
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
            paddingBottom: insets.bottom + 88,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <HeadlineMedium>Categories</HeadlineMedium>
          <BodySmall color={theme.colors.onSurfaceVariant}>
            {totalScreenshots.toLocaleString()} screenshots organized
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
  container: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
  },
  header: {
    gap: 4,
    marginBottom: 20,
  },
  categoryList: {
    gap: 10,
  },
  categoryCard: {
    gap: 10,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDot: {
    width: 14,
    height: 14,
    borderRadius: 4,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  percentLabel: {
    opacity: 0.7,
  },
  progressBg: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
});
