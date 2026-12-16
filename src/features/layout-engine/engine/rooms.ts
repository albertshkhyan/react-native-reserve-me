import { findAsset } from '../assets/registry';
import { createId } from './ids';
import { DEFAULT_ROOM, getFloor, touch, updateFloor } from './document';
import { objectShapes, roomBounds } from './placement';
import { shapeInsideBounds } from './geometry';
import { Floor, FloorKind, LayoutDocument, ROOM_LIMITS, RoomSpec } from './types';
import { OpResult } from './tableOps';
import { checkOpening, openingsOf } from './openings';
import { WALL_LABELS, openingLabel } from './walls';
import { zonesOf } from './zoneOps';
import { zoneSpec } from './areas';

/** Plain-language problem with a room size, or null when it is allowed. */
export const validateRoomSize = (width: number, length: number): string | null => {
  const w = ROOM_LIMITS.width;
  const l = ROOM_LIMITS.length;
  if (!Number.isFinite(width) || width < w.min || width > w.max) {
    return `Width must be between ${w.min} and ${w.max} m`;
  }
  if (!Number.isFinite(length) || length < l.min || length > l.max) {
    return `Length must be between ${l.min} and ${l.max} m`;
  }
  return null;
};

/** Ids of objects (with their chairs) that would stick out of `room`. */
export const objectsOutside = (floor: Floor, room: RoomSpec): string[] => {
  const b = roomBounds(room);
  return floor.objects
    .filter(o => {
      const asset = findAsset(o.assetId);
      return asset && !objectShapes(o, asset).every(s => shapeInsideBounds(s, b));
    })
    .map(o => o.id);
};

/** Resizes a room; refused when the size is out of range or items would end up outside. */
export const resizeRoom = (
  doc: LayoutDocument,
  floorId: string,
  width: number,
  length: number,
): OpResult & { outside?: string[] } => {
  const error = validateRoomSize(width, length);
  if (error) {
    return { ok: false, error };
  }
  const floor = getFloor(doc, floorId);
  const room = { ...floor.room, width, length };
  const outside = objectsOutside(floor, room);
  if (outside.length) {
    return {
      ok: false,
      error: `${outside.length} ${outside.length === 1 ? 'item would' : 'items would'} be outside the walls. Move ${outside.length === 1 ? 'it' : 'them'} in first.`,
      outside,
    };
  }
  // Openings keep their offset from the wall's middle; each must still fit.
  const resized = { ...floor, room };
  for (const o of openingsOf(floor)) {
    const problem = checkOpening(resized, o);
    if (problem) {
      return {
        ok: false,
        error: `The ${openingLabel(o).toLowerCase()} on the ${WALL_LABELS[o.side].toLowerCase()} wouldn’t fit (${problem.charAt(0).toLowerCase()}${problem.slice(1)}). Move it first.`,
      };
    }
  }
  for (const z of zonesOf(floor)) {
    if (
      Math.abs(z.center.x) + z.width / 2 > room.width / 2 + 1e-6 ||
      Math.abs(z.center.z) + z.depth / 2 > room.length / 2 + 1e-6
    ) {
      return {
        ok: false,
        error: `The ${zoneSpec(z.kind).label.toLowerCase()} area would be outside the walls. Move or shrink it first.`,
      };
    }
  }
  return { ok: true, doc: updateFloor(doc, floor.id, f => ({ ...f, room })) };
};

/**
 * Sets the ceiling (wall) height, rounded to 0.1 m. Refused outside
 * ROOM_LIMITS.wallHeight, or when a door or window would no longer fit.
 */
export const setWallHeight = (doc: LayoutDocument, floorId: string, height: number): OpResult => {
  const limits = ROOM_LIMITS.wallHeight;
  const h = Math.round(height * 10) / 10;
  if (!Number.isFinite(h) || h < limits.min - 1e-6 || h > limits.max + 1e-6) {
    return { ok: false, error: `Ceiling height must be between ${limits.min} and ${limits.max} m` };
  }
  const floor = getFloor(doc, floorId);
  const room = { ...floor.room, wallHeight: h };
  const resized = { ...floor, room };
  for (const o of openingsOf(floor)) {
    const problem = checkOpening(resized, o);
    if (problem) {
      return {
        ok: false,
        error: `The ${openingLabel(o).toLowerCase()} on the ${WALL_LABELS[o.side].toLowerCase()} wouldn’t fit (${problem.charAt(0).toLowerCase()}${problem.slice(1)}).`,
      };
    }
  }
  const tall = floor.objects.find(o => {
    const asset = findAsset(o.assetId);
    return asset && !asset.fullHeight && asset.height > h;
  });
  if (tall) {
    return { ok: false, error: `${findAsset(tall.assetId)!.name} is taller than ${h} m` };
  }
  return { ok: true, doc: updateFloor(doc, floor.id, f => ({ ...f, room })) };
};

export const FLOOR_KINDS: { id: FloorKind; label: string }[] = [
  { id: 'indoor', label: 'Dining room' },
  { id: 'terrace', label: 'Terrace' },
  { id: 'vip', label: 'VIP room' },
];

export const addFloor = (
  doc: LayoutDocument,
  input: { name: string; kind: FloorKind; width: number; length: number },
): OpResult & { id?: string } => {
  const error = validateRoomSize(input.width, input.length);
  if (error) {
    return { ok: false, error };
  }
  const name = input.name.trim();
  if (!name) {
    return { ok: false, error: 'Name the room' };
  }
  if (doc.floors.length >= 6) {
    return { ok: false, error: 'At most 6 rooms per restaurant' };
  }
  const floor: Floor = {
    id: createId('floor'),
    name,
    kind: input.kind,
    room: {
      ...DEFAULT_ROOM,
      width: input.width,
      length: input.length,
      floorMaterial: input.kind === 'terrace' ? 'terracotta' : DEFAULT_ROOM.floorMaterial,
    },
    objects: [],
  };
  return { ok: true, doc: touch({ ...doc, floors: [...doc.floors, floor] }), id: floor.id };
};

export const renameFloor = (doc: LayoutDocument, floorId: string, name: string): OpResult => {
  const n = name.trim();
  if (!n) {
    return { ok: false, error: 'Name the room' };
  }
  return { ok: true, doc: updateFloor(doc, floorId, f => ({ ...f, name: n })) };
};

/** Removes an empty room. Rooms with items must be cleared first. */
export const removeFloor = (doc: LayoutDocument, floorId: string): OpResult => {
  if (doc.floors.length <= 1) {
    return { ok: false, error: 'A restaurant keeps at least one room' };
  }
  const floor = doc.floors.find(f => f.id === floorId);
  if (!floor) {
    return { ok: false, error: 'Room not found' };
  }
  if (floor.objects.length) {
    return { ok: false, error: 'Remove the items in this room first' };
  }
  return { ok: true, doc: touch({ ...doc, floors: doc.floors.filter(f => f.id !== floorId) }) };
};
