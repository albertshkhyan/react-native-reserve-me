import {
  LayoutRepository,
  MockDataAdmin,
  ReservationRepository,
  RestaurantRepository,
} from './types';
import { MockAdminStore } from './mock/MockAdminStore';

/**
 * The single seam that picks data implementations. Today everything is the
 * on-device mock; replace these with API-backed repositories later. Screens
 * import only the interfaces below.
 */
const store = new MockAdminStore();

export const restaurantRepository: RestaurantRepository = {
  list: actor => store.listRestaurants(actor),
  get: (actor, id) => store.getRestaurant(actor, id),
  create: (actor, input) => store.createRestaurant(actor, input),
};

export const layoutRepository: LayoutRepository = {
  load: (actor, id) => store.loadLayout(actor, id),
  save: (actor, doc) => store.saveLayout(actor, doc),
};

export const reservationRepository: ReservationRepository = {
  list: (actor, id, from, to) => store.listReservations(actor, id, from, to),
};

export const mockDataAdmin: MockDataAdmin = { reset: () => store.reset() };

export * from './types';
export * from './dates';
