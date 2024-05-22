import React from 'react';
import { StyleProp, TouchableOpacity, ViewStyle } from 'react-native';
import CheckedPrimary from '@assets/icons/checked-primary.svg';
import { styles } from './styles';

interface OptionItemProps<T> {
  option: T;
  isSelected: boolean;
  onSelect: () => void;
  renderOptionLabel: (option: T) => React.ReactNode;
  selectedIcon?: React.ReactNode;
  optionContainerStyle?: StyleProp<ViewStyle>;
}

const OptionItem = <T,>({
  option,
  isSelected,
  onSelect,
  renderOptionLabel,
  selectedIcon,
  optionContainerStyle,
}: OptionItemProps<T>) => {
  return (
    <TouchableOpacity
      style={[styles.optionContainer, optionContainerStyle]}
      onPress={onSelect}>
      {renderOptionLabel(option)}
      {isSelected && (selectedIcon || <CheckedPrimary />)}
    </TouchableOpacity>
  );
};

export default OptionItem;
