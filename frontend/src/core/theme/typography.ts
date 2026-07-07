/**
 * SnapSort AI — Refined Typography System
 * Tighter scale, purposeful hierarchy, reduced letter-spacing noise
 */

import { TextStyle } from 'react-native';

export const fontFamily = {
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semiBold: 'Inter-SemiBold',
  bold: 'Inter-Bold',
  black: 'Inter-Black',
} as const;

export interface TypeScale {
  displayLarge: TextStyle;
  displayMedium: TextStyle;
  displaySmall: TextStyle;
  headlineLarge: TextStyle;
  headlineMedium: TextStyle;
  headlineSmall: TextStyle;
  titleLarge: TextStyle;
  titleMedium: TextStyle;
  titleSmall: TextStyle;
  bodyLarge: TextStyle;
  bodyMedium: TextStyle;
  bodySmall: TextStyle;
  labelLarge: TextStyle;
  labelMedium: TextStyle;
  labelSmall: TextStyle;
  overline: TextStyle;
  numeric: TextStyle;
}

export const typography: TypeScale = {
  // Display — reserved for hero numbers and splash screens
  displayLarge: {
    fontFamily: fontFamily.bold,
    fontSize: 48,
    lineHeight: 56,
    letterSpacing: -0.5,
  },
  displayMedium: {
    fontFamily: fontFamily.bold,
    fontSize: 38,
    lineHeight: 46,
    letterSpacing: -0.25,
  },
  displaySmall: {
    fontFamily: fontFamily.bold,
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.15,
  },

  // Headlines — screen titles and section hero text
  headlineLarge: {
    fontFamily: fontFamily.semiBold,
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: -0.2,
  },
  headlineMedium: {
    fontFamily: fontFamily.semiBold,
    fontSize: 22,
    lineHeight: 30,
    letterSpacing: -0.1,
  },
  headlineSmall: {
    fontFamily: fontFamily.semiBold,
    fontSize: 18,
    lineHeight: 26,
    letterSpacing: -0.05,
  },

  // Titles — card titles, list items, secondary navigation
  titleLarge: {
    fontFamily: fontFamily.semiBold,
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: 0,
  },
  titleMedium: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
  },
  titleSmall: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    lineHeight: 20,
    letterSpacing: 0,
  },

  // Body — reading text, descriptions
  bodyLarge: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.1,
  },
  bodyMedium: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0.1,
  },
  bodySmall: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 0.1,
  },

  // Labels — chips, buttons, metadata
  labelLarge: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.05,
  },
  labelMedium: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.05,
  },
  labelSmall: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.05,
  },

  // Overline — section headers, category labels above content
  overline: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },

  // Numeric — stat numbers, storage sizes, counts
  numeric: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
};
