import React, { FC } from 'react';
import { defaultStyle } from './styles';
import { StyleSheet } from 'react-native';
import { TypographyProps } from '@ui/Typography/types';
import Typography from '@ui/Typography';

const InputLabel: FC<TypographyProps> = ({ children, ...props }) => {
  return (
    <Typography
      {...props}
      style={StyleSheet.compose(defaultStyle.style, props.style)}>
      {children}
    </Typography>
  );
};

export default InputLabel;
