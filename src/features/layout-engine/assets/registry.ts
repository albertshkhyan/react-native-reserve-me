import { MaterialId } from '../engine/types';

/**
 * Asset catalogue. The editor only ever reads definitions through this
 * registry, so new assets (procedural now, GLB later) can be registered
 * without touching editor logic.
 */

export type AssetCategory = 'tables' | 'seating' | 'decor' | 'lighting' | 'structure';

export type Footprint =
  | { shape: 'circle'; radius: number }
  | { shape: 'rect'; width: number; depth: number };

/** Which procedural builder in the renderer draws this asset. */
export type ProceduralModel =
  | 'roundTable'
  | 'squareTable'
  | 'rectTable'
  | 'chair'
  | 'plant'
  | 'floorLamp'
  | 'sofa'
  | 'rug'
  | 'column'
  | 'roundColumn'
  | 'partition';

/**
 * Prepared GLB models bundled with the app (assets/models). The renderer
 * draws an asset with its GLB once the file has loaded and falls back to the
 * procedural `model` until then, or when loading fails.
 */
export type GlbModelId =
  | 'kenney/table'
  | 'kenney/chairCushion'
  | 'kenney/loungeSofa'
  | 'kenney/pottedPlant'
  | 'kenney/rugRectangle'
  | 'kenney/lampRoundFloor';

export interface ChairRule {
  layout: 'round' | 'rect';
  min: number;
  max: number;
  default: number;
}

export interface AssetDefinition {
  id: string;
  name: string;
  category: AssetCategory;
  /** Footprint of the object itself, in meters, at rotation 0. */
  footprint: Footprint;
  height: number;
  /** Rotation snapping step in degrees. */
  rotationStep: number;
  materials: MaterialId[];
  defaultMaterial: MaterialId;
  model: ProceduralModel;
  /** GLB drawn instead of `model` once loaded, fitted to footprint and height. */
  glb?: GlbModelId;
  chairs?: ChairRule;
  /** Rugs lie under furniture and never collide. */
  collides: boolean;
  /**
   * Building element (column, partition). It collides like furniture but,
   * like a room wall, is never reported as crowding the items beside it.
   */
  structural?: boolean;
  /** Drawn up to the room's ceiling (wall height) instead of `height`. */
  fullHeight?: boolean;
  /**
   * The footprint's width can be set per object (`PlacedObject.length`),
   * within these limits, in meters. Only for rect footprints.
   */
  stretch?: { min: number; max: number; step: number };
  /** Emits light at night. */
  light?: { color: string; intensity: number };
  /** Bumped when the model or its footprint changes. */
  version: number;
  source: string;
  license: string;
  /** Credit line, required by some licences (e.g. CC BY). */
  attribution?: string;
  /** Rough triangle count, for the performance budget. */
  triangles: number;
}

const ORIGINAL = {
  version: 1,
  source: 'Procedural geometry written for ReserveMe',
  license: 'Project-owned (original)',
};

/** Kenney Furniture Kit 2.0, CC0. Recorded per asset; see assets/models/kenney. */
const KENNEY = {
  version: 2,
  source: 'Kenney Furniture Kit 2.0 (https://kenney.nl/assets/furniture-kit), scaled to metres',
  license: 'CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/)',
  attribution: 'Kenney (www.kenney.nl)',
};

/** The chair drawn around tables (chairs are part of a table, not an asset). */
export const CHAIR_MODEL = { glb: 'kenney/chairCushion' as GlbModelId, ...KENNEY, triangles: 198 };

const TABLE_FINISHES: MaterialId[] = ['lightOak', 'darkWalnut', 'bamboo', 'marble', 'stone', 'glass', 'blackSteel'];

const COLUMN_FINISHES: MaterialId[] = ['whitePlaster', 'concrete', 'stone', 'marble', 'tuff', 'charcoal', 'sage'];
const PARTITION_STRETCH = { min: 0.5, max: 6, step: 0.25 };

