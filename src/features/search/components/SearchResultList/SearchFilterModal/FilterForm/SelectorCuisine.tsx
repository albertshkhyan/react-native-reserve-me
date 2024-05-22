import React, { FC } from 'react';
import { TouchableOpacity, ViewStyle } from 'react-native';
import Typography from '@ui/Typography';
import { styles } from './styles';
import theme from '@app/theme';
import { Flex, FlexItem } from '@components/FlexBox';

interface CuisineFilterProps {
  selectedOptions: string[];
  setSelectedOptions: (options: string[]) => void;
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
    style={[
      styles.option,
      selected && [
        styles.selectedOption,
        { borderColor: theme.palette.common.gray[300] },
      ],
      style,
    ]}
    onPress={onPress}>
    <Typography
      style={[styles.optionText, selected && styles.optionTextSelected]}>
      {label}
    </Typography>
  </TouchableOpacity>
);

const SelectorCuisine: FC<CuisineFilterProps> = ({
  selectedOptions,
  setSelectedOptions,
  options,
  optionStyle,
}) => {
  const handlePress = (option: string) => {
    const newSelectedOptions = selectedOptions.includes(option)
      ? selectedOptions.filter(item => item !== option)
      : [...selectedOptions, option];

    setSelectedOptions(newSelectedOptions);
  };

  return (
    <Flex
      direction="row"
      justify="center"
      align="center"
      gap={14}
      style={styles.flexContainer}>
      {options.map((option, index) => (
        <FlexItem key={index} style={styles.flexItem}>
          <CuisineOption
            label={option}
            onPress={() => handlePress(option)}
            selected={selectedOptions.includes(option)}
            style={optionStyle}
          />
        </FlexItem>
      ))}
    </Flex>
  );
};

export default SelectorCuisine;
