import { AssetDefinition } from '../assets/registry';
import { add, rotate } from './geometry';
import { PlacedObject, Vec2 } from './types';

/** Space one seated guest needs along a table edge, in meters. */
export const SEAT_WIDTH = 0.55;
/** How far a chair's centre sits outside the table edge. */
export const CHAIR_OFFSET = 0.32;
/** Depth a chair adds around a table, used for the table's collision footprint. */
export const CHAIR_DEPTH = 0.55;

export interface ChairPlacement {
  /** World position of the chair centre. */
  position: Vec2;
  /** Rotation so the chair faces the table. */
  rotation: number;
}

/** How many chairs physically fit around a table, before the asset's own cap. */
export const physicalChairCapacity = (asset: AssetDefinition): number => {
  const fp = asset.footprint;
  if (fp.shape === 'circle') {
    const ring = 2 * Math.PI * (fp.radius + CHAIR_OFFSET);
    return Math.max(1, Math.floor(ring / SEAT_WIDTH));
  }
  const long = Math.max(fp.width, fp.depth);
  const short = Math.min(fp.width, fp.depth);
  return (
    2 * Math.max(1, Math.floor(long / SEAT_WIDTH)) +
    2 * Math.floor(short / SEAT_WIDTH)
  );
};

export const maxChairs = (asset: AssetDefinition): number =>
  Math.min(asset.chairs?.max ?? 0, physicalChairCapacity(asset));

export const clampChairCount = (asset: AssetDefinition, count: number) => {
  const rule = asset.chairs;
  if (!rule) {
    return 0;
  }
  return Math.max(rule.min, Math.min(maxChairs(asset), Math.round(count)));
};

/** Chair positions in the table's local frame (table at origin, rotation 0). */
export const localChairLayout = (
  asset: AssetDefinition,
  count: number,
): ChairPlacement[] => {
  const n = clampChairCount(asset, count);
  const fp = asset.footprint;
  if (n === 0) {
    return [];
  }
  if (fp.shape === 'circle') {
    const r = fp.radius + CHAIR_OFFSET;
    // Start at the "front" (−z) so two chairs face each other across the table.
    return Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const position = { x: Math.cos(a) * r, z: Math.sin(a) * r };
      // Face the centre: the chair's local +z points at the table.
      return { position, rotation: Math.atan2(-position.x, -position.z) };
    });
  }

  // Rectangular: fill the two long sides first (alternating), then the ends.
  const alongX = fp.width >= fp.depth;
  const long = alongX ? fp.width : fp.depth;
  const short = alongX ? fp.depth : fp.width;
  const perLong = Math.max(1, Math.floor(long / SEAT_WIDTH));
  const perShort = Math.floor(short / SEAT_WIDTH);
  const sides = [0, 0, 0, 0]; // long A, long B, end A, end B
  let left = n;
  for (let i = 0; left > 0 && i < perLong * 2; i++, left--) {
    sides[i % 2]++;
  }
  for (let i = 0; left > 0 && i < perShort * 2; i++, left--) {
    sides[2 + (i % 2)]++;
  }

  const out: ChairPlacement[] = [];
  const spread = (k: number, span: number) =>
    Array.from({ length: k }, (_, i) => -span / 2 + (span * (i + 0.5)) / k);

  const halfLong = long / 2;
  const halfShort = short / 2;
  const push = (u: number, v: number) => {
    // (u along the long axis, v across). Map back to x/z.
    const position = alongX ? { x: u, z: v } : { x: v, z: u };
    out.push({ position, rotation: Math.atan2(-position.x, -position.z) });
  };
  spread(sides[0], long).forEach(u => push(u, -(halfShort + CHAIR_OFFSET)));
  spread(sides[1], long).forEach(u => push(u, halfShort + CHAIR_OFFSET));
  spread(sides[2], short).forEach(v => push(-(halfLong + CHAIR_OFFSET), v));
  spread(sides[3], short).forEach(v => push(halfLong + CHAIR_OFFSET, v));
  return out;
};

/** Chairs for a placed table, in world space. */
export const chairsForTable = (
  object: PlacedObject,
  asset: AssetDefinition,
): ChairPlacement[] =>
  localChairLayout(asset, object.table?.chairCount ?? 0).map(c => ({
    position: add(rotate(c.position, object.rotation), object.position),
    rotation: c.rotation + object.rotation,
  }));
