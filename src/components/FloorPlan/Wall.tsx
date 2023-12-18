import React from 'react';
import { View, StyleSheet } from 'react-native';

interface WallProps {
  length: number;
  orientation: 'horizontal' | 'vertical';
  position: { x: number; y: number };
}

const Wall: React.FC<WallProps> = ({ length, orientation, position }) => {
  const wallStyle = StyleSheet.create({
    wall: {
      width: orientation === 'horizontal' ? length : 5, // Assuming 5 is the thickness
      height: orientation === 'vertical' ? length : 5,
      backgroundColor: '#686868',
      position: 'absolute',
      left: position.x,
      top: position.y,
    },
  });

  return <View style={wallStyle.wall} />;
};

export default Wall;
