import React, {useState, useMemo, ReactNode} from 'react';
import {getPalette} from '@app/theme/palette';
import {AppTheme, PaletteMode} from '@app/theme/types';
import ThemeContext from '@app/theme/ThemeContext';
import appTheme from '@app/theme/index';

interface ThemeProviderProps {
    children: ReactNode;
}

export const ThemeProvider = ({children}: ThemeProviderProps) => {
    const [mode, setMode] = useState<PaletteMode>('light');

    const dynamicTheme: AppTheme = useMemo(() => ({
        ...appTheme,
        mode,
        palette: getPalette(mode),
    }), [mode]);

    const toggleTheme = () => setMode(prevMode => prevMode === 'light' ? 'dark' : 'light');

    return (
        <ThemeContext.Provider value={{theme: dynamicTheme, mode, toggleTheme}}>
            {children}
        </ThemeContext.Provider>
    );
};

export default ThemeProvider;
