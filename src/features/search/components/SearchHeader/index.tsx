import React from 'react';

import { Flex, FlexItem } from '@components/FlexBox';
import SearchInput from './SearchInput';
import FilterButton from './FilterButton';
import BackButton from './BackButton';

interface SearchHeaderProps {
  onBackPress: () => void;
  onFilterPress: () => void;
  onSearchChange: (text: string) => void;
  searchValue: string;
}

const SearchHeader: React.FC<SearchHeaderProps> = ({
  onBackPress,
  onFilterPress,
  onSearchChange,
  searchValue,
}) => {
  return (
    <Flex
      direction="row"
      justify="space-between"
      align="center"
      gap={10}
      style={styles.headerContainer}>
      <FlexItem flex={1}>
        <BackButton onPress={onBackPress} />
      </FlexItem>

      <FlexItem flex={5}>
        <SearchInput value={searchValue} onChangeText={onSearchChange} />
      </FlexItem>

      <FlexItem flex={1}>
        <FilterButton onPress={onFilterPress} />
      </FlexItem>
    </Flex>
  );
};

const styles = {
  headerContainer: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    // Include any additional styling for header container
  },
  // If you have additional styles you can add them here
};

export default SearchHeader;
