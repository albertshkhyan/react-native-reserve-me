import { findAsset } from '../assets/registry';
import { distance } from './geometry';
import { footprintBounds } from './selection';
import { Floor, PlacedObject, Vec2 } from './types';

/**
 * Alignment guides and object snapping while dragging, and point snapping
 * for the measuring tool. All of it is a layout aid: nothing here is a
 * survey, a building-code or an accessibility check.
 */

/** A guide line of constant `axis` (x = a line running along z), from `from` to `to` on the other axis. */
export interface Guide {
  axis: 'x' | 'z';
  value: number;
  from: number;
  to: number;
  kind: 'centre' | 'edge';
}

/** How close (m) an edge or centre must come to another's to snap onto it. Under half the 0.25 m grid. */
export const GUIDE_SNAP = 0.12;

const round2 = (v: number) => Math.round(v * 100) / 100 + 0;

interface Feature {
  v: number;
  kind: 'centre' | 'edge';
}

const features = (min: number, centre: number, max: number): Feature[] => [
  { v: min, kind: 'edge' },
  { v: centre, kind: 'centre' },
  { v: max, kind: 'edge' },
];

/**
 * Nudges `candidate` (at most GUIDE_SNAP per axis) so one of its edges or its
 * centre lines up with another item's edge or centre, and returns the guides
 * to draw. Centres only match centres and edges only edges. `ignore` lists
 * items moving with the candidate.
 */
export const alignToNeighbours = (
  floor: Floor,
  candidate: PlacedObject,
  ignore: string[] = [],
): { position: Vec2; guides: Guide[] } => {
  const cb = footprintBounds(candidate);
  if (!cb) {
    return { position: candidate.position, guides: [] };
  }
  type Match = { shift: number; value: number; kind: Feature['kind']; other: PlacedObject };
  const best: Record<'x' | 'z', Match | null> = { x: null, z: null };
  for (const other of floor.objects) {
    if (other.id === candidate.id || ignore.includes(other.id) || !findAsset(other.assetId)) {
      continue;
    }
    const ob = footprintBounds(other);
    if (!ob) {
      continue;
    }
    const axes = [
      ['x', features(cb.minX, candidate.position.x, cb.maxX), features(ob.minX, other.position.x, ob.maxX)],
      ['z', features(cb.minZ, candidate.position.z, cb.maxZ), features(ob.minZ, other.position.z, ob.maxZ)],
    ] as const;
    for (const [axis, mine, theirs] of axes) {
      for (const a of mine) {
        for (const b of theirs) {
          if (a.kind !== b.kind) {
            continue;
          }
          const shift = b.v - a.v;
          const current = best[axis];
          if (
            Math.abs(shift) <= GUIDE_SNAP + 1e-9 &&
            (!current ||
              Math.abs(shift) < Math.abs(current.shift) - 1e-9 ||
              // Same shift: prefer a centre match, then the nearer item.
              (Math.abs(Math.abs(shift) - Math.abs(current.shift)) < 1e-9 &&
                (b.kind === 'centre' && current.kind === 'edge' ||
                  (b.kind === current.kind &&
                    distance(other.position, candidate.position) <
                      distance(current.other.position, candidate.position)))))
          ) {
            best[axis] = { shift, value: b.v, kind: b.kind, other };
          }
        }
      }
    }
  }
  const position = {
    x: round2(candidate.position.x + (best.x?.shift ?? 0)),
    z: round2(candidate.position.z + (best.z?.shift ?? 0)),
  };
  const guides: Guide[] = [];
  const moved = footprintBounds({ ...candidate, position })!;
  for (const axis of ['x', 'z'] as const) {
    const m = best[axis];
    if (!m) {
      continue;
    }
    const ob = footprintBounds(m.other)!;
    const [lo, hi] = axis === 'x' ? [Math.min(moved.minZ, ob.minZ), Math.max(moved.maxZ, ob.maxZ)] : [Math.min(moved.minX, ob.minX), Math.max(moved.maxX, ob.maxX)];
    guides.push({ axis, value: round2(m.value), from: round2(lo), to: round2(hi), kind: m.kind });
  }
  return { position, guides };
};

/** How close (m) a measuring point must be to a wall or an item's centre to snap onto it. */
export const MEASURE_SNAP = 0.2;

/**
 * Where a measuring tap lands: kept inside the room, snapped onto a wall or
 * an item's centre when within MEASURE_SNAP, otherwise to 5 cm.
 */
export const measurePoint = (floor: Floor, p: Vec2): Vec2 => {
  const hw = floor.room.width / 2;
  const hl = floor.room.length / 2;
  let x = Math.max(-hw, Math.min(hw, p.x));
  let z = Math.max(-hl, Math.min(hl, p.z));
  let nearest: Vec2 | null = null;
  for (const o of floor.objects) {
    if (findAsset(o.assetId) && distance(o.position, { x, z }) <= MEASURE_SNAP + 1e-9) {
      if (!nearest || distance(o.position, { x, z }) < distance(nearest, { x, z })) {
        nearest = o.position;
      }
    }
  }
  if (nearest) {
    return { ...nearest };
  }
  const snapWall = (v: number, half: number) =>
    half - Math.abs(v) <= MEASURE_SNAP ? Math.sign(v) * half : Math.round(v * 20) / 20;
  x = snapWall(x, hw) + 0;
  z = snapWall(z, hl) + 0;
  return { x, z };
};

/** "2.35 m" */
export const formatDistance = (a: Vec2, b: Vec2) => `${distance(a, b).toFixed(2)} m`;
