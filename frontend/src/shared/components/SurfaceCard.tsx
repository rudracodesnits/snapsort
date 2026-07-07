/**
 * SnapSort AI — SurfaceCard Component
 * Clean, minimal card for general content containers.
 * Replaces GlassCard as the default card — reserve GlassCard for accent/hero sections.
 */

import React, { ReactNode, useCallback } from 'react';
import { Pressable, ViewStyle, StyleProp } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '@core/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface SurfaceCardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  borderRadius?: number;
  /** When true, card is pressable with a scale feedback animation */
  onPress?: () => void;
  onLongPress?: () => void;
  /** Elevation level affects shadow intensity */
  elevation?: 0 | 1 | 2;
  testID?: string;
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  children,
  style,
  padding = 16,
  borderRadius = 16,
  onPress,
  onLongPress,
  elevation = 1,
  testID,
}) => {
  const theme = useTheme();
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    if (onPress) {
      scale.value = withSpring(0.98, { damping: 20, stiffness: 300 });
    }
  }, [onPress, scale]);

  const handlePressOut = useCallback(() => {
    if (onPress) {
      scale.value = withSpring(1, { damping: 20, stiffness: 300 });
    }
  }, [onPress, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const elevationShadow = elevation === 0
    ? {}
    : elevation === 1
    ? { ...theme.shadows.sm }
    : { ...theme.shadows.md };

  const cardStyle: ViewStyle = {
    backgroundColor: theme.colors.surface,
    borderRadius,
    padding,
    borderWidth: 1,
    borderColor: theme.colors.outlineVariant,
    ...elevationShadow,
  };

  if (onPress || onLongPress) {
    return (
      <AnimatedPressable
        testID={testID}
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[cardStyle, animatedStyle, style]}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return (
    <Animated.View
      testID={testID}
      style={[cardStyle, animatedStyle, style]}
    >
      {children}
    </Animated.View>
  );
};
