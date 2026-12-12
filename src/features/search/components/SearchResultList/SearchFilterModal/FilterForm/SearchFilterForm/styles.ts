import { StyleSheet } from 'react-native';
import { addColorOpacity } from '@utils/color';
import theme from '@app/theme';
import {
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
  root: {
    justifyContent: 'flex-end',
    margin: 0,
    backgroundColor: 'transparent',
    flex: 1,
  },
  backDrop: {
    flex: 2,
    backgroundColor: theme.palette.common.black,
    opacity: 0.5,
  },
  content: {
    backgroundColor: theme.palette.common.gray['50'],
    paddingHorizontal: normalizeHorizontal(20),
    flex: 7,
    borderTopEndRadius: normalizeVertical(25),
    borderTopStartRadius: normalizeVertical(25),
    paddingTop: normalizeVertical(10),
  },
  selectInput: {
    marginBottom: normalizeVertical(21),
  },
  sliderContainer: {
    flex: 1,
    gap: normalizeVertical(16),
  },
  sliderAndMiles: {
    flexDirection: 'row',
    gap: normalizeHorizontal(16),
  },
  sliderContent: {
    flex: 1,
  },
  paper: {
    paddingHorizontal: normalizeHorizontal(9),
    paddingVertical: normalizeVertical(3),
    alignSelf: 'center',
  },
  milesText: {
    lineHeight: normalizeVertical(21),
    minWidth: normalizeHorizontal(65),
    textAlign: 'center',
  },
  actions: {
    marginBottom: normalizeVertical(54),
    width: '100%',
  },
  errorText: {
    color: theme.palette.common.error,
    textAlign: 'center',
    marginBottom: normalizeVertical(8),
  },
  resetFilterButton: {
    paddingTop: normalizeVertical(16),
    alignSelf: 'center',
  },
  resetText: {
    color: addColorOpacity(theme.palette.common.white, 50),
  },
  titleContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectLine: {
    paddingHorizontal: normalizeHorizontal(20),
    paddingBottom: normalizeVertical(16),
  },
  disabledThumb: {
    backgroundColor: theme.palette.common.gray['50'],
  },
  subHeader: {
    marginBottom: normalizeVertical(20),
  },
  inputsRow: {
    marginBottom: normalizeVertical(20),
  },
});
