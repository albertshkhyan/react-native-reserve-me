import React from 'react';
import { Text, TouchableOpacity, GestureResponderHandlers } from 'react-native';

interface TableProps {
  size?: { width: number; height: number }; // Make size optional
  position: { x: number; y: number };
  label: string;
  // updatePosition: (id: string, newPosition: any) => void;
  panHandlers?: GestureResponderHandlers;
  id: string;
}
// const styles = {table: {}};

const Table: React.FC<TableProps> = ({
  // id,
  size,
  position,
  label,
  panHandlers,
  // updatePosition,
}) => {
  // const panResponder = PanResponder.create({
  //   onStartShouldSetPanResponder: (
  //     _evt: GestureResponderEvent,
  //     _gestureState: PanResponderGestureState,
  //   ) => true,
  //   onPanResponderMove: (
  //     _evt: GestureResponderEvent,
  //     gestureState: PanResponderGestureState,
  //   ) => {
  //     const newX = position.x + gestureState.dx;
  //     const newY = position.y + gestureState.dy;
  //     updatePosition(id, { x: newX, y: newY });
  //   },
  //   onPanResponderRelease: () => {
  //     // Optional logic on release
  //   },
  // });

  return (
    <TouchableOpacity
      style={{
        // ...styles.table,
        backgroundColor: 'red',
        left: position.x,
        top: position.y,
        width: size?.width,
        height: size?.height,
        position: 'absolute',
      }}
      {...panHandlers}>
      <Text>{label}</Text>
    </TouchableOpacity>
  );
};

export default Table;
