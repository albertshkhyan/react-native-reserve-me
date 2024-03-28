import React, { useState } from 'react';
import { View, PanResponder, PanResponderGestureState } from 'react-native';
import { styles } from './styles';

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
    gestureState: PanResponderGestureState,
    isMinThumb: boolean,
  ) => {
    const { moveX } = gestureState;
    const newValue = ((moveX - TRACK_LEFT) / TRACK_WIDTH) * (max - min) + min;
    if (isMinThumb) {
      setMinValue(Math.max(min, Math.min(newValue, maxValue)));
    } else {
      setMaxValue(Math.min(max, Math.max(newValue, minValue)));
    }
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gestureState) => {
      handleThumbMove(gestureState, true); // Assuming moving the first thumb
    },
    onPanResponderRelease: () => {
      onValuesChange(minValue, maxValue);
    },
  });

  const TRACK_LEFT = 0;
  const TRACK_WIDTH = 300; // Adjust as needed
  const TRACK_HEIGHT = 4; // Adjust as needed
  const THUMB_SIZE = 20; // Adjust as needed

  return (
    <View style={styles.trackContainer}>
      <View
        style={[styles.track, { width: TRACK_WIDTH, height: TRACK_HEIGHT }]}>
        <View
          style={[
            styles.thumb,
            {
              left:
                ((minValue - min) / (max - min)) * TRACK_WIDTH - THUMB_SIZE / 2,
              // Color of the first thumb
            },
          ]}
          {...panResponder.panHandlers}
        />
        <View
          style={[
            styles.thumb,
            {
              left:
                ((maxValue - min) / (max - min)) * TRACK_WIDTH - THUMB_SIZE / 2,
              // Color of the second thumb
            },
          ]}
          {...panResponder.panHandlers}
        />
      </View>
    </View>
  );
};

export default RangeSlider;
