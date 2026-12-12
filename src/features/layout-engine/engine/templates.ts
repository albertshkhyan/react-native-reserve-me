import { addObject, createLayout, findFreeSpot, getFloor, makeObject } from './document';
import { LayoutDocument, MaterialId, RoomSpec, Vec2 } from './types';

/**
 * Generated starting layouts. Every object is placed through the same
 * placement check the editor uses, so a template never contains overlaps.
 * Templates are a starting point for editing, not a compliance-checked plan.
 */

export interface LayoutRecipe {
  room: Partial<RoomSpec>;
  /** Asset ids of the tables to place, in order (front to back, left to right). */
  tables: string[];
  /** Extra items at preferred spots; each is nudged to the nearest free spot. */
  extras?: { assetId: string; at: Vec2; rotation?: number }[];
  floorMaterial?: MaterialId;
  /** Spacing between table centres, in meters. */
  pitch?: { x: number; z: number };
}

export const buildLayout = (
  restaurantId: string,
  recipe: LayoutRecipe,
): LayoutDocument => {
  let doc = createLayout(restaurantId, {
    ...recipe.room,
    ...(recipe.floorMaterial ? { floorMaterial: recipe.floorMaterial } : {}),
  });
  const { width, length } = getFloor(doc).room;
  const pitch = recipe.pitch ?? { x: 3, z: 3.25 };
  const cols = Math.max(1, Math.floor((width - 1.5) / pitch.x));
  const rows = Math.max(1, Math.ceil(recipe.tables.length / cols));
  const x0 = -((cols - 1) * pitch.x) / 2;
  const z0 = -((rows - 1) * pitch.z) / 2;

  recipe.tables.forEach((assetId, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const preferred = {
      x: x0 + col * pitch.x,
      z: Math.min(length / 2 - 1.2, z0 + row * pitch.z),
    };
    const object = makeObject(doc, assetId, preferred);
    const spot = findFreeSpot(getFloor(doc), object, preferred);
    if (spot) {
      doc = addObject(doc, { ...object, position: spot });
    }
  });

  for (const extra of recipe.extras ?? []) {
    const object = makeObject(doc, extra.assetId, extra.at, extra.rotation);
    const spot = findFreeSpot(getFloor(doc), object, extra.at, 3);
    if (spot) {
      doc = addObject(doc, { ...object, position: spot });
    }
  }
  return doc;
};

/** Corner plants and a pair of lamps for a room of the given size. */
export const cornerDecor = (width: number, length: number) => {
  const x = width / 2 - 0.6;
  const z = length / 2 - 0.6;
  return [
    { assetId: 'decor.plant', at: { x: -x, z: -z } },
    { assetId: 'decor.plant', at: { x, z: -z } },
    { assetId: 'decor.plant', at: { x: -x, z } },
    { assetId: 'decor.plant', at: { x, z } },
    { assetId: 'lighting.floorLamp', at: { x: -x, z: 0 } },
    { assetId: 'lighting.floorLamp', at: { x, z: 0 } },
  ];
};

/** The "starter" template offered when creating a restaurant. */
export const starterLayout = (
  restaurantId: string,
  room: { width: number; length: number },
): LayoutDocument =>
  buildLayout(restaurantId, {
    room,
    tables: [
      'table.round.small',
      'table.square',
      'table.round.small',
      'table.rect',
      'table.square',
      'table.rect',
    ],
    extras: cornerDecor(room.width, room.length),
  });
