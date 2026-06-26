/**
 * SnapSort AI — AnimatedHeader Component
 * Collapsible header with parallax effect
 */

import React, { ReactNode } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@core/theme';
import { HeadlineMedium, BodySmall } from './Typography';

interface AnimatedHeaderProps {
  scrollY: SharedValue<number>;
  title: string;
  subtitle?: string;
  rightAction?: ReactNode;
  leftAction?: ReactNode;
  expandedHeight?: number;
  collapsedHeight?: number;
  style?: ViewStyle;
}

export const AnimatedHeader: React.FC<AnimatedHeaderProps> = ({
  scrollY,
  title,
  subtitle,
  rightAction,
  leftAction,
  expandedHeight = 140,
  collapsedHeight = 56,
  style,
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

  const titleExpandedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [0, scrollRange * 0.6],
      [1, 0],
      Extrapolation.CLAMP,
    );

    const translateY = interpolate(
      scrollY.value,
      [0, scrollRange],
      [0, -20],
      Extrapolation.CLAMP,
    );

    return { opacity, transform: [{ translateY }] };
  });

  const titleCollapsedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [scrollRange * 0.6, scrollRange],
      [0, 1],
      Extrapolation.CLAMP,
    );

    return { opacity };
  });

  const borderStyle = useAnimatedStyle(() => {
    const borderOpacity = interpolate(
      scrollY.value,
      [scrollRange - 10, scrollRange],
      [0, 1],
      Extrapolation.CLAMP,
    );

    return {
      borderBottomWidth: 1,
      borderBottomColor: `rgba(${theme.isDark ? '255,255,255' : '0,0,0'}, ${borderOpacity * 0.1})`,
    };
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
        borderStyle,
        style,
      ]}
    >
      {/* Expanded title */}
      <Animated.View style={[styles.expandedContent, titleExpandedStyle]}>
        <View style={styles.titleRow}>
          {leftAction && <View style={styles.leftAction}>{leftAction}</View>}
          <View style={styles.titleContainer}>
            <HeadlineMedium>{title}</HeadlineMedium>
            {subtitle && (
              <BodySmall color={theme.colors.onSurfaceVariant}>
                {subtitle}
              </BodySmall>
            )}
          </View>
          {rightAction && <View style={styles.rightAction}>{rightAction}</View>}
        </View>
      </Animated.View>

      {/* Collapsed title */}
      <Animated.View style={[styles.collapsedContent, titleCollapsedStyle]}>
        {leftAction && <View style={styles.leftAction}>{leftAction}</View>}
        <HeadlineMedium style={styles.collapsedTitle}>
          {title}
        </HeadlineMedium>
        {rightAction && <View style={styles.rightAction}>{rightAction}</View>}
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
    paddingBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  titleContainer: {
    flex: 1,
    gap: 4,
  },
  collapsedContent: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  collapsedTitle: {
    fontSize: 20,
  },
  rightAction: {
    marginLeft: 16,
  },
  leftAction: {
    marginRight: 16,
  },
});
