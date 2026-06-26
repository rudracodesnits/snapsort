/**
 * SnapSort AI — Button Component
 * Material Design 3 button variants with haptic feedback and animations
 */

import React, { useCallback } from 'react';
import {
  Pressable,
  StyleSheet,
  ViewStyle,
  StyleProp,
  ActivityIndicator,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '@core/theme';
import { ANIMATION } from '@core/constants';
import { LabelLarge } from './Typography';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated';
type ButtonSize = 'small' | 'medium' | 'large';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'filled',
  size = 'medium',
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  testID,
}) => {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.96, ANIMATION.SPRING_CONFIG);
    opacity.value = withSpring(0.88, ANIMATION.SPRING_CONFIG);
  }, [scale, opacity]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
    opacity.value = withSpring(1, ANIMATION.SPRING_CONFIG);
  }, [scale, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const getContainerStyle = (): ViewStyle => {
    const base: ViewStyle = {
      borderRadius: size === 'small' ? 16 : size === 'large' ? 24 : 20,
      paddingHorizontal: size === 'small' ? 16 : size === 'large' ? 32 : 24,
      paddingVertical: size === 'small' ? 8 : size === 'large' ? 16 : 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      ...(fullWidth && { width: '100%' }),
    };

    switch (variant) {
      case 'filled':
        return {
          ...base,
          backgroundColor: disabled
            ? theme.colors.onSurfaceDisabled
            : theme.colors.primary,
        };
      case 'tonal':
        return {
          ...base,
          backgroundColor: disabled
            ? theme.colors.onSurfaceDisabled
            : theme.colors.primaryContainer,
        };
      case 'outlined':
        return {
          ...base,
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: disabled
            ? theme.colors.onSurfaceDisabled
            : theme.colors.outline,
        };
      case 'text':
        return {
          ...base,
          backgroundColor: 'transparent',
        };
      case 'elevated':
        return {
          ...base,
          backgroundColor: theme.colors.surfaceElevated,
          ...theme.shadows.md,
        };
      default:
        return base;
    }
  };

  const getTextColor = (): string => {
    if (disabled) return theme.colors.onSurfaceDisabled;

    switch (variant) {
      case 'filled':
        return theme.colors.onPrimary;
      case 'tonal':
        return theme.colors.onPrimaryContainer;
      case 'outlined':
      case 'text':
      case 'elevated':
        return theme.colors.primary;
      default:
        return theme.colors.onSurface;
    }
  };

  const textColor = getTextColor();

  return (
    <AnimatedPressable
      testID={testID}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      style={[getContainerStyle(), animatedStyle, style]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <View style={styles.iconContainer}>{icon}</View>
          )}
          <LabelLarge color={textColor}>{title}</LabelLarge>
          {icon && iconPosition === 'right' && (
            <View style={styles.iconContainer}>{icon}</View>
          )}
        </>
      )}
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
