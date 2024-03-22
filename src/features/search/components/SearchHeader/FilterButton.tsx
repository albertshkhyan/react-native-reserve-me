import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import FilterIcon from '@assets/icons/filter-icon.svg';

interface FilterButtonProps {
  onPress: () => void;
}

const FilterButton: React.FC<FilterButtonProps> = ({ onPress }) => {
  return (
    <TouchableOpacity style={styles.button} onPress={onPress}>
      <FilterIcon width={24} height={24} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    // Button styles here
  },
});

export default FilterButton;
