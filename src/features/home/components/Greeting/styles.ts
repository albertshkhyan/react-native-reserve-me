import { StyleSheet } from 'react-native';
import {
  normalizeFont,
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';
import Fonts from '@app/theme/fonts';

export const styles = StyleSheet.create({
  container: {
    paddingHorizontal: normalizeVertical(20),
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
  initials: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F8C102',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: '#1D1D1F',
  },
});
