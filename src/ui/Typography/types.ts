import appTheme from '@app/theme';
import { CommonColors, GrayShades } from '@app/theme/types';
import { StyleProp, TextProps, TextStyle } from 'react-native';

export type TypographyVariant = keyof typeof appTheme.typography;
export type CommonColorKeys =
  | `common.${keyof CommonColors}`
  | `common.gray[${keyof GrayShades}]`;
export type ColorProp =
  | 'primary'
  | 'secondary'
  | 'text'
  | CommonColorKeys
  | string;
export type TextAlignProp = 'auto' | 'left' | 'right' | 'center' | 'justify';

export interface TypographyProps extends TextProps {
  variant?: TypographyVariant;
  style?: StyleProp<TextStyle>;
  color?: ColorProp;
  align?: TextAlignProp;
}
