import React, { useState } from 'react';
import {
  View,
  TextInput,
  FlatList,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useGetPlaceAutocompleteQuery } from '@features/home';

const LocationAutocomplete: React.FC<{
  onSelectLocation: (location: string) => void;
}> = ({ onSelectLocation }) => {
  const [query, setQuery] = useState('');
  const { data, isLoading } = useGetPlaceAutocompleteQuery({
    input: query,
  });

  const handleLocationChange = (text: string) => {
    setQuery(text);
  };

  const handleLocationSelect = (location: string | undefined) => {
    if (location) {
      setQuery(location);
      onSelectLocation(location);
    }
  };

  const renderItem = ({ item }: { item: google.maps.places.PlaceResult }) => {
    return (
      <Text onPress={() => handleLocationSelect(item?.name)}>{item.name}</Text>
    );
  };

  return (
    <View style={styles.container}>
      <TextInput
        placeholder="Enter location"
        value={query}
        onChangeText={handleLocationChange}
        style={styles.input}
      />
      {isLoading ? (
        <ActivityIndicator size="large" color="#0000ff" style={styles.loader} />
      ) : (
        <FlatList
          data={data?.results || []} // Accessing the results property
          renderItem={renderItem}
          keyExtractor={(item, index) => item.place_id ?? index.toString()}
          style={styles.dropdown}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    padding: 10,
  },
  dropdown: {
    marginTop: 10,
  },
  loader: {
    marginTop: 20,
  },
});

export default LocationAutocomplete;
