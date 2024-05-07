import { StyleSheet } from 'react-native';
import theme from '@app/theme';
import {
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
  paper: {
    backgroundColor: theme.palette.common.gray['50'],
    borderRadius: 10,
    paddingHorizontal: normalizeHorizontal(16),
    paddingVertical: normalizeVertical(16),
  },
});
