import { Mutex } from 'async-mutex';
import {
  allTables,
  createId,
  createLayout,
  findTable,
  LayoutDocument,
  objectsOutside,
  parseLayout,
  serializeLayout,
  starterLayout,
  validateRoomSize,
  validateTableConfig,
} from '@features/layout-engine';
import {
  BookingData,
  BookingEngine,
  BookingError,
  BookingStorage,
  Clock,
  DEFAULT_RULES,
  deviceTimeZone,
  emptyBookingData,
  GuestRef,
  Reservation,
  slotsForDay,
  findOptions,
  bookableUnits,
  busyByTable,
  upcomingReservations,
  zonedNow,
  localStamp,
  toMinutes,
  intervalsOverlap,
  RestaurantSource,
  SlotRequest,
} from '@features/booking';
import { SessionUser, canEditRestaurant } from '@features/access';
import {
  canPublish,
  migrateRestaurant,
  NewRestaurantInput,
  profileOf,
  readiness,
  Restaurant,
  RestaurantPatch,
  RESTAURANT_SCHEMA_VERSION,
  toPublic,
  validateRestaurant,
} from '../model';
import {
  ChangeEvent,
  ChangeFeed,
  ForbiddenError,
  GuestRepository,
  GuestSearch,
  GuestTableState,
  LayoutConflictError,
  LayoutRepository,
  MockDataAdmin,
  NotFoundError,
  ReservationRepository,
  RestaurantRepository,
  SearchResult,
  StaffBookingInput,
  ValidationError,
} from '../types';
import { SAMPLES } from './samples';

/** The subset of AsyncStorage this backend uses; tests inject failures through it. */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys(): Promise<readonly string[]>;
  multiRemove(keys: string[]): Promise<void>;
}

const KEY_RESTAURANTS_V1 = 'rm.mock.v1.restaurants';
const KEY_RESTAURANTS = 'rm.mock.v2.restaurants';
const layoutKey = (id: string) => `rm.layout.v1.${id}`;
const bookingsKey = (id: string) => `rm.bookings.v1.${id}`;
const PREFIXES = ['rm.mock.', 'rm.layout.', 'rm.bookings.', 'rm.layout-draft.'];

const isOwnerRole = (a: SessionUser) => a.role === 'admin' || a.role === 'superAdmin';

/**
 * Persistent local booking simulation. Restaurants, layouts and bookings live
 * in AsyncStorage on this device and follow the same repository contracts a
 * backend will implement. Access rules are checked here to mimic the server,
 * but a client can never be the authority, and local locks do not make
 * concurrent use from several devices safe.
 */
export class LocalBackend implements MockDataAdmin, ChangeFeed {
  private restaurantsCache: Restaurant[] | null = null;
  private listLock = new Mutex();
  private listeners = new Set<(e: ChangeEvent) => void>();
  readonly engine: BookingEngine;

  constructor(private kv: KeyValueStore, readonly clock: Clock) {
    const storage: BookingStorage = {
      read: async id => {
        const raw = await this.kv.getItem(bookingsKey(id));
        if (!raw) {
          return emptyBookingData();
        }
        const parsed = JSON.parse(raw) as BookingData;
        if (parsed?.version !== 1 || !Array.isArray(parsed.reservations)) {
          throw new Error('Saved bookings could not be read');
        }
        return { ...emptyBookingData(), ...parsed };
      },
      write: (id, data) => this.kv.setItem(bookingsKey(id), JSON.stringify(data)),
    };
    const source: RestaurantSource = {
      context: async id => {
        const r = await this.find(id);
        const layout = (await this.readLayout(id)) ?? createLayout(id);
        return { profile: profileOf(r), layout, isSample: r.isSample };
      },
    };
    this.engine = new BookingEngine(storage, source, clock, id =>
      this.emit({ kind: 'bookings', restaurantId: id }),
    );
  }

  // ----- change feed ---------------------------------------------------------

