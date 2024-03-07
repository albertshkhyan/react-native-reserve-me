import {StackNavigationOptions} from '@react-navigation/stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {normalizeHorizontal, normalizeVertical} from '@utils/responsiveDesign.utils';
import HomeTab from './HomeTab';
import {TabParamList} from '../../../types/navigation';
import HomeIcon from '@assets/icons/home-icon.svg';
import SearchIcon from '@assets/icons/search-icon.svg';
import ReservedIcon from '@assets/icons/calendar-icon.svg';
import BookmarkIcon from '@assets/icons/bookmark-icon.svg';
import {useTheme} from '@hooks/useTheme';
import SearchTab from '@app/navigation/tabs/SearchTab';
import ReservedTab from '@app/navigation/tabs/ReservedTab';
import SavedTab from '@app/navigation/tabs/SavedTab';

const Tab = createBottomTabNavigator<TabParamList>();

export const screenOptions: StackNavigationOptions = {
    headerShown: false,
    headerTransparent: true,
    headerTitleAlign: 'center',
    headerTitleStyle: {
        color: 'white',
        fontSize: 18,
    },
    headerLeftContainerStyle: {
        paddingLeft: 20,
    },
    headerRightContainerStyle: {
        paddingRight: 20,
    },
};


export const Tabs = () => {
    const {theme, mode} = useTheme();

    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: true,
                tabBarInactiveTintColor: theme.palette.common.gray[600],
                tabBarStyle: {
                    backgroundColor: theme.palette.primary,
                    height: normalizeVertical(87),
                    paddingHorizontal: normalizeHorizontal(25),
                    borderTopLeftRadius: normalizeHorizontal(28),
                    borderTopRightRadius: normalizeHorizontal(28),
                },
            }}>
            <Tab.Screen
                name="homeTab"
                component={HomeTab}
                options={{
                    tabBarActiveTintColor: mode === 'dark' ? theme.palette.common.black : theme.palette.common.white,
                    tabBarIcon: HomeIcon,
                    tabBarLabel: 'Home',
                    tabBarLabelStyle: {
                        ...theme.typography.body2,
                    },
                }}
            />

            <Tab.Screen
                name="searchTab"
                component={SearchTab}
                options={{
                    tabBarIcon: SearchIcon,
                    tabBarActiveTintColor: mode === 'dark' ? theme.palette.common.black : theme.palette.common.white,
                    tabBarLabel: 'Search',
                    tabBarLabelStyle: {
                        ...theme.typography.body2,
                    },
                }}
            />

            <Tab.Screen
                name="reservedTab"
                component={ReservedTab}
                options={{
                    tabBarActiveTintColor: mode === 'dark' ? theme.palette.common.black : theme.palette.common.white,
                    tabBarIcon: ReservedIcon,
                    tabBarLabel: 'Reserved',
                    tabBarLabelStyle: {
                        ...theme.typography.body2,
                    },
                }}
            />

            <Tab.Screen
                name="savedTab"
                component={SavedTab}
                options={{
                    tabBarActiveTintColor: mode === 'dark' ? theme.palette.common.black : theme.palette.common.white,
                    tabBarIcon: BookmarkIcon,
                    tabBarLabel: 'Saved',
                    tabBarLabelStyle: {
                        ...theme.typography.body2,
                    },
                }}
            />

        </Tab.Navigator>
    );
};
