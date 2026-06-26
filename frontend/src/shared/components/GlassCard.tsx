/**
 * SnapSort AI — GlassCard Component
 * Frosted glass / glassmorphism card with blur effect and animated border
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
  borderRadius = 20,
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
      ['rgba(99, 102, 241, 0.3)', 'rgba(6, 182, 212, 0.3)', 'rgba(244, 63, 94, 0.3)'],
    );
    return { borderColor };
  });

  const getBackgroundOpacity = (): number => {
    switch (intensity) {
      case 'light':
        return theme.isDark ? 0.5 : 0.6;
      case 'medium':
        return theme.isDark ? 0.65 : 0.72;
      case 'heavy':
        return theme.isDark ? 0.8 : 0.85;
      default:
        return 0.72;
    }
  };

  const backgroundColor = theme.isDark
    ? `rgba(23, 23, 23, ${getBackgroundOpacity()})`
    : `rgba(255, 255, 255, ${getBackgroundOpacity()})`;

  const borderColor = theme.isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(255, 255, 255, 0.3)';

  return (
    <Animated.View
      testID={testID}
      style={[
        styles.container,
        {
          backgroundColor,
          borderColor,
          borderRadius,
          padding,
          ...theme.shadows.md,
        },
        animated && animatedBorderStyle,
        style,
      ]}
    >
      {/* Inner glow effect */}
      <View
        style={[
          styles.innerGlow,
          {
            borderRadius: borderRadius - 1,
            opacity: theme.isDark ? 0.03 : 0.08,
          },
        ]}
      />
      <View style={styles.content}>{children}</View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  innerGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
    pointerEvents: 'none',
  },
  content: {
    position: 'relative',
    zIndex: 1,
  },
});
