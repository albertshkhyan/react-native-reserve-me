import React, { FC } from 'react';
import { TextInput, View, TextInputProps, StyleSheet } from 'react-native';
import SearchIcon from '@assets/icons/search-icon.svg';

import theme from '@app/theme';
import {
  normalizeFont,
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';

interface SearchInputProps extends TextInputProps {}

const SearchInput: FC<SearchInputProps> = ({ style, ...props }) => {
  return (
    <View style={[styles.container, style]}>
      <SearchIcon
        width={13}
        height={13}
        color={theme.palette.common.gray[800]}
        style={styles.icon}
      />
      <TextInput
        style={styles.input}
        placeholder="Search for restaurants"
        placeholderTextColor={theme.palette.common.gray[800]}
        autoCapitalize="none"
        {...props}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.palette.common.gray[100],
    borderRadius: normalizeHorizontal(10),
    paddingHorizontal: normalizeHorizontal(10),
    height: normalizeVertical(44),
    borderColor: theme.palette.common.gray[800],
    borderWidth: 1,
  },
  icon: {
    marginRight: normalizeHorizontal(10),
  },
  input: {
    flex: 1,
    color: theme.palette.common.black,
    fontSize: normalizeFont(16),
  },
});

export default SearchInput;
