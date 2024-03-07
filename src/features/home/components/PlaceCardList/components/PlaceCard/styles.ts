import { Dimensions, StyleSheet } from 'react-native';
import {
  normalizeFont,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';
import theme from '@app/theme';

export const styles = StyleSheet.create({
  card: {
    width: Dimensions.get('window').width * 0.7, // 70% of the screen width
    margin: normalizeVertical(10),
    backgroundColor: theme.palette.common.gray[100],
    borderRadius: 8,
    overflow: 'hidden',
    flexDirection: 'column',
  },
  image: {
    width: '100%',
    aspectRatio: 2, // Assuming the original image has a 2:1 width:height ratio
  },
  infoContainer: {
    padding: normalizeVertical(10),
  },
  name: {
    fontSize: normalizeFont(16),
  },
  details: {
    color: theme.palette.primary,
    marginTop: normalizeVertical(4),
  },
  detailContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  detailText: {
    marginLeft: 4,
  },
});
