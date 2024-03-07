import { TextStyle } from 'react-native';

export type PaletteMode = 'light' | 'dark';

export interface ThemeFonts {
  regular: string;
  medium: string;
  bold: string;
}

export interface GrayShades {
  [shade: string]: string;
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
}

export interface CommonColors {
  red: string;
  black: string;
  white: string;
  error: string;
  gray: GrayShades;
}

export interface ThemePalette {
  primary: string;
  secondary: string;
  background: string;
  text: string;
  common: CommonColors;
}

export interface TypographyStyles {
  h1: TextStyle;
  h2: TextStyle;
  h3: TextStyle;
  h4: TextStyle;
  h5: TextStyle;
  h6: TextStyle;
  subtitle1: TextStyle;
  subtitle2: TextStyle;
  body1: TextStyle;
  body2: TextStyle;
  caption: TextStyle;
}
export interface AppTheme {
  palette: ThemePalette;
  fonts: ThemeFonts;
  typography: TypographyStyles;
}
