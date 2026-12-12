import { getAsset } from '../assets/registry';
import { clampChairCount } from './chairs';
import { createId } from './ids';
import { defaultMinParty, newTableConfig } from './tables';
import { checkPlacement, roomBounds } from './placement';
import { GRID_STEP, snapPosition, snapRotation } from './snapping';
import {
  Floor,
  LAYOUT_SCHEMA_VERSION,
  LayoutDocument,
  MaterialId,
  PlacedObject,
  RoomSpec,
  TimeOfDay,
  Vec2,
} from './types';

/**
 * Pure operations on a LayoutDocument. Every function returns a new document
 * and leaves its input untouched, so any earlier document can be kept as an
 * undo snapshot.
 */

export const DEFAULT_ROOM: RoomSpec = {
  width: 15,
  length: 20,
  wallHeight: 3,
  floorMaterial: 'lightOak',
  wallMaterial: 'linen',
};

export const createLayout = (
  restaurantId: string,
  room: Partial<RoomSpec> = {},
): LayoutDocument => ({
  schemaVersion: LAYOUT_SCHEMA_VERSION,
  id: createId('layout'),
  restaurantId,
  floors: [
    {
      id: createId('floor'),
      name: 'Main room',
      kind: 'indoor',
      room: { ...DEFAULT_ROOM, ...room },
      objects: [],
    },
  ],
  environment: { timeOfDay: 'day' },
  combinations: [],
  nextTableNumber: 1,
  updatedAt: new Date().toISOString(),
});

export const touch = (doc: LayoutDocument): LayoutDocument => ({
  ...doc,
  updatedAt: new Date().toISOString(),
});

export const getFloor = (doc: LayoutDocument, floorId?: string): Floor =>
  doc.floors.find(f => f.id === floorId) ?? doc.floors[0];

export const getObject = (
  doc: LayoutDocument,
  objectId: string,
  floorId?: string,
): PlacedObject | undefined =>
  getFloor(doc, floorId).objects.find(o => o.id === objectId);

export const updateFloor = (
  doc: LayoutDocument,
  floorId: string | undefined,
  update: (floor: Floor) => Floor,
): LayoutDocument => {
  const target = getFloor(doc, floorId);
  return touch({
    ...doc,
    floors: doc.floors.map(f => (f.id === target.id ? update(f) : f)),
  });
};

export const updateObject = (
  doc: LayoutDocument,
  objectId: string,
  update: (o: PlacedObject) => PlacedObject,
  floorId?: string,
) =>
  updateFloor(doc, floorId, floor => ({
    ...floor,
    objects: floor.objects.map(o => (o.id === objectId ? update(o) : o)),
  }));

/** Builds (but does not insert) a new object for an asset. */
export const makeObject = (
  doc: LayoutDocument,
  assetId: string,
  position: Vec2,
  rotation = 0,
): PlacedObject => {
  const asset = getAsset(assetId);
  const object: PlacedObject = {
    id: createId('obj'),
    assetId,
    position: snapPosition(position),
    rotation: snapRotation(rotation, asset.rotationStep),
    material: asset.defaultMaterial,
  };
  if (asset.chairs) {
    const chairCount = clampChairCount(asset, asset.chairs.default);
    object.table = newTableConfig(doc.nextTableNumber, chairCount);
  }
  return object;
};

export const addObject = (
  doc: LayoutDocument,
  object: PlacedObject,
  floorId?: string,
): LayoutDocument => {
  const next = updateFloor(doc, floorId, floor => ({
    ...floor,
    objects: [...floor.objects, object],
  }));
  return object.table
    ? {
        ...next,
        nextTableNumber: Math.max(next.nextTableNumber, object.table.number + 1),
      }
    : next;
};

export const moveObject = (
  doc: LayoutDocument,
  objectId: string,
  position: Vec2,
  floorId?: string,
) =>
  updateObject(doc, objectId, o => ({ ...o, position: snapPosition(position) }), floorId);

export const rotateObject = (
  doc: LayoutDocument,
  objectId: string,
  rotation: number,
  floorId?: string,
) =>
  updateObject(
    doc,
    objectId,
    o => ({ ...o, rotation: snapRotation(rotation, getAsset(o.assetId).rotationStep) }),
    floorId,
  );

/** Moves and rotates in one step, for a single undoable drag commit. */
export const transformObject = (
  doc: LayoutDocument,
  objectId: string,
  position: Vec2,
  rotation: number,
  floorId?: string,
) =>
  updateObject(
    doc,
    objectId,
    o => ({
      ...o,
      position: snapPosition(position),
      rotation: snapRotation(rotation, getAsset(o.assetId).rotationStep),
    }),
    floorId,
  );

