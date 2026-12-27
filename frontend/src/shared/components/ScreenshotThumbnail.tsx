/**
 * SnapSort AI — ScreenshotThumbnail Component
 * Optimized image thumbnail with improved selection states and loading
 */

import React, { useCallback, useState } from 'react';
import { View, StyleSheet, Pressable, ViewStyle } from 'react-native';
import FastImage from 'react-native-fast-image';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  FadeIn,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { SkeletonLoader } from './SkeletonLoader';
import { LabelSmall } from './Typography';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING = { damping: 20, stiffness: 300 };

interface ScreenshotThumbnailProps {
  uri: string;
  width: number;
  height: number;
  onPress?: () => void;
  onLongPress?: () => void;
  selected?: boolean;
  selectionMode?: boolean;
  showCategory?: boolean;
  categoryColor?: string;
  categoryIcon?: string;
  isFavorite?: boolean;
  isDuplicate?: boolean;
  style?: ViewStyle;
  testID?: string;
}

export const ScreenshotThumbnail: React.FC<ScreenshotThumbnailProps> = ({
  uri,
  width,
  height,
  onPress,
  onLongPress,
  selected = false,
  selectionMode = false,
  showCategory = false,
  categoryColor,
  isFavorite = false,
  isDuplicate = false,
  style,
  testID,
}) => {
  const theme = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  React.useEffect(() => {
    setHasError(false);
    setIsLoading(true);
  }, [uri]);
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

  const handleLoad = useCallback(() => setIsLoading(false), []);
  const handleError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  const RADIUS = 14;

  return (
    <AnimatedPressable
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="button"
      style={[
        styles.container,
        { width, height, borderRadius: RADIUS },
        selected && {
          borderWidth: 2.5,
          borderColor: theme.colors.primary,
        },
        animatedStyle,
        style,
      ]}
    >
      {/* Image */}
      {!hasError ? (
        <FastImage
          key={uri}
          source={{ uri, priority: FastImage.priority.normal }}
          style={[StyleSheet.absoluteFill, { borderRadius: RADIUS }]}
          resizeMode={FastImage.resizeMode.cover}
          onLoad={handleLoad}
          onError={handleError}
        />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.errorPlaceholder,
            { backgroundColor: theme.colors.surfaceVariant, borderRadius: RADIUS },
          ]}
        >
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Path
              d="M4 16L8.586 11.414C9.367 10.633 10.633 10.633 11.414 11.414L16 16M14 14L15.586 12.414C16.367 11.633 17.633 11.633 18.414 12.414L20 14M14 8H14.01M6 20H18C19.105 20 20 19.105 20 18V6C20 4.895 19.105 4 18 4H6C4.895 4 4 4.895 4 6V18C4 19.105 4.895 20 6 20Z"
              stroke={theme.colors.onSurfaceVariant}
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      )}

      {/* Loading skeleton */}
      {isLoading && !hasError && (
        <View style={[StyleSheet.absoluteFill, { borderRadius: RADIUS, overflow: 'hidden' }]}>
          <SkeletonLoader width={width} height={height} borderRadius={RADIUS} />
        </View>
      )}

      {/* Selected overlay */}
      {selected && (
        <Animated.View
          entering={FadeIn.duration(150)}
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: `${theme.colors.primary}30`, borderRadius: RADIUS },
          ]}
        />
      )}

      {/* Selection checkbox */}
      {selectionMode && (
        <Animated.View entering={ZoomIn.duration(180).springify()} style={styles.checkboxOuter}>
          <View
            style={[
              styles.checkbox,
              {
                backgroundColor: selected ? theme.colors.primary : 'rgba(0,0,0,0.35)',
                borderColor: selected ? theme.colors.primary : 'rgba(255,255,255,0.7)',
              },
            ]}
          >
            {selected && (
              <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M5 13L9 17L19 7"
                  stroke="#FFFFFF"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            )}
          </View>
        </Animated.View>
      )}

      {/* Category indicator */}
      {showCategory && categoryColor && !selectionMode && (
        <View style={styles.categoryDot}>
          <View style={[styles.dot, { backgroundColor: categoryColor }]} />
        </View>
      )}

      {/* Favorite heart */}
      {isFavorite && !selectionMode && (
        <Animated.View entering={FadeIn.duration(200)} style={styles.favoriteBadge}>
          <Svg width={14} height={14} viewBox="0 0 24 24">
            <Path
              d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
              fill="#F43F5E"
            />
          </Svg>
        </Animated.View>
      )}

      {/* Duplicate badge */}
      {isDuplicate && !selectionMode && (
        <View style={styles.duplicateBadge}>
          <View style={[styles.duplicateIndicator, { backgroundColor: theme.colors.warning }]}>
            <LabelSmall color="#FFFFFF" style={styles.duplicateText}>
              DUP
            </LabelSmall>
          </View>
        </View>
      )}
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  errorPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOuter: {
    position: 'absolute',
    top: 7,
    right: 7,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryDot: {
    position: 'absolute',
    bottom: 7,
    left: 7,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  favoriteBadge: {
    position: 'absolute',
    bottom: 7,
    right: 7,
  },
  duplicateBadge: {
    position: 'absolute',
    top: 7,
    left: 7,
  },
  duplicateIndicator: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  duplicateText: {
    fontSize: 9,
    fontWeight: '700',
    lineHeight: 12,
  },
});
