import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createId,
  createLayout,
  parseLayout,
  serializeLayout,
  buildLayout,
  cornerDecor,
  starterLayout,
  LayoutDocument,
  Reservation,
} from '@features/layout-engine';
import { SessionUser } from '@features/access';
import { canEditRestaurant } from '@features/access';
import {
  ForbiddenError,
  MockDataAdmin,
  NewRestaurantInput,
  NotFoundError,
  Restaurant,
} from '../types';
import { datesBetween, nowHHMM, todayISO } from '../dates';
import { sampleReservationsForDay } from './sampleReservations';

const KEY_RESTAURANTS = 'rm.mock.v1.restaurants';
const layoutKey = (restaurantId: string) => `rm.layout.v1.${restaurantId}`;

const OWNER_WITH_SAMPLES = 'acct-admin';

const repeat = (pattern: string[], count: number) =>
  Array.from({ length: count }, (_, i) => pattern[i % pattern.length]);

/** The three sample restaurants, built from layout recipes. */
const SAMPLES: {
  restaurant: Omit<Restaurant, 'createdAt'>;
  layout: (id: string) => LayoutDocument;
}[] = [
  {
    restaurant: {
      id: 'rest-aurora',
      ownerId: OWNER_WITH_SAMPLES,
      name: 'Aurora Dining',
      cuisine: 'Modern European',
      hours: { open: '12:00', close: '23:00' },
      isSample: true,
    },
    layout: id =>
      buildLayout(id, {
        room: { width: 15, length: 20 },
        floorMaterial: 'darkWalnut',
        tables: repeat(['table.round.small', 'table.square', 'table.rect', 'table.square'], 20),
        pitch: { x: 3.25, z: 3.5 },
        extras: [...cornerDecor(15, 20), { assetId: 'decor.rug', at: { x: 0, z: 0 } }],
      }),
  },
  {
    restaurant: {
      id: 'rest-verde',
      ownerId: OWNER_WITH_SAMPLES,
      name: 'Verde Cafe',
      cuisine: 'Cafe & brunch',
      hours: { open: '08:00', close: '18:00' },
      isSample: true,
    },
    layout: id =>
      buildLayout(id, {
        room: { width: 12, length: 14 },
        floorMaterial: 'terracotta',
        tables: repeat(['table.round.small', 'table.square'], 12),
        pitch: { x: 2.75, z: 3 },
        extras: [...cornerDecor(12, 14), { assetId: 'seating.sofa', at: { x: 0, z: 6.2 } }],
      }),
  },
  {
    restaurant: {
      id: 'rest-skyline',
      ownerId: OWNER_WITH_SAMPLES,
      name: 'Skyline Terrace',
      cuisine: 'Grill & cocktails',
      hours: { open: '17:00', close: '23:30' },
      isSample: true,
    },
    layout: id =>
      buildLayout(id, {
        room: { width: 18, length: 24 },
        floorMaterial: 'concrete',
        tables: repeat(['table.rect', 'table.round.large', 'table.square', 'table.round.small'], 25),
        pitch: { x: 3.4, z: 3.75 },
        extras: cornerDecor(18, 24),
      }),
  },
];

/**
 * Local mock backend. All data lives in AsyncStorage on this device. Access is
 * filtered by owner here to mimic server rules, but a client can never be the
 * authority: the real API must enforce ownership itself.
 */
export class MockAdminStore implements MockDataAdmin {
  private restaurants: Restaurant[] | null = null;

  private async all(): Promise<Restaurant[]> {
    if (this.restaurants) {
      return this.restaurants;
    }
    const raw = await AsyncStorage.getItem(KEY_RESTAURANTS);
    if (raw) {
      this.restaurants = JSON.parse(raw) as Restaurant[];
      return this.restaurants;
    }
    await this.seed();
    return this.restaurants!;
  }

  private async persist() {
    await AsyncStorage.setItem(KEY_RESTAURANTS, JSON.stringify(this.restaurants ?? []));
  }

  private async seed() {
    const createdAt = new Date().toISOString();
    this.restaurants = SAMPLES.map(s => ({ ...s.restaurant, createdAt }));
    await this.persist();
    await Promise.all(
      SAMPLES.map(s =>
        AsyncStorage.setItem(layoutKey(s.restaurant.id), serializeLayout(s.layout(s.restaurant.id))),
      ),
    );
  }

  private assertAdmin(actor: SessionUser) {
    if (actor.role !== 'admin' && actor.role !== 'superAdmin') {
      throw new ForbiddenError('Restaurant tools need an owner account');
    }
  }

  private async owned(actor: SessionUser, id: string) {
    this.assertAdmin(actor);
    const restaurant = (await this.all()).find(r => r.id === id);
    if (!restaurant) {
      throw new NotFoundError();
    }
    if (!canEditRestaurant(actor, restaurant)) {
      throw new ForbiddenError();
    }
    return restaurant;
  }

  // RestaurantRepository
  async listRestaurants(actor: SessionUser) {
    this.assertAdmin(actor);
    const all = await this.all();
    return actor.role === 'superAdmin' ? [...all] : all.filter(r => r.ownerId === actor.id);
  }

  async getRestaurant(actor: SessionUser, id: string) {
    return this.owned(actor, id);
  }

  async createRestaurant(actor: SessionUser, input: NewRestaurantInput) {
    this.assertAdmin(actor);
    const name = input.name.trim();
    if (!name) {
      throw new Error('Name is required');
    }
    const restaurant: Restaurant = {
      id: createId('rest'),
      ownerId: actor.id,
      name,
      cuisine: input.cuisine,
      hours: input.hours,
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    const layout =
      input.template === 'starter'
        ? starterLayout(restaurant.id, input.room)
        : createLayout(restaurant.id, input.room);
    const all = await this.all();
    this.restaurants = [...all, restaurant];
    await this.persist();
    await AsyncStorage.setItem(layoutKey(restaurant.id), serializeLayout(layout));
    return restaurant;
  }

  // LayoutRepository
  async loadLayout(actor: SessionUser, restaurantId: string) {
    await this.owned(actor, restaurantId);
    const raw = await AsyncStorage.getItem(layoutKey(restaurantId));
    if (!raw) {
      return null;
    }
    const parsed = parseLayout(raw);
    if (!parsed.ok) {
      throw new Error(`Saved layout could not be read: ${parsed.error}`);
    }
    return parsed.doc;
  }

  async saveLayout(actor: SessionUser, doc: LayoutDocument) {
    await this.owned(actor, doc.restaurantId);
    await AsyncStorage.setItem(layoutKey(doc.restaurantId), serializeLayout(doc));
  }

  // ReservationRepository
  async listReservations(actor: SessionUser, restaurantId: string, fromDate: string, toDate: string) {
    const restaurant = await this.owned(actor, restaurantId);
    if (!restaurant.isSample) {
      return [];
    }
    const layout = await this.loadLayout(actor, restaurantId);
    if (!layout) {
      return [];
    }
    const today = todayISO();
    const now = nowHHMM();
    const out: Reservation[] = [];
    for (const date of datesBetween(fromDate, toDate)) {
      out.push(...sampleReservationsForDay(restaurant, layout, date, today, now));
    }
    return out;
  }

  // MockDataAdmin
  async reset() {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(
      keys.filter(k => k.startsWith('rm.mock.v1.') || k.startsWith('rm.layout.v1.')),
    );
    this.restaurants = null;
    await this.seed();
  }
}
