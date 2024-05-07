import React, { FC } from 'react';
import {
  FlexStyle,
  StyleSheet,
  View as NativeView,
  ViewProps,
} from 'react-native';

type MergedBoxProps = ViewProps & FlexStyle;

const Box: FC<MergedBoxProps> = props => {
  return (
    <NativeView {...props} style={[props.style, StyleSheet.flatten(props)]} />
  );
};

export default Box;
