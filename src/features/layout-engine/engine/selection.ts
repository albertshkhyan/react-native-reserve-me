import { findAsset, footprintOf } from '../assets/registry';
import { getFloor, touch, updateFloor } from './document';
import { Bounds, normalizeAngle, placeFootprint, rotate, shapeBounds } from './geometry';
import { createId } from './ids';
import { checkPlacement, objectShapes } from './placement';
import { snapPosition, snapRotation } from './snapping';
import { OpResult } from './tableOps';
import { Floor, LayoutDocument, PlacedObject, Vec2 } from './types';

/**
 * Operations on several placed items at once (a multi-selection or a group).
 * Each returns one new document, so it is one undo step, and each is refused
 * as a whole, with the reason, when any item would not fit.
 */

const round2 = (v: number) => Math.round(v * 100) / 100 + 0;

/** Ids of the items grouped with `id` (itself included), in plan order. */
export const groupMembers = (floor: Floor, id: string): string[] => {
  const o = floor.objects.find(x => x.id === id);
  if (!o) {
    return [];
  }
  if (!o.groupId) {
    return [o.id];
  }
  return floor.objects.filter(x => x.groupId === o.groupId).map(x => x.id);
};

/** The selection with every group it touches completed. Unknown ids are dropped. */
export const expandToGroups = (floor: Floor, ids: string[]): string[] => {
  const out = new Set<string>();
  for (const id of ids) {
    groupMembers(floor, id).forEach(m => out.add(m));
  }
  return floor.objects.filter(o => out.has(o.id)).map(o => o.id);
};

/** True when the ids are exactly one whole group. */
export const isWholeGroup = (floor: Floor, ids: string[]) => {
  const objects = floor.objects.filter(o => ids.includes(o.id));
  const g = objects[0]?.groupId;
  return (
    !!g &&
    objects.length === ids.length &&
    objects.every(o => o.groupId === g) &&
    floor.objects.filter(o => o.groupId === g).length === ids.length
  );
};

/** Box around an item's own footprint (chairs not included), in meters. */
export const footprintBounds = (o: PlacedObject): Bounds | null => {
  const asset = findAsset(o.assetId);
  return asset ? shapeBounds(placeFootprint(footprintOf(asset, o), o.position, o.rotation)) : null;
};

/** Box around the items, chairs included. */
export const selectionBounds = (floor: Floor, ids: string[]): Bounds | null => {
  let b: Bounds | null = null;
  for (const o of floor.objects) {
    if (!ids.includes(o.id) || !findAsset(o.assetId)) {
      continue;
    }
    for (const s of objectShapes(o)) {
      const sb = shapeBounds(s);
      b = b
        ? {
            minX: Math.min(b.minX, sb.minX),
            maxX: Math.max(b.maxX, sb.maxX),
            minZ: Math.min(b.minZ, sb.minZ),
            maxZ: Math.max(b.maxZ, sb.maxZ),
          }
        : sb;
    }
  }
  return b;
};

/** Pivot for turning and mirroring: the items' mean position, on the 0.25 m grid. */
export const selectionPivot = (floor: Floor, ids: string[]): Vec2 => {
  const objects = floor.objects.filter(o => ids.includes(o.id));
  const n = Math.max(1, objects.length);
  return snapPosition({
    x: objects.reduce((t, o) => t + o.position.x, 0) / n,
    z: objects.reduce((t, o) => t + o.position.z, 0) / n,
  });
};

