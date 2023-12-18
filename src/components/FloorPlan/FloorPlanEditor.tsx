import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  PanResponder,
  Button,
} from 'react-native';
import Table from './Table';
import Chair from './Chair';
import Wall from './Wall';
import DraggableComponent from './DraggableComponent';

// Define a type for each element (table, chair, wall)
interface FloorPlanElement {
  id: string;
  type: 'table' | 'chair' | 'wall';
  position: { x: number; y: number };
  size?: { width: number; height: number };
  label?: string;
  occupied?: boolean;
}

// Define a type for the state
type ElementArray = FloorPlanElement[];


const FloorPlanEditor = () => {
const [elements, setElements] = useState<ElementArray>([]);
const [selectedElement, setSelectedElement] = useState<FloorPlanElement | null>(
  null,
);

console.log('Initial elements:', elements);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (evt, gestureState) => {
      console.log('PanResponderMove - gestureState:', gestureState);
      if (selectedElement) {
        console.log('Moving element:', selectedElement);
        const newElements = elements.map(el => {
          if (el.id === selectedElement.id) {
            return {
              ...el,
              position: {
                x: selectedElement.position.x + gestureState.dx,
                y: selectedElement.position.y + gestureState.dy,
              },
            };
          }
          return el;
        });
        // console.log('**** newElements', JSON.stringify({ newElements }, null, 2));
        setElements(newElements);
      } else {
        console.log('No element selected for drag');
      }
    },
    onPanResponderRelease: () => {
      console.log('PanResponderRelease - selectedElement set to null');
      setSelectedElement(null);
    },
  });

  // Example function to add a new table
const addTable = () => {
  const newTable: FloorPlanElement = {
    id: Math.random().toString(),
    type: 'table',
    position: { x: 0, y: 100 },
    size: { width: 60, height: 60 },
    label: 'New Table',
  };
  setElements([...elements, newTable]);
  console.log('Adding new table:', newTable);
};

  // Render floor plan elements
const renderElements = () => {
  return elements.map(el => {
    switch (el.type) {
      case 'table':
        // Ensure el.size and el.label are defined, or provide default values
        const tableSize = el.size || { width: 60, height: 60 };
        const tableLabel = el.label || 'Table';

        return (
          <Table
            key={el.id}
            size={tableSize}
            position={el.position}
            label={tableLabel}
            id={el.id}
            // updatePosition={updatePosition}
            panHandlers={panResponder.panHandlers} // Pass the panHandlers here
          />
        );

      case 'chair':
        // Assuming Chair component has similar props
        const chairSize = el.size || { width: 30, height: 30 };
        const chairLabel = el.label || 'Chair';
        return (
          <Chair
            key={el.id}
            size={chairSize}
            position={el.position}
            occupied={el.occupied || false}
            label={chairLabel}
            onPress={() => setSelectedElement(el)}
          />
        );

      case 'wall':
        // Assuming Wall component takes length, orientation, and position props
        const wallLength = el.size ? el.size.width : 60; // Example logic for wall length
        return (
          <Wall
            key={el.id}
            length={wallLength}
            orientation={'horizontal'} // Example, or derive from el properties
            position={el.position}
          />
        );

      default:
        return null;
    }
  });
};

  return (
    <View style={styles.floorPlanEditor} {...panResponder.panHandlers}>
      {renderElements()}
      <DraggableComponent />
      <Button title="Add Table" onPress={addTable} />
      {/* Buttons or other UI elements to add tables, chairs, etc. */}
    </View>
  );
};

const styles = StyleSheet.create({
  floorPlanEditor: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    backgroundColor: '#918181',
  },
});

export default FloorPlanEditor;
