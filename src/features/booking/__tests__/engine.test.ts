import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  addCombination,
  addObject,
  createLayout,
  LayoutDocument,
  makeObject,
  updateTable,
} from '@features/layout-engine';
import {
  BookingData,
  BookingEngine,
  BookingProfile,
  DEFAULT_RULES,
  emptyBookingData,
  FixedClock,
  findOptions,
  liveTables,
  sameEveryDay,
  shiftsOn,
  slotsForDay,
  intervalsOverlap,
  validateHours,
  weekdayOf,
  canTransition,
  transition,
  displayStatus,
  generateSampleDay,
  Reservation,
} from '../index';

// 2026-12-14 is a Monday. The restaurant runs on UTC so instants read plainly.
const at = (local: string) => new Date(`${local}:00.000Z`);
const DAY = '2026-12-14';

const profile = (over: Partial<BookingProfile> = {}): BookingProfile => ({
  id: 'r1',
  status: 'published',
  timeZone: 'UTC',
  weeklyHours: sameEveryDay('12:00', '23:00'),
  specialDays: [],
  rules: { ...DEFAULT_RULES, durationMin: 90, bufferMin: 15, minNoticeMin: 60, maxAdvanceDays: 30 },
  ...over,
});

/** T1 square (4 seats, min 2), T2 small round (2 seats), T3 rect (6 seats, min 3). */
const layout = (): { doc: LayoutDocument; t1: string; t2: string; t3: string } => {
  let doc = createLayout('r1', { width: 20, length: 20 });
  const t1 = makeObject(doc, 'table.square', { x: -6, z: 0 });
  doc = addObject(doc, t1);
  const t2 = makeObject(doc, 'table.round.small', { x: 0, z: 0 });
  doc = addObject(doc, t2);
  const t3 = makeObject(doc, 'table.rect', { x: 6, z: 0 });
  doc = addObject(doc, t3);
  return { doc, t1: t1.id, t2: t2.id, t3: t3.id };
};

const memoryEngine = (p: BookingProfile, doc: LayoutDocument, clock: FixedClock, isSample = false) => {
  const store = new Map<string, BookingData>();
  const writes: string[] = [];
  const engine = new BookingEngine(
    {
      read: async id => store.get(id) ?? emptyBookingData(),
      write: async (id, data) => {
        writes.push(id);
        store.set(id, data);
      },
    },
    { context: async () => ({ profile: p, layout: doc, isSample }) },
    clock,
  );
  return { engine, store, writes };
};

const guest = { id: 'g1', label: 'Guest one' };
const guest2 = { id: 'g2', label: 'Guest two' };

