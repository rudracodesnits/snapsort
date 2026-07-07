/**
 * SnapSort AI — Refined Color System
 * Warm neutrals, intentional accent usage, WCAG-compliant
 */

export const palette = {
  // Primary — Indigo (unchanged, well-chosen)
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

  // Secondary — Violet (refined, harmonizes with primary)
  secondary50: '#F5F3FF',
  secondary100: '#EDE9FE',
  secondary200: '#DDD6FE',
  secondary300: '#C4B5FD',
  secondary400: '#A78BFA',
  secondary500: '#8B5CF6',
  secondary600: '#7C3AED',
  secondary700: '#6D28D9',
  secondary800: '#5B21B6',
  secondary900: '#4C1D95',

  // Tertiary — Rose (accent, used very sparingly)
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

  // Neutral — Warm (slightly warm, not cold gray)
  neutral0: '#FFFFFF',
  neutral50: '#FAFAF9',
  neutral100: '#F5F5F4',
  neutral150: '#EEEEEC',
  neutral200: '#E7E7E4',
  neutral300: '#D4D4CE',
  neutral400: '#A8A8A0',
  neutral500: '#78786E',
  neutral600: '#57574F',
  neutral700: '#3C3C34',
  neutral750: '#2E2E28',
  neutral800: '#232320',
  neutral850: '#1C1C1A',
  neutral900: '#141412',
  neutral950: '#0F0F0E',

  // Semantic
  success: '#10B981',
  successLight: '#34D399',
  warning: '#F59E0B',
  warningLight: '#FBBF24',
  error: '#EF4444',
  errorLight: '#F87171',
  info: '#3B82F6',
  infoLight: '#60A5FA',

  // Transparent
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export interface ThemeColors {
  // Page background
  background: string;
  backgroundSubtle: string;

  // Surface layers (cards, sheets)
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

  // Primary brand
  primary: string;
  primaryMuted: string;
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

  // Structural
  outline: string;
  outlineVariant: string;
  outlineSubtle: string;
  divider: string;
  shadow: string;
  scrim: string;
  inverseSurface: string;
  inverseOnSurface: string;

  // Glass (used sparingly for accent cards)
  glassBg: string;
  glassBorder: string;

  // Skeleton
  skeletonBase: string;
  skeletonHighlight: string;

  // Navigation
  tabBarBackground: string;
  tabBarActive: string;
  tabBarInactive: string;
  tabBarIndicator: string;
}

export const lightColors: ThemeColors = {
  background: palette.neutral50,
  backgroundSubtle: palette.neutral100,

  surface: palette.neutral0,
  surfaceVariant: palette.neutral100,
  surfaceElevated: palette.neutral0,
  surfaceContainer: palette.neutral100,
  surfaceContainerHigh: palette.neutral150,

  onBackground: palette.neutral900,
  onSurface: palette.neutral900,
  onSurfaceVariant: palette.neutral500,
  onSurfaceDisabled: palette.neutral300,

  primary: palette.primary600,
  primaryMuted: `${palette.primary600}14`,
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

  outline: palette.neutral200,
  outlineVariant: palette.neutral150,
  outlineSubtle: 'rgba(0,0,0,0.06)',
  divider: palette.neutral150,
  shadow: 'rgba(0, 0, 0, 0.07)',
  scrim: 'rgba(0, 0, 0, 0.32)',
  inverseSurface: palette.neutral800,
  inverseOnSurface: palette.neutral100,

  glassBg: 'rgba(255, 255, 255, 0.76)',
  glassBorder: 'rgba(255, 255, 255, 0.4)',

  skeletonBase: palette.neutral150,
  skeletonHighlight: palette.neutral100,

  tabBarBackground: 'rgba(250, 250, 249, 0.94)',
  tabBarActive: palette.primary600,
  tabBarInactive: palette.neutral400,
  tabBarIndicator: `${palette.primary600}18`,
};

export const darkColors: ThemeColors = {
  // Warm dark, not cold/pure black
  background: palette.neutral950,
  backgroundSubtle: palette.neutral900,

  surface: palette.neutral900,
  surfaceVariant: palette.neutral800,
  surfaceElevated: palette.neutral850,
  surfaceContainer: palette.neutral850,
  surfaceContainerHigh: palette.neutral800,

  onBackground: palette.neutral100,
  onSurface: palette.neutral100,
  onSurfaceVariant: palette.neutral400,
  onSurfaceDisabled: palette.neutral700,

  primary: palette.primary400,
  primaryMuted: `${palette.primary400}18`,
  onPrimary: palette.primary900,
  primaryContainer: palette.primary800,
  onPrimaryContainer: palette.primary200,

  secondary: palette.secondary400,
  onSecondary: palette.secondary900,
  secondaryContainer: palette.secondary800,
  onSecondaryContainer: palette.secondary200,

  tertiary: palette.tertiary400,
  onTertiary: palette.tertiary900,

  success: palette.successLight,
  warning: palette.warningLight,
  error: palette.errorLight,
  info: palette.infoLight,
  onError: palette.neutral900,

  outline: palette.neutral750,
  outlineVariant: palette.neutral800,
  outlineSubtle: 'rgba(255,255,255,0.05)',
  divider: palette.neutral800,
  shadow: 'rgba(0, 0, 0, 0.4)',
  scrim: 'rgba(0, 0, 0, 0.72)',
  inverseSurface: palette.neutral200,
  inverseOnSurface: palette.neutral800,

  glassBg: 'rgba(28, 28, 26, 0.82)',
  glassBorder: 'rgba(255, 255, 255, 0.07)',

  skeletonBase: palette.neutral800,
  skeletonHighlight: palette.neutral750,

  tabBarBackground: 'rgba(15, 15, 14, 0.94)',
  tabBarActive: palette.primary400,
  tabBarInactive: palette.neutral600,
  tabBarIndicator: `${palette.primary400}20`,
};
