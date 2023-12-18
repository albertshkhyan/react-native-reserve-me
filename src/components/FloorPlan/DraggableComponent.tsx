import React, { useState, useRef } from 'react';
import { PanResponder, Animated, PanResponderGestureState, GestureResponderEvent } from 'react-native';

const DraggableComponent = () => {
  const pan = useRef(new Animated.ValueXY()).current;
  const [isDragging, setIsDragging] = useState(false);

const onMove = (
  _event: GestureResponderEvent,
  gestureState: PanResponderGestureState,
) => {
  const { dx, dy } = gestureState;
  pan.setValue({ x: dx, y: dy });
};

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        console.log('pan', JSON.stringify(pan.x, null, 2));
        
        setIsDragging(true);
        pan.setOffset({
          x: pan.x._offset,
          y: pan.y._offset,
        });
      },
      onPanResponderMove: onMove,
      onPanResponderRelease: () => {
        setIsDragging(false);
        pan.flattenOffset();
      },
    }),
  ).current;

  return (
    <Animated.View
      style={{
        transform: pan.getTranslateTransform(),
        width: 100,
        height: 100,
        backgroundColor: isDragging ? 'blue' : 'red',
      }}
      {...panResponder.panHandlers}
    />
  );
};

export default DraggableComponent;