const definitions: AssetDefinition[] = [
  {
    id: 'table.round.small',
    name: 'Round table',
    category: 'tables',
    footprint: { shape: 'circle', radius: 0.45 },
    height: 0.75,
    rotationStep: 15,
    materials: TABLE_FINISHES,
    defaultMaterial: 'lightOak',
    model: 'roundTable',
    chairs: { layout: 'round', min: 1, max: 6, default: 2 },
    collides: true,
    ...ORIGINAL,
    triangles: 260,
  },
  {
    id: 'table.round.large',
    name: 'Large round table',
    category: 'tables',
    footprint: { shape: 'circle', radius: 0.7 },
    height: 0.75,
    rotationStep: 15,
    materials: TABLE_FINISHES,
    defaultMaterial: 'darkWalnut',
    model: 'roundTable',
    chairs: { layout: 'round', min: 2, max: 8, default: 6 },
    collides: true,
    ...ORIGINAL,
    triangles: 260,
  },
  {
    id: 'table.square',
    name: 'Square table',
    category: 'tables',
    footprint: { shape: 'rect', width: 0.8, depth: 0.8 },
    height: 0.75,
    rotationStep: 15,
    materials: TABLE_FINISHES,
    defaultMaterial: 'lightOak',
    model: 'squareTable',
    glb: 'kenney/table',
    chairs: { layout: 'rect', min: 1, max: 4, default: 4 },
    collides: true,
    ...KENNEY,
    triangles: 120,
  },
  {
    id: 'table.rect',
    name: 'Long table',
    category: 'tables',
    footprint: { shape: 'rect', width: 1.8, depth: 0.9 },
    height: 0.75,
    rotationStep: 15,
    materials: TABLE_FINISHES,
    defaultMaterial: 'darkWalnut',
    model: 'rectTable',
    glb: 'kenney/table',
    chairs: { layout: 'rect', min: 2, max: 8, default: 6 },
    collides: true,
    ...KENNEY,
    triangles: 120,
  },
  {
    id: 'seating.sofa',
    name: 'Sofa',
    category: 'seating',
    footprint: { shape: 'rect', width: 2.0, depth: 0.85 },
    height: 0.8,
    rotationStep: 15,
    materials: ['linen', 'velvet', 'leather', 'terracotta'],
    defaultMaterial: 'linen',
    model: 'sofa',
    glb: 'kenney/loungeSofa',
    collides: true,
    ...KENNEY,
    triangles: 128,
  },
  {
    id: 'decor.plant',
    name: 'Potted plant',
    category: 'decor',
    footprint: { shape: 'circle', radius: 0.3 },
    height: 1.4,
    rotationStep: 15,
    materials: ['terracotta', 'ceramic', 'concrete', 'brass', 'blackSteel'],
    defaultMaterial: 'terracotta',
    model: 'plant',
    glb: 'kenney/pottedPlant',
    collides: true,
    ...KENNEY,
    triangles: 60,
  },
  {
    id: 'decor.rug',
    name: 'Rug',
    category: 'decor',
    footprint: { shape: 'rect', width: 3.0, depth: 2.0 },
    height: 0.01,
    rotationStep: 15,
    materials: ['terracotta', 'linen', 'velvet', 'navy'],
    defaultMaterial: 'terracotta',
    model: 'rug',
    glb: 'kenney/rugRectangle',
    collides: false,
    ...KENNEY,
    triangles: 28,
  },
  {
    id: 'lighting.floorLamp',
    name: 'Floor lamp',
    category: 'lighting',
    footprint: { shape: 'circle', radius: 0.22 },
    height: 1.6,
    rotationStep: 15,
    materials: ['brushedMetal', 'brass', 'blackSteel', 'darkWalnut', 'neon'],
    defaultMaterial: 'brushedMetal',
    model: 'floorLamp',
    glb: 'kenney/lampRoundFloor',
    collides: true,
    light: { color: '#FFC978', intensity: 2.2 },
    ...KENNEY,
    triangles: 76,
  },
  {
    id: 'structure.column.square',
    name: 'Square column',
    category: 'structure',
    footprint: { shape: 'rect', width: 0.4, depth: 0.4 },
    height: 3,
    rotationStep: 15,
    materials: COLUMN_FINISHES,
    defaultMaterial: 'whitePlaster',
    model: 'column',
    collides: true,
    structural: true,
    fullHeight: true,
    ...ORIGINAL,
    triangles: 36,
  },
  {
    id: 'structure.column.round',
    name: 'Round column',
    category: 'structure',
    footprint: { shape: 'circle', radius: 0.2 },
    height: 3,
    rotationStep: 15,
    materials: COLUMN_FINISHES,
    defaultMaterial: 'whitePlaster',
    model: 'roundColumn',
    collides: true,
    structural: true,
    fullHeight: true,
    ...ORIGINAL,
    triangles: 120,
  },
  {
    id: 'structure.partition.low',
    name: 'Low partition',
    category: 'structure',
    footprint: { shape: 'rect', width: 2.0, depth: 0.1 },
    height: 1.2,
    rotationStep: 15,
    materials: ['lightOak', 'darkWalnut', 'bamboo', 'glass', 'whitePlaster', 'sage', 'blackSteel'],
    defaultMaterial: 'lightOak',
    model: 'partition',
    collides: true,
    structural: true,
    stretch: PARTITION_STRETCH,
    ...ORIGINAL,
    triangles: 60,
  },
  {
    id: 'structure.partition.wall',
    name: 'Partition wall',
    category: 'structure',
    footprint: { shape: 'rect', width: 2.0, depth: 0.12 },
    height: 3,
    rotationStep: 15,
    materials: ['whitePlaster', 'concrete', 'tuff', 'charcoal', 'sage', 'navy', 'glass'],
    defaultMaterial: 'whitePlaster',
    model: 'partition',
    collides: true,
    structural: true,
    fullHeight: true,
    stretch: PARTITION_STRETCH,
    ...ORIGINAL,
    triangles: 24,
  },
];

const byId = new Map<string, AssetDefinition>();

export const registerAsset = (definition: AssetDefinition) => {
  byId.set(definition.id, definition);
};

definitions.forEach(registerAsset);

