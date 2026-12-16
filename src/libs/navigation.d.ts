import { NavigatorScreenParams } from '@react-navigation/native';
import {
  AppTab,
  GuestScreen,
  PrivateScreen,
  PrivateTabs,
} from '@app/navigation/constants';

export type RootStackParamList = {
  [GuestScreen.LOGIN]: undefined;
  [GuestScreen.REGISTER]: undefined;

  [PrivateScreen.HOME]: undefined;
  [PrivateScreen.SEARCH]: { text?: string } | undefined;
  [PrivateScreen.RESERVED]: undefined;
  [PrivateScreen.SAVED]: undefined;
  [PrivateScreen.RESTAURANT]: { restaurantId: string };
  [PrivateScreen.BOOKING]: { restaurantId: string; date: string; start: string; partySize: number };

  [PrivateTabs]: NavigatorScreenParams<TabParamList>;
};

export type TabParamList = {
  [AppTab.HOME]: NavigatorScreenParams<
    Pick<RootStackParamList, PrivateScreen.HOME>
  >;
  [AppTab.SEARCH]: NavigatorScreenParams<
    Pick<RootStackParamList, PrivateScreen.SEARCH>
  >;
  [AppTab.RESERVED]: NavigatorScreenParams<
    Pick<RootStackParamList, PrivateScreen.RESERVED>
  >;
  [AppTab.SAVED]: NavigatorScreenParams<
    Pick<RootStackParamList, PrivateScreen.SAVED>
  >;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
