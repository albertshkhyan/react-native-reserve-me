import React from 'react';
import { View, Pressable, TextInputProps } from 'react-native';
import ArrowLeftIcon from '@assets/icons/arrow-left.svg';
import LocationIcon from '@assets/icons/location-icon.svg';
import Box from '@ui/Box';
import Input from '@ui/Input';
import { styles } from './styles';
import DropDownIcon from '@assets/icons/drop-down-icon.svg';

interface SearchInputProps extends TextInputProps {
  showBackButton: boolean;
  onBackPress: () => void;
  searchQuery: string;
  onSearchQueryChange: (text: string) => void;
}

const SearchInput = (props: SearchInputProps) => {
  const {
    showBackButton,
    onBackPress,
    searchQuery,
    onSearchQueryChange,
    ...rest
  } = props;

  return (
    <View style={styles.searchInputContainer}>
      {showBackButton && (
        <Pressable onPress={onBackPress}>
          <ArrowLeftIcon />
        </Pressable>
      )}
      <Box flex={1}>
        <Input
          containerStyle={styles.searchInputContainerStyle}
          value={searchQuery}
          placeholder="Search..."
          leftIcon={<LocationIcon />}
          leftIconStyle={styles.leftIcon}
          inputStyle={{
            paddingHorizontal: 0,
          }}
          rightIcon={<DropDownIcon />}
          onChangeText={onSearchQueryChange}
          {...rest}
        />
        {/*<LocationIcon />*/}
      </Box>
    </View>
  );
};

export default SearchInput;
