/**
 * SnapSort AI — Theme Provider
 * Provides dark/light mode theming with system preference detection
 */

import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { ThemeColors, lightColors, darkColors } from './colors';
import { TypeScale, typography } from './typography';
import { spacing, borderRadius } from './spacing';
import { shadows } from './shadows';
import { useSettingsStore } from '@features/settings/presentation/SettingsStore';

export interface Theme {
  colors: ThemeColors;
  typography: TypeScale;
  spacing: typeof spacing;
  borderRadius: typeof borderRadius;
  shadows: typeof shadows;
  isDark: boolean;
}

const lightTheme: Theme = {
  colors: lightColors,
  typography,
  spacing,
  borderRadius,
  shadows,
  isDark: false,
};

const darkTheme: Theme = {
  colors: darkColors,
  typography,
  spacing,
  borderRadius,
  shadows,
  isDark: true,
};

const ThemeContext = createContext<Theme>(lightTheme);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const systemScheme = useColorScheme();
  const themePreference = useSettingsStore((state) => state.settings.theme);

  const theme = useMemo(() => {
    if (themePreference === 'system') {
      return systemScheme === 'dark' ? darkTheme : lightTheme;
    }
    return themePreference === 'dark' ? darkTheme : lightTheme;
  }, [themePreference, systemScheme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
};

/**
 * Hook to access the current theme
 */
export const useTheme = (): Theme => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

/**
 * Hook to access only theme colors
 */
export const useColors = (): ThemeColors => {
  const theme = useTheme();
  return theme.colors;
};

/**
 * Hook to check if dark mode is active
 */
export const useIsDark = (): boolean => {
  const theme = useTheme();
  return theme.isDark;
};
