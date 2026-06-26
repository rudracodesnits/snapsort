/**
 * SnapSort AI — Shadow / Elevation System
 * Material Design 3 elevation levels
 */

import { ViewStyle, Platform } from 'react-native';

export interface ElevationStyle {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
}

const createShadow = (
  offsetY: number,
  shadowRadius: number,
  shadowOpacity: number,
  elevation: number,
): ViewStyle => ({
  ...Platform.select({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: offsetY },
      shadowOpacity,
      shadowRadius,
    },
    android: {
      elevation,
    },
  }),
});

export const shadows = {
  /** No elevation */
  none: createShadow(0, 0, 0, 0),
  /** Level 1 — Cards, minimal */
  sm: createShadow(1, 3, 0.06, 2),
  /** Level 2 — Raised cards, buttons */
  md: createShadow(2, 6, 0.08, 4),
  /** Level 3 — Floating elements */
  lg: createShadow(4, 12, 0.12, 8),
  /** Level 4 — Modals, bottom sheets */
  xl: createShadow(8, 24, 0.16, 12),
  /** Level 5 — Dialogs, overlays */
  xxl: createShadow(12, 32, 0.2, 16),
} as const;

export type ShadowToken = keyof typeof shadows;
