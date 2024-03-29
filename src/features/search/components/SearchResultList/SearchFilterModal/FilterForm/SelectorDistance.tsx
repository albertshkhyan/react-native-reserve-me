import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import RangeSlider from '@components/RangeSlider';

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
    setMinDistance(min);
    setMaxDistance(max);
    onDistanceChange({ min, max });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Distance</Text>
      <RangeSlider
        min={minimumDistance}
        max={maximumDistance}
        initialMinValue={initialMinDistance}
        initialMaxValue={initialMaxDistance}
        onValuesChange={handleDistanceChange}
      />
      <View style={styles.distanceLabels}>
        <Text style={styles.distanceText}>Min: {minDistance}m</Text>
        <Text style={styles.distanceText}>Max: {maxDistance}m</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  label: {
    fontSize: 16,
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
});

export default SelectorDistance;
