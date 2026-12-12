import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { layoutStats } from '@features/layout-engine';
import { SessionUser } from '@features/access';
import { MockAdminStore } from '../mock/MockAdminStore';
import { addDays, todayISO } from '../dates';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const AsyncStorage = require('@react-native-async-storage/async-storage');

const owner: SessionUser = { id: 'acct-admin', email: 'admin@test.com', displayName: 'Owner', role: 'admin' };
const newOwner: SessionUser = { id: 'acct-new-admin', email: 'new-admin@test.com', displayName: 'New', role: 'admin' };
const superAdmin: SessionUser = { id: 'acct-superadmin', email: 'superadmin@test.com', displayName: 'Super', role: 'superAdmin' };
const guest: SessionUser = { id: 'acct-guest', email: 'guest@test.com', displayName: 'Guest', role: 'user' };

describe('mock restaurant data', () => {
  let store: MockAdminStore;
  beforeEach(async () => {
    await AsyncStorage.clear();
    store = new MockAdminStore();
  });

  it('seeds three sample restaurants with 20, 12 and 25 tables', async () => {
    const list = await store.listRestaurants(owner);
    expect(list.map(r => r.name)).toEqual(['Aurora Dining', 'Verde Cafe', 'Skyline Terrace']);
    const tables = await Promise.all(
      list.map(async r => layoutStats((await store.loadLayout(owner, r.id))!).tables),
    );
    expect(tables).toEqual([20, 12, 25]);
  });

  it('isolates accounts: a new owner sees nothing of another owner', async () => {
    expect(await store.listRestaurants(newOwner)).toEqual([]);
    await expect(store.loadLayout(newOwner, 'rest-aurora')).rejects.toThrow('access');
    const created = await store.createRestaurant(newOwner, {
      name: 'Harbour Kitchen',
      cuisine: 'Other',
      hours: { open: '12:00', close: '23:00' },
      room: { width: 15, length: 20 },
      template: 'empty',
    });
    expect((await store.listRestaurants(newOwner)).map(r => r.id)).toEqual([created.id]);
    expect((await store.listRestaurants(owner)).map(r => r.id)).not.toContain(created.id);
    const layout = await store.loadLayout(newOwner, created.id);
    expect(layout!.floors[0].room.width).toBe(15);
    expect(layout!.floors[0].room.length).toBe(20);
  });

  it('refuses guests and lets super admins see everything', async () => {
    await expect(store.listRestaurants(guest)).rejects.toThrow();
    expect((await store.listRestaurants(superAdmin)).length).toBe(3);
  });

  it('rejects saving a layout into a restaurant the user does not own', async () => {
    const layout = (await store.loadLayout(owner, 'rest-verde'))!;
    await expect(store.saveLayout(newOwner, layout)).rejects.toThrow('access');
  });

  it('persists layouts and resets back to the samples', async () => {
    const created = await store.createRestaurant(owner, {
      name: 'Extra',
      cuisine: 'Other',
      hours: { open: '12:00', close: '23:00' },
      room: { width: 10, length: 10 },
      template: 'starter',
    });
    const fresh = new MockAdminStore(); // simulates an app restart
    expect((await fresh.listRestaurants(owner)).length).toBe(4);
    expect(layoutStats((await fresh.loadLayout(owner, created.id))!).tables).toBeGreaterThan(0);
    await fresh.reset();
    expect((await fresh.listRestaurants(owner)).length).toBe(3);
  });

  it('generates bookings relative to today, the same every time, and none for new restaurants', async () => {
    const today = todayISO();
    const a = await store.listReservations(owner, 'rest-aurora', today, addDays(today, 1));
    const b = await store.listReservations(owner, 'rest-aurora', today, addDays(today, 1));
    expect(a.length).toBeGreaterThan(0);
    expect(a).toEqual(b);
    expect(new Set(a.map(r => r.date))).toEqual(new Set([today, addDays(today, 1)]));
    expect(a.every(r => r.guestLabel.startsWith('Sample guest'))).toBe(true);
    const created = await store.createRestaurant(owner, {
      name: 'No bookings',
      cuisine: 'Other',
      hours: { open: '12:00', close: '23:00' },
      room: { width: 10, length: 10 },
      template: 'empty',
    });
    expect(await store.listReservations(owner, created.id, today, today)).toEqual([]);
  });
});
