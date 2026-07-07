/**
 * SnapSort AI — EmptyState Component
 * Refined empty states with clearer hierarchy and better illustrations
 */

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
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
        description: 'Scan your gallery to find and organize your screenshots.',
      };
    case 'no-results':
      return {
        title: 'No Results',
        description: 'Try a different search term or adjust your filters.',
      };
    case 'no-duplicates':
      return {
        title: "You're All Clean",
        description: "Great news — your screenshot library is free of duplicates.",
      };
    case 'no-collections':
      return {
        title: 'No Collections Yet',
        description: 'Create collections to organize your screenshots your way.',
      };
    case 'no-favorites':
      return {
        title: 'No Favorites',
        description: 'Long-press any screenshot and mark it as favorite.',
      };
    case 'scan-required':
      return {
        title: 'Ready to Organize',
        description: 'Scan your gallery to let SnapSort index and categorize your screenshots.',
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
  bgColor: string;
}> = ({ variant, color, bgColor }) => {
  const size = 100;

  const renderIllustration = () => {
    switch (variant) {
      case 'no-screenshots':
      case 'scan-required':
        return (
          <G>
            <Rect x="28" y="22" width="52" height="68" rx="8" fill={bgColor} />
            <Rect x="34" y="30" width="40" height="28" rx="4" fill={color} opacity={0.25} />
            <Circle cx="54" cy="72" r="7" fill={color} opacity={0.4} />
            <Path d="M38 46 L50 38 L62 48 L68 42" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {/* Scan lines */}
            <Path d="M22 28 L22 22 L28 22" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Path d="M78 28 L78 22 L72 22" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Path d="M22 78 L22 84 L28 84" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Path d="M78 78 L78 84 L72 84" stroke={color} strokeWidth="2" strokeLinecap="round" />
          </G>
        );
      case 'no-results':
        return (
          <G>
            <Circle cx="48" cy="48" r="26" stroke={color} strokeWidth="3" fill="none" opacity={0.4} />
            <Path d="M67 67 L84 84" stroke={color} strokeWidth="4" strokeLinecap="round" opacity={0.7} />
            {/* X mark inside */}
            <Path d="M40 42 L56 56 M56 42 L40 56" stroke={color} strokeWidth="2.5" strokeLinecap="round" opacity={0.6} />
          </G>
        );
      case 'no-duplicates':
        return (
          <G>
            <Circle cx="54" cy="54" r="32" fill={color} opacity={0.1} />
            <Circle cx="54" cy="54" r="32" stroke={color} strokeWidth="2" fill="none" opacity={0.25} />
            {/* Checkmark */}
            <Path d="M40 54 L49 63 L70 42" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </G>
        );
      case 'no-collections':
        return (
          <G>
            <Rect x="18" y="36" width="32" height="44" rx="6" fill={bgColor} />
            <Rect x="35" y="24" width="32" height="44" rx="6" fill={color} opacity={0.2} />
            <Rect x="50" y="38" width="32" height="44" rx="6" fill={bgColor} />
            {/* Plus icon on front card */}
            <Path d="M66 55 L66 73 M57 64 L75 64" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          </G>
        );
      case 'no-favorites':
        return (
          <G>
            <Path
              d="M54 82 C38 72 18 56 18 40 C18 28 28 20 40 20 C46 20 51 23 54 27 C57 23 62 20 68 20 C80 20 90 28 90 40 C90 56 70 72 54 82 Z"
              fill={color}
              opacity={0.15}
              stroke={color}
              strokeWidth="2"
            />
          </G>
        );
      case 'error':
        return (
          <G>
            <Circle cx="54" cy="50" r="28" fill={color} opacity={0.12} />
            <Circle cx="54" cy="50" r="28" stroke={color} strokeWidth="2" fill="none" opacity={0.3} />
            <Path d="M54 37 L54 54" stroke={color} strokeWidth="3" strokeLinecap="round" />
            <Circle cx="54" cy="63" r="2.5" fill={color} />
          </G>
        );
      default:
        return null;
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 108 108">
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
      <Animated.View entering={FadeInDown.delay(0).duration(400).springify()} style={styles.illustration}>
        <EmptyStateIllustration
          variant={variant}
          color={theme.colors.primary}
          bgColor={theme.colors.surfaceVariant}
        />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(80).duration(400).springify()} style={styles.textContainer}>
        <TitleMedium align="center" style={styles.title}>
          {customTitle ?? defaults.title}
        </TitleMedium>
        <BodyMedium align="center" color={theme.colors.onSurfaceVariant}>
          {customDescription ?? defaults.description}
        </BodyMedium>
      </Animated.View>

      {actionLabel && onAction && (
        <Animated.View entering={FadeInDown.delay(160).duration(400).springify()}>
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
  illustration: {
    marginBottom: 4,
  },
  textContainer: {
    alignItems: 'center',
    gap: 8,
    maxWidth: 260,
  },
  title: {
    fontWeight: '600',
  },
});
