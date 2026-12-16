import { placeFootprint, Shape } from './geometry';
import { FloorZone, ZoneKind } from './types';

/**
 * Geometry and rules of functional zones (kitchen, bar, …). Pure and free of
 * document operations, so placement checks can use it.
 */

export interface ZoneSpec {
  label: string;
  /** Floor tint, chosen to read on light and dark floors. */
  color: string;
  defaultSize: { width: number; depth: number };
  /** Guests can't sit here: a bookable table is refused. */
  staffOnly: boolean;
  /** One line for the inspector. */
  note: string;
}

export const ZONE_SPECS: Record<ZoneKind, ZoneSpec> = {
  kitchen: {
    label: 'Kitchen',
    color: '#E0533D',
    defaultSize: { width: 4, depth: 3 },
    staffOnly: true,
    note: 'Staff only. Bookable tables can’t go here.',
  },
  bar: {
    label: 'Bar',
    color: '#8E5CF0',
    defaultSize: { width: 4, depth: 2 },
    staffOnly: false,
    note: 'Bar and high-top tables can be booked here.',
  },
  reception: {
    label: 'Reception',
    color: '#2F9E8F',
    defaultSize: { width: 2.5, depth: 2 },
    staffOnly: false,
    note: 'Where guests are greeted and seated.',
  },
  restrooms: {
    label: 'Restrooms',
    color: '#3D8BFF',
    defaultSize: { width: 3, depth: 2.5 },
    staffOnly: true,
    note: 'Bookable tables can’t go here.',
  },
  entrance: {
    label: 'Entrance area',
    color: '#E8A317',
    defaultSize: { width: 3, depth: 2 },
    staffOnly: false,
    note: 'Keep it clear so guests can come in.',
  },
};

export const ZONE_KINDS = Object.keys(ZONE_SPECS) as ZoneKind[];

/** An unknown kind (saved by a newer app) is drawn grey with no rules. */
export const zoneSpec = (kind: string): ZoneSpec =>
  ZONE_SPECS[kind as ZoneKind] ?? {
    label: 'Area',
    color: '#8A8F94',
    defaultSize: { width: 3, depth: 3 },
    staffOnly: false,
    note: 'Made with a newer version of the app.',
  };

export const ZONE_LIMITS = { min: 1, max: 20 } as const;
/** Zone sizes change in this step. */
export const ZONE_STEP = 0.5;

export const zoneShape = (z: Pick<FloorZone, 'center' | 'width' | 'depth'>): Shape =>
  placeFootprint({ shape: 'rect', width: z.width, depth: z.depth }, z.center, 0);

export const zonesOverlap = (a: FloorZone, b: FloorZone) =>
  Math.abs(a.center.x - b.center.x) < (a.width + b.width) / 2 - 1e-6 &&
  Math.abs(a.center.z - b.center.z) < (a.depth + b.depth) / 2 - 1e-6;