/** Replaces the selected items with `change(o)` and checks each one in the new plan. */
const applyToSelection = (
  doc: LayoutDocument,
  floorId: string | undefined,
  ids: string[],
  change: (o: PlacedObject) => PlacedObject,
): OpResult => {
  const floor = getFloor(doc, floorId);
  if (!ids.length || !ids.every(id => floor.objects.some(o => o.id === id))) {
    return { ok: false, error: 'Item not found' };
  }
  const objects = floor.objects.map(o => (ids.includes(o.id) ? change(o) : o));
  const next: Floor = { ...floor, objects };
  for (const o of objects) {
    if (!ids.includes(o.id)) {
      continue;
    }
    const check = checkPlacement(next, o);
    if (check.validity === 'invalid') {
      return { ok: false, error: `${nameOf(o)}: ${lower(check.reason ?? 'does not fit')}` };
    }
  }
  return { ok: true, doc: updateFloor(doc, floor.id, () => next) };
};

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Short name for messages: "Table 3", "Sofa". */
export const nameOf = (o: PlacedObject) =>
  o.table ? `Table ${o.table.number}` : findAsset(o.assetId)?.name ?? 'An item';

/** Moves the items by `delta` (snapped to the grid, so grid-aligned items stay aligned). */
export const moveObjects = (
  doc: LayoutDocument,
  floorId: string | undefined,
  ids: string[],
  delta: Vec2,
): OpResult => {
  const d = snapPosition(delta);
  return applyToSelection(doc, floorId, ids, o => ({
    ...o,
    position: { x: round2(o.position.x + d.x), z: round2(o.position.z + d.z) },
  }));
};

/** Turns the items a quarter turn around their pivot (direction 1 = left, as for one item). */
export const rotateObjects = (
  doc: LayoutDocument,
  floorId: string | undefined,
  ids: string[],
  direction: 1 | -1,
): OpResult => {
  const c = selectionPivot(getFloor(doc, floorId), ids);
  const a = (direction * Math.PI) / 2;
  return applyToSelection(doc, floorId, ids, o => {
    const p = rotate({ x: o.position.x - c.x, z: o.position.z - c.z }, a);
    return {
      ...o,
      position: { x: round2(c.x + p.x), z: round2(c.z + p.z) },
      rotation: snapRotation(normalizeAngle(o.rotation + a), findAsset(o.assetId)?.rotationStep ?? 15),
    };
  });
};

/**
 * Mirrors the items across their pivot. 'x' flips left and right (across a
 * line running along z), 'z' flips front and back. Items keep facing the
 * mirrored way: a sofa facing a table still faces it.
 */
export const mirrorObjects = (
  doc: LayoutDocument,
  floorId: string | undefined,
  ids: string[],
  axis: 'x' | 'z',
): OpResult => {
  const c = selectionPivot(getFloor(doc, floorId), ids);
  return applyToSelection(doc, floorId, ids, o => ({
    ...o,
    position:
      axis === 'x'
        ? { x: round2(2 * c.x - o.position.x), z: o.position.z }
        : { x: o.position.x, z: round2(2 * c.z - o.position.z) },
    // Assets are symmetric left to right, so a mirror is a turn.
    rotation: snapRotation(
      normalizeAngle(axis === 'x' ? -o.rotation : Math.PI - o.rotation),
      findAsset(o.assetId)?.rotationStep ?? 15,
    ),
  }));
};

export type Arrangement = 'row' | 'column' | 'spread';

/**
 * Lines the items up. 'row': same z (centres on one line across the room).
 * 'column': same x. 'spread': equal gaps between centres along the longer
 * side of the selection; the two end items stay where they are.
 */
export const arrangeObjects = (
  doc: LayoutDocument,
  floorId: string | undefined,
  ids: string[],
  how: Arrangement,
): OpResult => {
  const floor = getFloor(doc, floorId);
  const objects = floor.objects.filter(o => ids.includes(o.id));
  if (objects.length < 2) {
    return { ok: false, error: 'Select at least two items' };
  }
  if (how === 'row' || how === 'column') {
    const key = how === 'row' ? 'z' : 'x';
    // The items' mean, on the grid.
    const mean = objects.reduce((t, o) => t + o.position[key], 0) / objects.length;
    const line = Math.round(mean * 4) / 4 + 0;
    return applyToSelection(doc, floorId, ids, o => ({ ...o, position: { ...o.position, [key]: line } }));
  }
  if (objects.length < 3) {
    return { ok: false, error: 'Select at least three items to space them evenly' };
  }
  const xs = objects.map(o => o.position.x);
  const zs = objects.map(o => o.position.z);
  const key = Math.max(...xs) - Math.min(...xs) >= Math.max(...zs) - Math.min(...zs) ? 'x' : 'z';
  const sorted = [...objects].sort((a, b) => a.position[key] - b.position[key]);
  const first = sorted[0].position[key];
  const step = (sorted[sorted.length - 1].position[key] - first) / (sorted.length - 1);
  const target = new Map(sorted.map((o, i) => [o.id, round2(first + i * step)]));
  return applyToSelection(doc, floorId, ids, o => ({
    ...o,
    position: { ...o.position, [key]: target.get(o.id)! },
  }));
};

