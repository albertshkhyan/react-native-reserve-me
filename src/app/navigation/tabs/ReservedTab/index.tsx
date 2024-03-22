import React from 'react';
import { screenOptions } from '../index';
import ReservedScreen from './screens/ReservedScreen';
import Stack from '@app/navigation/Stack';
import { PrivateScreen } from '@app/navigation/constants';

const ReservedTab = () => {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name={PrivateScreen.RESERVED} component={ReservedScreen} />
    </Stack.Navigator>
  );
};

export default ReservedTab;
