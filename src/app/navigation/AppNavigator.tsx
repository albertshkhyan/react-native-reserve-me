// AppNavigator.tsx
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import DetailsScreen from './screens/DetailsScreen';
import HomeScreen from './screens/HomeScreen';
import { RootStackParamList } from '@app/types/navigation';
import FloorPlanScreen from './screens/FloorPlanScreen';

const Stack = createStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Details" component={DetailsScreen} />
      <Stack.Screen name="FloorPlan" component={FloorPlanScreen} />
    </Stack.Navigator>
  );
};

export default AppNavigator;
