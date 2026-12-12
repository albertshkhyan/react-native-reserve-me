import { Mutex } from 'async-mutex';
import { findTable, LayoutDocument } from '@features/layout-engine';
import {
  findOptions,
  liveTables,
  requireOption,
  slotsForDay,
  snapshotTables,
  SlotRequest,
  TableOption,
} from './availability';
import { displayStatus, transition } from './lifecycle';
import { generateSampleDay } from './samples';
import { Clock, datesInRange, LocalNow, localStamp, toMinutes, zonedNow } from './time';
import {
  BookingData,
  BookingError,
  BookingProfile,
  HOLD_MINUTES,
  Hold,
  Reservation,
  ReservationStatus,
  TableOps,
} from './types';

/** Where the engine keeps each restaurant's booking data. */
export interface BookingStorage {
  read(restaurantId: string): Promise<BookingData>;
  write(restaurantId: string, data: BookingData): Promise<void>;
}

/** What the engine needs from the restaurant side: profile, layout, sample flag. */
export interface RestaurantSource {
  context(restaurantId: string): Promise<{
    profile: BookingProfile;
    layout: LayoutDocument;
    isSample: boolean;
  }>;
}

export interface GuestRef {
  id: string;
  label: string;
}

let seq = 0;
const newId = (prefix: string, clock: Clock) =>
  `${prefix}_${clock.now().getTime().toString(36)}${(seq = (seq + 1) % 1e6).toString(36)}${Math.floor(
    Math.random() * 1296,
  ).toString(36)}`;

/**
 * The booking engine. Pure logic over a storage port. Every change for a
 * restaurant runs under that restaurant's lock and re-checks availability
 * inside it, so two requests in this app can never both take the same
 * table. This is local, single-process safety: a backend must enforce the
 * same rules in its own transactions across devices.
 */
export class BookingEngine {
  private locks = new Map<string, Mutex>();

  constructor(
    private storage: BookingStorage,
    private restaurants: RestaurantSource,
    readonly clock: Clock,
    private onChange?: (restaurantId: string) => void,
  ) {}

  private lock(restaurantId: string) {
    let m = this.locks.get(restaurantId);
    if (!m) {
      m = new Mutex();
      this.locks.set(restaurantId, m);
    }
    return m;
  }

  /** Runs `fn` on the restaurant's data under its lock; saves when `fn` says so. */
  private async mutate<T>(
    restaurantId: string,
    fn: (
      data: BookingData,
      ctx: Awaited<ReturnType<RestaurantSource['context']>>,
    ) => { data?: BookingData; result: T },
  ): Promise<T> {
    const out = await this.lock(restaurantId).runExclusive(async () => {
      const ctx = await this.restaurants.context(restaurantId);
      const data = pruneHolds(await this.storage.read(restaurantId), this.clock.now());
      const { data: next, result } = fn(data, ctx);
      if (next) {
        await this.storage.write(restaurantId, next);
      }
      return { result, changed: !!next };
    });
    if (out.changed) {
      this.onChange?.(restaurantId);
    }
    return out.result;
  }

  private nowISO() {
    return this.clock.now().toISOString();
  }

  localNow(profile: BookingProfile): LocalNow {
    return zonedNow(this.clock.now(), profile.timeZone);
  }

  // ----- reads -------------------------------------------------------------

  /**
   * Reservations in an inclusive date range. For sample restaurants, days
   * not generated yet are generated now and stored, so later layout edits
   * never rewrite them.
   */
  async list(restaurantId: string, from: string, to: string): Promise<Reservation[]> {
    const { profile, isSample } = await this.restaurants.context(restaurantId);
    let data: BookingData;
    if (isSample) {
      data = await this.mutate(restaurantId, (d, ctx) => {
        const missing = datesInRange(from, to).filter(x => !d.sampleDays.includes(x));
        if (!missing.length) {
          return { result: d };
        }
        const at = this.nowISO();
        const generated = missing.flatMap(date => generateSampleDay(ctx.profile, ctx.layout, date, at));
        const next = {
          ...d,
          reservations: [...d.reservations, ...generated],
          sampleDays: [...d.sampleDays, ...missing],
        };
        return { data: next, result: next };
      });
    } else {
      data = await this.storage.read(restaurantId);
    }
    const now = this.localNow(profile);
    return data.reservations
      .filter(r => r.date >= from && r.date <= to)
      .map(r => ({ ...r, status: displayStatus(r, now) }))
      .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  }

