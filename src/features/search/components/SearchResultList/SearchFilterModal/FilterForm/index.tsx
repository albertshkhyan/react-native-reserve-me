import React, { useState } from 'react';
import { Text, TouchableOpacity, ScrollView } from 'react-native';
import SelectorDistance from './SelectorDistance';
import { styles } from './styles';
import SelectorCuisine from './SelectorCuisine';
import SelectorSort from './SelectorSort';
import {
  MAX_DISTANCE,
  MIN_DISTANCE,
} from '../../../../constants/distance.constant';
import { SortCriteria } from '../../../../enums/sort.enum';

interface Filter {
  cuisine: string[];
  distance: { min: number; max: number };
  sort: string;
}

interface FilterFormProps {
  onClose: () => void;
  onApply: (filters: Filter) => void;
}

const FilterForm: React.FC<FilterFormProps> = ({ onClose, onApply }) => {
  const [selectedCuisine, setSelectedCuisine] = useState<Array<string>>([]);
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
  return (
    <ScrollView contentContainerStyle={styles.formContainer}>
      <Text style={styles.title}>Filter your search</Text>
      {/* Location */}
      <Text style={styles.label}>Yerevan</Text>{' '}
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
      {/* Action Buttons */}
      <TouchableOpacity style={styles.button} onPress={handleApplyFilters}>
        <Text style={styles.buttonText}>Search</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={onClose}>
        <Text style={styles.buttonText}>Cancel</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

export default FilterForm;
