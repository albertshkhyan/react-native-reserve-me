import React from 'react';
import { screenOptions } from '../index';
import SearchScreen from './screens/SearchScreen';
import Stack from '@app/navigation/Stack';
import { PrivateScreen } from '@app/navigation/constants';

const SearchTab = () => {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name={PrivateScreen.SEARCH} component={SearchScreen} />
    </Stack.Navigator>
  );
};

export default SearchTab;