describe('opening hours', () => {
  it('uses the weekly pattern, split shifts and special days', () => {
    expect(weekdayOf('2026-12-14')).toBe(1);
    const weekly = sameEveryDay('12:00', '15:00');
    weekly[1] = [];
    weekly[5] = [
      { open: '12:00', close: '15:00' },
      { open: '18:00', close: '23:00' },
    ];
    const special = [
      { date: '2026-12-25', label: 'Christmas', closed: true, shifts: [] },
      { date: '2026-12-31', label: 'New Year', closed: false, shifts: [{ open: '19:00', close: '24:00' }] },
    ];
    expect(shiftsOn(weekly, special, '2026-12-14').shifts).toEqual([]); // Monday closed
    expect(shiftsOn(weekly, special, '2026-12-18').shifts).toHaveLength(2); // Friday split
    expect(shiftsOn(weekly, special, '2026-12-25').shifts).toEqual([]); // holiday
    expect(shiftsOn(weekly, special, '2026-12-31').shifts).toEqual([{ open: '19:00', close: '24:00' }]);
    expect(validateHours(weekly, special)).toEqual([]);
  });

  it('rejects overlapping shifts, reversed times and duplicate special days', () => {
    const weekly = sameEveryDay('12:00', '15:00');
    weekly[2] = [
      { open: '12:00', close: '16:00' },
      { open: '15:00', close: '20:00' },
    ];
    weekly[3] = [{ open: '20:00', close: '18:00' }];
    const errors = validateHours(weekly, [
      { date: '2026-12-25', label: 'A', closed: true, shifts: [] },
      { date: '2026-12-25', label: 'B', closed: true, shifts: [] },
    ]);
    expect(errors.join(' ')).toMatch('overlap');
    expect(errors.join(' ')).toMatch('after opening');
    expect(errors.join(' ')).toMatch('twice');
  });

  it('refuses closed days, special closures and times without a full sitting before close', () => {
    const { doc } = layout();
    const weekly = sameEveryDay('12:00', '23:00');
    weekly[2] = []; // Tuesday
    const p = profile({
      weeklyHours: weekly,
      specialDays: [{ date: '2026-12-17', label: 'Private event', closed: true, shifts: [] }],
    });
    const now = at(`${DAY}T09:00`);
    const q = (date: string, start: string) => () =>
      findOptions(p, doc, emptyBookingData(), { date, start, partySize: 2 }, now);
    expect(q('2026-12-15', '19:00')).toThrow('Closed');
    expect(q('2026-12-17', '19:00')).toThrow('Closed');
    expect(q(DAY, '22:00')).toThrow('Outside opening hours');
    expect(q(DAY, '21:30')()).not.toHaveLength(0);
  });
});

