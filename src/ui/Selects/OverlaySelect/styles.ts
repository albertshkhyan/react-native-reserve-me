import { StyleSheet } from 'react-native';
import { addColorOpacity } from '@utils/color';
import {
  normalizeFont,
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';
import theme from '@app/theme';
import Fonts from '@app/theme/fonts';

export const styles = StyleSheet.create({
  root: {
    justifyContent: 'flex-end',
    margin: 0,
    backgroundColor: 'transparent',
    flex: 1,
  },
  backDrop: {
    flex: 2,
    backgroundColor: 'black',
    opacity: 0.5,
  },
  scrollView: {
    width: '100%',
    flex: 1,
  },
  container: {
    flexGrow: 1,
    marginBottom: normalizeVertical(8),
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalizeHorizontal(20),
    // backgroundColor: 'red',
  },
  searchInputContainerStyle: {
    marginTop: normalizeVertical(15),
  },
  input: {
    borderWidth: 1,
    borderColor: theme.palette.common.gray['300'],
    borderRadius: 10,
    height: normalizeVertical(43),
    flexDirection: 'row',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: normalizeHorizontal(12),
    backgroundColor: addColorOpacity(theme.palette.common.white, 5),
    fontFamily: Fonts.regular,
  },
  leftIcon: {
    paddingHorizontal: 0,
    marginRight: normalizeHorizontal(4),
    paddingLeft: normalizeHorizontal(13),
    paddingRight: normalizeHorizontal(4),
  },
  valueContainerStyle: {
    flex: 1,
    justifyContent: 'center',
  },
  inputIconContainerStyle: {
    paddingLeft: normalizeHorizontal(12),
  },
  titleContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectLine: {
    paddingHorizontal: normalizeHorizontal(20),
    paddingTop: normalizeVertical(10),
    paddingBottom: normalizeVertical(16),
  },
  content: {
    backgroundColor: theme.palette.common.gray['50'],
    paddingHorizontal: normalizeHorizontal(20),
    flex: 7,
    borderTopEndRadius: 25,
    borderTopStartRadius: 25,
  },
  optionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: normalizeVertical(15),
  },
  noOptionsContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: normalizeHorizontal(40),
    gap: normalizeVertical(16),
  },
  noOptionsText: {
    paddingVertical: normalizeVertical(20),
    paddingHorizontal: normalizeHorizontal(20),
    textAlign: 'center',
    fontSize: normalizeFont(20),
    marginBottom: normalizeVertical(20),
    fontFamily: Fonts.regular,
  },
  footerContainerStyle: {
    paddingVertical: normalizeVertical(20),
  },
});
