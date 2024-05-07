import { StyleSheet } from 'react-native';
import Fonts from '@app/theme/fonts';
import theme from '@app/theme';
import {
  normalizeFont,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';

export const defaultStyle = StyleSheet.create({
  style: {
    color: theme.palette.common.white,
    fontSize: normalizeFont(13),
    marginBottom: normalizeVertical(7),
    fontFamily: Fonts.regular,
    fontWeight: '700',
  },
});
