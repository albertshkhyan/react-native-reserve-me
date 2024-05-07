import React, { useState } from 'react';
import { View, PanResponder } from 'react-native';
import { styles } from './styles';
import { calculateThumbPosition } from '@components/RangeSlider/helper';

interface RangeSliderProps {
  min: number;
  max: number;
  initialMinValue: number;
  initialMaxValue: number;
  onValuesChange: (min: number, max: number) => void;
}

const RangeSlider: React.FC<RangeSliderProps> = ({
  min,
  max,
  initialMinValue,
  initialMaxValue,
  onValuesChange,
}) => {
  const [minValue, setMinValue] = useState(initialMinValue);
  const [maxValue, setMaxValue] = useState(initialMaxValue);

  const handleThumbMove = (
    thumbMoveX: number, // Rename moveX to thumbMoveX
    isMin: boolean,
  ) => {
    // Calculate the position of the thumb relative to the track container
    const thumbPosition = thumbMoveX - TRACK_LEFT - THUMB_SIZE / 2;

    // Calculate the new value based on the thumb position
    const newValue =
      ((thumbPosition - TRACK_LEFT) / TRACK_WIDTH) * (max - min) + min;

    // Update the value of the appropriate thumb
    if (isMin) {
      setMinValue(Math.max(min, Math.min(newValue, maxValue)));
    } else {
      setMaxValue(Math.min(max, Math.max(newValue, minValue)));
    }

    // Call the onValuesChange callback with the updated values
    onValuesChange(minValue, maxValue);
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gestureState) => {
      const { moveX: gestureMoveX } = gestureState; // Get moveX from gestureState

      // Calculate the position of the thumb relative to the track
      const minThumbPosition = ((minValue - min) / (max - min)) * TRACK_WIDTH;
      const maxThumbPosition = ((maxValue - min) / (max - min)) * TRACK_WIDTH;

      // Calculate the distance between the touch position and each thumb
      const minThumbDistance = Math.abs(minThumbPosition - gestureMoveX);
      const maxThumbDistance = Math.abs(maxThumbPosition - gestureMoveX);

      // Determine which thumb is closer to the touch position
      const isMinThumb = minThumbDistance < maxThumbDistance;

      // Pass moveX and isMinThumb to handleThumbMove
      handleThumbMove(gestureMoveX, isMinThumb);
    },
  });

  const TRACK_LEFT = 0;
  const TRACK_WIDTH = 350;
  const TRACK_HEIGHT = 4;
  const THUMB_SIZE = 20;

  const thumbVerticalOffset = (TRACK_HEIGHT - THUMB_SIZE) / 2;

  const minThumbPosition =
    calculateThumbPosition({
      value: minValue,
      min,
      max,
      trackWidth: TRACK_WIDTH,
      thumbSize: THUMB_SIZE,
    }) +
    THUMB_SIZE / 2;

  const maxThumbPosition =
    calculateThumbPosition({
      value: maxValue,
      min,
      max,
      trackWidth: TRACK_WIDTH,
      thumbSize: THUMB_SIZE,
    }) +
    THUMB_SIZE / 2;

  return (
    <View style={styles.trackContainer}>
      <View
        style={[styles.track, { width: TRACK_WIDTH, height: TRACK_HEIGHT }]}>
        <View
          style={[
            styles.thumb,
            {
              left: minThumbPosition,
              top: thumbVerticalOffset,
            },
          ]}
          {...panResponder.panHandlers}
        />
        <View
          style={[
            styles.thumb,
            {
              left: maxThumbPosition,
              top: thumbVerticalOffset,
            },
          ]}
          {...panResponder.panHandlers}
        />
      </View>
    </View>
  );
};

export default RangeSlider;
