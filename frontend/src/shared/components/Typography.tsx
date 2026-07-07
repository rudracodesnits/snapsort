/**
 * SnapSort AI — Typography Components
 * Pre-styled text components following the refined type scale
 */

import React, { ReactNode } from 'react';
import { Text, TextStyle, TextProps } from 'react-native';
import { useTheme } from '@core/theme';

interface TypographyProps extends TextProps {
  children: ReactNode;
  color?: string;
  align?: TextStyle['textAlign'];
  numberOfLines?: number;
}

const createTextComponent = (variant: string) => {
  const Component: React.FC<TypographyProps> = ({
    children,
    color,
    align,
    style,
    ...rest
  }) => {
    const theme = useTheme();
    const typeStyle = theme.typography[variant as keyof typeof theme.typography];
    const textColor = color ?? theme.colors.onSurface;

    return (
      <Text
        style={[typeStyle, { color: textColor, textAlign: align }, style]}
        {...rest}
      >
        {children}
      </Text>
    );
  };

  Component.displayName = `Typography.${variant}`;
  return Component;
};

export const DisplayLarge = createTextComponent('displayLarge');
export const DisplayMedium = createTextComponent('displayMedium');
export const DisplaySmall = createTextComponent('displaySmall');
export const HeadlineLarge = createTextComponent('headlineLarge');
export const HeadlineMedium = createTextComponent('headlineMedium');
export const HeadlineSmall = createTextComponent('headlineSmall');
export const TitleLarge = createTextComponent('titleLarge');
export const TitleMedium = createTextComponent('titleMedium');
export const TitleSmall = createTextComponent('titleSmall');
export const BodyLarge = createTextComponent('bodyLarge');
export const BodyMedium = createTextComponent('bodyMedium');
export const BodySmall = createTextComponent('bodySmall');
export const LabelLarge = createTextComponent('labelLarge');
export const LabelMedium = createTextComponent('labelMedium');
export const LabelSmall = createTextComponent('labelSmall');

/** Overline — for section headers, category labels (uppercase + tracked) */
export const Overline = createTextComponent('overline');

/** Numeric — for large stat numbers, storage sizes */
export const Numeric = createTextComponent('numeric');

/**
 * Generic Typography component with variant prop
 */
interface GenericTypographyProps extends TypographyProps {
  variant?: keyof typeof variantMap;
}

const variantMap = {
  displayLarge: DisplayLarge,
  displayMedium: DisplayMedium,
  displaySmall: DisplaySmall,
  headlineLarge: HeadlineLarge,
  headlineMedium: HeadlineMedium,
  headlineSmall: HeadlineSmall,
  titleLarge: TitleLarge,
  titleMedium: TitleMedium,
  titleSmall: TitleSmall,
  bodyLarge: BodyLarge,
  bodyMedium: BodyMedium,
  bodySmall: BodySmall,
  labelLarge: LabelLarge,
  labelMedium: LabelMedium,
  labelSmall: LabelSmall,
  overline: Overline,
  numeric: Numeric,
} as const;

export const Typography: React.FC<GenericTypographyProps> = ({
  variant = 'bodyMedium',
  ...props
}) => {
  const Component = variantMap[variant];
  return <Component {...props} />;
};