export const setChairCount = (
  doc: LayoutDocument,
  objectId: string,
  count: number,
  floorId?: string,
) =>
  updateObject(
    doc,
    objectId,
    o => {
      if (!o.table) {
        return o;
      }
      const chairCount = clampChairCount(getAsset(o.assetId), count);
      const minParty = o.table.minPartyCustom
        ? Math.min(o.table.minParty, chairCount)
        : defaultMinParty(chairCount);
      return {
        ...o,
        table: { ...o.table, chairCount, minParty, maxParty: chairCount },
      };
    },
    floorId,
  );

export const setObjectMaterial = (
  doc: LayoutDocument,
  objectId: string,
  material: MaterialId,
  floorId?: string,
) => updateObject(doc, objectId, o => ({ ...o, material }), floorId);

export const setReservable = (
  doc: LayoutDocument,
  objectId: string,
  reservable: boolean,
  floorId?: string,
) =>
  updateObject(
    doc,
    objectId,
    o => (o.table ? { ...o, table: { ...o.table, reservable } } : o),
    floorId,
  );

/** Removes an object; a deleted table also leaves every combination it was in. */
export const deleteObject = (
  doc: LayoutDocument,
  objectId: string,
  floorId?: string,
) => {
  const next = updateFloor(doc, floorId, floor => ({
    ...floor,
    objects: floor.objects.filter(o => o.id !== objectId),
  }));
  return doc.combinations.some(c => c.tableIds.includes(objectId))
    ? { ...next, combinations: next.combinations.filter(c => !c.tableIds.includes(objectId)) }
    : next;
};

export const setFloorMaterial = (
  doc: LayoutDocument,
  material: MaterialId,
  floorId?: string,
) =>
  updateFloor(doc, floorId, floor => ({
    ...floor,
    room: { ...floor.room, floorMaterial: material },
  }));

/** Plain day or night; clears any lighting preset. */
export const setTimeOfDay = (doc: LayoutDocument, timeOfDay: TimeOfDay) =>
  touch({ ...doc, environment: { timeOfDay } });

/**
 * Nearest grid spot to `preferred` where the object fits, searched in rings
 * outwards. Returns a 'valid' spot when one exists, else the first 'warning'
 * spot, else null.
 */
export const findFreeSpot = (
  floor: Floor,
  candidate: PlacedObject,
  preferred: Vec2,
  maxRadius = 12,
): Vec2 | null => {
  const b = roomBounds(floor.room);
  const start = snapPosition(preferred);
  let fallback: Vec2 | null = null;
  const steps = Math.ceil(maxRadius / GRID_STEP);
  for (let ring = 0; ring <= steps; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) {
          continue;
        }
        const p = { x: start.x + i * GRID_STEP, z: start.z + j * GRID_STEP };
        if (p.x < b.minX || p.x > b.maxX || p.z < b.minZ || p.z > b.maxZ) {
          continue;
        }
        const check = checkPlacement(floor, { ...candidate, position: p });
        if (check.validity === 'valid') {
          return p;
        }
        if (check.validity === 'warning' && !fallback) {
          fallback = p;
        }
      }
    }
    // A warning spot within a few rings beats walking much further away.
    if (fallback && ring >= 4) {
      return fallback;
    }
  }
  return fallback;
};

/**
 * Copies an object next to the original. Tables get the next free number.
 * Returns the new document and the copy's id, or null when nothing fits.
 */
export const duplicateObject = (
  doc: LayoutDocument,
  objectId: string,
  floorId?: string,
): { doc: LayoutDocument; id: string } | null => {
  const floor = getFloor(doc, floorId);
  const source = floor.objects.find(o => o.id === objectId);
  if (!source) {
    return null;
  }
  const copy: PlacedObject = {
    ...source,
    id: createId('obj'),
    table: source.table
      ? { ...source.table, number: doc.nextTableNumber, name: undefined }
      : undefined,
  };
  if (!copy.table) {
    delete copy.table;
  }
  const asset = getAsset(source.assetId);
  const reach =
    asset.footprint.shape === 'circle'
      ? asset.footprint.radius * 2
      : Math.max(asset.footprint.width, asset.footprint.depth);
  const spot = findFreeSpot(floor, copy, {
    x: source.position.x + reach + 1,
    z: source.position.z,
  });
  if (!spot) {
    return null;
  }
  return { doc: addObject(doc, { ...copy, position: spot }, floor.id), id: copy.id };
};

export interface LayoutStats {
  tables: number;
  seats: number;
  reservableTables: number;
  objects: number;
}

export const layoutStats = (doc: LayoutDocument): LayoutStats => {
  let tables = 0;
  let seats = 0;
  let reservableTables = 0;
  let objects = 0;
  for (const floor of doc.floors) {
    for (const o of floor.objects) {
      objects++;
      if (o.table) {
        tables++;
        seats += o.table.chairCount;
        if (o.table.reservable) {
          reservableTables++;
        }
      }
    }
  }
  return { tables, seats, reservableTables, objects };
};
