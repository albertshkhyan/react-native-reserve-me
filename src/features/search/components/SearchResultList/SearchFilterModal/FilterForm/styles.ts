import { StyleSheet } from 'react-native';
import theme from '@app/theme';
import {
  normalizeFont,
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
  formContainer: {
    alignItems: 'stretch',
  },
  title: {
    fontSize: normalizeFont(24),
    fontWeight: 'bold',
    marginBottom: normalizeVertical(20),
  },
  label: {
    fontSize: normalizeFont(16),
    marginTop: normalizeVertical(10),
  },
  slider: {
    height: normalizeVertical(40),
    marginVertical: 10,
  },
  distanceText: {
    fontSize: normalizeFont(14),
    color: 'grey',
    marginBottom: 20,
  },
  option: {
    paddingVertical: 8,
    paddingHorizontal: normalizeHorizontal(20),
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.palette.common.gray[300],
    backgroundColor: theme.palette.common.white,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    fontSize: 15,
    color: theme.palette.common.black,
  },
  optionTextSelected: {
    color: theme.palette.common.gray[800],
  },
  selectedOption: {
    borderColor: '#007bff',
    backgroundColor: '#007bff',
    color: theme.palette.common.white,
  },
  button: {
    backgroundColor: '#007bff',
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: {
    color: theme.palette.common.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  flexContainer: {
    flexWrap: 'wrap',
  },
  flexItem: {
    width: 106,
    height: 50,
  },
});
