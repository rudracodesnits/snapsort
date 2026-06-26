/**
 * SnapSort AI — Material Design 3 Color System
 * HSL-based color tokens with semantic naming
 */

export const palette = {
  // Primary — Indigo
  primary50: '#EEF2FF',
  primary100: '#E0E7FF',
  primary200: '#C7D2FE',
  primary300: '#A5B4FC',
  primary400: '#818CF8',
  primary500: '#6366F1',
  primary600: '#4F46E5',
  primary700: '#4338CA',
  primary800: '#3730A3',
  primary900: '#312E81',

  // Secondary — Cyan
  secondary50: '#ECFEFF',
  secondary100: '#CFFAFE',
  secondary200: '#A5F3FC',
  secondary300: '#67E8F9',
  secondary400: '#22D3EE',
  secondary500: '#06B6D4',
  secondary600: '#0891B2',
  secondary700: '#0E7490',
  secondary800: '#155E75',
  secondary900: '#164E63',

  // Tertiary — Rose
  tertiary50: '#FFF1F2',
  tertiary100: '#FFE4E6',
  tertiary200: '#FECDD3',
  tertiary300: '#FDA4AF',
  tertiary400: '#FB7185',
  tertiary500: '#F43F5E',
  tertiary600: '#E11D48',
  tertiary700: '#BE123C',
  tertiary800: '#9F1239',
  tertiary900: '#881337',

  // Neutral
  neutral0: '#FFFFFF',
  neutral50: '#FAFAFA',
  neutral100: '#F5F5F5',
  neutral200: '#E5E5E5',
  neutral300: '#D4D4D4',
  neutral400: '#A3A3A3',
  neutral500: '#737373',
  neutral600: '#525252',
  neutral700: '#404040',
  neutral800: '#262626',
  neutral850: '#1C1C1E',
  neutral900: '#171717',
  neutral950: '#0A0A0A',

  // Semantic
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',

  // Transparent
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export interface ThemeColors {
  // Surface colors
  background: string;
  surface: string;
  surfaceVariant: string;
  surfaceElevated: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;

  // Content colors
  onBackground: string;
  onSurface: string;
  onSurfaceVariant: string;
  onSurfaceDisabled: string;

  // Primary
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;

  // Secondary
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;

  // Tertiary
  tertiary: string;
  onTertiary: string;

  // Semantic
  success: string;
  warning: string;
  error: string;
  info: string;
  onError: string;

  // UI elements
  outline: string;
  outlineVariant: string;
  divider: string;
  shadow: string;
  scrim: string;
  inverseSurface: string;
  inverseOnSurface: string;

  // Glass
  glassBg: string;
  glassBorder: string;

  // Skeleton
  skeletonBase: string;
  skeletonHighlight: string;

  // Tab bar
  tabBarBackground: string;
  tabBarActive: string;
  tabBarInactive: string;
}

export const lightColors: ThemeColors = {
  background: palette.neutral50,
  surface: palette.neutral0,
  surfaceVariant: palette.neutral100,
  surfaceElevated: palette.neutral0,
  surfaceContainer: '#F3F2F7',
  surfaceContainerHigh: '#ECEAF4',

  onBackground: palette.neutral900,
  onSurface: palette.neutral900,
  onSurfaceVariant: palette.neutral600,
  onSurfaceDisabled: palette.neutral400,

  primary: palette.primary600,
  onPrimary: palette.neutral0,
  primaryContainer: palette.primary100,
  onPrimaryContainer: palette.primary800,

  secondary: palette.secondary600,
  onSecondary: palette.neutral0,
  secondaryContainer: palette.secondary100,
  onSecondaryContainer: palette.secondary800,

  tertiary: palette.tertiary500,
  onTertiary: palette.neutral0,

  success: palette.success,
  warning: palette.warning,
  error: palette.error,
  info: palette.info,
  onError: palette.neutral0,

  outline: palette.neutral300,
  outlineVariant: palette.neutral200,
  divider: palette.neutral200,
  shadow: 'rgba(0, 0, 0, 0.08)',
  scrim: 'rgba(0, 0, 0, 0.32)',
  inverseSurface: palette.neutral800,
  inverseOnSurface: palette.neutral100,

  glassBg: 'rgba(255, 255, 255, 0.72)',
  glassBorder: 'rgba(255, 255, 255, 0.3)',

  skeletonBase: palette.neutral200,
  skeletonHighlight: palette.neutral100,

  tabBarBackground: 'rgba(255, 255, 255, 0.92)',
  tabBarActive: palette.primary600,
  tabBarInactive: palette.neutral400,
};

export const darkColors: ThemeColors = {
  background: palette.neutral950,
  surface: palette.neutral900,
  surfaceVariant: palette.neutral800,
  surfaceElevated: palette.neutral850,
  surfaceContainer: '#1D1B20',
  surfaceContainerHigh: '#2B2930',

  onBackground: palette.neutral100,
  onSurface: palette.neutral100,
  onSurfaceVariant: palette.neutral400,
  onSurfaceDisabled: palette.neutral600,

  primary: palette.primary400,
  onPrimary: palette.primary900,
  primaryContainer: palette.primary800,
  onPrimaryContainer: palette.primary200,

  secondary: palette.secondary400,
  onSecondary: palette.secondary900,
  secondaryContainer: palette.secondary800,
  onSecondaryContainer: palette.secondary200,

  tertiary: palette.tertiary400,
  onTertiary: palette.tertiary900,

  success: '#34D399',
  warning: '#FBBF24',
  error: '#F87171',
  info: '#60A5FA',
  onError: palette.neutral900,

  outline: palette.neutral700,
  outlineVariant: palette.neutral800,
  divider: palette.neutral800,
  shadow: 'rgba(0, 0, 0, 0.32)',
  scrim: 'rgba(0, 0, 0, 0.64)',
  inverseSurface: palette.neutral200,
  inverseOnSurface: palette.neutral800,

  glassBg: 'rgba(23, 23, 23, 0.72)',
  glassBorder: 'rgba(255, 255, 255, 0.08)',

  skeletonBase: palette.neutral800,
  skeletonHighlight: palette.neutral700,

  tabBarBackground: 'rgba(10, 10, 10, 0.92)',
  tabBarActive: palette.primary400,
  tabBarInactive: palette.neutral600,
};
