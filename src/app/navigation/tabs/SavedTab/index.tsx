import React from 'react';
import {screenOptions} from '../index';
import SavedScreen from './screens/SavedScreen';
import Stack from '@app/navigation/Stack';

const SavedTab = () => {
    return (
        <Stack.Navigator screenOptions={screenOptions}>
            <Stack.Screen name="Reserved" component={SavedScreen}/>
        </Stack.Navigator>
    );
};

export default SavedTab;