describe('availability', () => {
  const now = at(`${DAY}T09:00`);
  const res = (tableId: string, start: string, status: Reservation['status'] = 'confirmed'): Reservation => ({
    id: `res-${start}`,
    restaurantId: 'r1',
    source: 'guest',
    tableIds: [tableId],
    tables: [],
    date: DAY,
    start,
    durationMin: 90,
    bufferMin: 15,
    partySize: 2,
    status,
    guestLabel: 'x',
    createdAt: '',
    updatedAt: '',
    history: [],
  });

  it('treats intervals as half-open: touching ends do not overlap', () => {
    expect(intervalsOverlap({ start: 0, end: 10 }, { start: 10, end: 20 })).toBe(false);
    expect(intervalsOverlap({ start: 0, end: 10 }, { start: 9, end: 20 })).toBe(true);
  });

  it('keeps the buffer free after a booking, then allows the adjacent slot', () => {
    const { doc, t2 } = layout();
    const data = { ...emptyBookingData(), reservations: [res(t2, '18:00')] };
    const ids = (start: string) =>
      findOptions(profile(), doc, data, { date: DAY, start, partySize: 2 }, now).map(o => o.key);
    // 18:00 + 90 min + 15 min buffer = 19:45.
    expect(ids('19:30')).not.toContain(t2);
    expect(ids('19:45')).toContain(t2);
    // Starting before, ending into it: 16:30 + 105 = 18:15 > 18:00.
    expect(ids('16:30')).not.toContain(t2);
    expect(ids('16:15')).toContain(t2);
  });

  it('frees the table again when a booking is cancelled or a no-show', () => {
    const { doc, t2 } = layout();
    for (const status of ['cancelled', 'noShow'] as const) {
      const data = { ...emptyBookingData(), reservations: [res(t2, '18:00', status)] };
      const ids = findOptions(profile(), doc, data, { date: DAY, start: '18:00', partySize: 2 }, now).map(o => o.key);
      expect(ids).toContain(t2);
    }
  });

  it('ranks by capacity fit, not the largest table', () => {
    const { doc, t1, t2, t3 } = layout();
    const ids = (party: number) =>
      findOptions(profile(), doc, emptyBookingData(), { date: DAY, start: '19:00', partySize: party }, now).map(
        o => o.key,
      );
    expect(ids(2)).toEqual([t2, t1]); // 2-top first; the 6-top needs at least 3
    expect(ids(4)).toEqual([t1, t3]);
    expect(ids(6)).toEqual([t3]);
    expect(ids(7)).toEqual([]);
  });

  it('respects party limits, reservable, availability and combinations', () => {
    const base = layout();
    let doc = base.doc;
    const off = updateTable(doc, base.t3, { availability: 'maintenance' });
    doc = off.ok ? off.doc : doc;
    const combo = addCombination(doc, [base.t1, base.t2]);
    doc = combo.ok ? combo.doc : doc;
    const opts = (party: number) =>
      findOptions(profile(), doc, emptyBookingData(), { date: DAY, start: '19:00', partySize: party }, now);
    expect(opts(6).map(o => o.kind)).toEqual(['combination']);
    expect(opts(6)[0].tableIds.sort()).toEqual([base.t1, base.t2].sort());
    // A combination is blocked when one member is booked.
    const data = { ...emptyBookingData(), reservations: [res(base.t2, '19:00')] };
    expect(findOptions(profile(), doc, data, { date: DAY, start: '19:00', partySize: 6 }, now)).toEqual([]);
    expect(() => opts(0)).toThrow('Party size');
  });

  it('enforces notice, advance window, past times and publication', () => {
    const { doc } = layout();
    const q = (p: BookingProfile, date: string, start: string, t = now) => () =>
      findOptions(p, doc, emptyBookingData(), { date, start, partySize: 2 }, t);
    expect(q(profile(), DAY, '12:00', at(`${DAY}T11:30`))).toThrow('close 60 minutes');
    expect(q(profile(), DAY, '12:00', at(`${DAY}T13:00`))).toThrow('passed');
    expect(q(profile(), '2027-01-20', '19:00')).toThrow('30 days');
    expect(q(profile({ status: 'draft' }), DAY, '19:00')).toThrow('not taking');
    expect(q(profile({ status: 'archived' }), DAY, '19:00')).toThrow('not taking');
  });

  it('works out times in the restaurant time zone', () => {
    const { doc } = layout();
    // 10:30 UTC is 11:30 in Berlin (winter): a 12:00 start is within the 60-minute notice there.
    const berlin = profile({ timeZone: 'Europe/Berlin' });
    expect(() =>
      findOptions(berlin, doc, emptyBookingData(), { date: DAY, start: '12:00', partySize: 2 }, at(`${DAY}T10:30`)),
    ).toThrow('close 60 minutes');
    expect(
      findOptions(profile(), doc, emptyBookingData(), { date: DAY, start: '12:00', partySize: 2 }, at(`${DAY}T10:30`)),
    ).not.toHaveLength(0);
  });

  it('lists slots for a day and marks full ones', () => {
    const { doc, t1, t2 } = layout();
    const p = profile({ weeklyHours: sameEveryDay('18:00', '21:30') });
    const data = {
      ...emptyBookingData(),
      reservations: [res(t1, '18:00'), res(t2, '18:00')],
    };
    const slots = slotsForDay(p, doc, data, DAY, 2, now);
    expect(slots.map(s => s.time)).toEqual(['18:00', '18:30', '19:00', '19:30', '20:00']);
    // Both 2-guest tables are busy until 19:45 (90 min + 15 min turnaround).
    expect(slots.slice(0, 4).map(s => s.options)).toEqual([0, 0, 0, 0]);
    expect(slots[4].options).toBe(2);
  });
});

