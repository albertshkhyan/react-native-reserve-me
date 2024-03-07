import React from 'react';
import {screenOptions} from '../index';
import SearchScreen from './screens/SearchScreen';
import Stack from '@app/navigation/Stack';

const SearchTab = () => {
    return (
        <Stack.Navigator screenOptions={screenOptions}>
            <Stack.Screen name="Search" component={SearchScreen}/>
        </Stack.Navigator>
    );
};

export default SearchTab;
