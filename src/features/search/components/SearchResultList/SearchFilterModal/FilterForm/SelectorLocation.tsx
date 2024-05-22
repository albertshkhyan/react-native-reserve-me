import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import LocationAutocomplete from './components/LocationAutocomplete';
import Typography from '@ui/Typography';

const SelectorLocation: React.FC<{
  onLocationChange: (location: string) => void;
}> = ({ onLocationChange }) => {
  // State to manage the selected location
  const [location, setLocation] = useState('');

  // Function to handle location selection from autocomplete
  const handleSelectLocation = (selectedLocation: string) => {
    // Update the location state with the selected location
    setLocation(selectedLocation);
    // Notify the parent component about the selected location
    onLocationChange(selectedLocation);
  };

  return (
    <View style={styles.container}>
      {/* Render LocationAutocomplete component */}
      {/*<LocationAutocomplete onSelectLocation={handleSelectLocation} />*/}
      {/* You can display the selected location if needed */}
      <Typography>Selected Location: {location}</Typography>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
});

export default SelectorLocation;
