import { StyleSheet, Dimensions } from 'react-native';
import theme from '@app/theme';
import {
  normalizeVertical,
  normalizeHorizontal,
} from '@utils/responsiveDesign.utils';

const { width } = Dimensions.get('window');
const cardHeight = normalizeVertical(120);
const imageWidth = normalizeHorizontal(width * 0.5);

export const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: theme.palette.common.gray[100],
    borderRadius: normalizeHorizontal(10),
    overflow: 'hidden',
    shadowColor: theme.palette.common.black,
    shadowOffset: { width: 0, height: normalizeVertical(2) },
    shadowOpacity: 0.1,
    shadowRadius: normalizeHorizontal(8),
    elevation: 3,
    marginBottom: normalizeVertical(16),
    height: cardHeight,
    borderColor: theme.palette.common.gray[800],
    borderWidth: 1,
  },
  image: {
    width: imageWidth,
    height: '100%',
    resizeMode: 'cover',
    borderRadius: normalizeHorizontal(10),
  },
  infoContainer: {
    flex: 1,
    padding: normalizeHorizontal(10),
  },
  topRow: {
    justifyContent: 'space-between',
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: normalizeVertical(4),
  },
  nameContainer: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
  },
  name: {
    fontWeight: 'bold',
    fontSize: normalizeVertical(18),
    flexShrink: 1,
  },
  bottomRow: {
    flexDirection: 'column',
    justifyContent: 'flex-start',
  },
});
