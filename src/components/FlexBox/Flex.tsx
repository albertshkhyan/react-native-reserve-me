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
  const isRow = direction === 'row' || direction === 'row-reverse';
  const normalizedGap = isRow
    ? normalizeHorizontal(gap)
    : normalizeVertical(gap);

  const childrenWithGap = React.Children.map(children, (child, index) => {
    return (
      <View
        style={{
          ...(isRow
            ? {
                marginRight:
                  index !== React.Children.count(children) - 1
                    ? normalizedGap
                    : 0,
              }
            : {}),
          ...(!isRow
            ? {
                marginBottom:
                  index !== React.Children.count(children) - 1
                    ? normalizedGap
                    : 0,
              }
            : {}),
        }}>
        {child}
      </View>
    );
  });

  const flexStyle: ViewStyle = {
    flexDirection: direction,
    justifyContent: justify,
    alignItems: align,
  };

  return <View style={[flexStyle, style]}>{childrenWithGap}</View>;
};

export default Flex;
