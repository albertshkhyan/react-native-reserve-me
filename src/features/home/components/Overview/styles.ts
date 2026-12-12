import { StyleSheet } from 'react-native';
import {
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, paddingLeft: 20 },
  pad: { paddingRight: 20 },
  empty: { fontFamily: 'Roboto-Regular', color: '#818181', paddingVertical: 20 },
  scrollViewContent: {
    // paddingBottom: 50,
  },
  searchBarContainer: {
    marginRight: normalizeHorizontal(32),
    marginLeft: normalizeHorizontal(12),
    marginBottom: normalizeVertical(28),
  },
});
