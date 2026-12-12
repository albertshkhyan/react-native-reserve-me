import AsyncStorage from '@react-native-async-storage/async-storage';
import { systemClock } from '@features/booking';
import {
  ChangeFeed,
  GuestRepository,
  LayoutRepository,
  MockDataAdmin,
  ReservationRepository,
  RestaurantRepository,
} from './types';
import { LocalBackend } from './mock/LocalBackend';

/**
 * The single seam that picks data implementations. Today everything is the
 * on-device simulation; replace these with API-backed repositories later.
 * Screens import only the interfaces below.
 */
const backend = new LocalBackend(AsyncStorage, systemClock);

export const restaurantRepository: RestaurantRepository = backend.restaurants;
export const layoutRepository: LayoutRepository = backend.layouts;
export const reservationRepository: ReservationRepository = backend.reservations;
export const guestRepository: GuestRepository = backend.guests;
export const changeFeed: ChangeFeed = { subscribe: l => backend.subscribe(l) };
export const mockDataAdmin: MockDataAdmin = { reset: () => backend.reset() };

export * from './types';
export * from './dates';