describe('booking engine', () => {
  let clock: FixedClock;
  beforeEach(() => {
    clock = new FixedClock(at(`${DAY}T09:00`));
  });

  it('holds, confirms, and returns the same booking when confirmed twice', async () => {
    const { doc, t2 } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    const hold = await engine.createHold('r1', { date: DAY, start: '19:00', partySize: 2, idempotencyKey: 'k1' }, guest);
    expect(hold.tableIds).toEqual([t2]);
    const first = await engine.confirmHold('r1', hold.id, guest);
    const second = await engine.confirmHold('r1', hold.id, guest);
    expect(second.id).toBe(first.id);
    expect(first).toMatchObject({ status: 'confirmed', source: 'guest', guestId: 'g1', tableIds: [t2] });
    const all = await engine.list('r1', DAY, DAY);
    expect(all).toHaveLength(1);
  });

  it('returns the same hold for a repeated request with the same idempotency key', async () => {
    const { doc } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    const a = await engine.createHold('r1', { date: DAY, start: '19:00', partySize: 2, idempotencyKey: 'same' }, guest);
    const b = await engine.createHold('r1', { date: DAY, start: '19:00', partySize: 2, idempotencyKey: 'same' }, guest);
    expect(b.id).toBe(a.id);
    expect((await engine.data('r1')).holds).toHaveLength(1);
  });

  it('expires holds: confirming late fails and the table is free again', async () => {
    const { doc, t2 } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    const hold = await engine.createHold(
      'r1',
      { date: DAY, start: '19:00', partySize: 2, tableIds: [t2], idempotencyKey: 'k' },
      guest,
    );
    await expect(
      engine.createHold('r1', { date: DAY, start: '19:00', partySize: 2, tableIds: [t2], idempotencyKey: 'k2' }, guest2),
    ).rejects.toThrow('no longer available');
    clock.advanceMinutes(6);
    await expect(engine.confirmHold('r1', hold.id, guest)).rejects.toThrow('expired');
    const other = await engine.createHold(
      'r1',
      { date: DAY, start: '19:00', partySize: 2, tableIds: [t2], idempotencyKey: 'k3' },
      guest2,
    );
    expect(other.tableIds).toEqual([t2]);
  });

  it('never double-books: concurrent holds for the same table get one winner', async () => {
    const { doc, t2 } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    const results = await Promise.allSettled([
      engine.createHold('r1', { date: DAY, start: '19:00', partySize: 2, tableIds: [t2], idempotencyKey: 'a' }, guest),
      engine.createHold('r1', { date: DAY, start: '19:30', partySize: 2, tableIds: [t2], idempotencyKey: 'b' }, guest2),
    ]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter(r => r.status === 'rejected')).toHaveLength(1);
  });

  it('a successful search does not reserve: the table can be gone at hold time', async () => {
    const { doc, t2 } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    const found = await engine.findTables('r1', { date: DAY, start: '19:00', partySize: 2 });
    expect(found[0].key).toBe(t2);
    await engine.create(
      'r1',
      { date: DAY, start: '19:00', partySize: 2, tableIds: [t2], guestLabel: 'Phone', source: 'owner', idempotencyKey: 'p' },
      'owner',
    );
    await expect(
      engine.createHold('r1', { date: DAY, start: '19:00', partySize: 2, tableIds: [t2], idempotencyKey: 'g' }, guest),
    ).rejects.toThrow('no longer available');
  });

  it('cancelling a booking makes the table bookable again', async () => {
    const { doc, t2 } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    const hold = await engine.createHold('r1', { date: DAY, start: '19:00', partySize: 2, tableIds: [t2], idempotencyKey: 'k' }, guest);
    const booking = await engine.confirmHold('r1', hold.id, guest);
    expect((await engine.findTables('r1', { date: DAY, start: '19:00', partySize: 2 })).map(o => o.key)).not.toContain(t2);
    await engine.setStatus('r1', booking.id, 'cancelled', 'g1');
    expect((await engine.findTables('r1', { date: DAY, start: '19:00', partySize: 2 })).map(o => o.key)).toContain(t2);
  });

  it('follows the status machine; time alone never seats or completes a real booking', async () => {
    const { doc } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    const r = await engine.create(
      'r1',
      { date: DAY, start: '19:00', partySize: 2, guestLabel: 'Walk-in', source: 'walkIn', idempotencyKey: 'w' },
      'owner',
    );
    clock.set(at(`${DAY}T22:00`));
    expect((await engine.list('r1', DAY, DAY))[0].status).toBe('confirmed');
    await expect(engine.setStatus('r1', r.id, 'completed', 'owner')).rejects.toThrow('cannot be marked');
    const seated = await engine.setStatus('r1', r.id, 'seated', 'owner');
    expect(seated.status).toBe('seated');
    const done = await engine.setStatus('r1', r.id, 'completed', 'owner');
    expect(done.status).toBe('completed');
    expect(done.history.map(h => h.status)).toEqual(['confirmed', 'seated', 'completed']);
    await expect(engine.setStatus('r1', r.id, 'cancelled', 'owner')).rejects.toThrow('cannot be marked');
    expect(canTransition('cancelled', 'confirmed')).toBe(false);
    expect(canTransition('confirmed', 'noShow')).toBe(true);
  });

  it('marks a table for cleaning after a sitting and refuses to seat there until ready', async () => {
    const { doc, t2 } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    clock.set(at(`${DAY}T19:00`));
    const a = await engine.create(
      'r1',
      { date: DAY, start: '19:00', partySize: 2, tableIds: [t2], guestLabel: 'A', source: 'walkIn', idempotencyKey: 'a', seatNow: true },
      'owner',
    );
    clock.set(at(`${DAY}T19:40`));
    await engine.setStatus('r1', a.id, 'completed', 'owner');
    expect((await engine.live('r1')).get(t2)!.state).toBe('cleaning');
    await expect(
      engine.create(
        'r1',
        { date: DAY, start: '20:00', partySize: 2, tableIds: [t2], guestLabel: 'B', source: 'walkIn', idempotencyKey: 'b', seatNow: true },
        'owner',
      ),
    ).rejects.toThrow('ready');
    await engine.setTableOps('r1', t2, { needsCleaning: false });
    expect((await engine.live('r1')).get(t2)!.state).toBe('available');
  });

  it('blocks a table for walk-ins and online booking until unblocked', async () => {
    const { doc, t2 } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    await engine.setTableOps('r1', t2, { blocked: { reason: 'Broken chair', at: clock.now().toISOString() } });
    expect((await engine.findTables('r1', { date: DAY, start: '19:00', partySize: 2 })).map(o => o.key)).not.toContain(t2);
    expect((await engine.live('r1')).get(t2)!.state).toBe('blocked');
    await engine.setTableOps('r1', t2, { blocked: undefined });
    expect((await engine.findTables('r1', { date: DAY, start: '19:00', partySize: 2 })).map(o => o.key)).toContain(t2);
  });

  it('reschedules and reassigns without colliding with itself or others', async () => {
    const { doc, t1, t2 } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    const r = await engine.create(
      'r1',
      { date: DAY, start: '19:00', partySize: 2, tableIds: [t2], guestLabel: 'A', source: 'owner', idempotencyKey: 'a' },
      'owner',
    );
    const later = await engine.reschedule('r1', r.id, { date: DAY, start: '19:30' }, 'owner', true);
    expect(later).toMatchObject({ start: '19:30', tableIds: [t2] });
    const moved = await engine.assignTables('r1', r.id, [t1], 'owner');
    expect(moved.tableIds).toEqual([t1]);
    expect(moved.tables[0].number).toBe(1);
  });

  it('re-uses an idempotency key for staff bookings', async () => {
    const { doc } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    const input = { date: DAY, start: '19:00', partySize: 2, guestLabel: 'A', source: 'owner' as const, idempotencyKey: 'same' };
    const a = await engine.create('r1', input, 'owner');
    const b = await engine.create('r1', input, 'owner');
    expect(b.id).toBe(a.id);
    expect(await engine.list('r1', DAY, DAY)).toHaveLength(1);
  });

  it('uses the injected clock everywhere (deterministic)', async () => {
    const { doc } = layout();
    const { engine } = memoryEngine(profile(), doc, clock);
    const h = await engine.createHold('r1', { date: DAY, start: '19:00', partySize: 2, idempotencyKey: 'k' }, guest);
    expect(h.expiresAt).toBe('2026-12-14T09:05:00.000Z');
  });
});

