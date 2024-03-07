import React from 'react';
import Stack from '@app/navigation/Stack';
import {Tabs} from '@app/navigation/tabs';

const AppNavigator = () => {
    return (
        <Stack.Navigator>
            <Stack.Screen
                name="privateTabs"
                options={{
                    headerShown: false,
                }}
                component={Tabs}
            />
        </Stack.Navigator>
    );
};

export default AppNavigator;
