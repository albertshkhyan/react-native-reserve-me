import {
  allTables,
  findTable,
  isBookable,
  LayoutDocument,
  tableLabel,
} from '@features/layout-engine';
import { shiftsOn } from './hours';
import { displayStatus, occupiesTable } from './lifecycle';
import {
  addDaysISO,
  hhmm,
  Interval,
  intervalsOverlap,
  isHHMM,
  isISODate,
  localStamp,
  LocalNow,
  toMinutes,
  zonedNow,
} from './time';
import {
  BookingData,
  BookingError,
  BookingProfile,
  Reservation,
  TableSnapshot,
} from './types';

/** A bookable unit: one table, or an owner-defined combination of tables. */
export interface TableOption {
  key: string;
  kind: 'table' | 'combination';
  tableIds: string[];
  tables: TableSnapshot[];
  label: string;
  seats: number;
  minParty: number;
  maxParty: number;
  vip: boolean;
  outdoor: boolean;
  accessible: boolean;
  floorName: string;
}

export const MAX_PARTY = 30;

export const snapshotTables = (layout: LayoutDocument, tableIds: string[]): TableSnapshot[] =>
  tableIds.map(id => {
    const t = findTable(layout, id);
    return t
      ? { id, number: t.table.number, label: tableLabel(t.table), seats: t.table.chairCount }
      : { id, number: 0, label: 'Removed table', seats: 0 };
  });

/** Every unit guests could book in this layout, ignoring time. */
export const bookableUnits = (layout: LayoutDocument): TableOption[] => {
  const tables = allTables(layout);
  const out: TableOption[] = [];
  for (const { object, table, floor } of tables) {
    if (!isBookable(table)) {
      continue;
    }
    out.push({
      key: object.id,
      kind: 'table',
      tableIds: [object.id],
      tables: snapshotTables(layout, [object.id]),
      label: tableLabel(table),
      seats: table.chairCount,
      minParty: table.minParty,
      maxParty: table.maxParty,
      vip: table.vip || floor.kind === 'vip',
      outdoor: floor.kind === 'terrace',
      accessible: table.accessible,
      floorName: floor.name,
    });
  }
  for (const c of layout.combinations) {
    const members = c.tableIds.map(id => tables.find(t => t.object.id === id));
    if (members.some(m => !m || !isBookable(m.table))) {
      continue;
    }
    out.push({
      key: c.id,
      kind: 'combination',
      tableIds: [...c.tableIds],
      tables: snapshotTables(layout, c.tableIds),
      label: c.name,
      seats: members.reduce((n, m) => n + m!.table.chairCount, 0),
      minParty: c.minParty,
      maxParty: c.maxParty,
      vip: members.some(m => m!.table.vip || m!.floor.kind === 'vip'),
      outdoor: members.every(m => m!.floor.kind === 'terrace'),
      accessible: members.every(m => m!.table.accessible),
      floorName: members[0]!.floor.name,
    });
  }
  return out;
};

/** Local-timeline interval a reservation keeps its tables busy for. */
export const reservationInterval = (r: Reservation, now?: LocalNow): Interval => {
  const start = localStamp(r.date, toMinutes(r.start));
  let end = start + r.durationMin;
  if (r.endedAt !== undefined) {
    end = Math.max(start, Math.min(end, r.endedAt));
  } else if (r.status === 'seated' && now) {
    // A party still seated past its booked end keeps the table.
    end = Math.max(end, localStamp(now.date, now.minutes));
  }
  return { start, end: end + r.bufferMin };
};

const instantToLocal = (iso: string, timeZone: string) => {
  const l = zonedNow(new Date(iso), timeZone);
  return localStamp(l.date, l.minutes);
};

export interface BusyEntry {
  interval: Interval;
  kind: 'reservation' | 'hold' | 'blocked';
  id: string;
}

/**
 * Busy intervals per table id at instant `at`. Cancelled and no-show
 * bookings, expired holds and confirmed holds (their reservation counts
 * instead) do not block.
 */
