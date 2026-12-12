import { FC, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SortCriteria } from '../../../../enums/sort.enum';

const SelectorSort: FC<{
  onSortChange: (sortType: SortCriteria) => void;
  value?: SortCriteria | string;
}> = ({ onSortChange, value }) => {
  // Internal state is used only when the parent does not control the value
  const [internalSort, setInternalSort] = useState<string>(value ?? '');
  const selectedSort = value ?? internalSort;

  // Function to handle sort option selection
  const handleSortChange = (sortType: SortCriteria) => {
    setInternalSort(sortType);
    // Notify the parent component about the selected sorting option
    onSortChange(sortType);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.sortButton,
          selectedSort === SortCriteria.Newest && styles.selectedSort,
        ]}
        onPress={() => handleSortChange(SortCriteria.Newest)}>
        <Text style={styles.sortButtonText}>Newest</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.sortButton,
          selectedSort === SortCriteria.Distance && styles.selectedSort,
        ]}
        onPress={() => handleSortChange(SortCriteria.Distance)}>
        <Text style={styles.sortButtonText}>Distance</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.sortButton,
          selectedSort === SortCriteria.Rating && styles.selectedSort,
        ]}
        onPress={() => handleSortChange(SortCriteria.Rating)}>
        <Text style={styles.sortButtonText}>Rating</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 10,
  },
  sortButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
  },
  selectedSort: {
    backgroundColor: '#007bff',
  },
  sortButtonText: {
    color: '#000',
  },
});

export default SelectorSort;
