import React from 'react';
import { View, ViewStyle, StyleProp } from 'react-native';

type AlignSelf =
  | 'auto'
  | 'flex-start'
  | 'flex-end'
  | 'center'
  | 'stretch'
  | 'baseline';

interface FlexItemProps {
  flex?: number;
  alignSelf?: AlignSelf;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

const FlexItem: React.FC<FlexItemProps> = ({
  flex,
  alignSelf,
  style,
  children,
}) => {
  const itemStyle: ViewStyle = {
    flex: flex,
    alignSelf: alignSelf,
  };

  return <View style={[itemStyle, style]}>{children}</View>;
};

export default FlexItem;
