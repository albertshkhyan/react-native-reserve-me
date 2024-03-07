import { StyleSheet } from 'react-native';
import {
  normalizeFont,
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';
import Fonts from '@app/theme/fonts';

export const styles = StyleSheet.create({
  container: {
    // width: '100%',
    // flex: 1,
    backgroundColor: 'cyan',
    padding: normalizeVertical(16),
  },
  greetingText: {
    fontSize: normalizeFont(24),
    marginBottom: normalizeVertical(8),
    fontFamily: Fonts.bold,
  },
  subText: {
    fontSize: normalizeFont(18),
  },
  avatar: {
    width: normalizeHorizontal(42),
    height: normalizeVertical(42),
    borderRadius: normalizeVertical(50),
    backgroundColor: 'red',
  },
});
