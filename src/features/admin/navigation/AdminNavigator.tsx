import React, { useCallback, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSessionUser } from '@features/session';
import { BuilderScreen } from '@features/restaurant-builder';
import { AdminProvider, useAdmin } from '../AdminContext';
import OverviewScreen from '../screens/OverviewScreen';
import RestaurantsScreen from '../screens/RestaurantsScreen';
import BuildHubScreen from '../screens/BuildHubScreen';
import ReservationsScreen from '../screens/ReservationsScreen';
import ManagementScreen from '../screens/ManagementScreen';
import CreateRestaurantScreen from '../screens/CreateRestaurantScreen';
import IntroScreen, { introSeenKey } from '../screens/IntroScreen';
import AccountsScreen from '../screens/AccountsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import LiveFloorScreen from '../screens/LiveFloorScreen';
import { makeAdminTabBar, TabMeta } from './AdminTabBar';
import { AdminRoute } from './routes';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const OWNER_TABS: Record<string, TabMeta> = {
  [AdminRoute.OVERVIEW]: { label: 'Overview', icon: 'home' },
  [AdminRoute.RESTAURANTS]: { label: 'Restaurants', icon: 'store' },
  [AdminRoute.BUILD]: { label: 'Build', icon: 'cube', center: true },
  [AdminRoute.RESERVATIONS]: { label: 'Reservations', icon: 'calendar' },
  [AdminRoute.MANAGEMENT]: { label: 'Manage', icon: 'cog' },
};

const SUPER_TABS: Record<string, TabMeta> = {
  [AdminRoute.ALL_RESTAURANTS]: { label: 'Restaurants', icon: 'store' },
  [AdminRoute.ACCOUNTS]: { label: 'Accounts', icon: 'home' },
  [AdminRoute.MANAGEMENT]: { label: 'Manage', icon: 'cog' },
};

const AllRestaurants = () => <RestaurantsScreen showOwner />;

const OwnerTabs = () => {
  const navigation = useNavigation<any>();
  const { active, loaded, error, items, refresh } = useAdmin();
  const user = useSessionUser();
  // Totals change after editing; reload whenever the tabs come back into view.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  // First visit of an owner with no restaurants: show the intro once. Only
  // after a successful load — a failed load says nothing about "no restaurants".
  useEffect(() => {
    if (!loaded || error || items.length > 0 || !user) {
      return;
    }
    AsyncStorage.getItem(introSeenKey(user.id)).then(seen => {
      if (!seen) {
        navigation.navigate(AdminRoute.INTRO);
      }
    });
  }, [loaded, error, items.length, user, navigation]);

  const tabBar = useMemo(
    () =>
      makeAdminTabBar(OWNER_TABS, () =>
        active
          ? navigation.navigate(AdminRoute.BUILDER, { restaurantId: active.restaurant.id })
          : navigation.navigate(AdminRoute.CREATE),
      ),
    [active, navigation],
  );

  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={tabBar}>
      <Tab.Screen name={AdminRoute.OVERVIEW} component={OverviewScreen} />
      <Tab.Screen name={AdminRoute.RESTAURANTS} component={RestaurantsScreen as React.ComponentType} />
      <Tab.Screen name={AdminRoute.BUILD} component={BuildHubScreen} />
      <Tab.Screen name={AdminRoute.RESERVATIONS} component={ReservationsScreen} />
      <Tab.Screen name={AdminRoute.MANAGEMENT} component={ManagementScreen} />
    </Tab.Navigator>
  );
};

const SuperTabs = () => {
  const { refresh } = useAdmin();
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  const tabBar = useMemo(() => makeAdminTabBar(SUPER_TABS), []);
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={tabBar}>
      <Tab.Screen name={AdminRoute.ALL_RESTAURANTS} component={AllRestaurants} />
      <Tab.Screen name={AdminRoute.ACCOUNTS} component={AccountsScreen} />
      <Tab.Screen name={AdminRoute.MANAGEMENT} component={ManagementScreen} />
    </Tab.Navigator>
  );
};

const AdminStack = ({ tabs }: { tabs: React.ComponentType }) => (
  <AdminProvider>
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name={AdminRoute.TABS} component={tabs} />
      {/* Full screen, above the tab bar, and no swipe-back that fights the 3D gestures. */}
      <Stack.Screen
        name={AdminRoute.BUILDER}
        component={BuilderScreen as React.ComponentType<any>}
        initialParams={{ settingsRoute: AdminRoute.SETTINGS }}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen name={AdminRoute.CREATE} component={CreateRestaurantScreen} />
      <Stack.Screen name={AdminRoute.SETTINGS} component={SettingsScreen} />
      {/* The 3D view takes one-finger drags, so no swipe-back here either. */}
      <Stack.Screen name={AdminRoute.LIVE} component={LiveFloorScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen
        name={AdminRoute.INTRO}
        component={IntroScreen}
        options={{ presentation: 'modal', gestureEnabled: false }}
      />
    </Stack.Navigator>
  </AdminProvider>
);

export const AdminNavigator = () => <AdminStack tabs={OwnerTabs} />;
export const SuperAdminNavigator = () => <AdminStack tabs={SuperTabs} />;
