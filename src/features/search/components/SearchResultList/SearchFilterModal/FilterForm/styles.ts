import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  formContainer: {
    padding: 20,
    alignItems: 'stretch',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginTop: 10,
  },
  slider: {
    height: 40,
    marginVertical: 10,
  },
  distanceText: {
    fontSize: 14,
    color: 'grey',
    marginBottom: 20,
  },
  option: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'grey',
    marginVertical: 5,
  },
  selectedOption: {
    backgroundColor: '#007bff',
    color: 'white',
  },
  button: {
    backgroundColor: '#007bff',
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
