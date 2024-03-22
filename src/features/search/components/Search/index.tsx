import React, { useState } from 'react';
import { View } from 'react-native';
import SearchHeader from '../SearchHeader';
import SearchResultList from '../SearchResultList';
import SearchFilterModal from '../SearchFilterModal';

const Search: React.FC = () => {
  const [searchValue, setSearchValue] = useState('');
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

  return (
    <View style={{ flex: 1 }}>
      <SearchHeader
        onBackPress={handleBackPress}
        onFilterPress={handleFilterPress}
        onSearchChange={handleSearchChange}
        searchValue={searchValue}
      />
      <SearchResultList searchValue={searchValue} />
      <SearchFilterModal
        visible={isFilterModalVisible}
        onClose={handleCloseFilterModal}
        onApply={handleApplyFilter}
      />
    </View>
  );
};

export default Search;
