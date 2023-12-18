import React from 'react';
import { Text, StyleSheet, TouchableOpacity } from 'react-native';

interface ChairProps {
  size: { width: number; height: number };
  position: { x: number; y: number };
  occupied: boolean;
  label?: string;
  onPress?: () => void;
}

const Chair: React.FC<ChairProps> = ({
  size,
  position,
  occupied,
  label,
  onPress,
}) => {
  const chairStyle = StyleSheet.create({
    chair: {
      width: size.width,
      height: size.height,
      backgroundColor: occupied ? '#ff0000' : '#008000', // Red if occupied, Green if available
      position: 'absolute',
      left: position.x,
      top: position.y,
      borderRadius: 5, // Style as per your design
      justifyContent: 'center',
      alignItems: 'center',
    },
    label: {
      color: '#fff',
      fontWeight: 'bold',
    },
  });

  return (
    <TouchableOpacity
      style={chairStyle.chair}
      onPress={onPress}
      disabled={occupied}>
      {label && <Text style={chairStyle.label}>{label}</Text>}
      {/* Add more content here if needed */}
    </TouchableOpacity>
  );
};

export default Chair;
