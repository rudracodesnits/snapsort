/**
 * SnapSort AI — Button Component
 * Refined button with proper touch targets, variants, and haptic animations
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
import { LabelLarge } from './Typography';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const SPRING = { damping: 18, stiffness: 280 };

type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated' | 'destructive';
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

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.95, SPRING);
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, SPRING);
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  // Minimum touch target — 44px
  const sizeConfig = {
    small: { height: 36, paddingH: 16, radius: 10 },
    medium: { height: 44, paddingH: 20, radius: 12 },
    large: { height: 52, paddingH: 28, radius: 14 },
  }[size];

  const getContainerStyle = (): ViewStyle => {
    const base: ViewStyle = {
      height: sizeConfig.height,
      borderRadius: sizeConfig.radius,
      paddingHorizontal: sizeConfig.paddingH,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      ...(fullWidth && { width: '100%' }),
      opacity: disabled ? 0.46 : 1,
    };

    switch (variant) {
      case 'filled':
        return {
          ...base,
          backgroundColor: disabled ? theme.colors.onSurfaceDisabled : theme.colors.primary,
        };
      case 'tonal':
        return {
          ...base,
          backgroundColor: disabled
            ? theme.colors.surfaceVariant
            : theme.colors.primaryContainer,
        };
      case 'outlined':
        return {
          ...base,
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          borderColor: disabled ? theme.colors.outlineVariant : theme.colors.outline,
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
          ...theme.shadows.sm,
        };
      case 'destructive':
        return {
          ...base,
          backgroundColor: disabled ? theme.colors.surfaceVariant : `${theme.colors.error}14`,
          borderWidth: 1,
          borderColor: disabled ? theme.colors.outlineVariant : `${theme.colors.error}40`,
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
      case 'destructive':
        return theme.colors.error;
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
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={[getContainerStyle(), animatedStyle, style]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <View style={styles.iconContainer}>{icon}</View>
          )}
          <LabelLarge color={textColor} style={styles.label}>
            {title}
          </LabelLarge>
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
  label: {
    fontWeight: '600',
  },
});
