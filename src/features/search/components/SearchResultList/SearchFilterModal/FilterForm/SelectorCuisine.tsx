import React, { Dispatch, FC, SetStateAction } from 'react';
import { TouchableOpacity, ViewStyle } from 'react-native';
import Typography from '@ui/Typography';
import { styles } from './styles';
import theme from '@app/theme';
import { Flex, FlexItem } from '@components/FlexBox';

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
        </FlexItem>
      ))}
    </Flex>
  );
};

export default SelectorCuisine;
