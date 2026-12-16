import { buildLayout, cornerDecor, LayoutDocument } from '@features/layout-engine';
import { DEFAULT_RULES, Shift, WeeklyHours } from '@features/booking';
import { Restaurant, RESTAURANT_SCHEMA_VERSION } from '../model';

const OWNER_WITH_SAMPLES = 'acct-admin';

const repeat = (pattern: string[], count: number) =>
  Array.from({ length: count }, (_, i) => pattern[i % pattern.length]);

const week = (day: (weekday: number) => Shift[]): WeeklyHours =>
  Array.from({ length: 7 }, (_, d) => day(d));

type SampleBase = Omit<Restaurant, 'createdAt' | 'updatedAt' | 'timeZone'>;

const base = (r: Pick<Restaurant, 'id' | 'name' | 'cuisine' | 'description' | 'weeklyHours'>): SampleBase => ({
  schemaVersion: RESTAURANT_SCHEMA_VERSION,
  ownerId: OWNER_WITH_SAMPLES,
  address: 'Sample address (demo data)',
  phone: '',
  email: '',
  status: 'published',
  specialDays: [],
  booking: { ...DEFAULT_RULES },
  isSample: true,
  ...r,
});

/**
 * The three sample restaurants. Names, addresses and bookings are demo data,
 * labelled as such wherever they appear; they are not real venues.
 */
export const SAMPLES: { restaurant: SampleBase; layout: (id: string) => LayoutDocument }[] = [
  {
    restaurant: base({
      id: 'rest-aurora',
      name: 'Aurora Dining',
      cuisine: 'Modern European',
      description: 'Sample restaurant with lunch and dinner service (demo data).',
      weeklyHours: week(() => [
        { open: '12:00', close: '15:30' },
        { open: '17:30', close: '23:00' },
      ]),
    }),
    layout: id =>
      buildLayout(id, {
        room: { width: 15, length: 20 },
        floorMaterial: 'darkWalnut',
        tables: repeat(['table.round.small', 'table.square', 'table.rect', 'table.square'], 20),
        pitch: { x: 3.25, z: 3.5 },
        extras: [...cornerDecor(15, 20), { assetId: 'decor.rug', at: { x: 0, z: 0 } }],
      }),
  },
  {
    restaurant: base({
      id: 'rest-verde',
      name: 'Verde Cafe',
      cuisine: 'Cafe & brunch',
      description: 'Sample cafe open for breakfast and lunch (demo data).',
      weeklyHours: week(() => [{ open: '08:00', close: '18:00' }]),
    }),
    layout: id =>
      buildLayout(id, {
        room: { width: 12, length: 14 },
        floorMaterial: 'terracotta',
        tables: repeat(['table.round.small', 'table.square'], 12),
        pitch: { x: 2.75, z: 3 },
        extras: [...cornerDecor(12, 14), { assetId: 'seating.sofa', at: { x: 0, z: 6.2 } }],
      }),
  },
  {
    restaurant: base({
      id: 'rest-skyline',
      name: 'Skyline Terrace',
      cuisine: 'Grill & cocktails',
      description: 'Sample evening grill, closed on Mondays (demo data).',
      weeklyHours: week(d => (d === 1 ? [] : [{ open: '17:00', close: '23:30' }])),
    }),
    layout: id =>
      buildLayout(id, {
        room: { width: 18, length: 24 },
        floorMaterial: 'concrete',
        tables: repeat(['table.rect', 'table.round.large', 'table.square', 'table.round.small'], 25),
        pitch: { x: 3.4, z: 3.75 },
        extras: cornerDecor(18, 24),
      }),
  },
];
