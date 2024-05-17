import React from 'react';
import { View, Pressable, TextInputProps } from 'react-native';
import ArrowLeftIcon from '@assets/icons/arrow-left.svg';
import Box from '@ui/Box';
import Input from '@ui/Input';
import { styles } from './styles';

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
  console.log(
    'dsafdsf232f2 SearchInput -> props',
    JSON.stringify(props, null, 2),
  );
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
          onChangeText={onSearchQueryChange}
          {...rest}
        />
      </Box>
    </View>
  );
};

export default SearchInput;