  async data(restaurantId: string) {
    return pruneHolds(await this.storage.read(restaurantId), this.clock.now());
  }

  async findTables(restaurantId: string, q: SlotRequest, staff = false): Promise<TableOption[]> {
    const { profile, layout } = await this.restaurants.context(restaurantId);
    return findOptions(profile, layout, await this.data(restaurantId), q, this.clock.now(), { staff });
  }

  async slots(restaurantId: string, date: string, partySize: number) {
    const { profile, layout } = await this.restaurants.context(restaurantId);
    return slotsForDay(profile, layout, await this.data(restaurantId), date, partySize, this.clock.now());
  }

  async live(restaurantId: string) {
    const { profile, layout } = await this.restaurants.context(restaurantId);
    return liveTables(profile, layout, await this.data(restaurantId), this.clock.now());
  }

  // ----- guest flow ----------------------------------------------------------

  /**
   * Holds tables for a few minutes while the guest confirms. Passing no
   * tables picks the best fit. Repeating a call with the same idempotency
   * key returns the same hold while it is valid.
   */
  async createHold(
    restaurantId: string,
    q: SlotRequest & { tableIds?: string[]; idempotencyKey: string },
    guest: GuestRef,
  ): Promise<Hold> {
    return this.mutate(restaurantId, (data, { profile, layout }) => {
      const at = this.clock.now();
      const existing = data.holds.find(
        h => h.idempotencyKey === q.idempotencyKey && h.guestId === guest.id,
      );
      if (existing && (existing.reservationId || new Date(existing.expiresAt) > at)) {
        return { result: existing };
      }
      const options = findOptions(profile, layout, data, q, at);
      if (!options.length) {
        throw new BookingError('noTable', 'No table fits this party at this time');
      }
      const option = q.tableIds?.length ? requireOption(options, q.tableIds) : options[0];
      const hold: Hold = {
        id: newId('hold', this.clock),
        restaurantId,
        tableIds: option.tableIds,
        date: q.date,
        start: q.start,
        durationMin: profile.rules.durationMin,
        bufferMin: profile.rules.bufferMin,
        partySize: q.partySize,
        guestId: guest.id,
        guestLabel: guest.label,
        expiresAt: new Date(at.getTime() + HOLD_MINUTES * 60000).toISOString(),
        idempotencyKey: q.idempotencyKey,
      };
      return { data: { ...data, holds: [...data.holds, hold] }, result: hold };
    });
  }

  /** Turns a valid hold into a confirmed reservation. Confirming twice returns the same booking. */
  async confirmHold(restaurantId: string, holdId: string, guest: GuestRef, note?: string) {
    return this.mutate(restaurantId, (data, { profile, layout }) => {
      const hold = data.holds.find(h => h.id === holdId);
      if (!hold || hold.guestId !== guest.id) {
        throw new BookingError('holdNotFound', 'This hold no longer exists');
      }
      if (hold.reservationId) {
        const done = data.reservations.find(r => r.id === hold.reservationId);
        if (done) {
          return { result: done };
        }
      }
      const at = this.clock.now();
      if (new Date(hold.expiresAt) <= at) {
        throw new BookingError('holdExpired', 'The hold expired. Pick the table again.');
      }
      // Re-check inside the lock: rules (e.g. notice) still apply at confirmation.
      const options = findOptions(
        profile,
        layout,
        data,
        { date: hold.date, start: hold.start, partySize: hold.partySize },
        at,
        { excludeHoldId: hold.id },
      );
      requireOption(options, hold.tableIds);
      const now = at.toISOString();
      const reservation: Reservation = {
        id: newId('res', this.clock),
        restaurantId,
        source: 'guest',
        tableIds: hold.tableIds,
        tables: snapshotTables(layout, hold.tableIds),
        date: hold.date,
        start: hold.start,
        durationMin: hold.durationMin,
        bufferMin: hold.bufferMin,
        partySize: hold.partySize,
        status: 'confirmed',
        guestId: guest.id,
        guestLabel: guest.label,
        ...(note?.trim() ? { note: note.trim().slice(0, 200) } : {}),
        createdAt: now,
        updatedAt: now,
        history: [{ status: 'confirmed', at: now, by: guest.id }],
      };
      return {
        data: {
          ...data,
          reservations: [...data.reservations, reservation],
          holds: data.holds.map(h => (h.id === hold.id ? { ...h, reservationId: reservation.id } : h)),
        },
        result: reservation,
      };
    });
  }

