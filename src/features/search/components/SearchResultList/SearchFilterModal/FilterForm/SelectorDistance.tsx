import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
// import RangeSlider from '@components/RangeSlider';
// import RangeSlider from 'rn-range-slider';
import RangeSlider from '@components/RangeSlider';
import Typography from '@ui/Typography';

interface DistanceFilterProps {
  onDistanceChange: (distanceRange: { min: number; max: number }) => void;
  initialMinDistance?: number;
  initialMaxDistance?: number;
  minimumDistance?: number;
  maximumDistance?: number;
}

const SelectorDistance: React.FC<DistanceFilterProps> = ({
  onDistanceChange,
  initialMinDistance = 0,
  initialMaxDistance = 500,
  minimumDistance = 0,
  maximumDistance = 500,
}) => {
  const [minDistance, setMinDistance] = useState(initialMinDistance);
  const [maxDistance, setMaxDistance] = useState(initialMaxDistance);

  const handleDistanceChange = (min: number, max: number) => {
    console.log('sdfasdf3 min', { min, max });
    setMinDistance(min);
    setMaxDistance(max);
    onDistanceChange({ min, max });
  };

  //
  // const [low, setLow] = useState(initialMinDistance);
  // const [high, setHigh] = useState(initialMaxDistance);
  //
  // const handleValueChange = useCallback(
  //   (low: number, high: number) => {
  //     setLow(low);
  //     setHigh(high);
  //     onDistanceChange({ min: low, max: high });
  //   },
  //   [onDistanceChange],
  // );
  //
  // const renderNotch = useCallback(() => <View style={styles.notch} />, []);
  // const renderThumb = useCallback(() => <View style={styles.thumb} />, []);
  // const renderRail = useCallback(() => <View style={styles.track} />, []);
  // const renderRailSelected = useCallback(
  //   () => <View style={styles.selectedTrack} />,
  //   [],
  // );
  // const renderLabel = useCallback(
  //   (value: number) => <Text style={styles.label}>{value}</Text>,
  //   [],
  // );

  return (
    <View style={styles.container}>
      <Typography variant="h6" style={styles.label}>
        Distance
      </Typography>
      <RangeSlider
        min={minimumDistance}
        max={maximumDistance}
        initialMinValue={initialMinDistance}
        initialMaxValue={initialMaxDistance}
        onValuesChange={handleDistanceChange}
      />

      {/*<RangeSlider*/}
      {/*  // style={styles.slider}*/}
      {/*  min={minimumDistance}*/}
      {/*  max={maximumDistance}*/}
      {/*  step={1}*/}
      {/*  floatingLabel*/}
      {/*  renderThumb={renderThumb}*/}
      {/*  renderRail={renderRail}*/}
      {/*  renderRailSelected={renderRailSelected}*/}
      {/*  renderLabel={renderLabel}*/}
      {/*  renderNotch={renderNotch}*/}
      {/*  onValueChanged={handleValueChange}*/}
      {/*  low={low}*/}
      {/*  high={high}*/}
      {/*/>*/}
      <View style={styles.distanceLabels}>
        <Text style={styles.distanceText}>Min: {Math.round(minDistance)}m</Text>
        <Text style={styles.distanceText}>Max: {Math.round(maxDistance)}m</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // padding: 20,
    // backgroundColor: 'cyan',
    // flex: 1,
    // justifyContent: 'center',
    // alignItems: 'center',
  },
  label: {
    marginBottom: 10,
  },
  distanceLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  distanceText: {
    fontSize: 14,
  },
  slider: {
    marginTop: 10,
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'blue',
  },
  track: {
    flex: 1,
    height: 4,
    backgroundColor: 'lightgray',
  },

  selectedTrack: {
    flex: 1,
    height: 4,
    backgroundColor: 'blue',
  },
});

export default SelectorDistance;
