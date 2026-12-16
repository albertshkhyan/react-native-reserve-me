import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import FilterIcon from '@assets/icons/filter-icon.svg';
import theme from '@app/theme';
import { normalizeVertical } from '@utils/responsiveDesign.utils';

interface FilterButtonProps {
  onPress: () => void;
}

const FilterButton: React.FC<FilterButtonProps> = ({ onPress }) => {
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Party, date and time"
      testID="search-filter">
      <FilterIcon
        color={theme.palette.common.gray[800]}
        width={16}
        height={16}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: theme.palette.common.gray[100],
    padding: 10,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    height: normalizeVertical(44),
    borderColor: theme.palette.common.gray[800],
    borderWidth: 1,
  },
});

export default FilterButton;
