import React from 'react';
import { screenOptions } from '../index';
import HomeScreen from './screens/HomeScreen';
import Stack from '@app/navigation/Stack';
import { PrivateScreen } from '@app/navigation/constants';

const HomeTab = () => {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name={PrivateScreen.HOME} component={HomeScreen} />
    </Stack.Navigator>
  );
};

export default HomeTab;
