import {
  Reservation,
  toMinutes,
  LayoutDocument,
} from '@features/layout-engine';
import { Restaurant } from '../types';

/* eslint-disable no-bitwise -- integer hashing for the seeded generator below */
/** Small seeded PRNG (mulberry32) so a given day always yields the same bookings. */
const prng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  }
  return h >>> 0;
};
/* eslint-enable no-bitwise */

const hhmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

const DURATION = 90;

/**
 * Generated demo bookings for one sample restaurant on one day, relative to
 * `today`. They are labelled "Sample guest" and are not real people or real
 * trading figures.
 */
export const sampleReservationsForDay = (
  restaurant: Restaurant,
  layout: LayoutDocument,
  date: string,
  today: string,
  now: string,
): Reservation[] => {
  const rand = prng(hash(`${restaurant.id}:${date}`));
  const open = toMinutes(restaurant.hours.open);
  const lastSeating = toMinutes(restaurant.hours.close) - DURATION;
  const tables = layout.floors.flatMap(f => f.objects).filter(o => o.table?.reservable);
  const out: Reservation[] = [];
  let n = 0;
  for (const t of tables) {
    // Two possible sittings per table; each is booked with some probability.
    let cursor = open + Math.floor(rand() * 4) * 30;
    for (let sitting = 0; sitting < 3 && cursor <= lastSeating; sitting++) {
      if (rand() < 0.55) {
        const start = cursor;
        const table = t.table!;
        const party = Math.max(1, Math.min(table.maxParty, 1 + Math.floor(rand() * table.maxParty)));
        let status: Reservation['status'] = 'confirmed';
        if (rand() < 0.07) {
          status = 'cancelled';
        } else if (date < today || (date === today && toMinutes(now) >= start)) {
          status = 'seated';
        }
        n++;
        out.push({
          id: `${restaurant.id}-${date}-${n}`,
          restaurantId: restaurant.id,
          tableNumber: table.number,
          date,
          start: hhmm(start),
          durationMin: DURATION,
          partySize: party,
          status,
          guestLabel: `Sample guest ${String((hash(`${date}${n}`) % 900) + 100)}`,
        });
      }
      cursor += DURATION + 30 + Math.floor(rand() * 3) * 30;
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start) || a.tableNumber - b.tableNumber);
};
