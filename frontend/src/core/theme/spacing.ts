/**
 * SnapSort AI — Spacing System
 * 4px base grid with semantic section gap tokens
 */

export const spacing = {
  /** 0px */
  none: 0,
  /** 2px */
  xxs: 2,
  /** 4px */
  xs: 4,
  /** 8px */
  sm: 8,
  /** 12px */
  md: 12,
  /** 16px */
  lg: 16,
  /** 20px */
  xl: 20,
  /** 24px */
  xxl: 24,
  /** 32px */
  xxxl: 32,
  /** 40px */
  huge: 40,
  /** 48px */
  massive: 48,
  /** 64px */
  giant: 64,

  // Semantic spacing tokens
  /** Card inner padding — 16px */
  cardPadding: 16,
  /** Screen horizontal padding — 20px */
  screenHorizontal: 20,
  /** Gap between sections on a screen — 24px */
  sectionGap: 24,
  /** Gap between items in a list/grid — 12px */
  itemGap: 12,
  /** Gap between icon and label — 8px */
  iconLabelGap: 8,
} as const;

export const borderRadius = {
  /** 0px */
  none: 0,
  /** 4px */
  xs: 4,
  /** 6px */
  sm: 6,
  /** 10px */
  md: 10,
  /** 14px */
  lg: 14,
  /** 18px */
  xl: 18,
  /** 22px */
  xxl: 22,
  /** 28px — pill shape for chips and large buttons */
  pill: 28,
  /** 9999px — fully circular */
  full: 9999,
} as const;

export type SpacingToken = keyof typeof spacing;
export type BorderRadiusToken = keyof typeof borderRadius;
