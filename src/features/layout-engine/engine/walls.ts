import { placeFootprint, Shape } from './geometry';
import { OpeningKind, RoomSpec, Vec2, WallOpening, WallSide } from './types';

/**
 * Geometry of doors, windows and passages in a room's outer walls. Pure and
 * free of document operations, so placement checks can use it.
 */

export interface OpeningSpec {
  label: string;
  defaultWidth: number;
  minWidth: number;
  maxWidth: number;
  /** Top of the hole above the floor, before the wall-height limit. */
  height: number;
  /** Bottom of the hole above the floor (windows). */
  sill: number;
  /** Door leaves: 0 for windows and passages. */
  leaves: 0 | 1 | 2;
}

export const OPENING_SPECS: Record<OpeningKind, OpeningSpec> = {
  door: { label: 'Door', defaultWidth: 0.9, minWidth: 0.8, maxWidth: 1.2, height: 2.1, sill: 0, leaves: 1 },
  doubleDoor: {
    label: 'Double door',
    defaultWidth: 1.6,
    minWidth: 1.2,
    maxWidth: 2.4,
    height: 2.1,
    sill: 0,
    leaves: 2,
  },
  window: { label: 'Window', defaultWidth: 1.2, minWidth: 0.6, maxWidth: 4, height: 2.2, sill: 0.9, leaves: 0 },
  opening: { label: 'Open passage', defaultWidth: 1.2, minWidth: 0.8, maxWidth: 4, height: 2.4, sill: 0, leaves: 0 },
};

/** An unknown kind (saved by a newer app) is drawn and checked as an open passage. */
export const openingSpec = (kind: string): OpeningSpec =>
  OPENING_SPECS[kind as OpeningKind] ?? OPENING_SPECS.opening;

export const OPENING_KINDS = Object.keys(OPENING_SPECS) as OpeningKind[];

export const WALL_SIDES: WallSide[] = ['north', 'east', 'south', 'west'];

/** Named from the default camera, which looks at the room from the front. */
export const WALL_LABELS: Record<WallSide, string> = {
  north: 'Back wall',
  east: 'Right wall',
  south: 'Front wall',
  west: 'Left wall',
};

/** Wall kept between an opening and a corner, in meters. */
export const END_MARGIN = 0.3;
/** Wall kept between two openings on the same wall. */
export const OPENING_GAP = 0.3;
/** Depth kept free in front of a door or passage, inside the room. */
export const APPROACH_DEPTH = 1;
/** Openings slide along a wall in this step. */
export const OPENING_STEP = 0.1;

/** Snaps to OPENING_STEP (0.1 m); `+ 0` turns -0 into 0. */
export const snapOffset = (v: number) => Math.round(v * 10) / 10 + 0;

export const wallLength = (room: RoomSpec, side: WallSide) =>
  side === 'north' || side === 'south' ? room.width : room.length;

/** Points into the room. */
export const inwardNormal = (side: WallSide): Vec2 =>
  side === 'north'
    ? { x: 0, z: 1 }
    : side === 'south'
    ? { x: 0, z: -1 }
    : side === 'west'
    ? { x: 1, z: 0 }
    : { x: -1, z: 0 };

/** Direction of growing `offset` along the wall. */
export const wallAxis = (side: WallSide): Vec2 =>
  side === 'north' || side === 'south' ? { x: 1, z: 0 } : { x: 0, z: 1 };

/** Centre of the opening on the wall's inner face line. */
export const openingCenter = (room: RoomSpec, o: Pick<WallOpening, 'side' | 'offset'>): Vec2 => {
  const hw = room.width / 2;
  const hl = room.length / 2;
  switch (o.side) {
    case 'north':
      return { x: o.offset, z: -hl };
    case 'south':
      return { x: o.offset, z: hl };
    case 'west':
      return { x: -hw, z: o.offset };
    default:
      return { x: hw, z: o.offset };
  }
};

/** Top of the hole, kept 0.2 m below the top of the wall. */
export const openingTop = (room: RoomSpec, o: Pick<WallOpening, 'kind'>) =>
  Math.min(openingSpec(o.kind).height, room.wallHeight - 0.2);

/** Length of one door leaf; 0 when the opening has none. */
export const leafLength = (o: Pick<WallOpening, 'kind' | 'width'>) => {
  const leaves = openingSpec(o.kind).leaves;
  return leaves ? o.width / leaves : 0;
};

/**
 * Floor area that must stay free inside the room: the door's swing and the
 * approach to it. Windows have none. A layout aid, not an egress or
 * accessibility rule; those depend on local regulations.
 */
export const openingClearance = (room: RoomSpec, o: WallOpening): Shape | null => {
  if (o.kind === 'window') {
    return null;
  }
  const depth = Math.max(APPROACH_DEPTH, leafLength(o));
  const c = openingCenter(room, o);
  const n = inwardNormal(o.side);
  const along = o.side === 'north' || o.side === 'south';
  return placeFootprint(
    { shape: 'rect', width: along ? o.width : depth, depth: along ? depth : o.width },
    { x: c.x + (n.x * depth) / 2, z: c.z + (n.z * depth) / 2 },
    0,
  );
};

/** Plain-language problem with the opening's size or place on its wall, or null. */
export const fitsWall = (room: RoomSpec, o: WallOpening): string | null => {
  const spec = openingSpec(o.kind);
  const name = spec.label.toLowerCase();
  if (!Number.isFinite(o.width) || o.width < spec.minWidth - 1e-6 || o.width > spec.maxWidth + 1e-6) {
    return `A ${name} is ${spec.minWidth}–${spec.maxWidth} m wide`;
  }
  if (!Number.isFinite(o.offset)) {
    return 'Bad position';
  }
  const half = wallLength(room, o.side) / 2 - END_MARGIN;
  if (Math.abs(o.offset) + o.width / 2 > half + 1e-6) {
    return `Too close to the corner of the ${WALL_LABELS[o.side].toLowerCase()}`;
  }
  if (o.kind === 'window' && openingTop(room, o) - spec.sill < 0.5) {
    return 'The wall is too low for a window';
  }
  return null;
};

export const openingsOverlap = (a: WallOpening, b: WallOpening) =>
  a.side === b.side && Math.abs(a.offset - b.offset) < (a.width + b.width) / 2 + OPENING_GAP - 1e-6;

export const openingLabel = (o: Pick<WallOpening, 'kind' | 'entrance'>) =>
  o.entrance ? 'Entrance' : openingSpec(o.kind).label;

export const describeOpening = (o: WallOpening) =>
  `${openingLabel(o)} · ${WALL_LABELS[o.side].toLowerCase()}`;

/** The wall closest to a floor point, with the point's offset along it. */
export const nearestWall = (room: RoomSpec, p: Vec2): { side: WallSide; offset: number } => {
  const hw = room.width / 2;
  const hl = room.length / 2;
  const d: [WallSide, number][] = [
    ['north', Math.abs(p.z + hl)],
    ['south', Math.abs(p.z - hl)],
    ['west', Math.abs(p.x + hw)],
    ['east', Math.abs(p.x - hw)],
  ];
  d.sort((a, b) => a[1] - b[1]);
  const side = d[0][0];
  return { side, offset: side === 'north' || side === 'south' ? p.x : p.z };
};
