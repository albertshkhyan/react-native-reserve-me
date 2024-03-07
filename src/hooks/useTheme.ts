import {useContext} from 'react';
import ThemeContext from '@app/theme/ThemeContext';

export const useTheme = () => useContext(ThemeContext);
