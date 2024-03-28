import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  trackContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  track: {
    backgroundColor: 'grey',
    borderRadius: 2, // Adjust as needed
  },
  thumb: {
    width: 20, // Adjust as needed
    height: 20, // Adjust as needed
    borderRadius: 10, // Adjust as needed
    position: 'absolute',
    backgroundColor: 'red',
  },
});
