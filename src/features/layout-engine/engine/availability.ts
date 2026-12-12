import { LayoutDocument } from './types';

export type ReservationStatus = 'confirmed' | 'seated' | 'cancelled';

export interface Reservation {
  id: string;
  restaurantId: string;
  tableNumber: number;
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  /** Local start time, HH:MM. */
  start: string;
  durationMin: number;
  partySize: number;
  status: ReservationStatus;
  /** Clearly-sample label shown to staff; never a real person's name. */
  guestLabel: string;
}

export type TableState = 'free' | 'reserved' | 'seated';

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const overlaps = (r: Reservation, date: string, minutes: number) =>
  r.date === date &&
  r.status !== 'cancelled' &&
  minutes >= toMinutes(r.start) &&
  minutes < toMinutes(r.start) + r.durationMin;

/** State of every table at one moment. Tables with no booking are free. */
export const tableStatesAt = (
  doc: LayoutDocument,
  reservations: Reservation[],
  date: string,
  time: string,
): Map<number, TableState> => {
  const minutes = toMinutes(time);
  const states = new Map<number, TableState>();
  for (const floor of doc.floors) {
    for (const o of floor.objects) {
      if (o.table) {
        states.set(o.table.number, 'free');
      }
    }
  }
  for (const r of reservations) {
    if (states.has(r.tableNumber) && overlaps(r, date, minutes)) {
      states.set(r.tableNumber, r.status === 'seated' ? 'seated' : 'reserved');
    }
  }
  return states;
};

/** Reservable tables that seat `partySize` and are free for the whole slot. */
export const availableTables = (
  doc: LayoutDocument,
  reservations: Reservation[],
  date: string,
  start: string,
  durationMin: number,
  partySize: number,
): number[] => {
  const s = toMinutes(start);
  const e = s + durationMin;
  const busy = new Set(
    reservations
      .filter(
        r =>
          r.date === date &&
          r.status !== 'cancelled' &&
          toMinutes(r.start) < e &&
          s < toMinutes(r.start) + r.durationMin,
      )
      .map(r => r.tableNumber),
  );
  const out: number[] = [];
  for (const floor of doc.floors) {
    for (const o of floor.objects) {
      const t = o.table;
      if (
        t &&
        t.reservable &&
        !busy.has(t.number) &&
        partySize >= t.minParty &&
        partySize <= t.maxParty
      ) {
        out.push(t.number);
      }
    }
  }
  return out.sort((a, b) => a - b);
};
