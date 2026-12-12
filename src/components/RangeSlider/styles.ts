import { StyleSheet } from 'react-native';
import theme from '@app/theme';

export const styles = StyleSheet.create({
  trackContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    // position: 'relative',
    // backgroundColor: 'red',
  },
  track: {
    flex: 1,
    backgroundColor: 'grey',
    borderRadius: 2, // Adjust as needed
  },
  thumb: {
    width: 20, // Adjust as needed
    height: 20, // Adjust as needed
    borderRadius: 10, // Adjust as needed
    position: 'absolute',
    backgroundColor: theme.palette.common.black,
  },
});
