import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import SearchHeader from '../SearchHeader';
import {
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';
import { useDebounce } from '@hooks/useDebounce';
import { QueryBar, SearchResults } from '@features/guest-booking';

/**
 * Search published restaurants by name, cuisine or address, for the
 * guest's party, date and time. The filter button opens those pickers.
 */
const Search: React.FC<{ initialText?: string }> = ({ initialText }) => {
  const [searchValue, setSearchValue] = useState(initialText ?? '');
  const debouncedSearchValue = useDebounce(searchValue, 400);
  const [pickerKey, setPickerKey] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (initialText !== undefined) {
      setSearchValue(initialText);
    }
  }, [initialText]);

  return (
    <View style={styles.container}>
      <SearchHeader
        onBackPress={() => {}}
        onFilterPress={() => {
          setPickerOpen(o => !o);
          setPickerKey(k => k + 1);
        }}
        onSearchChange={setSearchValue}
        searchValue={searchValue}
      />
      <QueryBar key={pickerKey} initiallyOpen={pickerOpen} testID="search-query" />
      <View style={styles.results}>
        <SearchResults text={debouncedSearchValue.trim()} />
      </View>
    </View>
  );
};

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: normalizeHorizontal(20),
    gap: normalizeVertical(16),
    paddingTop: normalizeHorizontal(18),
  },
  results: { flex: 1 },
});

export default Search;
