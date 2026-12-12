import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import AuthNavigator from './AuthNavigator';
import AppNavigator from './AppNavigator';
import { useTypedSelector } from '@app/store';
import { rootAreaFor } from '@features/session';
import { AdminNavigator, SuperAdminNavigator } from '@features/admin';

const MainNavigator = () => {
  const isAuthenticated = useTypedSelector(({ auth }) => auth.isAuthenticated);
  const sessionUser = useTypedSelector(({ session }) => session.user);
  const area = rootAreaFor(sessionUser, isAuthenticated);

  return (
    <NavigationContainer>
      {area === 'superAdmin' ? (
        <SuperAdminNavigator />
      ) : area === 'admin' ? (
        <AdminNavigator />
      ) : area === 'guest' ? (
        <AppNavigator />
      ) : (
        <AuthNavigator />
      )}
    </NavigationContainer>
  );
};

export default MainNavigator;
