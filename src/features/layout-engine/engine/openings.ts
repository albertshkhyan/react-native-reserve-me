import { findAsset } from '../assets/registry';
import { getFloor, updateFloor } from './document';
import { separation } from './geometry';
import { createId } from './ids';
import { objectShapes } from './placement';
import { OpResult } from './tableOps';
import { Floor, LayoutDocument, OpeningKind, WallOpening, WallSide } from './types';
import {
  fitsWall,
  openingClearance,
  openingLabel,
  openingSpec,
  openingsOverlap,
  snapOffset,
  WALL_SIDES,
  wallLength,
} from './walls';

/** Pure document operations on doors, windows and passages. */

export const openingsOf = (floor: Floor): WallOpening[] => floor.openings ?? [];

export const findOpening = (floor: Floor, id: string | null | undefined) =>
  id ? openingsOf(floor).find(o => o.id === id) : undefined;

/** Ids of furniture standing in the opening's clearance. */
export const furnitureInFront = (floor: Floor, o: WallOpening): string[] => {
  const zone = openingClearance(floor.room, o);
  if (!zone) {
    return [];
  }
  return floor.objects
    .filter(obj => {
      const asset = findAsset(obj.assetId);
      return asset?.collides && objectShapes(obj, asset).some(s => separation(s, zone) < -1e-6);
    })
    .map(obj => obj.id);
};

/** Plain-language reason the opening can't be where it is on `floor`, or null. */
export const checkOpening = (floor: Floor, o: WallOpening): string | null => {
  const wall = fitsWall(floor.room, o);
  if (wall) {
    return wall;
  }
  const other = openingsOf(floor).find(x => x.id !== o.id && openingsOverlap(x, o));
  if (other) {
    return `Too close to the ${openingLabel(other).toLowerCase()}`;
  }
  const blocked = furnitureInFront(floor, o);
  if (blocked.length) {
    const asset = findAsset(floor.objects.find(x => x.id === blocked[0])!.assetId);
    return `${asset?.name ?? 'An item'} stands in front of it`;
  }
  return null;
};

const withOpenings = (doc: LayoutDocument, floorId: string, openings: WallOpening[]) =>
  updateFloor(doc, floorId, f => ({ ...f, openings }));

/**
 * Adds an opening on the first wall with room for it, trying `preferSide`
 * first and positions from the wall's middle outwards.
 */
export const addOpening = (
  doc: LayoutDocument,
  floorId: string | undefined,
  kind: OpeningKind,
  preferSide: WallSide = 'north',
): OpResult & { id?: string } => {
  const floor = getFloor(doc, floorId);
  const spec = openingSpec(kind);
  const sides = [preferSide, ...WALL_SIDES.filter(s => s !== preferSide)];
  for (const side of sides) {
    const half = wallLength(floor.room, side) / 2;
    for (let step = 0; step <= half * 10; step++) {
      for (const sign of step ? [1, -1] : [1]) {
        const o: WallOpening = {
          id: createId(kind === 'window' ? 'window' : 'door'),
          kind,
          side,
          offset: snapOffset((sign * step) / 10),
          width: spec.defaultWidth,
          ...(spec.leaves === 1 ? { hinge: 'left' as const } : {}),
        };
        if (!checkOpening(floor, o)) {
          return { ok: true, doc: withOpenings(doc, floor.id, [...openingsOf(floor), o]), id: o.id };
        }
      }
    }
  }
  return { ok: false, error: `No free wall space for a ${spec.label.toLowerCase()}` };
};

export type OpeningPatch = Partial<Pick<WallOpening, 'side' | 'offset' | 'width' | 'hinge' | 'entrance'>>;

/** Moves, resizes or flips an opening; refused with a reason when it wouldn't fit. */
export const updateOpening = (
  doc: LayoutDocument,
  floorId: string | undefined,
  id: string,
  patch: OpeningPatch,
): OpResult => {
  const floor = getFloor(doc, floorId);
  const current = findOpening(floor, id);
  if (!current) {
    return { ok: false, error: 'Opening not found' };
  }
  const next: WallOpening = { ...current, ...patch };
  next.offset = snapOffset(next.offset);
  next.width = Math.round(next.width * 10) / 10;
  if (next.entrance && current.kind === 'window') {
    return { ok: false, error: 'A window can’t be the entrance' };
  }
  if (!next.entrance) {
    delete next.entrance;
  }
  const withoutEntrance = (o: WallOpening) => {
    const copy = { ...o };
    delete copy.entrance;
    return copy;
  };
  const error = checkOpening(floor, next);
  if (error) {
    return { ok: false, error };
  }
  // One entrance per room.
  const openings = openingsOf(floor).map(o =>
    o.id === id ? next : next.entrance && o.entrance ? withoutEntrance(o) : o,
  );
  return { ok: true, doc: withOpenings(doc, floor.id, openings) };
};

export const removeOpening = (doc: LayoutDocument, floorId: string | undefined, id: string): OpResult => {
  const floor = getFloor(doc, floorId);
  if (!findOpening(floor, id)) {
    return { ok: false, error: 'Opening not found' };
  }
  return { ok: true, doc: withOpenings(doc, floor.id, openingsOf(floor).filter(o => o.id !== id)) };
};