/** Puts the items in one group (a new one): tapping any of them selects them all. */
export const groupObjects = (doc: LayoutDocument, floorId: string | undefined, ids: string[]): OpResult => {
  const floor = getFloor(doc, floorId);
  if (ids.filter(id => floor.objects.some(o => o.id === id)).length < 2) {
    return { ok: false, error: 'Select at least two items to group' };
  }
  const groupId = createId('group');
  return {
    ok: true,
    doc: updateFloor(doc, floor.id, f => ({
      ...f,
      objects: f.objects.map(o => (ids.includes(o.id) ? { ...o, groupId } : o)),
    })),
  };
};

export const ungroupObjects = (doc: LayoutDocument, floorId: string | undefined, ids: string[]): OpResult => {
  const floor = getFloor(doc, floorId);
  if (!floor.objects.some(o => ids.includes(o.id) && o.groupId)) {
    return { ok: false, error: 'These items aren’t grouped' };
  }
  return {
    ok: true,
    doc: updateFloor(doc, floor.id, f => ({
      ...f,
      objects: f.objects.map(o => {
        if (!ids.includes(o.id) || !o.groupId) {
          return o;
        }
        const rest = { ...o };
        delete rest.groupId;
        return rest;
      }),
    })),
  };
};

/**
 * Copies the items beside the originals (right, then left, behind, in front),
 * keeping their layout. Copied tables get new numbers; a copied group is a
 * new group. Returns the copies' ids.
 */
export const duplicateObjects = (
  doc: LayoutDocument,
  floorId: string | undefined,
  ids: string[],
): OpResult & { ids?: string[] } => {
  const floor = getFloor(doc, floorId);
  const sources = floor.objects.filter(o => ids.includes(o.id));
  const b = selectionBounds(floor, ids);
  if (!sources.length || !b) {
    return { ok: false, error: 'Item not found' };
  }
  const w = Math.ceil((b.maxX - b.minX + 0.6) * 4) / 4;
  const d = Math.ceil((b.maxZ - b.minZ + 0.6) * 4) / 4;
  const groups = new Map<string, string>();
  let number = doc.nextTableNumber;
  const copies = sources.map(o => {
    const copy: PlacedObject = { ...o, id: createId('obj') };
    if (o.table) {
      copy.table = { ...o.table, number: number++, name: undefined };
    }
    if (o.groupId) {
      if (!groups.has(o.groupId)) {
        groups.set(o.groupId, createId('group'));
      }
      copy.groupId = groups.get(o.groupId);
    }
    return copy;
  });
  for (const offset of [
    { x: w, z: 0 },
    { x: -w, z: 0 },
    { x: 0, z: -d },
    { x: 0, z: d },
  ]) {
    const placed = copies.map(c => ({
      ...c,
      position: { x: round2(c.position.x + offset.x), z: round2(c.position.z + offset.z) },
    }));
    const next: Floor = { ...floor, objects: [...floor.objects, ...placed] };
    if (placed.every(p => checkPlacement(next, p).validity !== 'invalid')) {
      return {
        ok: true,
        ids: placed.map(p => p.id),
        doc: touch({
          ...updateFloor(doc, floor.id, () => next),
          nextTableNumber: Math.max(doc.nextTableNumber, number),
        }),
      };
    }
  }
  return { ok: false, error: 'No free space beside them to duplicate' };
};
