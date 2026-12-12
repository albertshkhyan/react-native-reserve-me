import React from 'react';

import { Flex, FlexItem } from '@components/FlexBox';
import SearchInput from './SearchInput';
import FilterButton from './FilterButton';
import MapButton from './MapButton';

interface SearchHeaderProps {
  onBackPress: () => void;
  onFilterPress: () => void;
  onMapPress?: () => void;
  onSearchChange: (text: string) => void;
  searchValue: string;
}

const SearchHeader: React.FC<SearchHeaderProps> = ({
  onFilterPress,
  onMapPress,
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
      <FlexItem flex={5}>
        <SearchInput value={searchValue} onChangeText={onSearchChange} />
      </FlexItem>
      <FlexItem flex={1}>
        <FilterButton onPress={onFilterPress} />
      </FlexItem>
      <FlexItem flex={1}>
        <MapButton onPress={onMapPress} disabled={!onMapPress} />
      </FlexItem>
    </Flex>
  );
};

const styles = {
  headerContainer: {},
};

export default SearchHeader;
