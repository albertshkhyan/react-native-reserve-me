import { allTables, isBookable, LayoutDocument } from '@features/layout-engine';
import { snapshotTables } from './availability';
import { shiftsOn } from './hours';
import { hhmm, toMinutes } from './time';
import { BookingProfile, Reservation } from './types';

/* eslint-disable no-bitwise -- integer hashing for the seeded generator below */
/** Small seeded PRNG (mulberry32). */
const prng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  }
  return h >>> 0;
};
/* eslint-enable no-bitwise */

/**
 * Demo bookings for one sample restaurant on one day. Each table is seeded
 * by its immutable id, so table order, numbering and position never change
 * the result. Callers store the output once; later layout edits do not
 * regenerate it. Labelled "Sample guest" — never real people.
 */
export const generateSampleDay = (
  profile: BookingProfile,
  layout: LayoutDocument,
  date: string,
  createdAt: string,
): Reservation[] => {
  const { durationMin, bufferMin } = profile.rules;
  const { shifts } = shiftsOn(profile.weeklyHours, profile.specialDays, date);
  const out: Reservation[] = [];
  const tables = allTables(layout)
    .filter(t => isBookable(t.table))
    .sort((a, b) => a.object.id.localeCompare(b.object.id));
  for (const { object, table } of tables) {
    const rand = prng(hash(`${profile.id}:${date}:${object.id}`));
    let sitting = 0;
    for (const shift of shifts) {
      const close = toMinutes(shift.close);
      let cursor = toMinutes(shift.open) + Math.floor(rand() * 4) * 30;
      while (cursor + durationMin <= close && sitting < 4) {
        if (rand() < 0.55) {
          const party = Math.max(
            table.minParty,
            Math.min(table.maxParty, table.minParty + Math.floor(rand() * (table.maxParty - table.minParty + 1))),
          );
          const cancelled = rand() < 0.07;
          out.push({
            id: `sample-${profile.id}-${date}-${object.id}-${sitting}`,
            restaurantId: profile.id,
            source: 'sample',
            tableIds: [object.id],
            tables: snapshotTables(layout, [object.id]),
            date,
            start: hhmm(cursor),
            durationMin,
            bufferMin,
            partySize: party,
            status: cancelled ? 'cancelled' : 'confirmed',
            guestLabel: `Sample guest ${String((hash(`${date}${object.id}${sitting}`) % 900) + 100)}`,
            createdAt,
            updatedAt: createdAt,
            history: [{ status: cancelled ? 'cancelled' : 'confirmed', at: createdAt, by: 'system' }],
          });
          sitting++;
        }
        cursor += durationMin + bufferMin + 15 + Math.floor(rand() * 3) * 30;
      }
    }
  }
  return out.sort(
    (a, b) => a.start.localeCompare(b.start) || a.tables[0].number - b.tables[0].number,
  );
};
