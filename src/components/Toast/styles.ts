import { StyleSheet } from 'react-native';
import theme from '@app/theme';
import {
  normalizeFont,
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';
import Fonts from '@app/theme/fonts';

export const styles = StyleSheet.create({
  successToast: {
    borderLeftWidth: 0,
    backgroundColor: theme.palette.common.gray[50],
    borderRadius: 10,
    width: '60%',
    height: normalizeVertical(50),
  },
  successToastContent: {
    paddingHorizontal: normalizeHorizontal(15),
  },
  successToastText1: {
    fontSize: normalizeFont(13),
    color: theme.palette.common.white,
    fontWeight: '500',
    fontFamily: Fonts.regular,
  },
  successToastIconContainer: {
    marginRight: 0,
    marginLeft: normalizeHorizontal(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  successToastIconText: {
    color: theme.palette.common.white,
  },
  errorToastText1: {
    fontSize: normalizeFont(13),
  },
  errorToastText2: {
    fontSize: normalizeFont(15),
  },
});
