/**
 * SnapSort AI — AnimatedHeader Component
 * Collapsible header with smooth transitions between expanded and collapsed states
 */

import React, { ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { HeadlineMedium, TitleMedium, BodySmall } from './Typography';

interface AnimatedHeaderProps {
  scrollY: SharedValue<number>;
  title: string;
  subtitle?: string;
  rightAction?: ReactNode;
  leftAction?: ReactNode;
  expandedHeight?: number;
  collapsedHeight?: number;
}

export const AnimatedHeader: React.FC<AnimatedHeaderProps> = ({
  scrollY,
  title,
  subtitle,
  rightAction,
  leftAction,
  expandedHeight = 120,
  collapsedHeight = 52,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const totalExpandedHeight = expandedHeight + insets.top;
  const totalCollapsedHeight = collapsedHeight + insets.top;
  const scrollRange = totalExpandedHeight - totalCollapsedHeight;

  const containerStyle = useAnimatedStyle(() => {
    const height = interpolate(
      scrollY.value,
      [0, scrollRange],
      [totalExpandedHeight, totalCollapsedHeight],
      Extrapolation.CLAMP,
    );
    return { height };
  });

  const backgroundStyle = useAnimatedStyle(() => {
    const borderOpacity = interpolate(
      scrollY.value,
      [scrollRange - 8, scrollRange],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: `rgba(${theme.isDark ? '255,255,255' : '0,0,0'}, ${borderOpacity * 0.12})`,
    };
  });

  const expandedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [0, scrollRange * 0.55],
      [1, 0],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      scrollY.value,
      [0, scrollRange],
      [0, -12],
      Extrapolation.CLAMP,
    );
    return { opacity, transform: [{ translateY }] };
  });

  const collapsedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [scrollRange * 0.55, scrollRange],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return { opacity };
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background,
          paddingTop: insets.top,
        },
        containerStyle,
        backgroundStyle,
      ]}
    >
      {/* Expanded state */}
      <Animated.View style={[styles.expandedContent, expandedStyle]}>
        <View style={styles.row}>
          {leftAction && <View style={styles.leftSlot}>{leftAction}</View>}
          <View style={styles.titleBlock}>
            <HeadlineMedium>{title}</HeadlineMedium>
            {subtitle && (
              <BodySmall color={theme.colors.onSurfaceVariant}>
                {subtitle}
              </BodySmall>
            )}
          </View>
          {rightAction && <View style={styles.rightSlot}>{rightAction}</View>}
        </View>
      </Animated.View>

      {/* Collapsed state — centered smaller title */}
      <Animated.View style={[styles.collapsedContent, collapsedStyle]}>
        {leftAction && <View style={styles.leftSlot}>{leftAction}</View>}
        <TitleMedium style={styles.collapsedTitle}>{title}</TitleMedium>
        {rightAction && <View style={styles.rightSlot}>{rightAction}</View>}
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    overflow: 'hidden',
  },
  expandedContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  collapsedContent: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  collapsedTitle: {
    flex: 1,
    fontWeight: '600',
  },
  leftSlot: {
    marginRight: 12,
  },
  rightSlot: {
    marginLeft: 12,
  },
});
