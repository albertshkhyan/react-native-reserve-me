import { StyleSheet } from 'react-native';
import {
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
  scrollViewContent: {
    // paddingBottom: 50,
  },
  searchBarContainer: {
    marginRight: normalizeHorizontal(32),
    marginLeft: normalizeHorizontal(12),
    marginBottom: normalizeVertical(28),
  },
});
