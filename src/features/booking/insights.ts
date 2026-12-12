import { Shift } from './hours';
import { hhmm, toMinutes } from './time';
import { Reservation } from './types';

/**
 * Day-level numbers from real bookings, for the owner's Live view in the
 * builder. Sittings count from start for their length (turnaround excluded),
 * clipped to opening hours. Cancelled and no-show bookings do not count.
 * Nothing here is estimated: an empty day is all zeros.
 */

const counts = (r: Pick<Reservation, 'status'>) => r.status !== 'cancelled' && r.status !== 'noShow';

const overlapMin = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));

export interface TableOccupancy {
  /** Booked minutes inside opening hours. */
  bookedMin: number;
  /** bookedMin / open minutes, 0–1. */
  share: number;
  bookings: number;
}

export const openMinutes = (shifts: Shift[]) =>
  shifts.reduce((n, s) => n + Math.max(0, toMinutes(s.close) - toMinutes(s.open)), 0);

export const tableOccupancy = (
  reservations: Pick<Reservation, 'status' | 'start' | 'durationMin' | 'tableIds'>[],
  shifts: Shift[],
): Map<string, TableOccupancy> => {
  const open = openMinutes(shifts);
  const out = new Map<string, TableOccupancy>();
  for (const r of reservations.filter(counts)) {
    const s = toMinutes(r.start);
    const e = s + r.durationMin;
    const booked = shifts.reduce((n, sh) => n + overlapMin(s, e, toMinutes(sh.open), toMinutes(sh.close)), 0);
    for (const id of r.tableIds) {
      const prev = out.get(id) ?? { bookedMin: 0, share: 0, bookings: 0 };
      const bookedMin = prev.bookedMin + booked;
      out.set(id, { bookedMin, share: open ? Math.min(1, bookedMin / open) : 0, bookings: prev.bookings + 1 });
    }
  }
  return out;
};

export interface CapacityStep {
  time: string;
  /** Guests whose sitting overlaps this half hour. */
  guests: number;
}

/** Booked guests per half hour across opening hours, against `seats`. */
export const capacityByHalfHour = (
  reservations: Pick<Reservation, 'status' | 'start' | 'durationMin' | 'partySize'>[],
  shifts: Shift[],
  step = 30,
): CapacityStep[] => {
  const live = reservations.filter(counts);
  const out: CapacityStep[] = [];
  for (const sh of [...shifts].sort((a, b) => a.open.localeCompare(b.open))) {
    for (let t = toMinutes(sh.open); t < toMinutes(sh.close); t += step) {
      const guests = live.reduce((n, r) => {
        const s = toMinutes(r.start);
        return overlapMin(s, s + r.durationMin, t, t + step) > 0 ? n + r.partySize : n;
      }, 0);
      out.push({ time: hhmm(t), guests });
    }
  }
  return out;
};

/** The busiest half hour, or null when nothing is booked. */
export const peakOf = (steps: CapacityStep[]) =>
  steps.reduce<CapacityStep | null>((best, s) => (s.guests > (best?.guests ?? 0) ? s : best), null);