  async releaseHold(restaurantId: string, holdId: string, guest: GuestRef) {
    return this.mutate(restaurantId, data => {
      const hold = data.holds.find(h => h.id === holdId && h.guestId === guest.id && !h.reservationId);
      return hold
        ? { data: { ...data, holds: data.holds.filter(h => h.id !== holdId) }, result: true }
        : { result: false };
    });
  }

  // ----- staff flow ------------------------------------------------------------

  /**
   * A booking made by staff (phone booking or walk-in). Skips the online
   * notice and hours rules but never double-books a table.
   */
  async create(
    restaurantId: string,
    input: SlotRequest & {
      tableIds?: string[];
      guestLabel: string;
      source: 'walkIn' | 'owner';
      idempotencyKey: string;
      seatNow?: boolean;
    },
    by: string,
  ): Promise<Reservation> {
    return this.mutate(restaurantId, (data, { profile, layout }) => {
      const prior = data.idempotency[input.idempotencyKey];
      const found = prior && data.reservations.find(r => r.id === prior);
      if (found) {
        return { result: found };
      }
      const at = this.clock.now();
      const options = findOptions(profile, layout, data, input, at, { staff: true });
      if (!options.length) {
        throw new BookingError('noTable', 'No free table fits this party at this time');
      }
      const option = input.tableIds?.length ? requireOption(options, input.tableIds) : options[0];
      if (input.seatNow && option.tableIds.some(id => data.tableOps[id]?.needsCleaning)) {
        throw new BookingError('tableUnavailable', 'Mark the table ready before seating');
      }
      const now = at.toISOString();
      const label = input.guestLabel.trim() || (input.source === 'walkIn' ? 'Walk-in' : 'Phone booking');
      let r: Reservation = {
        id: newId('res', this.clock),
        restaurantId,
        source: input.source,
        tableIds: option.tableIds,
        tables: snapshotTables(layout, option.tableIds),
        date: input.date,
        start: input.start,
        durationMin: profile.rules.durationMin,
        bufferMin: profile.rules.bufferMin,
        partySize: input.partySize,
        status: 'confirmed',
        guestLabel: label.slice(0, 60),
        createdAt: now,
        updatedAt: now,
        history: [{ status: 'confirmed', at: now, by }],
      };
      if (input.seatNow) {
        r = transition(r, 'seated', by, now);
      }
      return {
        data: {
          ...data,
          reservations: [...data.reservations, r],
          idempotency: { ...data.idempotency, [input.idempotencyKey]: r.id },
        },
        result: r,
      };
    });
  }

  private change(
    restaurantId: string,
    reservationId: string,
    by: string,
    fn: (
      r: Reservation,
      data: BookingData,
      ctx: { profile: BookingProfile; layout: LayoutDocument },
    ) => { r: Reservation; data?: BookingData },
  ) {
    return this.mutate(restaurantId, (data, ctx) => {
      const r = data.reservations.find(x => x.id === reservationId);
      if (!r) {
        throw new BookingError('notFound', 'Reservation not found');
      }
      const out = fn(r, data, ctx);
      const base = out.data ?? data;
      return {
        data: { ...base, reservations: base.reservations.map(x => (x.id === r.id ? out.r : x)) },
        result: out.r,
      };
    });
  }

  setStatus(restaurantId: string, reservationId: string, to: ReservationStatus, by: string, note?: string) {
    return this.change(restaurantId, reservationId, by, (r, data, { profile, layout }) => {
      const at = this.nowISO();
      if (to === 'seated' && r.tableIds.some(id => data.tableOps[id]?.needsCleaning)) {
        throw new BookingError('tableUnavailable', 'Mark the table ready before seating');
      }
      if (to === 'seated' && r.tableIds.some(id => !findTable(layout, id))) {
        throw new BookingError('tableUnavailable', 'Assign a table that still exists first');
      }
      let next = transition(r, to, by, at, note);
      let nextData: BookingData | undefined;
      if (to === 'completed') {
        const now = this.localNow(profile);
        next = { ...next, endedAt: localStamp(now.date, now.minutes) };
        nextData = {
          ...data,
          tableOps: { ...data.tableOps, ...markCleaning(data.tableOps, r.tableIds) },
        };
      }
      return { r: next, data: nextData };
    });
  }