  subscribe(listener: (e: ChangeEvent) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(e: ChangeEvent) {
    this.listeners.forEach(l => {
      try {
        l(e);
      } catch {
        // A broken listener must not break the write that triggered it.
      }
    });
  }

  // ----- storage -------------------------------------------------------------

  private async all(): Promise<Restaurant[]> {
    if (this.restaurantsCache) {
      return this.restaurantsCache;
    }
    return this.listLock.runExclusive(async () => {
      if (this.restaurantsCache) {
        return this.restaurantsCache;
      }
      const raw = await this.kv.getItem(KEY_RESTAURANTS);
      if (raw) {
        this.restaurantsCache = (JSON.parse(raw) as any[]).map(migrateRestaurant);
        return this.restaurantsCache;
      }
      const v1 = await this.kv.getItem(KEY_RESTAURANTS_V1);
      if (v1) {
        // One-time upgrade of data saved by the first builder release.
        this.restaurantsCache = (JSON.parse(v1) as any[]).map(migrateRestaurant);
        await this.persistList();
        return this.restaurantsCache;
      }
      await this.seed();
      return this.restaurantsCache!;
    });
  }

  private async persistList() {
    await this.kv.setItem(KEY_RESTAURANTS, JSON.stringify(this.restaurantsCache ?? []));
  }

  private async seed() {
    const now = this.clock.now().toISOString();
    const timeZone = deviceTimeZone();
    this.restaurantsCache = SAMPLES.map(s => ({ ...s.restaurant, timeZone, createdAt: now, updatedAt: now }));
    await this.persistList();
    await Promise.all(
      SAMPLES.map(s => this.kv.setItem(layoutKey(s.restaurant.id), serializeLayout(s.layout(s.restaurant.id)))),
    );
  }

  private async find(id: string) {
    const r = (await this.all()).find(x => x.id === id);
    if (!r) {
      throw new NotFoundError();
    }
    return r;
  }

  private async readLayout(id: string): Promise<LayoutDocument | null> {
    const raw = await this.kv.getItem(layoutKey(id));
    if (!raw) {
      return null;
    }
    const parsed = parseLayout(raw);
    if (!parsed.ok) {
      throw new Error(`Saved layout could not be read: ${parsed.error}`);
    }
    return parsed.doc;
  }

  /** Replaces one restaurant record, persisting before the cache changes. */
  private async replace(next: Restaurant) {
    await this.listLock.runExclusive(async () => {
      const list = this.restaurantsCache ?? [];
      const updated = list.map(r => (r.id === next.id ? next : r));
      await this.kv.setItem(KEY_RESTAURANTS, JSON.stringify(updated));
      this.restaurantsCache = updated;
    });
    this.emit({ kind: 'restaurant', restaurantId: next.id });
    return next;
  }

  // ----- access ----------------------------------------------------------------

  private assertOwner(actor: SessionUser) {
    if (!isOwnerRole(actor)) {
      throw new ForbiddenError('Restaurant tools need an owner account');
    }
  }

  private async owned(actor: SessionUser, id: string) {
    this.assertOwner(actor);
    const r = await this.find(id);
    if (!canEditRestaurant(actor, r)) {
      throw new ForbiddenError();
    }
    return r;
  }

  private asGuest(actor: SessionUser): GuestRef {
    if (actor.role !== 'user') {
      throw new ForbiddenError('Sign in with a guest account to book');
    }
    return { id: actor.id, label: actor.displayName || 'Guest' };
  }

  private async published(id: string) {
    const r = await this.find(id);
    if (r.status !== 'published') {
      throw new NotFoundError('This restaurant is not available');
    }
    return r;
  }

  // ----- RestaurantRepository --------------------------------------------------

  readonly restaurants: RestaurantRepository = {
    list: async actor => {
      this.assertOwner(actor);
      const all = await this.all();
      return actor.role === 'superAdmin' ? [...all] : all.filter(r => r.ownerId === actor.id);
    },
    get: (actor, id) => this.owned(actor, id),
    create: async (actor, input) => this.createRestaurant(actor, input),
    update: async (actor, id, patch) => {
      const r = await this.owned(actor, id);
      const next: Restaurant = {
        ...r,
        ...clean(patch),
        updatedAt: this.clock.now().toISOString(),
      };
      const errors = validateRestaurant(next);
      if (errors.length) {
        throw new ValidationError(errors[0], errors);
      }
      if (next.status === 'published') {
        const items = readiness(next, await this.readLayout(id));
        if (!canPublish(items)) {
          throw new ValidationError(
            'A published restaurant needs this. Unpublish first or keep it bookable.',
            items.filter(i => i.required && !i.done).map(i => i.label),
          );
        }
      }
      return this.replace(next);
    },
    setStatus: async (actor, id, status) => {
      const r = await this.owned(actor, id);
      if (status === r.status) {
        return r;
      }
      if (status === 'published') {
        const items = readiness(r, await this.readLayout(id));
        if (!canPublish(items)) {
          const missing = items.filter(i => i.required && !i.done).map(i => i.label);
          throw new ValidationError(`Not ready to publish: ${missing.join(', ')}`, missing);
        }
      }
      return this.replace({ ...r, status, updatedAt: this.clock.now().toISOString() });
    },
    remove: async (actor, id) => {
      const r = await this.owned(actor, id);
      const data = await this.engine.data(id);
      const upcoming = upcomingReservations(data, zonedNow(this.clock.now(), r.timeZone));
      if (upcoming.length) {
        throw new ValidationError(
          `${upcoming.length} upcoming ${upcoming.length === 1 ? 'booking' : 'bookings'}. Archive the restaurant instead, or cancel them first.`,
        );
      }
      await this.listLock.runExclusive(async () => {
        const updated = (this.restaurantsCache ?? []).filter(x => x.id !== id);
        await this.kv.setItem(KEY_RESTAURANTS, JSON.stringify(updated));
        this.restaurantsCache = updated;
      });
      await this.kv.multiRemove([layoutKey(id), bookingsKey(id), `rm.layout-draft.v1.${id}`]);
      this.emit({ kind: 'restaurant', restaurantId: id });
    },
    readiness: async (actor, id) => readiness(await this.owned(actor, id), await this.readLayout(id)),
  };

  private async createRestaurant(actor: SessionUser, input: NewRestaurantInput) {
    this.assertOwner(actor);
    const roomError = validateRoomSize(input.room.width, input.room.length);
    if (roomError) {
      throw new ValidationError(roomError);
    }
    const now = this.clock.now().toISOString();
    const restaurant: Restaurant = {
      schemaVersion: RESTAURANT_SCHEMA_VERSION,
      id: createId('rest'),
      ownerId: actor.id,
      name: input.name.trim(),
      description: '',
      cuisine: input.cuisine,
      address: '',
      phone: '',
      email: '',
      status: 'draft',
      timeZone: deviceTimeZone(),
      weeklyHours: input.weeklyHours,
      specialDays: [],
      booking: { ...DEFAULT_RULES },
      createdAt: now,
      updatedAt: now,
      isSample: false,
    };
    const errors = validateRestaurant(restaurant);
    if (errors.length) {
      throw new ValidationError(errors[0], errors);
    }
    const layout =
      input.template === 'starter'
        ? starterLayout(restaurant.id, input.room)
        : createLayout(restaurant.id, input.room);
    await this.all();
    // Layout first: a restaurant record never points at a missing floor plan.
    await this.kv.setItem(layoutKey(restaurant.id), serializeLayout(layout));
    await this.listLock.runExclusive(async () => {
      const updated = [...(this.restaurantsCache ?? []), restaurant];
      await this.kv.setItem(KEY_RESTAURANTS, JSON.stringify(updated));
      this.restaurantsCache = updated;
    });
    this.emit({ kind: 'restaurant', restaurantId: restaurant.id });
    return restaurant;
  }

  // ----- LayoutRepository --------------------------------------------------------

  readonly layouts: LayoutRepository = {
    load: async (actor, id) => {
      await this.owned(actor, id);
      return this.readLayout(id);
    },
    save: async (actor, doc) => {
      const r = await this.owned(actor, doc.restaurantId);
      validateLayoutForSave(doc);
      // Never strand a real upcoming booking: its tables must still exist and seat the party.
      const data = await this.engine.data(r.id);
      const upcoming = upcomingReservations(data, zonedNow(this.clock.now(), r.timeZone));
      const stranded = upcoming.filter(res => {
        const tables = res.tableIds.map(t => findTable(doc, t));
        return tables.some(t => !t) || tables.reduce((n, t) => n + (t?.table.chairCount ?? 0), 0) < res.partySize;
      });
      if (stranded.length) {
        throw new LayoutConflictError(
          `${stranded.length} upcoming ${stranded.length === 1 ? 'booking needs' : 'bookings need'} a table you removed or made smaller. Move ${stranded.length === 1 ? 'it' : 'them'} first.`,
          stranded,
        );
      }
      await this.kv.setItem(layoutKey(doc.restaurantId), serializeLayout(doc));
      this.emit({ kind: 'layout', restaurantId: doc.restaurantId });
    },
  };

  // ----- ReservationRepository -----------------------------------------------------

  readonly reservations: ReservationRepository = {
    list: async (actor, id, from, to) => {
      await this.owned(actor, id);
      return this.engine.list(id, from, to);
    },
    findTables: async (actor, id, q) => {
      await this.owned(actor, id);
      return this.engine.findTables(id, q, true);
    },
    create: async (actor, id, input: StaffBookingInput) => {
      await this.owned(actor, id);
      return this.engine.create(id, input, actor.id);
    },
    reschedule: async (actor, id, resId, q) => {
      await this.owned(actor, id);
      return this.engine.reschedule(id, resId, q, actor.id, true);
    },
    assignTables: async (actor, id, resId, tableIds) => {
      await this.owned(actor, id);
      return this.engine.assignTables(id, resId, tableIds, actor.id);
    },
    setStatus: async (actor, id, resId, status) => {
      await this.owned(actor, id);
      return this.engine.setStatus(id, resId, status, actor.id);
    },
    live: async (actor, id) => {
      await this.owned(actor, id);
      return this.engine.live(id);
    },
    setTableOps: async (actor, id, tableId, patch) => {
      await this.owned(actor, id);
      await this.engine.setTableOps(id, tableId, patch);
    },
    upcomingFor: async (actor, id, tableIds) => {
      await this.owned(actor, id);
      return this.engine.upcomingFor(id, tableIds);
    },
    localNow: async (actor, id) => {
      const r = await this.owned(actor, id);
      return zonedNow(this.clock.now(), r.timeZone);
    },
  };

  // ----- GuestRepository ------------------------------------------------------------

  readonly guests: GuestRepository = {
    listPublished: async () => (await this.all()).filter(r => r.status === 'published').map(toPublic),
    getPublished: async id => {
      const r = await this.published(id);
      return { restaurant: toPublic(r), layout: (await this.readLayout(id)) ?? createLayout(id) };
    },
    search: async (q: GuestSearch) => {
      const text = q.text?.trim().toLowerCase() ?? '';
      const list = (await this.all()).filter(
        r =>
          r.status === 'published' &&
          (!text || `${r.name} ${r.cuisine} ${r.address}`.toLowerCase().includes(text)),
      );
      const at = this.clock.now();
      const out: SearchResult[] = [];
      for (const r of list) {
        const profile = profileOf(r);
        const layout = (await this.readLayout(r.id)) ?? createLayout(r.id);
        const data = await this.engine.data(r.id);
        let options: SearchResult['options'] = [];
        let reason: string | undefined;
        try {
          options = findOptions(profile, layout, data, q, at);
          if (!options.length) {
            reason = 'Fully booked at this time';
          }
        } catch (e) {
          reason = e instanceof BookingError ? e.message : 'Not available';
        }
        let alternatives: string[] = [];
        if (!options.length) {
          const target = toMinutes(q.start);
          alternatives = slotsForDay(profile, layout, data, q.date, q.partySize, at)
            .filter(s => s.options > 0)
            .sort((a, b) => Math.abs(toMinutes(a.time) - target) - Math.abs(toMinutes(b.time) - target))
            .slice(0, 4)
            .map(s => s.time)
            .sort();
        }
        out.push({ restaurant: toPublic(r), options: options.slice(0, 3), reason, alternatives });
      }
      // Restaurants with a table at the requested time first.
      return out.sort((a, b) => Number(!a.options.length) - Number(!b.options.length));
    },
    slots: async (id, date, party) => {
      await this.published(id);
      return this.engine.slots(id, date, party);
    },
    tables: async (id, q: SlotRequest) => {
      const r = await this.published(id);
      const layout = (await this.readLayout(id)) ?? createLayout(id);
      const data = await this.engine.data(id);
      const at = this.clock.now();
      const profile = profileOf(r);
      let options: SearchResult['options'] = [];
      try {
        options = findOptions(profile, layout, data, q, at);
      } catch {
        options = [];
      }
      // Guest-safe states: whether each table is free for this sitting, nothing about who booked it.
      const busy = busyByTable(profile, data, at);
      const start = localStamp(q.date, toMinutes(q.start));
      const interval = { start, end: start + r.booking.durationMin + r.booking.bufferMin };
      const bookable = new Set(bookableUnits(layout).flatMap(u => (u.kind === 'table' ? u.tableIds : [])));
      const states: Record<string, GuestTableState> = {};
      for (const { object } of allTables(layout)) {
        const taken = (busy.get(object.id) ?? []).some(b => intervalsOverlap(b.interval, interval));
        states[object.id] = !bookable.has(object.id) ? 'unavailable' : taken ? 'reserved' : 'available';
      }
      return { options, states };
    },
    createHold: async (actor, id, q) => {
      const guest = this.asGuest(actor);
      await this.published(id);
      return this.engine.createHold(id, q, guest);
    },
    confirmHold: async (actor, id, holdId, note) => {
      const guest = this.asGuest(actor);
      await this.published(id);
      return this.engine.confirmHold(id, holdId, guest, note);
    },
    releaseHold: async (actor, id, holdId) => {
      const guest = this.asGuest(actor);
      await this.engine.releaseHold(id, holdId, guest);
    },
    listMine: async actor => {
      const guest = this.asGuest(actor);
      const out: { reservation: Reservation; restaurant: ReturnType<typeof toPublic> }[] = [];
      for (const r of await this.all()) {
        const data = await this.engine.data(r.id);
        for (const res of data.reservations) {
          if (res.guestId === guest.id) {
            out.push({ reservation: res, restaurant: toPublic(r) });
          }
        }
      }
      return out.sort(
        (a, b) =>
          a.reservation.date.localeCompare(b.reservation.date) ||
          a.reservation.start.localeCompare(b.reservation.start),
      );
    },
    cancelMine: async (actor, id, resId) => {
      const guest = this.asGuest(actor);
      const data = await this.engine.data(id);
      const res = data.reservations.find(x => x.id === resId);
      if (!res || res.guestId !== guest.id) {
        throw new NotFoundError('Reservation not found');
      }
      const r = await this.find(id);
      const now = zonedNow(this.clock.now(), r.timeZone);
      if (localStamp(res.date, toMinutes(res.start)) <= localStamp(now.date, now.minutes)) {
        throw new BookingError('inPast', 'This booking has started. Contact the restaurant to change it.');
      }
      return this.engine.setStatus(id, resId, 'cancelled', guest.id, 'Cancelled by guest');
    },
  };

  // ----- MockDataAdmin -------------------------------------------------------------

  async reset() {
    const keys = await this.kv.getAllKeys();
    await this.kv.multiRemove(keys.filter(k => PREFIXES.some(p => k.startsWith(p))));
    this.restaurantsCache = null;
    await this.all();
    this.emit({ kind: 'restaurant', restaurantId: '*' });
  }
}

/** Shared layout validation for saves: room sizes, objects inside, table settings. */
export const validateLayoutForSave = (doc: LayoutDocument) => {
  const errors: string[] = [];
  for (const floor of doc.floors) {
    const e = validateRoomSize(floor.room.width, floor.room.length);
    if (e) {
      errors.push(`${floor.name}: ${e}`);
    }
    const outside = objectsOutside(floor, floor.room);
    if (outside.length) {
      errors.push(`${floor.name}: ${outside.length} item(s) outside the walls`);
    }
  }
  const numbers = new Set<number>();
  for (const { table } of allTables(doc)) {
    errors.push(...validateTableConfig(table).map(m => `Table ${table.number}: ${m}`));
    if (numbers.has(table.number)) {
      errors.push(`Table number ${table.number} is used twice`);
    }
    numbers.add(table.number);
  }
  if (errors.length) {
    throw new ValidationError(errors[0], errors);
  }
};

const clean = (patch: RestaurantPatch): RestaurantPatch => {
  const out: RestaurantPatch = { ...patch };
  for (const k of ['name', 'description', 'cuisine', 'address', 'phone', 'email'] as const) {
    if (typeof out[k] === 'string') {
      out[k] = (out[k] as string).trim();
    }
  }
  return out;
};

