import { createContext, useContext } from 'react';
import appTheme from '@app/theme';
import {AppTheme, PaletteMode} from '@app/theme/types';

interface ThemeContextType {
    theme: AppTheme;
    mode: PaletteMode,
    toggleTheme: () => void;
}

const defaultThemeContext: ThemeContextType = {
    theme: appTheme,
    mode: 'light',
    toggleTheme: () => {},
};

const ThemeContext = createContext<ThemeContextType>(defaultThemeContext);

export const useTheme = () => useContext(ThemeContext);

export default ThemeContext;