export const busyByTable = (
  profile: BookingProfile,
  data: BookingData,
  at: Date,
  exclude: { reservationId?: string; holdId?: string } = {},
): Map<string, BusyEntry[]> => {
  const now = zonedNow(at, profile.timeZone);
  const map = new Map<string, BusyEntry[]>();
  const add = (tableIds: string[], entry: BusyEntry) => {
    for (const id of tableIds) {
      const list = map.get(id) ?? [];
      list.push(entry);
      map.set(id, list);
    }
  };
  for (const r of data.reservations) {
    if (r.id === exclude.reservationId || !occupiesTable(displayStatus(r, now))) {
      continue;
    }
    add(r.tableIds, { interval: reservationInterval(r, now), kind: 'reservation', id: r.id });
  }
  for (const h of data.holds) {
    if (h.id === exclude.holdId || h.reservationId || new Date(h.expiresAt) <= at) {
      continue;
    }
    const start = localStamp(h.date, toMinutes(h.start));
    add(h.tableIds, {
      interval: { start, end: start + h.durationMin + h.bufferMin },
      kind: 'hold',
      id: h.id,
    });
  }
  const nowStamp = localStamp(now.date, now.minutes);
  for (const [tableId, ops] of Object.entries(data.tableOps)) {
    const b = ops.blocked;
    if (!b) {
      continue;
    }
    const end = b.until ? instantToLocal(b.until, profile.timeZone) : Number.MAX_SAFE_INTEGER;
    if (end > nowStamp) {
      add([tableId], { interval: { start: nowStamp, end }, kind: 'blocked', id: tableId });
    }
  }
  return map;
};

export interface SlotRequest {
  date: string;
  start: string;
  partySize: number;
}

export interface CheckOptions {
  /** Staff bookings (walk-ins, phone bookings) skip notice, advance and hours rules. */
  staff?: boolean;
  /** Ignore this reservation's own time (rescheduling, reassigning). */
  excludeReservationId?: string;
  excludeHoldId?: string;
}

/** Throws a BookingError when a guest may not book this slot at all. */
export const checkSlotRules = (
  profile: BookingProfile,
  q: SlotRequest,
  at: Date,
  opts: CheckOptions = {},
): Interval => {
  if (!isISODate(q.date) || !isHHMM(q.start)) {
    throw new BookingError('invalidInput', 'Pick a valid date and time');
  }
  if (!Number.isInteger(q.partySize) || q.partySize < 1 || q.partySize > MAX_PARTY) {
    throw new BookingError('partySize', `Party size must be between 1 and ${MAX_PARTY}`);
  }
  const { rules } = profile;
  const startMin = toMinutes(q.start);
  const start = localStamp(q.date, startMin);
  const interval = { start, end: start + rules.durationMin + rules.bufferMin };
  if (opts.staff) {
    return interval;
  }
  if (profile.status !== 'published') {
    throw new BookingError('notPublished', 'This restaurant is not taking online bookings');
  }
  const now = zonedNow(at, profile.timeZone);
  const nowStamp = localStamp(now.date, now.minutes);
  if (start < nowStamp) {
    throw new BookingError('inPast', 'That time has already passed');
  }
  if (start - nowStamp < rules.minNoticeMin) {
    throw new BookingError(
      'tooSoon',
      `Online bookings close ${rules.minNoticeMin} minutes before the start`,
    );
  }
  if (q.date > addDaysISO(now.date, rules.maxAdvanceDays)) {
    throw new BookingError('tooFar', `Bookings open ${rules.maxAdvanceDays} days ahead`);
  }
  const { shifts } = shiftsOn(profile.weeklyHours, profile.specialDays, q.date);
  if (shifts.length === 0) {
    throw new BookingError('closed', 'Closed on this day');
  }
  const fits = shifts.some(
    s => startMin >= toMinutes(s.open) && startMin + rules.durationMin <= toMinutes(s.close),
  );
  if (!fits) {
    throw new BookingError('outsideHours', 'Outside opening hours for a full sitting');
  }
  return interval;
};

const isFree = (busy: Map<string, BusyEntry[]>, tableIds: string[], interval: Interval) =>
  tableIds.every(id => !(busy.get(id) ?? []).some(b => intervalsOverlap(b.interval, interval)));

/**
 * Units that seat the party and are free for the whole sitting, best fit
 * first: fewest empty seats, single tables before combinations, then number.
 */