  /** Moves a confirmed booking to another time (and optionally other tables). */
  reschedule(
    restaurantId: string,
    reservationId: string,
    q: { date: string; start: string; partySize?: number; tableIds?: string[] },
    by: string,
    staff: boolean,
  ) {
    return this.change(restaurantId, reservationId, by, (r, data, { profile, layout }) => {
      if (r.source === 'sample') {
        throw new BookingError('sample', 'Sample bookings are demo data and cannot be changed');
      }
      if (r.status !== 'confirmed' && r.status !== 'pending') {
        throw new BookingError('invalidTransition', 'Only upcoming bookings can be moved');
      }
      const req = { date: q.date, start: q.start, partySize: q.partySize ?? r.partySize };
      const options = findOptions(profile, layout, data, req, this.clock.now(), {
        staff,
        excludeReservationId: r.id,
      });
      const tableIds = q.tableIds ?? r.tableIds;
      const option =
        options.find(o => [...o.tableIds].sort().join('|') === [...tableIds].sort().join('|')) ??
        (q.tableIds ? requireOption(options, q.tableIds) : options[0]);
      if (!option) {
        throw new BookingError('noTable', 'No table fits at the new time');
      }
      const at = this.nowISO();
      return {
        r: {
          ...r,
          ...req,
          tableIds: option.tableIds,
          tables: snapshotTables(layout, option.tableIds),
          updatedAt: at,
          history: [...r.history, { status: r.status, at, by, note: `Moved to ${req.date} ${req.start}` }],
        },
      };
    });
  }

  /** Assigns other tables at the same time (staff only). */
  assignTables(restaurantId: string, reservationId: string, tableIds: string[], by: string) {
    return this.change(restaurantId, reservationId, by, (r, data, { profile, layout }) => {
      if (r.source === 'sample') {
        throw new BookingError('sample', 'Sample bookings are demo data and cannot be changed');
      }
      if (r.status !== 'confirmed' && r.status !== 'pending' && r.status !== 'seated') {
        throw new BookingError('invalidTransition', 'This booking is finished');
      }
      const options = findOptions(
        profile,
        layout,
        data,
        { date: r.date, start: r.start, partySize: r.partySize },
        this.clock.now(),
        { staff: true, excludeReservationId: r.id },
      );
      const option = requireOption(options, tableIds);
      const at = this.nowISO();
      return {
        r: {
          ...r,
          tableIds: option.tableIds,
          tables: snapshotTables(layout, option.tableIds),
          updatedAt: at,
          history: [...r.history, { status: r.status, at, by, note: `Moved to ${option.label}` }],
        },
      };
    });
  }

  setTableOps(restaurantId: string, tableId: string, patch: Partial<TableOps> | null) {
    return this.mutate(restaurantId, (data, { layout }) => {
      if (!findTable(layout, tableId)) {
        throw new BookingError('notFound', 'Table not found');
      }
      const current = data.tableOps[tableId] ?? {};
      const next = patch === null ? {} : { ...current, ...patch };
      for (const k of Object.keys(next) as (keyof TableOps)[]) {
        if (next[k] === undefined || next[k] === false) {
          delete next[k];
        }
      }
      const tableOps = { ...data.tableOps };
      if (Object.keys(next).length) {
        tableOps[tableId] = next;
      } else {
        delete tableOps[tableId];
      }
      return { data: { ...data, tableOps }, result: next };
    });
  }

  /** Future bookings (not finished) that use any of these tables. */
  async upcomingFor(restaurantId: string, tableIds: string[]) {
    const { profile } = await this.restaurants.context(restaurantId);
    const data = await this.data(restaurantId);
    return upcomingReservations(data, this.localNow(profile)).filter(r =>
      r.tableIds.some(id => tableIds.includes(id)),
    );
  }

}

/** Real (non-sample) bookings that are still ahead or in progress. */
export const upcomingReservations = (data: BookingData, now: LocalNow) => {
  const t = localStamp(now.date, now.minutes);
  return data.reservations.filter(
    r =>
      r.source !== 'sample' &&
      (r.status === 'pending' || r.status === 'confirmed' || r.status === 'seated') &&
      (r.status === 'seated' || localStamp(r.date, toMinutes(r.start)) + r.durationMin > t),
  );
};

const markCleaning = (ops: Record<string, TableOps>, tableIds: string[]) =>
  Object.fromEntries(tableIds.map(id => [id, { ...(ops[id] ?? {}), needsCleaning: true }]));

/** Drops holds that expired more than an hour ago and were never confirmed. */
export const pruneHolds = (data: BookingData, at: Date): BookingData => {
  const cutoff = at.getTime() - 3600000;
  const holds = data.holds.filter(h => h.reservationId || new Date(h.expiresAt).getTime() > cutoff);
  return holds.length === data.holds.length ? data : { ...data, holds };
};

