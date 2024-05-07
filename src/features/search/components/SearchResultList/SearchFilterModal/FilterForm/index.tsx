import React, { useState } from 'react';
import { Text, TouchableOpacity, ScrollView, View } from 'react-native';
import SelectorDistance from './SelectorDistance';
import { styles } from './styles';
import SelectorCuisine from './SelectorCuisine';
import SelectorSort from './SelectorSort';
import {
  MAX_DISTANCE,
  MIN_DISTANCE,
} from '../../../../constants/distance.constant';
import { SortCriteria } from '../../../../enums/sort.enum';
import { IFilter } from '../../../../types/filter.type';
import Button from '@ui/Button';
import ChevronSmallDown from '@assets/icons/chevron-small-down.svg';

import Autocomplete from 'react-native-autocomplete-input';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import { GOOGLE_MAP_API_KEY } from '@env';
import Input from '@ui/Input';

interface FilterFormProps {
  onClose: () => void;
  onApply: (filters: IFilter) => void;
}

// navigator.geolocation = require('@react-native-community/geolocation');
// navigator.geolocation = require('react-native-geolocation-service');
// navigator.geolocation = require('@react-native-community/geolocation');

const FilterForm: React.FC<FilterFormProps> = ({ onClose, onApply }) => {
  const [query, setQuery] = useState('');

  const [selectedCuisine, setSelectedCuisine] = useState<Array<string>>([]);
  const [filteredLocations, setFilteredLocations] = useState<string[]>([]);
  const [locations, setLocations] = useState(['Yerevan', 'Gyumri', 'Vanadzor']); // Mocked data, replace with real data as needed

  const [distance, setDistance] = useState({
    min: MIN_DISTANCE,
    max: MAX_DISTANCE,
  });
  const [selectedSort, setSelectedSort] = useState<SortCriteria>(
    SortCriteria.Newest,
  );
  const handleApplyFilters = () => {
    const filters = {
      cuisine: selectedCuisine,
      distance,
      sort: selectedSort,
    };
    onApply(filters);
    onClose();
  };

  const handleFilterLocations = (text: string) => {
    const formattedQuery = text.toLowerCase();
    const filteredData = locations.filter(location => {
      return location.toLowerCase().includes(formattedQuery);
    });
    setFilteredLocations(filteredData);
    setQuery(text);
  };

  return (
    <View>
      <Text style={styles.title}>Filter your search</Text>
      {/* Location */}
      {/*<GooglePlacesAutocomplete*/}
      {/*  placeholder="Enter Location"*/}
      {/*  onPress={(data, details = null) => {*/}
      {/*    console.log(data);*/}
      {/*    console.log(details);*/}
      {/*  }}*/}
      {/*  textInputProps={{*/}
      {/*    // InputComp: Input,*/}
      {/*    // leftIcon: <ChevronSmallDown />,*/}
      {/*    leftIcon: { type: 'font-awesome', name: 'chevron-left' },*/}
      {/*    errorStyle: { color: 'red' },*/}
      {/*  }}*/}
      {/*  query={{*/}
      {/*    key: GOOGLE_MAP_API_KEY,*/}
      {/*    language: 'en',*/}
      {/*  }}*/}
      {/*  styles={{*/}
      {/*    textInputContainer: {*/}
      {/*      backgroundColor: 'transparent',*/}
      {/*      borderTopWidth: 0,*/}
      {/*      borderColor: '#C9C9CB',*/}
      {/*      paddingHorizontal: 10, // Adjust padding horizontally if needed*/}
      {/*    },*/}
      {/*    textInput: {*/}
      {/*      height: 48, // Adjust height to match your UI*/}
      {/*      color: '#000', // Text color*/}
      {/*      fontSize: 16,*/}
      {/*      // backgroundColor: 'transparent', // Make background transparent*/}
      {/*      borderRadius: 10, // Rounded corners for the input field*/}
      {/*      paddingHorizontal: 10, // Inner padding for text input*/}
      {/*      borderColor: '#C9C9CB',*/}
      {/*      // borderTopWidth: 1,*/}
      {/*      // borderRightWidth: 1,*/}
      {/*      // borderLeftWidth: 1,*/}
      {/*      borderWidth: 1,*/}
      {/*    },*/}
      {/*    row: {*/}
      {/*      backgroundColor: '#FFFFFF', // Match background for suggestions*/}
      {/*    },*/}
      {/*    listView: {*/}
      {/*      backgroundColor: '#FFFFFF',*/}
      {/*    },*/}
      {/*    predefinedPlacesDescription: {*/}
      {/*      color: '#1faadb',*/}
      {/*    },*/}
      {/*  }}*/}
      {/*/>*/}
      {/*<Autocomplete*/}
      {/*  data={filteredLocations}*/}
      {/*  defaultValue={query}*/}
      {/*  onChangeText={handleFilterLocations}*/}
      {/*  flatListProps={{*/}
      {/*    renderItem: ({ item }) => {*/}
      {/*      return (*/}
      {/*        <TouchableOpacity*/}
      {/*          onPress={() => {*/}
      {/*            console.log('item', item);*/}
      {/*          }}>*/}
      {/*          <Text>{item}</Text>*/}
      {/*        </TouchableOpacity>*/}
      {/*      );*/}
      {/*    },*/}
      {/*    style: {*/}
      {/*      backgroundColor: 'cyan',*/}
      {/*    },*/}
      {/*    keyExtractor: item => item,*/}
      {/*  }}*/}
      {/*/>*/}
      <Text style={styles.label}>Yerevan</Text>
      {/* This could be dynamic based on user location or selection */}
      {/* Cuisine Selection */}
      <SelectorCuisine
        selectedOptions={selectedCuisine}
        setSelectedOptions={setSelectedCuisine}
        options={[
          'Armenian',
          'Italian',
          'French',
          'American',
          'European',
          'Vegan',
        ]}
        optionStyle={styles.option} // Optional: Pass custom styles for options
      />
      <Text style={styles.label}>Distance</Text>
      <SelectorDistance
        onDistanceChange={distanceRange => {
          setDistance({ min: distanceRange.min, max: distanceRange.max });
        }}
        initialMinDistance={50}
        initialMaxDistance={MAX_DISTANCE}
        minimumDistance={MIN_DISTANCE}
        maximumDistance={MAX_DISTANCE}
      />
      {/* Sorting */}
      {/*<Text style={styles.label}>Sort by</Text>*/}
      {/*<Picker*/}
      {/*  selectedValue={selectedSort}*/}
      {/*  onValueChange={itemValue => setSelectedSort(itemValue)}>*/}
      {/*  {['Newest', 'Oldest', 'Rating'].map((option, index) => (*/}
      {/*    <Picker.Item key={index} label={option} value={option} />*/}
      {/*  ))}*/}
      {/*</Picker>*/}
      <SelectorSort
        onSortChange={sortType => setSelectedSort(sortType)} // Handle sorting option change
      />
      <Button
        title="Search"
        variant="contained"
        onPress={handleApplyFilters}
        style={{ marginBottom: 10 }}
      />
      <Button variant="text" onPress={onClose} title="Cancel" />
    </View>
  );
};

export default FilterForm;
