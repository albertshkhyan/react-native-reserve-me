import { AssetDefinition, findAsset, footprintOf } from '../assets/registry';
import { chairsForTable } from './chairs';
import { Bounds, Shape, placeFootprint, separation, shapeInsideBounds } from './geometry';
import { Floor, FloorZone, PlacedObject, PlacementCheck, RoomSpec } from './types';
import { zoneShape, zoneSpec } from './areas';
import { openingClearance, openingLabel } from './walls';

/** Radius of a chair's collision circle, in meters. */
export const CHAIR_RADIUS = 0.24;

/**
 * Gap under which two objects are flagged as crowded. This is a layout hint
 * for comfortable movement, not a building-code, fire-safety or accessibility
 * rule: those depend on local regulations and need a qualified review.
 */
export const COMFORT_GAP = 0.6;

export const roomBounds = (room: RoomSpec): Bounds => ({
  minX: -room.width / 2,
  maxX: room.width / 2,
  minZ: -room.length / 2,
  maxZ: room.length / 2,
});

/** Every collision shape of an object: the object itself plus its chairs. */
export const objectShapes = (
  object: PlacedObject,
  asset: AssetDefinition = findAsset(object.assetId)!,
): Shape[] => {
  const shapes = [placeFootprint(footprintOf(asset, object), object.position, object.rotation)];
  if (asset.chairs && object.table) {
    for (const chair of chairsForTable(object, asset)) {
      shapes.push({ kind: 'circle', center: chair.position, radius: CHAIR_RADIUS });
    }
  }
  return shapes;
};

const minSeparation = (a: Shape[], b: Shape[]) => {
  let best = Infinity;
  for (const sa of a) {
    for (const sb of b) {
      best = Math.min(best, separation(sa, sb));
    }
  }
  return best;
};

/**
 * The staff-only zone (kitchen, restrooms) a bookable table would stand in,
 * chairs included. Guests can't sit there, so such a placement is refused.
 */
export const staffZoneFor = (floor: Floor, object: PlacedObject): FloorZone | undefined => {
  if (!object.table?.reservable) {
    return undefined;
  }
  const asset = findAsset(object.assetId);
  if (!asset) {
    return undefined;
  }
  const shapes = objectShapes(object, asset);
  return (floor.zones ?? []).find(
    z => zoneSpec(z.kind).staffOnly && shapes.some(s => separation(s, zoneShape(z)) < -1e-6),
  );
};

/**
 * Checks where `candidate` would sit on `floor`. Objects with the same id are
 * ignored, so a moving object never collides with its old self.
 */
export const checkPlacement = (
  floor: Floor,
  candidate: PlacedObject,
): PlacementCheck => {
  const asset = findAsset(candidate.assetId);
  if (!asset) {
    return { validity: 'invalid', reason: 'Unknown item', conflicts: [] };
  }
  const shapes = objectShapes(candidate, asset);
  const bounds = roomBounds(floor.room);
  if (!shapes.every(s => shapeInsideBounds(s, bounds))) {
    return { validity: 'invalid', reason: 'Outside the room', conflicts: [] };
  }
  const staffZone = staffZoneFor(floor, candidate);
  if (staffZone) {
    return {
      validity: 'invalid',
      reason: `Bookable tables can’t go in the ${zoneSpec(staffZone.kind).label.toLowerCase()}`,
      conflicts: [],
    };
  }
  if (!asset.collides) {
    return { validity: 'valid', conflicts: [] };
  }
  // A door's swing and approach stay free (a layout aid, not an egress rule).
  for (const o of floor.openings ?? []) {
    const zone = openingClearance(floor.room, o);
    if (zone && shapes.some(s => separation(s, zone) < -1e-6)) {
      return {
        validity: 'invalid',
        reason: `In front of the ${openingLabel(o).toLowerCase()}`,
        conflicts: [],
      };
    }
  }

  const collisions: string[] = [];
  const crowded: string[] = [];
  for (const other of floor.objects) {
    if (other.id === candidate.id) {
      continue;
    }
    const otherAsset = findAsset(other.assetId);
    if (!otherAsset || !otherAsset.collides) {
      continue;
    }
    const gap = minSeparation(shapes, objectShapes(other, otherAsset));
    if (gap < -1e-6) {
      collisions.push(other.id);
    } else if (gap < COMFORT_GAP && !asset.structural && !otherAsset.structural) {
      // Columns and partitions are treated like walls: no crowding hint.
      crowded.push(other.id);
    }
  }
  if (collisions.length) {
    return { validity: 'invalid', reason: 'Overlaps another item', conflicts: collisions };
  }
  if (crowded.length) {
    return {
      validity: 'warning',
      reason: `Less than ${COMFORT_GAP} m to walk between items`,
      conflicts: crowded,
    };
  }
  return { validity: 'valid', conflicts: [] };
};
