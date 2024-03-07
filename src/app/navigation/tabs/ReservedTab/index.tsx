import React from 'react';
import {screenOptions} from '../index';
import ReservedScreen from './screens/ReservedScreen';
import Stack from '@app/navigation/Stack';

const ReservedTab = () => {
    return (
        <Stack.Navigator screenOptions={screenOptions}>
            <Stack.Screen name="Reserved" component={ReservedScreen}/>
        </Stack.Navigator>
    );
};

export default ReservedTab;
