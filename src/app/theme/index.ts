import { getPalette } from './palette';
import fonts from './fonts';
import { typographyStyles as typography } from '@app/theme/typography';
import {AppTheme} from '@app/theme/types';

const appTheme: AppTheme = {
    palette: getPalette('light'),
    fonts,
    typography,
};

export { getPalette };
export default appTheme;
