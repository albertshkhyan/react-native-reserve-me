import { getFloor, updateFloor } from './document';
import { separation } from './geometry';
import { createId } from './ids';
import { objectShapes } from './placement';
import { findAsset } from '../assets/registry';
import { snapPosition } from './snapping';
import { tableLabel } from './tables';
import { OpResult } from './tableOps';
import { Floor, FloorZone, LayoutDocument, Vec2, ZoneKind } from './types';
import { ZONE_LIMITS, ZONE_STEP, zoneShape, zoneSpec, zonesOverlap } from './areas';

/** Pure document operations on functional zones. */

export const zonesOf = (floor: Floor): FloorZone[] => floor.zones ?? [];

export const findZone = (floor: Floor, id: string | null | undefined) =>
  id ? zonesOf(floor).find(z => z.id === id) : undefined;

/** Bookable tables standing (chairs included) in a staff-only zone. */
export const bookableTablesIn = (floor: Floor, z: FloorZone) => {
  if (!zoneSpec(z.kind).staffOnly) {
    return [];
  }
  const area = zoneShape(z);
  return floor.objects.filter(o => {
    const asset = findAsset(o.assetId);
    return (
      o.table?.reservable &&
      asset &&
      objectShapes(o, asset).some(s => separation(s, area) < -1e-6)
    );
  });
};

/** Plain-language reason the zone can't be where it is on `floor`, or null. */
export const checkZone = (floor: Floor, z: FloorZone): string | null => {
  const { min, max } = ZONE_LIMITS;
  if (![z.width, z.depth].every(v => Number.isFinite(v) && v >= min - 1e-6 && v <= max + 1e-6)) {
    return `An area is ${min}–${max} m on each side`;
  }
  const r = floor.room;
  if (
    Math.abs(z.center.x) + z.width / 2 > r.width / 2 + 1e-6 ||
    Math.abs(z.center.z) + z.depth / 2 > r.length / 2 + 1e-6
  ) {
    return 'Outside the room';
  }
  const other = zonesOf(floor).find(o => o.id !== z.id && zonesOverlap(o, z));
  if (other) {
    return `Overlaps the ${zoneSpec(other.kind).label.toLowerCase()}`;
  }
  const tables = bookableTablesIn(floor, z);
  if (tables.length) {
    return `${tableLabel(tables[0].table!)} is bookable and stands here`;
  }
  return null;
};

const withZones = (doc: LayoutDocument, floorId: string, zones: FloorZone[]) =>
  updateFloor(doc, floorId, f => ({ ...f, zones }));

/** Adds a zone of its default size at the free spot nearest `near`. */
export const addZone = (
  doc: LayoutDocument,
  floorId: string | undefined,
  kind: ZoneKind,
  near: Vec2 = { x: 0, z: 0 },
): OpResult & { id?: string } => {
  const floor = getFloor(doc, floorId);
  const spec = zoneSpec(kind);
  const width = Math.min(spec.defaultSize.width, floor.room.width);
  const depth = Math.min(spec.defaultSize.depth, floor.room.length);
  const hx = (floor.room.width - width) / 2;
  const hz = (floor.room.length - depth) / 2;
  const spots: Vec2[] = [];
  for (let x = -hx; x <= hx + 1e-6; x += ZONE_STEP) {
    for (let z = -hz; z <= hz + 1e-6; z += ZONE_STEP) {
      spots.push({ x, z });
    }
  }
  spots.sort(
    (a, b) => Math.hypot(a.x - near.x, a.z - near.z) - Math.hypot(b.x - near.x, b.z - near.z),
  );
  const id = createId('zone');
  for (const center of spots) {
    const zone: FloorZone = { id, kind, center: { x: center.x + 0, z: center.z + 0 }, width, depth };
    if (!checkZone(floor, zone)) {
      return { ok: true, doc: withZones(doc, floor.id, [...zonesOf(floor), zone]), id };
    }
  }
  return { ok: false, error: `No free space for the ${spec.label.toLowerCase()}` };
};

export type ZonePatch = Partial<Pick<FloorZone, 'center' | 'width' | 'depth'>>;

/** Moves or resizes a zone; refused with a reason when it wouldn't fit. */
export const updateZone = (
  doc: LayoutDocument,
  floorId: string | undefined,
  id: string,
  patch: ZonePatch,
): OpResult => {
  const floor = getFloor(doc, floorId);
  const current = findZone(floor, id);
  if (!current) {
    return { ok: false, error: 'Area not found' };
  }
  const next: FloorZone = { ...current, ...patch };
  next.width = Math.round(next.width / ZONE_STEP) * ZONE_STEP;
  next.depth = Math.round(next.depth / ZONE_STEP) * ZONE_STEP;
  next.center = snapPosition(next.center);
  const error = checkZone(floor, next);
  if (error) {
    return { ok: false, error };
  }
  return { ok: true, doc: withZones(doc, floor.id, zonesOf(floor).map(z => (z.id === id ? next : z))) };
};

export const removeZone = (doc: LayoutDocument, floorId: string | undefined, id: string): OpResult => {
  const floor = getFloor(doc, floorId);
  if (!findZone(floor, id)) {
    return { ok: false, error: 'Area not found' };
  }
  return { ok: true, doc: withZones(doc, floor.id, zonesOf(floor).filter(z => z.id !== id)) };
};
