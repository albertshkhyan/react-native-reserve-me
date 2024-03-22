import React from 'react';
import { View, ViewStyle, StyleProp } from 'react-native';
import {
  normalizeHorizontal,
  normalizeVertical,
} from '@utils/responsiveDesign.utils';

type FlexDirection = 'row' | 'column' | 'row-reverse' | 'column-reverse';
type JustifyContent =
  | 'flex-start'
  | 'flex-end'
  | 'center'
  | 'space-between'
  | 'space-around'
  | 'space-evenly';
type AlignItems = 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';

interface FlexProps {
  direction?: FlexDirection;
  justify?: JustifyContent;
  align?: AlignItems;
  gap?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

const Flex: React.FC<FlexProps> = ({
  direction = 'row',
  justify = 'flex-start',
  align = 'stretch',
  gap = 0,
  style = {},
  children,
}) => {
  const flexStyle: ViewStyle = {
    flexDirection: direction,
    justifyContent: justify,
    alignItems: align,
    gap: direction.startsWith('row')
      ? normalizeHorizontal(gap)
      : normalizeVertical(gap),
  };

  return <View style={[flexStyle, style]}>{children}</View>;
};

export default Flex;