export const getAsset = (id: string): AssetDefinition => {
  const asset = byId.get(id);
  if (!asset) {
    throw new Error(`Unknown asset "${id}"`);
  }
  return asset;
};

export const findAsset = (id: string): AssetDefinition | undefined =>
  byId.get(id);

/**
 * The footprint an object really has: a stretchable asset's width is the
 * object's own length when it has one (clamped to the asset's limits).
 */
export const footprintOf = (asset: AssetDefinition, object?: { length?: number }): Footprint => {
  const fp = asset.footprint;
  if (!asset.stretch || fp.shape !== 'rect' || object?.length === undefined) {
    return fp;
  }
  const { min, max } = asset.stretch;
  return { ...fp, width: Math.min(max, Math.max(min, object.length)) };
};

export const listAssets = (category?: AssetCategory): AssetDefinition[] =>
  [...byId.values()].filter(a => !category || a.category === category);

export const ASSET_CATEGORIES: { id: AssetCategory; label: string }[] = [
  { id: 'tables', label: 'Tables' },
  { id: 'seating', label: 'Seating' },
  { id: 'decor', label: 'Decor' },
  { id: 'lighting', label: 'Lighting' },
  { id: 'structure', label: 'Structure' },
];

export type MaterialKind =
  | 'wood'
  | 'stone'
  | 'concrete'
  | 'ceramic'
  | 'fabric'
  | 'leather'
  | 'metal'
  | 'glass'
  | 'paint';

export interface MaterialDefinition {
  id: MaterialId;
  name: string;
  kind: MaterialKind;
  color: string;
  /** Kept for a PBR renderer; the current mobile renderer is Lambert (colour only). */
  roughness: number;
  metalness: number;
  /** Below 1 for see-through materials. */
  opacity?: number;
  /** Self-lit colour, shown at night (neon). */
  emissive?: string;
}

const mat = (
  id: MaterialId,
  name: string,
  kind: MaterialKind,
  color: string,
  roughness: number,
  metalness = 0,
  extra: Pick<MaterialDefinition, 'opacity' | 'emissive'> = {},
): MaterialDefinition => ({ id, name, kind, color, roughness, metalness, ...extra });

export const MATERIALS: Record<MaterialId, MaterialDefinition> = {
  lightOak: mat('lightOak', 'Light oak', 'wood', '#C9A27A', 0.7),
  darkWalnut: mat('darkWalnut', 'Dark walnut', 'wood', '#5B3B28', 0.6),
  bamboo: mat('bamboo', 'Bamboo', 'wood', '#D8C08A', 0.65),
  marble: mat('marble', 'Marble', 'stone', '#E8E6E1', 0.25),
  stone: mat('stone', 'Slate', 'stone', '#5F6468', 0.8),
  tuff: mat('tuff', 'Pink tuff', 'stone', '#C4937F', 0.9),
  concrete: mat('concrete', 'Concrete', 'concrete', '#9C9A96', 0.9),
  terracotta: mat('terracotta', 'Terracotta', 'ceramic', '#B5603F', 0.85),
  ceramic: mat('ceramic', 'Glazed ceramic', 'ceramic', '#EDEAE2', 0.3),
  linen: mat('linen', 'Linen', 'fabric', '#D9D2C3', 0.95),
  velvet: mat('velvet', 'Green velvet', 'fabric', '#2F5D50', 0.9),
  leather: mat('leather', 'Cognac leather', 'leather', '#8A4B2A', 0.55),
  brushedMetal: mat('brushedMetal', 'Brushed metal', 'metal', '#8E9196', 0.35, 0.8),
  brass: mat('brass', 'Brass', 'metal', '#B8913E', 0.3, 0.9),
  blackSteel: mat('blackSteel', 'Black steel', 'metal', '#2C2D30', 0.45, 0.7),
  glass: mat('glass', 'Glass', 'glass', '#BFD8DE', 0.05, 0, { opacity: 0.45 }),
  whitePlaster: mat('whitePlaster', 'White plaster', 'paint', '#F1EEE8', 0.9),
  charcoal: mat('charcoal', 'Charcoal', 'paint', '#3A3B3F', 0.9),
  sage: mat('sage', 'Sage', 'paint', '#A3B49A', 0.9),
  navy: mat('navy', 'Navy', 'paint', '#243552', 0.9),
  neon: mat('neon', 'Neon violet', 'paint', '#5B2A86', 0.5, 0, { emissive: '#D33CFF' }),
};

/** Falls back to linen for ids from a newer app version. */
export const materialOf = (id: MaterialId | string): MaterialDefinition =>
  MATERIALS[id as MaterialId] ?? MATERIALS.linen;

export const WALL_MATERIALS: MaterialId[] = [
  'linen',
  'whitePlaster',
  'sage',
  'navy',
  'charcoal',
  'tuff',
  'concrete',
  'darkWalnut',
];

export const FLOOR_MATERIALS: MaterialId[] = [
  'lightOak',
  'darkWalnut',
  'bamboo',
  'marble',
  'stone',
  'tuff',
  'concrete',
  'terracotta',
];
