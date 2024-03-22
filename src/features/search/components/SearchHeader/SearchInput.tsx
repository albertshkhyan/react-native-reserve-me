import React from 'react';
import { TextInput, View, StyleSheet, TextInputProps } from 'react-native';

interface SearchInputProps extends TextInputProps {}

const SearchInput: React.FC<SearchInputProps> = ({ style, ...props }) => {
  return (
    <View style={[styles.container, style]}>
      <TextInput
        style={styles.input}
        placeholder="Search for restaurants"
        {...props} // Spread additional props to allow customization
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // Container styles here
  },
  input: {
    // Input field styles here
  },
});

export default SearchInput;
