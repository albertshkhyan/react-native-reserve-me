import { StyleSheet } from 'react-native';
import {
  normalizeFont,
  normalizeHorizontal,
} from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
  cardContainer: {
    marginRight: normalizeHorizontal(16),
  },
  header: {
    fontSize: normalizeFont(19),
    marginLeft: normalizeHorizontal(10),
  },
  showMoreText: {
    fontSize: normalizeFont(15),
    marginRight: normalizeFont(20),
  },
});
