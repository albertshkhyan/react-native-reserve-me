import { MaterialId } from '../engine/types';

/**
 * Asset catalogue. The editor only ever reads definitions through this
 * registry, so new assets (procedural now, GLB later) can be registered
 * without touching editor logic.
 */

export type AssetCategory = 'tables' | 'seating' | 'decor' | 'lighting';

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
  | 'rug';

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
  chairs?: ChairRule;
  /** Rugs lie under furniture and never collide. */
  collides: boolean;
  /** Emits light at night. */
  light?: { color: string; intensity: number };
  source: string;
  license: string;
  /** Rough triangle count, for the performance budget. */
  triangles: number;
}

const ORIGINAL = {
  source: 'Procedural geometry written for ReserveMe',
  license: 'Project-owned (original)',
};

const definitions: AssetDefinition[] = [
  {
    id: 'table.round.small',
    name: 'Round table',
    category: 'tables',
    footprint: { shape: 'circle', radius: 0.45 },
    height: 0.75,
    rotationStep: 15,
    materials: ['lightOak', 'darkWalnut', 'marble'],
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
    materials: ['lightOak', 'darkWalnut', 'marble'],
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
    materials: ['lightOak', 'darkWalnut', 'marble'],
    defaultMaterial: 'lightOak',
    model: 'squareTable',
    chairs: { layout: 'rect', min: 1, max: 4, default: 4 },
    collides: true,
    ...ORIGINAL,
    triangles: 140,
  },
  {
    id: 'table.rect',
    name: 'Long table',
    category: 'tables',
    footprint: { shape: 'rect', width: 1.8, depth: 0.9 },
    height: 0.75,
    rotationStep: 15,
    materials: ['lightOak', 'darkWalnut', 'marble'],
    defaultMaterial: 'darkWalnut',
    model: 'rectTable',
    chairs: { layout: 'rect', min: 2, max: 8, default: 6 },
    collides: true,
    ...ORIGINAL,
    triangles: 140,
  },
  {
    id: 'seating.sofa',
    name: 'Sofa',
    category: 'seating',
    footprint: { shape: 'rect', width: 2.0, depth: 0.85 },
    height: 0.8,
    rotationStep: 15,
    materials: ['linen', 'terracotta'],
    defaultMaterial: 'linen',
    model: 'sofa',
    collides: true,
    ...ORIGINAL,
    triangles: 120,
  },
  {
    id: 'decor.plant',
    name: 'Potted plant',
    category: 'decor',
    footprint: { shape: 'circle', radius: 0.3 },
    height: 1.4,
    rotationStep: 15,
    materials: ['terracotta', 'concrete'],
    defaultMaterial: 'terracotta',
    model: 'plant',
    collides: true,
    ...ORIGINAL,
    triangles: 420,
  },
  {
    id: 'decor.rug',
    name: 'Rug',
    category: 'decor',
    footprint: { shape: 'rect', width: 3.0, depth: 2.0 },
    height: 0.01,
    rotationStep: 15,
    materials: ['terracotta', 'linen'],
    defaultMaterial: 'terracotta',
    model: 'rug',
    collides: false,
    ...ORIGINAL,
    triangles: 2,
  },
  {
    id: 'lighting.floorLamp',
    name: 'Floor lamp',
    category: 'lighting',
    footprint: { shape: 'circle', radius: 0.22 },
    height: 1.6,
    rotationStep: 15,
    materials: ['brushedMetal', 'darkWalnut'],
    defaultMaterial: 'brushedMetal',
    model: 'floorLamp',
    collides: true,
    light: { color: '#FFC978', intensity: 2.2 },
    ...ORIGINAL,
    triangles: 180,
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

export const listAssets = (category?: AssetCategory): AssetDefinition[] =>
  [...byId.values()].filter(a => !category || a.category === category);

export const ASSET_CATEGORIES: { id: AssetCategory; label: string }[] = [
  { id: 'tables', label: 'Tables' },
  { id: 'seating', label: 'Seating' },
  { id: 'decor', label: 'Decor' },
  { id: 'lighting', label: 'Lighting' },
];

export interface MaterialDefinition {
  id: MaterialId;
  name: string;
  color: string;
  roughness: number;
  metalness: number;
}

export const MATERIALS: Record<MaterialId, MaterialDefinition> = {
  lightOak: { id: 'lightOak', name: 'Light oak', color: '#C9A27A', roughness: 0.7, metalness: 0 },
  darkWalnut: { id: 'darkWalnut', name: 'Dark walnut', color: '#5B3B28', roughness: 0.6, metalness: 0 },
  marble: { id: 'marble', name: 'Marble', color: '#E8E6E1', roughness: 0.25, metalness: 0 },
  concrete: { id: 'concrete', name: 'Concrete', color: '#9C9A96', roughness: 0.9, metalness: 0 },
  terracotta: { id: 'terracotta', name: 'Terracotta', color: '#B5603F', roughness: 0.85, metalness: 0 },
  linen: { id: 'linen', name: 'Linen', color: '#D9D2C3', roughness: 0.95, metalness: 0 },
  brushedMetal: { id: 'brushedMetal', name: 'Brushed metal', color: '#8E9196', roughness: 0.35, metalness: 0.8 },
};

export const FLOOR_MATERIALS: MaterialId[] = [
  'lightOak',
  'darkWalnut',
  'marble',
  'concrete',
  'terracotta',
];
