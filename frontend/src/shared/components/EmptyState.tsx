/**
 * SnapSort AI — EmptyState Component
 * Illustrated empty states for various scenarios
 */

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect, G } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { TitleMedium, BodyMedium } from './Typography';
import { Button } from './Button';

type EmptyStateVariant =
  | 'no-screenshots'
  | 'no-results'
  | 'no-duplicates'
  | 'no-collections'
  | 'no-favorites'
  | 'scan-required'
  | 'error';

interface EmptyStateProps {
  variant: EmptyStateVariant;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

const getDefaultContent = (variant: EmptyStateVariant) => {
  switch (variant) {
    case 'no-screenshots':
      return {
        title: 'No Screenshots Found',
        description: 'Start scanning your gallery to find and organize your screenshots.',
      };
    case 'no-results':
      return {
        title: 'No Results',
        description: 'Try a different search term or adjust your filters.',
      };
    case 'no-duplicates':
      return {
        title: 'No Duplicates Found',
        description: 'Great news! Your screenshot library is clean and duplicate-free.',
      };
    case 'no-collections':
      return {
        title: 'No Collections Yet',
        description: 'Create collections to organize your screenshots your way.',
      };
    case 'no-favorites':
      return {
        title: 'No Favorites',
        description: 'Heart screenshots you love to find them quickly here.',
      };
    case 'scan-required':
      return {
        title: 'Ready to Scan',
        description: 'Tap the button below to scan your gallery for screenshots.',
      };
    case 'error':
      return {
        title: 'Something Went Wrong',
        description: 'An unexpected error occurred. Please try again.',
      };
  }
};

const EmptyStateIllustration: React.FC<{
  variant: EmptyStateVariant;
  color: string;
  secondaryColor: string;
}> = ({ variant, color, secondaryColor }) => {
  const size = 120;

  const renderIllustration = () => {
    switch (variant) {
      case 'no-screenshots':
      case 'scan-required':
        return (
          <G>
            <Rect x="30" y="20" width="60" height="80" rx="8" fill={secondaryColor} />
            <Rect x="36" y="28" width="48" height="32" rx="4" fill={color} opacity={0.3} />
            <Circle cx="60" cy="80" r="8" fill={color} opacity={0.5} />
            <Path d="M44 48 L56 40 L68 52 L76 44" stroke={color} strokeWidth="2" fill="none" />
          </G>
        );
      case 'no-results':
        return (
          <G>
            <Circle cx="55" cy="55" r="28" stroke={color} strokeWidth="3" fill="none" opacity={0.5} />
            <Path d="M75 75 L95 95" stroke={color} strokeWidth="4" strokeLinecap="round" opacity={0.7} />
            <Path d="M45 50 L65 50" stroke={secondaryColor} strokeWidth="2" strokeLinecap="round" />
            <Path d="M45 58 L58 58" stroke={secondaryColor} strokeWidth="2" strokeLinecap="round" />
          </G>
        );
      case 'no-duplicates':
        return (
          <G>
            <Circle cx="60" cy="60" r="35" fill={color} opacity={0.15} />
            <Path d="M45 60 L55 70 L78 47" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </G>
        );
      case 'no-collections':
        return (
          <G>
            <Rect x="25" y="35" width="35" height="50" rx="6" fill={secondaryColor} />
            <Rect x="40" y="25" width="35" height="50" rx="6" fill={color} opacity={0.3} />
            <Rect x="55" y="40" width="35" height="50" rx="6" fill={secondaryColor} />
            <Path d="M70 55 L70 75 M60 65 L80 65" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          </G>
        );
      case 'no-favorites':
        return (
          <G>
            <Path
              d="M60 85 C45 75 25 60 25 45 C25 33 35 25 47 25 C53 25 58 28 60 32 C62 28 67 25 73 25 C85 25 95 33 95 45 C95 60 75 75 60 85 Z"
              fill={color}
              opacity={0.2}
              stroke={color}
              strokeWidth="2"
            />
          </G>
        );
      case 'error':
        return (
          <G>
            <Circle cx="60" cy="55" r="30" fill={color} opacity={0.15} />
            <Path d="M50 45 L70 65 M70 45 L50 65" stroke={color} strokeWidth="3" strokeLinecap="round" />
          </G>
        );
      default:
        return null;
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      {renderIllustration()}
    </Svg>
  );
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  variant,
  title: customTitle,
  description: customDescription,
  actionLabel,
  onAction,
  style,
}) => {
  const theme = useTheme();
  const defaults = getDefaultContent(variant);

  return (
    <View style={[styles.container, style]}>
      <Animated.View entering={FadeInUp.duration(400).springify()}>
        <EmptyStateIllustration
          variant={variant}
          color={theme.colors.primary}
          secondaryColor={theme.colors.surfaceVariant}
        />
      </Animated.View>

      <Animated.View
        entering={FadeInDown.duration(400).delay(100).springify()}
        style={styles.textContainer}
      >
        <TitleMedium align="center">
          {customTitle ?? defaults.title}
        </TitleMedium>
        <BodyMedium
          align="center"
          color={theme.colors.onSurfaceVariant}
          style={styles.description}
        >
          {customDescription ?? defaults.description}
        </BodyMedium>
      </Animated.View>

      {actionLabel && onAction && (
        <Animated.View entering={FadeInDown.duration(400).delay(200).springify()}>
          <Button
            title={actionLabel}
            onPress={onAction}
            variant="tonal"
            size="medium"
          />
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 20,
  },
  textContainer: {
    alignItems: 'center',
    gap: 8,
    maxWidth: 280,
  },
  description: {
    marginTop: 4,
  },
});
