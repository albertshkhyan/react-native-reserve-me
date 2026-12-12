/**
 * The restaurant layout document: the single source of truth for everything
 * spatial. It is plain, serialisable data (no three.js objects). World units
 * are meters: x runs across the room (width), z along it (length), y is up.
 * Rotation is in radians around the vertical axis.
 */

export const LAYOUT_SCHEMA_VERSION = 2;

export type Vec2 = { x: number; z: number };

export type MaterialId =
  | 'lightOak'
  | 'darkWalnut'
  | 'bamboo'
  | 'marble'
  | 'stone'
  | 'tuff'
  | 'concrete'
  | 'terracotta'
  | 'ceramic'
  | 'linen'
  | 'velvet'
  | 'leather'
  | 'brushedMetal'
  | 'brass'
  | 'blackSteel'
  | 'glass'
  | 'whitePlaster'
  | 'charcoal'
  | 'sage'
  | 'navy'
  | 'neon';

export type TimeOfDay = 'day' | 'night';

/** Lighting moods. They change how the scene is lit, nothing else. */
export type EnvironmentPresetId =
  | 'morning'
  | 'lunch'
  | 'sunset'
  | 'romantic'
  | 'rainy'
  | 'winter'
  | 'grandOpening'
  | 'specialEvent';

/** Visual themes: materials and lighting only, never tables or capacity. */
export type ThemeId =
  | 'japanese'
  | 'scandinavian'
  | 'italian'
  | 'luxury'
  | 'industrial'
  | 'armenian'
  | 'mediterranean'
  | 'cyberpunk'
  | 'minimalist'
  | 'garden';

export interface LayoutEnvironment {
  /** Day or night; follows the preset when one is set. */
  timeOfDay: TimeOfDay;
  /** Absent: the plain day or night look. */
  preset?: EnvironmentPresetId;
}

export type TableCategory = 'standard' | 'booth' | 'bar' | 'highTop' | 'lounge';

/**
 * Owner-set availability of a table. `unavailable` is a temporary closure,
 * `maintenance` a longer one; both take the table out of online booking
 * without touching existing reservations.
 */
export type TableAvailability = 'available' | 'unavailable' | 'maintenance';

export interface TableConfig {
  /** Shown to staff and guests, e.g. "T3". Unique in the document; editable. */
  number: number;
  /** Optional display name, e.g. "Window booth". */
  name?: string;
  chairCount: number;
  minParty: number;
  maxParty: number;
  /** True once the owner set the minimum by hand; otherwise it follows the chairs. */
  minPartyCustom?: boolean;
  reservable: boolean;
  category: TableCategory;
  vip: boolean;
  /** Owner-declared step-free access and space for a wheelchair. Not a certification. */
  accessible: boolean;
  availability: TableAvailability;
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
  /**
   * Length in meters of a stretchable item (a partition), along its
   * footprint's width. Absent means the asset's default.
   */
  length?: number;
  /**
   * Items sharing a group id are selected, moved, turned and mirrored
   * together in the editor. Editor-only: booking never reads it.
   */
  groupId?: string;
}

export interface RoomSpec {
  width: number;
  length: number;
  wallHeight: number;
  floorMaterial: MaterialId;
  wallMaterial: MaterialId;
}

/** What kind of space a floor is. Terraces make their tables outdoor tables. */
export type FloorKind = 'indoor' | 'terrace' | 'vip';

/**
 * Outer wall of a room. North is the far wall (-z) from the default camera,
 * south the near one (+z), west -x, east +x.
 */
export type WallSide = 'north' | 'east' | 'south' | 'west';

export type OpeningKind = 'door' | 'doubleDoor' | 'window' | 'opening';

/** A door, window or open passage cut into one of a room's outer walls. */
export interface WallOpening {
  id: string;
  kind: OpeningKind;
  side: WallSide;
  /** Centre along the wall, meters from the wall's middle (+x on north/south, +z on east/west). */
  offset: number;
  width: number;
  /** Doors: the jamb the hinge is on, seen from inside the room facing the wall. */
  hinge?: 'left' | 'right';
  /** The guests' way in. At most one per room. */
  entrance?: boolean;
}

export type ZoneKind = 'kitchen' | 'bar' | 'reception' | 'restrooms' | 'entrance';

/**
 * A functional area of a room, drawn on the floor: an axis-aligned
 * rectangle. Zones describe the room; they never change whether a table can
 * be booked, they only refuse placing a bookable table where guests can't sit.
 */
export interface FloorZone {
  id: string;
  kind: ZoneKind;
  center: Vec2;
  /** Size along x. */
  width: number;
  /** Size along z. */
  depth: number;
}

export interface Floor {
  id: string;
  name: string;
  kind: FloorKind;
  room: RoomSpec;
  objects: PlacedObject[];
  /** Absent in documents saved before openings existed: no openings. */
  openings?: WallOpening[];
  /** Absent in documents saved before zones existed: no zones. */
  zones?: FloorZone[];
}

export interface LayoutDocument {
  schemaVersion: number;
  id: string;
  restaurantId: string;
  floors: Floor[];
  environment: LayoutEnvironment;
  /** Last theme applied; materials may have been changed since. */
  theme?: ThemeId;
  /** Owner-defined groups of tables that can be booked together. */
  combinations: TableCombination[];
  /** Next table number to hand out, so numbers stay unique after deletes. */
  nextTableNumber: number;
  updatedAt: string;
}

export interface TableCombination {
  id: string;
  name: string;
  /** Object ids of the tables, all on one floor. */
  tableIds: string[];
  minParty: number;
  maxParty: number;
}

/** Room size limits, in meters, shared by the forms, the editor and the repository. */
export const ROOM_LIMITS = {
  width: { min: 6, max: 30 },
  length: { min: 6, max: 40 },
  /** Ceiling (wall) height. A door is 2.1 m and a window's top 2.2 m. */
  wallHeight: { min: 2.4, max: 6, step: 0.2 },
} as const;

export type PlacementValidity = 'valid' | 'warning' | 'invalid';

export interface PlacementCheck {
  validity: PlacementValidity;
  /** Plain-language reason, for the accessible label and the inspector. */
  reason?: string;
  /** Ids of objects that collide (invalid) or crowd (warning). */
  conflicts: string[];
}
