import React, { Dispatch, FC, SetStateAction } from 'react';
import { TouchableOpacity, ViewStyle } from 'react-native';
import Typography from '@ui/Typography';
import { styles } from './styles';

interface CuisineFilterProps {
  selectedOptions: string[];
  setSelectedOptions: Dispatch<SetStateAction<string[]>>;
  options: string[];
  optionStyle?: ViewStyle;
}

const CuisineOption: FC<{
  label: string;
  onPress: () => void;
  selected: boolean;
  style?: ViewStyle;
}> = ({ label, onPress, selected, style }) => (
  <TouchableOpacity
    style={[styles.option, selected && styles.selectedOption, style]}
    onPress={onPress}>
    <Typography>{label}</Typography>
  </TouchableOpacity>
);

const SelectorCuisine: FC<CuisineFilterProps> = ({
  selectedOptions,
  setSelectedOptions,
  options,
  optionStyle,
}) => {
  return (
    <>
      {options.map((option, index) => (
        <CuisineOption
          key={index}
          label={option}
          onPress={() => {
            setSelectedOptions(prev => {
              if (prev.includes(option)) {
                return prev.filter(item => item !== option);
              } else {
                return [...prev, option];
              }
            });
          }}
          selected={selectedOptions.includes(option)}
          style={optionStyle}
        />
      ))}
    </>
  );
};

export default SelectorCuisine;
