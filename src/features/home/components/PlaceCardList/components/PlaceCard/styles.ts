import { Dimensions, StyleSheet } from 'react-native';
import {
  normalizeFont,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';
import theme from '@app/theme';

export const styles = StyleSheet.create({
  card: {
    width: Dimensions.get('window').width * 0.7, // 70% of the screen width
    // marginRight: normalizeVertical(16),
    backgroundColor: theme.palette.common.gray[100],
    borderRadius: 8,
    overflow: 'hidden',
    flexDirection: 'column',
  },
  mostPopularCard: {
    backgroundColor: '#1E3137',
  },
  image: {
    width: '100%',
    aspectRatio: 2, // Assuming the original image has a 2:1 width:height ratio
  },
  placeholder: {
    backgroundColor: theme.palette.common.gray[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontFamily: 'Roboto-Bold',
    fontSize: normalizeFont(40),
    color: theme.palette.common.white,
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
  // detailContainer: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   gap: 4,
  // },
  // detailText: {
  //   marginLeft: 4,
  //   fontSize: normalizeFont(15),
  // },
  mostPopularText: {
    color: theme.palette.common.white,
  },
});
