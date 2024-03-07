import { TypographyStyles } from '@app/theme/types';
import fonts from '@app/theme/fonts';
import {normalizeFont} from '@utils/responsiveDesign.utils';

export const typographyStyles: TypographyStyles = {
    h1: {
        fontSize: normalizeFont(60),
        fontFamily: fonts.bold,
    },
    h2: {
        fontSize: normalizeFont(48),
        fontFamily: fonts.bold,
    },
    h3: {
        fontSize: normalizeFont(36),
        fontFamily: fonts.bold,
    },
    h4: {
        fontSize: normalizeFont(24),
        fontFamily: fonts.regular,
    },
    h5: {
        fontSize: normalizeFont(20),
        fontFamily: fonts.regular,
    },
    h6: {
        fontSize: normalizeFont(18),
        fontWeight: 'bold',
        fontFamily: fonts.regular,
    },
    subtitle1: {
        fontSize: normalizeFont(16),
        fontFamily: fonts.medium,
    },
    subtitle2: {
        fontSize: normalizeFont(14),
        fontFamily: fonts.medium,
    },
    body1: {
        fontSize: normalizeFont(16),
        fontFamily: fonts.regular,
    },
    body2: {
        fontSize: normalizeFont(14),
        fontFamily: fonts.regular,
    },
    caption: {
        fontSize: normalizeFont(12),
        fontFamily: fonts.regular,
    },
};
