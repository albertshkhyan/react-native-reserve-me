import { CommonColors, PaletteMode, ThemePalette } from '@app/theme/types';

const common: CommonColors = {
  red: '#ff0000',
  black: '#000000',
  white: '#ffffff',
  error: '#FF5733',
  gray: {
    50: '#FAFAFA',
    100: '#F1F1F3',
    200: '#EEEEEE',
    300: '#C9C9CB',
    400: '#A8ADB1',
    500: '#818181',
    600: '#959595',
    700: '#535353',
    800: '#424242',
    900: '#212121',
  },
};

const lightPalette: ThemePalette = {
  primary: '#1D1D1F',
  secondary: '#f8c102',
  background: '#ffffff',
  text: '#333333',
  common,
};

const darkPalette: ThemePalette = {
  primary: '#f8c102',
  secondary: '#1D1D1F',
  background: '#121212',
  text: '#ffffff',
  common,
};

export const getPalette = (mode: PaletteMode): ThemePalette => {
  return mode === 'light' ? lightPalette : darkPalette;
};
