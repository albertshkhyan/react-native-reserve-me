import { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
    FloorPlan: { param1?: string };
    Details: { itemId: number; otherParam?: string };
    SignUp: undefined;
    SignIn: undefined;
    // Tab Screens
    Home: undefined;
    Search: undefined;
    Reserved: undefined;
    Saved: undefined;
    // Add more screens as needed

   privateTabs: NavigatorScreenParams<TabParamList>;

};

export type TabParamList = {
    homeTab: NavigatorScreenParams<
        Pick<RootStackParamList, 'Home'>
    >;
    searchTab: NavigatorScreenParams<
        Pick<RootStackParamList, 'Search'>
    >;
    reservedTab: NavigatorScreenParams<
        Pick<RootStackParamList, 'Reserved'>
    >;
    savedTab: NavigatorScreenParams<
        Pick<RootStackParamList, 'Saved'>
    >;

};

declare global {
    namespace ReactNavigation {
        interface RootParamList extends RootStackParamList {}
    }
}
