import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  addObject,
  allTables,
  deleteObject,
  getFloor,
  layoutStats,
  makeObject,
  moveObject,
  serializeLayout,
} from '@features/layout-engine';
import { FixedClock, sameEveryDay } from '@features/booking';
import { SessionUser } from '@features/access';
import { KeyValueStore, LocalBackend } from '../mock/LocalBackend';
import { NewRestaurantInput } from '../model';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const AsyncStorage = require('@react-native-async-storage/async-storage') as KeyValueStore & {
  clear(): Promise<void>;
};

const owner: SessionUser = { id: 'acct-admin', email: 'admin@test.com', displayName: 'Owner', role: 'admin' };
const newOwner: SessionUser = { id: 'acct-new-admin', email: 'new-admin@test.com', displayName: 'New', role: 'admin' };
const superAdmin: SessionUser = { id: 'acct-superadmin', email: 'superadmin@test.com', displayName: 'Super', role: 'superAdmin' };
const guest: SessionUser = { id: 'acct-guest', email: 'guest@test.com', displayName: 'Guest', role: 'user' };
const guest2: SessionUser = { id: 'acct-guest-2', email: 'guest2@test.com', displayName: 'Second guest', role: 'user' };

// Monday 2026-12-14, 09:00 UTC.
const clock = () => new FixedClock(new Date('2026-12-14T09:00:00.000Z'));
const DAY = '2026-12-14';

const input = (over: Partial<NewRestaurantInput> = {}): NewRestaurantInput => ({
  name: 'Harbour Kitchen',
  cuisine: 'Other',
  weeklyHours: sameEveryDay('12:00', '23:00'),
  room: { width: 15, length: 20 },
  template: 'starter',
  ...over,
});

/** Creates, fills in and publishes a restaurant on UTC; returns it and its layout. */
const publishedRestaurant = async (b: LocalBackend, actor = newOwner) => {
  const r = await b.restaurants.create(actor, input());
  await b.restaurants.update(actor, r.id, { address: '1 Quay Street', timeZone: 'UTC' });
  await b.restaurants.setStatus(actor, r.id, 'published');
  const layout = (await b.layouts.load(actor, r.id))!;
  return { r, layout };
};

