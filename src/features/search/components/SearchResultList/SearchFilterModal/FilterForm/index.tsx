import React, { useState } from 'react';
import { Text, TouchableOpacity, ScrollView } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DistanceFilter from '../FilterForm/DistanceFilter';
import { styles } from './styles';
import CuisineFilter from './CuisineFilter';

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
  const [distance, setDistance] = useState({ min: 50, max: 500 });
  const [selectedSort, setSelectedSort] = useState('Newest');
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
      <Text style={styles.label}>Erevan</Text>{' '}
      {/* This could be dynamic based on user location or selection */}
      {/* Cuisine Selection */}
      <CuisineFilter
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
      <DistanceFilter
        onDistanceChange={distanceRange => {
          setDistance({ min: distanceRange.min, max: distanceRange.max });
        }}
        initialMinDistance={50}
        initialMaxDistance={500}
        minimumDistance={0}
        maximumDistance={500}
      />
      <Text style={styles.distanceText}>
        Min: {distance.min}m - Max: {distance.max}m
      </Text>
      {/* Sorting */}
      <Text style={styles.label}>Sort by</Text>
      <Picker
        selectedValue={selectedSort}
        onValueChange={itemValue => setSelectedSort(itemValue)}>
        {['Newest', 'Oldest', 'Rating'].map((option, index) => (
          <Picker.Item key={index} label={option} value={option} />
        ))}
      </Picker>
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
