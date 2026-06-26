/**
 * SnapSort AI — SearchBar Component
 * Animated search input with suggestions and voice support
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
  interpolate,
  FadeIn,
  FadeOut,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { ANIMATION, SEARCH } from '@core/constants';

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
  const focusAnimation = useSharedValue(0);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    focusAnimation.value = withSpring(1, ANIMATION.SPRING_CONFIG);
    onFocus?.();
  }, [focusAnimation, onFocus]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    focusAnimation.value = withSpring(0, ANIMATION.SPRING_CONFIG);
    onBlur?.();
  }, [focusAnimation, onBlur]);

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

    const scale = interpolate(focusAnimation.value, [0, 1], [1, 1.01]);

    return {
      borderColor,
      transform: [{ scale }],
    };
  });

  return (
    <Animated.View
      testID={testID}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surfaceContainer,
          borderRadius: 28,
        },
        containerAnimatedStyle,
        style,
      ]}
    >
      {/* Search icon */}
      <View style={styles.iconLeft}>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path
            d="M21 21L16.65 16.65M19 11C19 15.4183 15.4183 19 11 19C6.58172 19 3 15.4183 3 11C3 6.58172 6.58172 3 11 3C15.4183 3 19 6.58172 19 11Z"
            stroke={isFocused ? theme.colors.primary : theme.colors.onSurfaceVariant}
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
        style={[
          styles.input,
          theme.typography.bodyLarge,
          { color: theme.colors.onSurface },
        ]}
      />

      {/* Clear button */}
      {value.length > 0 && (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)}>
          <Pressable
            onPress={handleClear}
            style={styles.clearButton}
            hitSlop={8}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M18 6L6 18M6 6L18 18"
                stroke={theme.colors.onSurfaceVariant}
                strokeWidth={2}
                strokeLinecap="round"
              />
            </Svg>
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
    borderColor: 'transparent',
    paddingHorizontal: 16,
    height: 56,
  },
  iconLeft: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },
});
