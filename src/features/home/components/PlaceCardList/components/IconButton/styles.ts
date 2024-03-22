import { StyleSheet } from 'react-native';
import { normalizeFont } from '@utils/responsiveDesign.utils';

export const styles = StyleSheet.create({
  name: {
    fontSize: normalizeFont(16),
  },
  detailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    marginLeft: 4,
    fontSize: normalizeFont(15),
  },
});
