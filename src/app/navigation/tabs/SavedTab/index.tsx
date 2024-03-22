import React from 'react';
import { screenOptions } from '../index';
import SavedScreen from './screens/SavedScreen';
import Stack from '@app/navigation/Stack';
import { PrivateScreen } from '@app/navigation/constants';

const SavedTab = () => {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name={PrivateScreen.SAVED} component={SavedScreen} />
    </Stack.Navigator>
  );
};

export default SavedTab;
