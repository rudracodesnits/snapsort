/**
 * SnapSort AI — SearchBar Component
 * Premium search input with focus ring, smooth transitions, and clear animation
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  FadeIn,
  FadeOut,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { SEARCH } from '@core/constants';

const SPRING = { damping: 22, stiffness: 300 };

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit?: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onClear?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  style?: ViewStyle;
  testID?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  onSubmit,
  onFocus,
  onBlur,
  onClear,
  placeholder = 'Search screenshots...',
  autoFocus = false,
  style,
  testID,
}) => {
  const theme = useTheme();
  const inputRef = useRef<TextInput>(null);
  const [isFocused, setIsFocused] = useState(false);
  const focusProgress = useSharedValue(0);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    focusProgress.value = withSpring(1, SPRING);
    onFocus?.();
  }, [focusProgress, onFocus]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    focusProgress.value = withSpring(0, SPRING);
    onBlur?.();
  }, [focusProgress, onBlur]);

  const handleClear = useCallback(() => {
    onChangeText('');
    onClear?.();
    inputRef.current?.focus();
  }, [onChangeText, onClear]);

  const handleSubmit = useCallback(() => {
    if (value.length >= SEARCH.MIN_QUERY_LENGTH) {
      onSubmit?.(value);
    }
  }, [value, onSubmit]);

  const containerAnimatedStyle = useAnimatedStyle(() => {
    const borderColor = isFocused
      ? theme.colors.primary
      : theme.colors.outlineVariant;

    return {
      borderColor,
      backgroundColor: isFocused
        ? theme.colors.surface
        : theme.colors.surfaceContainer,
    };
  });

  const iconColor = isFocused ? theme.colors.primary : theme.colors.onSurfaceVariant;

  return (
    <Animated.View
      testID={testID}
      style={[
        styles.container,
        containerAnimatedStyle,
        style,
      ]}
    >
      {/* Search icon */}
      <View style={styles.iconLeft}>
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
          <Path
            d="M21 21L16.65 16.65M19 11C19 15.4183 15.4183 19 11 19C6.58172 19 3 15.4183 3 11C3 6.58172 6.58172 3 11 3C15.4183 3 19 6.58172 19 11Z"
            stroke={iconColor}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </View>

      {/* Text input */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onSubmitEditing={handleSubmit}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.onSurfaceVariant}
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search"
        accessibilityRole="search"
        style={[
          styles.input,
          {
            ...theme.typography.bodyMedium,
            color: theme.colors.onSurface,
          },
        ]}
      />

      {/* Clear button with animation */}
      {value.length > 0 && (
        <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)}>
          <Pressable
            onPress={handleClear}
            style={styles.clearButton}
            hitSlop={12}
            accessibilityLabel="Clear search"
            accessibilityRole="button"
          >
            <View style={[styles.clearIcon, { backgroundColor: theme.colors.onSurfaceVariant }]}>
              <Svg width={10} height={10} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M18 6L6 18M6 6L18 18"
                  stroke={theme.colors.surface}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              </Svg>
            </View>
          </Pressable>
        </Animated.View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  iconLeft: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
  },
  clearButton: {
    padding: 2,
    marginLeft: 6,
  },
  clearIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.55,
  },
});
