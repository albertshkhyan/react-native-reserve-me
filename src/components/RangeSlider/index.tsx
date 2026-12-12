import React, { useMemo, useRef, useState } from 'react';
import { View, PanResponder, LayoutChangeEvent } from 'react-native';
import { styles } from './styles';
import { calculateThumbPosition } from '@components/RangeSlider/helper';

interface RangeSliderProps {
  min: number;
  max: number;
  initialMinValue: number;
  initialMaxValue: number;
  onValuesChange: (min: number, max: number) => void;
}

const TRACK_HEIGHT = 4;
const THUMB_SIZE = 20;

const clamp = (value: number, lower: number, upper: number) =>
  Math.min(upper, Math.max(lower, value));

const RangeSlider: React.FC<RangeSliderProps> = ({
  min,
  max,
  initialMinValue,
  initialMaxValue,
  onValuesChange,
}) => {
  const [values, setValues] = useState({
    min: clamp(initialMinValue, min, max),
    max: clamp(initialMaxValue, min, max),
  });
  const [trackWidth, setTrackWidth] = useState(0);

  // Refs so the PanResponders (created once) always see current values.
  const valuesRef = useRef(values);
  const trackWidthRef = useRef(trackWidth);
  const dragStartValueRef = useRef(0);
  const onValuesChangeRef = useRef(onValuesChange);
  onValuesChangeRef.current = onValuesChange;

  const createThumbResponder = (isMin: boolean) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Keep the drag even if a parent (e.g. a swipe-to-close sheet) asks for it.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragStartValueRef.current = isMin
          ? valuesRef.current.min
          : valuesRef.current.max;
      },
      onPanResponderMove: (_, gestureState) => {
        const usableWidth = trackWidthRef.current - THUMB_SIZE;
        if (usableWidth <= 0 || max <= min) {
          return;
        }

        // dx is relative to where the drag started, so screen offsets don't matter.
        const rawValue =
          dragStartValueRef.current +
          (gestureState.dx / usableWidth) * (max - min);
        const current = valuesRef.current;

        const next = isMin
          ? {
              min: Math.round(clamp(rawValue, min, current.max)),
              max: current.max,
            }
          : {
              min: current.min,
              max: Math.round(clamp(rawValue, current.min, max)),
            };

        if (next.min === current.min && next.max === current.max) {
          return;
        }

        valuesRef.current = next;
        setValues(next);
        onValuesChangeRef.current(next.min, next.max);
      },
    });

  const minThumbResponder = useMemo(
    () => createThumbResponder(true),
    [min, max],
  );
  const maxThumbResponder = useMemo(
    () => createThumbResponder(false),
    [min, max],
  );

  const handleTrackLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    trackWidthRef.current = width;
    setTrackWidth(width);
  };

  const thumbVerticalOffset = (TRACK_HEIGHT - THUMB_SIZE) / 2;

  const getThumbLeft = (value: number) =>
    calculateThumbPosition({
      value,
      min,
      max,
      trackWidth,
      thumbSize: THUMB_SIZE,
    }) +
    THUMB_SIZE / 2;

  return (
    <View style={styles.trackContainer}>
      <View
        onLayout={handleTrackLayout}
        style={[styles.track, { height: TRACK_HEIGHT }]}>
        {trackWidth > 0 && (
          <>
            <View
              style={[
                styles.thumb,
                {
                  left: getThumbLeft(values.min),
                  top: thumbVerticalOffset,
                },
              ]}
              {...minThumbResponder.panHandlers}
            />
            <View
              style={[
                styles.thumb,
                {
                  left: getThumbLeft(values.max),
                  top: thumbVerticalOffset,
                },
              ]}
              {...maxThumbResponder.panHandlers}
            />
          </>
        )}
      </View>
    </View>
  );
};

export default RangeSlider;
