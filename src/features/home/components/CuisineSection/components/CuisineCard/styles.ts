import { Dimensions, StyleSheet } from 'react-native';
import {
  normalizeFont,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';
import theme from '@app/theme';

export const styles = StyleSheet.create({
  cuisineCard: {
    width: Dimensions.get('window').width * 0.3, // 30% of the screen width
    backgroundColor: theme.palette.common.gray[100],
    borderRadius: 8,
    overflow: 'hidden',
  },
  cuisineImage: {
    width: '100%',
    height: 100, // Fixed height for the cuisine image
  },
  placeholder: {
    backgroundColor: theme.palette.common.gray[300],
  },
  infoContainer: {
    padding: normalizeVertical(10),
  },
  cuisineName: {
    fontSize: normalizeFont(16),
    textAlign: 'center',
  },
});
