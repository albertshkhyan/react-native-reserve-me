/**
 * The restaurant layout document: the single source of truth for everything
 * spatial. It is plain, serialisable data (no three.js objects). World units
 * are meters: x runs across the room (width), z along it (length), y is up.
 * Rotation is in radians around the vertical axis.
 */

export const LAYOUT_SCHEMA_VERSION = 1;

export type Vec2 = { x: number; z: number };

export type MaterialId =
  | 'lightOak'
  | 'darkWalnut'
  | 'marble'
  | 'concrete'
  | 'terracotta'
  | 'linen'
  | 'brushedMetal';

export type TimeOfDay = 'day' | 'night';

export interface TableConfig {
  /** Shown to staff and guests, e.g. "T3". Stable across edits. */
  number: number;
  chairCount: number;
  minParty: number;
  maxParty: number;
  reservable: boolean;
  zone?: string;
}

export interface PlacedObject {
  /** Stable id; never reused inside a document. */
  id: string;
  assetId: string;
  position: Vec2;
  rotation: number;
  material?: MaterialId;
  table?: TableConfig;
}

export interface RoomSpec {
  width: number;
  length: number;
  wallHeight: number;
  floorMaterial: MaterialId;
  wallMaterial: MaterialId;
}

export interface Floor {
  id: string;
  name: string;
  room: RoomSpec;
  objects: PlacedObject[];
}

export interface LayoutDocument {
  schemaVersion: number;
  id: string;
  restaurantId: string;
  floors: Floor[];
  environment: { timeOfDay: TimeOfDay };
  /** Next table number to hand out, so numbers stay unique after deletes. */
  nextTableNumber: number;
  updatedAt: string;
}

export type PlacementValidity = 'valid' | 'warning' | 'invalid';

export interface PlacementCheck {
  validity: PlacementValidity;
  /** Plain-language reason, for the accessible label and the inspector. */
  reason?: string;
  /** Ids of objects that collide (invalid) or crowd (warning). */
  conflicts: string[];
}