export const findOptions = (
  profile: BookingProfile,
  layout: LayoutDocument,
  data: BookingData,
  q: SlotRequest,
  at: Date,
  opts: CheckOptions = {},
): TableOption[] => {
  const interval = checkSlotRules(profile, q, at, opts);
  const busy = busyByTable(profile, data, at, {
    reservationId: opts.excludeReservationId,
    holdId: opts.excludeHoldId,
  });
  return bookableUnits(layout)
    .filter(u => q.partySize >= u.minParty && q.partySize <= u.maxParty)
    .filter(u => isFree(busy, u.tableIds, interval))
    .sort(
      (a, b) =>
        a.seats - q.partySize - (b.seats - q.partySize) ||
        (a.kind === b.kind ? 0 : a.kind === 'table' ? -1 : 1) ||
        a.tables[0].number - b.tables[0].number,
    );
};

/** The option matching exactly these tables, or a BookingError. */
export const requireOption = (options: TableOption[], tableIds: string[]) => {
  const key = [...tableIds].sort().join('|');
  const match = options.find(o => [...o.tableIds].sort().join('|') === key);
  if (!match) {
    throw new BookingError('tableUnavailable', 'That table is no longer available at this time');
  }
  return match;
};

export interface SlotInfo {
  time: string;
  /** Number of units that would fit the party; 0 when full. */
  options: number;
  bestKey?: string;
}

/** Start times on `date` for a party, spaced by the slot interval; empty when closed. */
export const slotsForDay = (
  profile: BookingProfile,
  layout: LayoutDocument,
  data: BookingData,
  date: string,
  partySize: number,
  at: Date,
): SlotInfo[] => {
  const { shifts } = shiftsOn(profile.weeklyHours, profile.specialDays, date);
  const out: SlotInfo[] = [];
  const step = profile.rules.slotIntervalMin;
  for (const s of shifts) {
    for (let m = toMinutes(s.open); m + profile.rules.durationMin <= toMinutes(s.close); m += step) {
      try {
        const options = findOptions(profile, layout, data, { date, start: hhmm(m), partySize }, at);
        out.push({ time: hhmm(m), options: options.length, bestKey: options[0]?.key });
      } catch {
        // Too soon / too far: not offered.
      }
    }
  }
  return out;
};

export type LiveTableState =
  | 'available'
  | 'reserved'
  | 'arriving'
  | 'seated'
  | 'cleaning'
  | 'blocked'
  | 'unavailable';

export interface LiveTable {
  tableId: string;
  state: LiveTableState;
  /** The reservation seated now, or the next one today. */
  reservation?: Reservation;
  next?: Reservation;
}

/**
 * Operational state of every table at instant `at`. "arriving" means a
 * confirmed booking starts within `soonMin`; "reserved" that one is due now
 * but has not been seated.
 */
export const liveTables = (
  profile: BookingProfile,
  layout: LayoutDocument,
  data: BookingData,
  at: Date,
  soonMin = 60,
): Map<string, LiveTable> => {
  const now = zonedNow(at, profile.timeZone);
  const t = localStamp(now.date, now.minutes);
  const out = new Map<string, LiveTable>();
  const today = data.reservations
    .filter(r => r.date === now.date)
    .map(r => ({ r, status: displayStatus(r, now), iv: reservationInterval(r, now) }))
    .sort((a, b) => a.iv.start - b.iv.start);
  for (const { object, table } of allTables(layout)) {
    const id = object.id;
    const ops = data.tableOps[id];
    const mine = today.filter(x => x.r.tableIds.includes(id));
    const seated = mine.find(x => x.status === 'seated');
    const due = mine.find(
      x => x.status === 'confirmed' && x.iv.start <= t && t < x.iv.start + x.r.durationMin,
    );
    const next = mine.find(x => x.status === 'confirmed' && x.iv.start > t);
    let state: LiveTableState = 'available';
    if (seated) {
      state = 'seated';
    } else if (ops?.blocked && (!ops.blocked.until || new Date(ops.blocked.until) > at)) {
      state = 'blocked';
    } else if (ops?.needsCleaning) {
      state = 'cleaning';
    } else if (!isBookable(table)) {
      state = 'unavailable';
    } else if (due) {
      state = 'reserved';
    } else if (next && next.iv.start - t <= soonMin) {
      state = 'arriving';
    }
    out.set(id, {
      tableId: id,
      state,
      reservation: (seated ?? due)?.r,
      next: next?.r,
    });
  }
  return out;
};
