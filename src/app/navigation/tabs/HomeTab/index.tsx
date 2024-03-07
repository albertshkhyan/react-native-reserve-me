import React from 'react';
import {screenOptions} from '../index';
import HomeScreen from './screens/HomeScreen';
import Stack from '@app/navigation/Stack';

const HomeTab = () => {
    return (
        <Stack.Navigator screenOptions={screenOptions}>
            <Stack.Screen name="Home" component={HomeScreen}/>
        </Stack.Navigator>
    );
};

export default HomeTab;
