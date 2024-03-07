import { StyleSheet } from 'react-native';
import { normalizeHorizontal } from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
  searchBarContainer: {
    marginRight: normalizeHorizontal(32),
    marginLeft: normalizeHorizontal(33),
  },
});
