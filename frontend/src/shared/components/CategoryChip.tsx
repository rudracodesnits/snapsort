/**
 * SnapSort AI — CategoryChip Component
 * Refined chip with adequate touch targets and cleaner visual states
 */

import React, { useCallback } from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '@core/theme';
import { LabelMedium, LabelSmall } from './Typography';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING = { damping: 20, stiffness: 300 };

type ChipVariant = 'outline' | 'filled' | 'subtle';
type ChipSize = 'small' | 'medium';

interface CategoryChipProps {
  label: string;
  color: string;
  icon?: React.ReactNode;
  selected?: boolean;
  count?: number;
  onPress?: () => void;
  size?: ChipSize;
  variant?: ChipVariant;
  style?: ViewStyle;
  testID?: string;
}

export const CategoryChip: React.FC<CategoryChipProps> = ({
  label,
  color,
  icon,
  selected = false,
  count,
  onPress,
  size = 'medium',
  variant = 'outline',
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

  const isSmall = size === 'small';
  const minHeight = isSmall ? 30 : 36; // Minimum touch target

  const getChipBackground = () => {
    if (selected) {
      if (variant === 'filled') return color;
      return `${color}20`;
    }
    if (variant === 'filled') return theme.colors.surfaceVariant;
    return theme.colors.surfaceContainer;
  };

  const getChipBorder = () => {
    if (selected) return color;
    if (variant === 'filled') return 'transparent';
    return theme.colors.outlineVariant;
  };

  const getLabelColor = () => {
    if (selected) {
      if (variant === 'filled') return '#FFFFFF';
      return color;
    }
    return theme.colors.onSurface;
  };

  return (
    <AnimatedPressable
      testID={testID}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label}${count !== undefined ? `, ${count}` : ''}`}
      style={[
        styles.chip,
        {
          backgroundColor: getChipBackground(),
          borderColor: getChipBorder(),
          minHeight,
          paddingHorizontal: isSmall ? 10 : 14,
          paddingVertical: isSmall ? 4 : 8,
          borderRadius: isSmall ? 8 : 10,
          borderWidth: variant === 'filled' ? 0 : 1,
        },
        animatedStyle,
        style,
      ]}
    >
      {/* Color indicator dot */}
      <View
        style={[
          styles.dot,
          {
            backgroundColor: color,
            width: isSmall ? 5 : 7,
            height: isSmall ? 5 : 7,
            borderRadius: isSmall ? 2.5 : 3.5,
          },
        ]}
      />

      {/* Icon */}
      {icon && <View style={styles.icon}>{icon}</View>}

      {/* Label */}
      {isSmall ? (
        <LabelSmall color={getLabelColor()}>{label}</LabelSmall>
      ) : (
        <LabelMedium color={getLabelColor()}>{label}</LabelMedium>
      )}

      {/* Count badge */}
      {count !== undefined && (
        <View
          style={[
            styles.countBadge,
            {
              backgroundColor: selected ? `${color}30` : theme.colors.outlineVariant,
            },
          ]}
        >
          <LabelSmall
            color={selected ? color : theme.colors.onSurfaceVariant}
            style={styles.countText}
          >
            {count > 999 ? '999+' : count.toString()}
          </LabelSmall>
        </View>
      )}
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  dot: {
    // Dynamic sizes applied inline
  },
  icon: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    marginLeft: 1,
  },
  countText: {
    fontSize: 10,
    lineHeight: 14,
  },
});
