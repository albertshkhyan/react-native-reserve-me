import React from 'react';

import SignUpScreen from '@app/navigation/screens/guest/SignUpScreen';
import SignInScreen from '@app/navigation/screens/guest/SignInScreen';
import Stack from '@app/navigation/Stack';
import { screenOptions } from '@app/navigation/tabs';
import { GuestScreen } from '@app/navigation/constants';

const AuthNavigator = () => {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name={GuestScreen.LOGIN} component={SignInScreen} />
      <Stack.Screen name={GuestScreen.REGISTER} component={SignUpScreen} />
    </Stack.Navigator>
  );
};

export default AuthNavigator;