describe('local backend', () => {
  let b: LocalBackend;
  let fixed: FixedClock;
  beforeEach(async () => {
    await AsyncStorage.clear();
    fixed = clock();
    b = new LocalBackend(AsyncStorage, fixed);
  });

  describe('loading', () => {
    it('seeds three published sample restaurants with 20, 12 and 25 tables', async () => {
      const list = await b.restaurants.list(owner);
      expect(list.map(r => [r.name, r.status, r.isSample])).toEqual([
        ['Aurora Dining', 'published', true],
        ['Verde Cafe', 'published', true],
        ['Skyline Terrace', 'published', true],
      ]);
      const tables = await Promise.all(list.map(async r => layoutStats((await b.layouts.load(owner, r.id))!).tables));
      expect(tables).toEqual([20, 12, 25]);
    });

    it('fails loudly when storage fails: never an empty list', async () => {
      const failing = { ...AsyncStorage, getItem: () => Promise.reject(new Error('disk unavailable')) };
      const broken = new LocalBackend(failing as KeyValueStore, clock());
      await expect(broken.restaurants.list(owner)).rejects.toThrow('disk unavailable');
      await expect(broken.guests.listPublished()).rejects.toThrow('disk unavailable');
    });

    it('fails loudly when reservations cannot be read', async () => {
      await b.restaurants.list(owner);
      await AsyncStorage.setItem('rm.bookings.v1.rest-verde', '{"version":7}');
      await expect(b.reservations.list(owner, 'rest-verde', DAY, DAY)).rejects.toThrow('could not be read');
    });

    it('migrates first-release (v1) restaurants', async () => {
      await AsyncStorage.setItem(
        'rm.mock.v1.restaurants',
        JSON.stringify([
          {
            id: 'rest-old',
            ownerId: 'acct-new-admin',
            name: 'Old',
            cuisine: 'Grill',
            hours: { open: '17:00', close: '23:00' },
            createdAt: '2026-12-01T00:00:00.000Z',
            isSample: false,
          },
        ]),
      );
      const fresh = new LocalBackend(AsyncStorage, clock());
      const [r] = await fresh.restaurants.list(newOwner);
      expect(r).toMatchObject({ schemaVersion: 2, status: 'draft', booking: { durationMin: 90 } });
      expect(r.weeklyHours).toEqual(sameEveryDay('17:00', '23:00'));
    });
  });

  describe('access', () => {
    it('isolates accounts: a new owner sees nothing of another owner', async () => {
      expect(await b.restaurants.list(newOwner)).toEqual([]);
      await expect(b.layouts.load(newOwner, 'rest-aurora')).rejects.toThrow('access');
      await expect(b.reservations.list(newOwner, 'rest-aurora', DAY, DAY)).rejects.toThrow('access');
      const created = await b.restaurants.create(newOwner, input({ template: 'empty' }));
      expect((await b.restaurants.list(newOwner)).map(r => r.id)).toEqual([created.id]);
      expect((await b.restaurants.list(owner)).map(r => r.id)).not.toContain(created.id);
    });

    it('refuses guests on owner tools and owners on guest booking', async () => {
      await expect(b.restaurants.list(guest)).rejects.toThrow('owner account');
      await expect(b.reservations.list(guest, 'rest-aurora', DAY, DAY)).rejects.toThrow('owner account');
      await expect(
        b.guests.createHold(owner, 'rest-verde', { date: DAY, start: '12:00', partySize: 2, idempotencyKey: 'k' }),
      ).rejects.toThrow('guest account');
      expect((await b.restaurants.list(superAdmin)).length).toBe(3);
    });

    it('rejects saving a layout into a restaurant the user does not own', async () => {
      const layout = (await b.layouts.load(owner, 'rest-verde'))!;
      await expect(b.layouts.save(newOwner, layout)).rejects.toThrow('access');
    });

    it('lets a guest see and cancel only their own bookings, and table states hide guests', async () => {
      const { r } = await publishedRestaurant(b);
      const hold = await b.guests.createHold(guest, r.id, { date: DAY, start: '19:00', partySize: 2, idempotencyKey: 'k' });
      const res = await b.guests.confirmHold(guest, r.id, hold.id);
      expect((await b.guests.listMine(guest2)).length).toBe(0);
      await expect(b.guests.cancelMine(guest2, r.id, res.id)).rejects.toThrow('not found');
      const states = await b.guests.tables(r.id, { date: DAY, start: '19:00', partySize: 2 });
      expect(JSON.stringify(states)).not.toContain('Guest');
      expect(states.states[res.tableIds[0]]).toBe('reserved');
    });
  });

  describe('publication', () => {
    it('keeps drafts and archived restaurants out of guest discovery', async () => {
      const r = await b.restaurants.create(newOwner, input());
      const ids = async () => (await b.guests.listPublished()).map(x => x.id);
      expect(await ids()).not.toContain(r.id);
      await expect(b.guests.getPublished(r.id)).rejects.toThrow('not available');
      await expect(b.restaurants.setStatus(newOwner, r.id, 'published')).rejects.toThrow('address');
      await b.restaurants.update(newOwner, r.id, { address: '1 Quay Street' });
      await b.restaurants.setStatus(newOwner, r.id, 'published');
      expect(await ids()).toContain(r.id);
      await b.restaurants.setStatus(newOwner, r.id, 'archived');
      expect(await ids()).not.toContain(r.id);
      const found = await b.guests.search({ date: DAY, start: '19:00', partySize: 2 });
      expect(found.map(x => x.restaurant.id)).not.toContain(r.id);
    });

    it('needs bookable tables and opening hours to publish', async () => {
      const empty = await b.restaurants.create(newOwner, input({ template: 'empty' }));
      await b.restaurants.update(newOwner, empty.id, { address: 'x' });
      await expect(b.restaurants.setStatus(newOwner, empty.id, 'published')).rejects.toThrow('tables');
      const closed = await b.restaurants.create(newOwner, input({ weeklyHours: Array.from({ length: 7 }, () => []) }));
      await b.restaurants.update(newOwner, closed.id, { address: 'x' });
      await expect(b.restaurants.setStatus(newOwner, closed.id, 'published')).rejects.toThrow('hours');
    });

    it('refuses edits that would make a published restaurant unbookable', async () => {
      const { r } = await publishedRestaurant(b);
      await expect(
        b.restaurants.update(newOwner, r.id, { weeklyHours: Array.from({ length: 7 }, () => []) }),
      ).rejects.toThrow('Unpublish first');
    });

    it('deletes only without upcoming bookings; archiving keeps them', async () => {
      const { r } = await publishedRestaurant(b);
      const hold = await b.guests.createHold(guest, r.id, { date: DAY, start: '19:00', partySize: 2, idempotencyKey: 'k' });
      await b.guests.confirmHold(guest, r.id, hold.id);
      await expect(b.restaurants.remove(newOwner, r.id)).rejects.toThrow('Archive');
      await b.restaurants.setStatus(newOwner, r.id, 'archived');
      expect((await b.guests.listMine(guest))[0].reservation.status).toBe('confirmed');
      const draft = await b.restaurants.create(newOwner, input({ name: 'Gone' }));
      await b.restaurants.remove(newOwner, draft.id);
      expect((await b.restaurants.list(newOwner)).map(x => x.id)).not.toContain(draft.id);
    });
  });

  describe('layout saves', () => {
    it('validates rooms and tables at the repository, not only in forms', async () => {
      await expect(b.restaurants.create(newOwner, input({ room: { width: 4, length: 20 } }))).rejects.toThrow('Width');
      const { layout } = await publishedRestaurant(b);
      const floor = getFloor(layout);
      const tooSmall = { ...layout, floors: [{ ...floor, room: { ...floor.room, width: 2 } }] };
      await expect(b.layouts.save(newOwner, tooSmall)).rejects.toThrow('Width');
      const t = allTables(layout)[0];
      const badTable = {
        ...layout,
        floors: [
          {
            ...floor,
            objects: floor.objects.map(o => (o.id === t.object.id ? { ...o, table: { ...t.table, minParty: 9 } } : o)),
          },
        ],
      };
      await expect(b.layouts.save(newOwner, badTable)).rejects.toThrow('Minimum party');
    });

    it('refuses removing a table with an upcoming booking; the booking keeps its snapshot', async () => {
      const { r, layout } = await publishedRestaurant(b);
      const hold = await b.guests.createHold(guest, r.id, { date: DAY, start: '19:00', partySize: 2, idempotencyKey: 'k' });
      const res = await b.guests.confirmHold(guest, r.id, hold.id);
      const tableId = res.tableIds[0];
      await expect(b.layouts.save(newOwner, deleteObject(layout, tableId))).rejects.toThrow('removed or made smaller');
      // Moving it is fine.
      await b.layouts.save(newOwner, moveObject(layout, tableId, { x: 0.5, z: 0.5 }));
      // After the guest cancels, the table can go; the booking still shows the old table.
      await b.guests.cancelMine(guest, r.id, res.id);
      await b.layouts.save(newOwner, deleteObject(layout, tableId));
      const [kept] = await b.reservations.list(newOwner, r.id, DAY, DAY);
      expect(kept.tables[0]).toEqual(res.tables[0]);
    });

    it('keeps sample history stable when the sample layout changes', async () => {
      const before = await b.reservations.list(owner, 'rest-verde', DAY, DAY);
      expect(before.length).toBeGreaterThan(0);
      const layout = (await b.layouts.load(owner, 'rest-verde'))!;
      const gone = allTables(layout)
        .slice(0, 4)
        .reduce((d, t) => deleteObject(d, t.object.id), layout);
      await b.layouts.save(owner, gone);
      const after = await b.reservations.list(owner, 'rest-verde', DAY, DAY);
      expect(after.map(r => [r.id, r.tables, r.start])).toEqual(before.map(r => [r.id, r.tables, r.start]));
      expect(after.every(r => r.source === 'sample')).toBe(true);
    });

    it('keeps unknown assets through a save', async () => {
      const { layout } = await publishedRestaurant(b);
      const floor = getFloor(layout);
      const withUnknown = {
        ...layout,
        floors: [
          {
            ...floor,
            objects: [...floor.objects, { id: 'future', assetId: 'decor.aquarium.v3', position: { x: 0, z: 9 }, rotation: 0 }],
          },
        ],
      };
      await AsyncStorage.setItem(`rm.layout.v1.${layout.restaurantId}`, serializeLayout(withUnknown));
      const loaded = (await b.layouts.load(newOwner, layout.restaurantId))!;
      await b.layouts.save(newOwner, addObject(loaded, makeObject(loaded, 'decor.plant', { x: 6, z: 9 })));
      const again = (await b.layouts.load(newOwner, layout.restaurantId))!;
      expect(getFloor(again).objects.some(o => o.id === 'future')).toBe(true);
    });
  });

  describe('owner to guest loop', () => {
    it('guest books, owner sees it, seats and completes; a second guest is refused', async () => {
      const { r } = await publishedRestaurant(b);
      const found = await b.guests.search({ date: DAY, start: '19:00', partySize: 2 });
      const mine = found.find(x => x.restaurant.id === r.id)!;
      expect(mine.options.length).toBeGreaterThan(0);
      const tableId = mine.options[0].tableIds[0];
      const hold = await b.guests.createHold(guest, r.id, {
        date: DAY,
        start: '19:00',
        partySize: 2,
        tableIds: [tableId],
        idempotencyKey: 'g1',
      });
      const booking = await b.guests.confirmHold(guest, r.id, hold.id);
      const list = await b.reservations.list(newOwner, r.id, DAY, DAY);
      expect(list.map(x => [x.id, x.guestLabel, x.status, x.source])).toEqual([[booking.id, 'Guest', 'confirmed', 'guest']]);
      await expect(
        b.guests.createHold(guest2, r.id, { date: DAY, start: '19:30', partySize: 2, tableIds: [tableId], idempotencyKey: 'g2' }),
      ).rejects.toThrow('no longer available');
      fixed.set(new Date('2026-12-14T19:05:00.000Z'));
      await b.reservations.setStatus(newOwner, r.id, booking.id, 'seated');
      expect((await b.reservations.live(newOwner, r.id)).get(tableId)!.state).toBe('seated');
      const done = await b.reservations.setStatus(newOwner, r.id, booking.id, 'completed');
      expect(done.status).toBe('completed');
      expect((await b.guests.listMine(guest))[0].reservation.status).toBe('completed');
    });

    it('persists bookings across an app restart', async () => {
      const { r } = await publishedRestaurant(b);
      const hold = await b.guests.createHold(guest, r.id, { date: DAY, start: '20:00', partySize: 3, idempotencyKey: 'k' });
      const res = await b.guests.confirmHold(guest, r.id, hold.id);
      const restarted = new LocalBackend(AsyncStorage, clock());
      expect((await restarted.reservations.list(newOwner, r.id, DAY, DAY)).map(x => x.id)).toEqual([res.id]);
      expect((await restarted.guests.listMine(guest)).map(x => x.reservation.id)).toEqual([res.id]);
    });

    it('notifies listeners when bookings change', async () => {
      const { r } = await publishedRestaurant(b);
      const events: string[] = [];
      const off = b.subscribe(e => events.push(`${e.kind}:${e.restaurantId}`));
      const hold = await b.guests.createHold(guest, r.id, { date: DAY, start: '20:00', partySize: 2, idempotencyKey: 'k' });
      await b.guests.confirmHold(guest, r.id, hold.id);
      off();
      expect(events).toEqual([`bookings:${r.id}`, `bookings:${r.id}`]);
    });

    it('resets back to the samples', async () => {
      await publishedRestaurant(b);
      await b.reset();
      expect((await b.restaurants.list(owner)).length).toBe(3);
      expect(await b.restaurants.list(newOwner)).toEqual([]);
    });
  });
});
