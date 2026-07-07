/**
 * SnapSort AI — GlassCard Component
 * Frosted glass / glassmorphism card — USE SPARINGLY.
 * Reserved for: hero stats, AI suggestion cards, promotional sections, CTAs.
 * For general cards, use SurfaceCard instead.
 */

import React, { ReactNode } from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { useTheme } from '@core/theme';

interface GlassCardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: 'light' | 'medium' | 'heavy';
  /** Animated shimmer border — for highlighted/active cards only */
  animated?: boolean;
  padding?: number;
  borderRadius?: number;
  testID?: string;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  style,
  intensity = 'medium',
  animated = false,
  padding = 16,
  borderRadius = 18,
  testID,
}) => {
  const theme = useTheme();
  const borderProgress = useSharedValue(0);

  React.useEffect(() => {
    if (animated) {
      borderProgress.value = withRepeat(
        withTiming(1, { duration: 3000 }),
        -1,
        true,
      );
    }
  }, [animated, borderProgress]);

  const animatedBorderStyle = useAnimatedStyle(() => {
    if (!animated) return {};
    const borderColor = interpolateColor(
      borderProgress.value,
      [0, 0.5, 1],
      [
        theme.isDark ? 'rgba(129,140,248,0.25)' : 'rgba(99,102,241,0.25)',
        theme.isDark ? 'rgba(167,139,250,0.25)' : 'rgba(139,92,246,0.25)',
        theme.isDark ? 'rgba(129,140,248,0.25)' : 'rgba(99,102,241,0.25)',
      ],
    );
    return { borderColor };
  });

  const getBackgroundOpacity = (): number => {
    switch (intensity) {
      case 'light':
        return theme.isDark ? 0.45 : 0.6;
      case 'medium':
        return theme.isDark ? 0.6 : 0.72;
      case 'heavy':
        return theme.isDark ? 0.8 : 0.88;
      default:
        return 0.72;
    }
  };

  const backgroundColor = theme.isDark
    ? `rgba(28, 28, 26, ${getBackgroundOpacity()})`
    : `rgba(255, 255, 255, ${getBackgroundOpacity()})`;

  const staticBorderColor = theme.isDark
    ? 'rgba(255, 255, 255, 0.07)'
    : 'rgba(255, 255, 255, 0.45)';

  return (
    <Animated.View
      testID={testID}
      style={[
        styles.container,
        {
          backgroundColor,
          borderColor: staticBorderColor,
          borderRadius,
          padding,
          ...theme.shadows.md,
        },
        animated && animatedBorderStyle,
        style,
      ]}
    >
      <View style={[styles.content]}>{children}</View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  content: {
    position: 'relative',
  },
});
