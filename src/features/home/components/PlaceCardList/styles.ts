import { StyleSheet } from 'react-native';
import {
  normalizeFont,
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
  section: {
    marginTop: normalizeVertical(20),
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
