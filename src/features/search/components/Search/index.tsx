import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import SearchHeader from '../SearchHeader';
import SearchResultList from '../SearchResultList';
import {
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';
import { useDebounce } from '@hooks/useDebounce';
import SearchFilterForm from '../SearchResultList/SearchFilterModal/FilterForm/SearchFilterForm';
import { ILocation } from '@app/types/location';

interface ISearchFilter {
  startDate?: Date;
  endDate?: Date;
  city: ILocation & { name: string };
  radius?: number;
}
const Search: React.FC = () => {
  const [searchValue, setSearchValue] = useState('');
  const debouncedSearchValue = useDebounce(searchValue, 3000);

  // Initialize default filters with an empty object
  // const [defaultFilters] = useState<Partial<ISearchFilter>>({});

  // Set default filters based on your requirements
  // Example: setDefaultFilters({ city: { name: 'Your Default City Name', latitude: 0, longitude: 0 } });

  const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);

  const handleBackPress = () => {
    // TODO: Add logic to handle back button press
  };

  const handleFilterPress = () => {
    setIsFilterModalVisible(true);
  };

  const handleSearchChange = (text: string) => {
    setSearchValue(text);
    // TODO: Trigger search logic, such as an API call
  };

  const handleCloseFilterModal = () => {
    setIsFilterModalVisible(false);
  };

  const handleApplyFilter = (filters: any) => {
    setIsFilterModalVisible(false);
    // TODO: Apply filters to search logic
    console.log('filters', filters);
  };

  const handleResetFilter = () => {
    // Dummy function
  };

  return (
    <View style={styles.container}>
      <SearchHeader
        onBackPress={handleBackPress}
        onFilterPress={handleFilterPress}
        onSearchChange={handleSearchChange}
        searchValue={searchValue}
      />
      <SearchResultList searchValue={debouncedSearchValue} />
      {/*show me logic here of Index*/}
      <SearchFilterForm
        isVisible={isFilterModalVisible}
        onClose={handleCloseFilterModal}
        onFilter={handleApplyFilter}
        // defaultValues={defaultFilters} // Pass defaultFilters as prop
        onResetFilter={handleResetFilter}
      />
      {/*old logic*/}
      {/*<SearchFilterModal*/}
      {/*  // isVisible={isFilterModalVisible}*/}
      {/*  isVisible={true}*/}
      {/*  onClose={handleCloseFilterModal}*/}
      {/*  onApply={handleApplyFilter}*/}
      {/*/>*/}
    </View>
  );
};

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: normalizeHorizontal(20),
    justifyContent: 'space-between',
    gap: normalizeVertical(32),
    paddingTop: normalizeHorizontal(18),
  },
});

export default Search;
