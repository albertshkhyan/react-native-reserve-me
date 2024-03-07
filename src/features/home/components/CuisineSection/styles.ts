import { StyleSheet } from 'react-native';
import { normalizeHorizontal } from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
  cardContainer: {
    marginRight: normalizeHorizontal(16),
  },
});
