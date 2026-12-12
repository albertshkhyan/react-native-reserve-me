import React from 'react';
import Stack from '@app/navigation/Stack';
import { Tabs } from '@app/navigation/tabs';
import { PrivateScreen } from '@app/navigation/constants';
import { BookingQueryProvider, BookingScreen, RestaurantDetailsScreen } from '@features/guest-booking';

const AppNavigator = () => {
  return (
    <BookingQueryProvider>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="privateTabs" component={Tabs} />
        <Stack.Screen name={PrivateScreen.RESTAURANT} component={RestaurantDetailsScreen} />
        {/* The 3D plan takes one-finger drags, so no swipe-back here. */}
        <Stack.Screen name={PrivateScreen.BOOKING} component={BookingScreen} options={{ gestureEnabled: false }} />
      </Stack.Navigator>
    </BookingQueryProvider>
  );
};

export default AppNavigator;
