/**
 * SnapSort AI — CategoryChip Component
 * Colored chip for displaying category tags
 */

import React, { useCallback } from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '@core/theme';
import { ANIMATION } from '@core/constants';
import { LabelMedium } from './Typography';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface CategoryChipProps {
  label: string;
  color: string;
  icon?: React.ReactNode;
  selected?: boolean;
  count?: number;
  onPress?: () => void;
  size?: 'small' | 'medium';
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
  style,
  testID,
}) => {
  const theme = useTheme();
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.95, ANIMATION.SPRING_CONFIG);
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, ANIMATION.SPRING_CONFIG);
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isSmall = size === 'small';

  return (
    <AnimatedPressable
      testID={testID}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected
            ? `${color}20`
            : theme.colors.surfaceContainer,
          borderColor: selected ? color : theme.colors.outlineVariant,
          paddingHorizontal: isSmall ? 10 : 14,
          paddingVertical: isSmall ? 4 : 8,
          borderRadius: isSmall ? 14 : 20,
        },
        animatedStyle,
        style,
      ]}
    >
      {/* Color dot */}
      <View
        style={[
          styles.colorDot,
          {
            backgroundColor: color,
            width: isSmall ? 6 : 8,
            height: isSmall ? 6 : 8,
            borderRadius: isSmall ? 3 : 4,
          },
        ]}
      />

      {/* Icon */}
      {icon && <View style={styles.icon}>{icon}</View>}

      {/* Label */}
      <LabelMedium
        color={selected ? color : theme.colors.onSurface}
        style={isSmall ? styles.smallLabel : undefined}
      >
        {label}
      </LabelMedium>

      {/* Count badge */}
      {count !== undefined && (
        <View
          style={[
            styles.countBadge,
            {
              backgroundColor: selected ? color : theme.colors.surfaceVariant,
            },
          ]}
        >
          <LabelMedium
            color={selected ? '#FFFFFF' : theme.colors.onSurfaceVariant}
            style={styles.countText}
          >
            {count > 999 ? '999+' : count.toString()}
          </LabelMedium>
        </View>
      )}
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 6,
  },
  colorDot: {
    // Dynamic styles applied inline
  },
  icon: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallLabel: {
    fontSize: 11,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    marginLeft: 2,
  },
  countText: {
    fontSize: 10,
  },
});