describe('sample bookings', () => {
  it('are seeded by table id: reordering or renumbering tables does not change them', () => {
    const { doc, t1, t2, t3 } = layout();
    const p = profile();
    const a = generateSampleDay(p, doc, DAY, 'x');
    const reordered: LayoutDocument = {
      ...doc,
      floors: [{ ...doc.floors[0], objects: [...doc.floors[0].objects].reverse() }],
    };
    const b = generateSampleDay(p, reordered, DAY, 'x');
    const key = (r: Reservation) => `${r.id}|${r.start}|${r.partySize}|${r.status}`;
    expect(b.map(key).sort()).toEqual(a.map(key).sort());
    expect(a.every(r => r.source === 'sample' && r.guestLabel.startsWith('Sample guest'))).toBe(true);
    expect(new Set(a.flatMap(r => r.tableIds))).toEqual(new Set([t1, t2, t3].filter(id => a.some(r => r.tableIds[0] === id))));
  });

  it('are stored once: moving or deleting tables later does not rewrite history', async () => {
    const clock = new FixedClock(at(`${DAY}T09:00`));
    const base = layout();
    const p = profile();
    let currentLayout = base.doc;
    const store = new Map<string, BookingData>();
    const engine = new BookingEngine(
      {
        read: async id => store.get(id) ?? emptyBookingData(),
        write: async (id, data) => {
          store.set(id, data);
        },
      },
      { context: async () => ({ profile: p, layout: currentLayout, isSample: true }) },
      clock,
    );
    const before = await engine.list('r1', DAY, DAY);
    expect(before.length).toBeGreaterThan(0);
    // The owner deletes every table and adds a new one.
    currentLayout = createLayout('r1');
    currentLayout = addObject(currentLayout, makeObject(currentLayout, 'table.square', { x: 0, z: 0 }));
    const after = await engine.list('r1', DAY, DAY);
    expect(after.map(r => [r.id, r.tables])).toEqual(before.map(r => [r.id, r.tables]));
  });

  it('derive status from simulated time and cannot be changed by staff', () => {
    const { doc } = layout();
    const day = generateSampleDay(profile(), doc, DAY, 'x').filter(r => r.status === 'confirmed');
    const r = day[0];
    const [h, m] = r.start.split(':').map(Number);
    const startMin = h * 60 + m;
    expect(displayStatus(r, { date: DAY, minutes: startMin - 1, approximate: false })).toBe('confirmed');
    expect(displayStatus(r, { date: DAY, minutes: startMin + 10, approximate: false })).toBe('seated');
    expect(displayStatus(r, { date: DAY, minutes: startMin + 200, approximate: false })).toBe('completed');
    expect(() => transition(r, 'seated', 'owner', 'now')).toThrow('demo data');
  });
});

describe('live floor', () => {
  it('reports arriving, reserved, seated and available', () => {
    const { doc, t1, t2, t3 } = layout();
    const r = (tableId: string, start: string, status: Reservation['status']): Reservation => ({
      id: `${tableId}-${start}`,
      restaurantId: 'r1',
      source: 'guest',
      tableIds: [tableId],
      tables: [],
      date: DAY,
      start,
      durationMin: 90,
      bufferMin: 15,
      partySize: 2,
      status,
      guestLabel: 'x',
      createdAt: '',
      updatedAt: '',
      history: [],
    });
    const data = {
      ...emptyBookingData(),
      reservations: [r(t1, '19:30', 'confirmed'), r(t2, '18:45', 'confirmed'), r(t3, '18:30', 'seated')],
    };
    const live = liveTables(profile(), doc, data, at(`${DAY}T19:00`));
    expect(live.get(t1)!.state).toBe('arriving');
    expect(live.get(t2)!.state).toBe('reserved');
    expect(live.get(t3)!.state).toBe('seated');
    const later = liveTables(profile(), doc, { ...data, reservations: [] }, at(`${DAY}T19:00`));
    expect(later.get(t1)!.state).toBe('available');
  });
});
