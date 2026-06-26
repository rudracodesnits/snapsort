/**
 * SnapSort AI — Additional Shared Components
 * Badge, ProgressRing, FloatingActionButton, PullToRefresh, Toast
 */

import React, { useCallback, useEffect } from 'react';
import { View, StyleSheet, Pressable, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  withSequence,
  FadeInUp,
  FadeOutUp,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle as SvgCircle, Path } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { ANIMATION } from '@core/constants';
import { LabelSmall, LabelMedium, BodyMedium } from './Typography';

// ─── Badge ──────────────────────────────────────────────────────────

interface BadgeProps {
  count: number;
  maxCount?: number;
  color?: string;
  size?: 'small' | 'medium';
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  count,
  maxCount = 99,
  color,
  size = 'medium',
  style,
}) => {
  const theme = useTheme();
  const bgColor = color ?? theme.colors.error;
  const isSmall = size === 'small';

  if (count <= 0) return null;

  const displayCount = count > maxCount ? `${maxCount}+` : count.toString();

  return (
    <Animated.View
      entering={ZoomIn.springify()}
      style={[
        styles.badge,
        {
          backgroundColor: bgColor,
          minWidth: isSmall ? 16 : 20,
          height: isSmall ? 16 : 20,
          borderRadius: isSmall ? 8 : 10,
          paddingHorizontal: isSmall ? 4 : 6,
        },
        style,
      ]}
    >
      <LabelSmall
        color="#FFFFFF"
        style={{ fontSize: isSmall ? 9 : 11, fontWeight: '700' }}
      >
        {displayCount}
      </LabelSmall>
    </Animated.View>
  );
};

// ─── ProgressRing ───────────────────────────────────────────────────



interface ProgressRingProps {
  progress: number; // 0-1
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
  showPercentage?: boolean;
  style?: ViewStyle;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 64,
  strokeWidth = 6,
  color,
  backgroundColor,
  showPercentage = true,
  style,
}) => {
  const theme = useTheme();
  const ringColor = color ?? theme.colors.primary;
  const bgRingColor = backgroundColor ?? theme.colors.surfaceVariant;

  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - progress * circumference;

  return (
    <View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        {/* Background ring */}
        <SvgCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={bgRingColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress ring */}
        <SvgCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ringColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90, ${size / 2}, ${size / 2})`}
        />
      </Svg>
      {showPercentage && (
        <View style={styles.progressTextContainer}>
          <LabelMedium color={ringColor}>
            {Math.round(progress * 100)}%
          </LabelMedium>
        </View>
      )}
    </View>
  );
};

// ─── FloatingActionButton ───────────────────────────────────────────

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface FloatingActionButtonProps {
  onPress: () => void;
  icon: React.ReactNode;
  label?: string;
  color?: string;
  size?: 'small' | 'medium' | 'large';
  style?: ViewStyle;
  testID?: string;
}

export const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  onPress,
  icon,
  label,
  color,
  size = 'medium',
  style,
  testID,
}) => {
  const theme = useTheme();
  const bgColor = color ?? theme.colors.primary;
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.9, ANIMATION.SPRING_CONFIG);
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const dimensions = size === 'small' ? 40 : size === 'large' ? 64 : 56;

  return (
    <AnimatedPressable
      testID={testID}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.fab,
        {
          backgroundColor: bgColor,
          width: label ? undefined : dimensions,
          height: dimensions,
          borderRadius: label ? dimensions / 2 : dimensions / 2,
          paddingHorizontal: label ? 20 : 0,
          ...theme.shadows.lg,
        },
        animatedStyle,
        style,
      ]}
    >
      {icon}
      {label && (
        <LabelLargeText color={theme.colors.onPrimary}>{label}</LabelLargeText>
      )}
    </AnimatedPressable>
  );
};

const LabelLargeText: React.FC<{ color: string; children: React.ReactNode }> = ({
  color,
  children,
}) => <LabelMedium color={color} style={{ marginLeft: 8 }}>{children}</LabelMedium>;

// ─── Toast ──────────────────────────────────────────────────────────

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  message: string;
  variant?: ToastVariant;
  visible: boolean;
  onDismiss: () => void;
  duration?: number;
  style?: ViewStyle;
}

export const Toast: React.FC<ToastProps> = ({
  message,
  variant = 'info',
  visible,
  onDismiss,
  duration = 3000,
  style,
}) => {
  const theme = useTheme();

  useEffect(() => {
    if (visible) {
      const timer = setTimeout(onDismiss, duration);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [visible, duration, onDismiss]);

  if (!visible) return null;

  const getVariantColor = () => {
    switch (variant) {
      case 'success':
        return theme.colors.success;
      case 'error':
        return theme.colors.error;
      case 'warning':
        return theme.colors.warning;
      case 'info':
        return theme.colors.info;
    }
  };

  const iconColor = getVariantColor();

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(15)}
      exiting={FadeOutUp.duration(200)}
      style={[
        styles.toast,
        {
          backgroundColor: theme.colors.inverseSurface,
          borderLeftColor: iconColor,
          ...theme.shadows.lg,
        },
        style,
      ]}
    >
      <View style={[styles.toastIconDot, { backgroundColor: iconColor }]} />
      <BodyMedium color={theme.colors.inverseOnSurface} style={styles.toastMessage}>
        {message}
      </BodyMedium>
      <Pressable onPress={onDismiss} hitSlop={8} style={styles.toastDismiss}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path
            d="M18 6L6 18M6 6L18 18"
            stroke={theme.colors.inverseOnSurface}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </Pressable>
    </Animated.View>
  );
};

// ─── PullToRefresh ──────────────────────────────────────────────────

interface PullToRefreshProps {
  refreshing: boolean;
  onRefresh: () => void;
  children: React.ReactNode;
  style?: ViewStyle;
}

export const PullToRefresh: React.FC<PullToRefreshProps> = ({
  refreshing,
  onRefresh: _onRefresh,
  children,
  style,
}) => {
  const theme = useTheme();
  const spinValue = useSharedValue(0);

  useEffect(() => {
    if (refreshing) {
      spinValue.value = withSequence(
        withTiming(360, { duration: 800 }),
        withTiming(0, { duration: 0 }),
      );
    }
  }, [refreshing, spinValue]);

  return (
    <View style={[styles.pullToRefresh, style]}>
      {refreshing && (
        <Animated.View style={styles.refreshIndicator}>
          <ProgressRing
            progress={0.75}
            size={32}
            strokeWidth={3}
            showPercentage={false}
            color={theme.colors.primary}
          />
        </Animated.View>
      )}
      {children}
    </View>
  );
};

// ─── Styles ─────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Badge
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ProgressRing
  progressTextContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    zIndex: 50,
  },

  // Toast
  toast: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    zIndex: 999,
    gap: 10,
  },
  toastIconDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  toastMessage: {
    flex: 1,
  },
  toastDismiss: {
    padding: 4,
  },

  // PullToRefresh
  pullToRefresh: {
    flex: 1,
  },
  refreshIndicator: {
    alignItems: 'center',
    paddingVertical: 16,
  },
});
