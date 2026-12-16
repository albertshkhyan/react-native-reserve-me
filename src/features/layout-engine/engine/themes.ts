import { findAsset } from '../assets/registry';
import { touch } from './document';
import { findPreset } from './environment';
import { EnvironmentPresetId, FloorKind, LayoutDocument, MaterialId, ThemeId } from './types';

/**
 * Restaurant themes. A theme sets floor and wall materials, furniture
 * finishes and a lighting preset in one step. It never touches tables,
 * seats, positions, combinations or anything a booking depends on.
 */
export interface Theme {
  id: ThemeId;
  name: string;
  floor: MaterialId;
  /** Floor for terraces, when it differs. */
  terraceFloor?: MaterialId;
  walls: MaterialId;
  /** Finish per procedural model family; used only where the asset offers it. */
  finishes: { tables: MaterialId; sofa: MaterialId; plant: MaterialId; rug: MaterialId; lamp: MaterialId };
  environment: EnvironmentPresetId;
}

export const THEMES: Theme[] = [
  {
    id: 'japanese',
    name: 'Japanese',
    floor: 'bamboo',
    walls: 'whitePlaster',
    finishes: { tables: 'lightOak', sofa: 'linen', plant: 'ceramic', rug: 'linen', lamp: 'blackSteel' },
    environment: 'morning',
  },
  {
    id: 'scandinavian',
    name: 'Scandinavian',
    floor: 'lightOak',
    walls: 'whitePlaster',
    finishes: { tables: 'lightOak', sofa: 'linen', plant: 'ceramic', rug: 'linen', lamp: 'brass' },
    environment: 'lunch',
  },
  {
    id: 'italian',
    name: 'Italian trattoria',
    floor: 'terracotta',
    walls: 'linen',
    finishes: { tables: 'darkWalnut', sofa: 'leather', plant: 'terracotta', rug: 'terracotta', lamp: 'brass' },
    environment: 'sunset',
  },
  {
    id: 'luxury',
    name: 'Luxury',
    floor: 'marble',
    walls: 'navy',
    finishes: { tables: 'marble', sofa: 'velvet', plant: 'brass', rug: 'navy', lamp: 'brass' },
    environment: 'romantic',
  },
  {
    id: 'industrial',
    name: 'Industrial',
    floor: 'concrete',
    walls: 'charcoal',
    finishes: { tables: 'darkWalnut', sofa: 'leather', plant: 'concrete', rug: 'terracotta', lamp: 'blackSteel' },
    environment: 'rainy',
  },
  {
    id: 'armenian',
    name: 'Armenian traditional',
    floor: 'tuff',
    walls: 'tuff',
    finishes: { tables: 'darkWalnut', sofa: 'velvet', plant: 'terracotta', rug: 'terracotta', lamp: 'brass' },
    environment: 'sunset',
  },
  {
    id: 'mediterranean',
    name: 'Mediterranean',
    floor: 'terracotta',
    walls: 'whitePlaster',
    finishes: { tables: 'lightOak', sofa: 'linen', plant: 'terracotta', rug: 'navy', lamp: 'brushedMetal' },
    environment: 'lunch',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    floor: 'stone',
    walls: 'navy',
    finishes: { tables: 'blackSteel', sofa: 'leather', plant: 'blackSteel', rug: 'navy', lamp: 'neon' },
    environment: 'specialEvent',
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    floor: 'concrete',
    walls: 'whitePlaster',
    finishes: { tables: 'marble', sofa: 'linen', plant: 'ceramic', rug: 'linen', lamp: 'blackSteel' },
    environment: 'lunch',
  },
  {
    id: 'garden',
    name: 'Outdoor garden',
    floor: 'stone',
    terraceFloor: 'stone',
    walls: 'sage',
    finishes: { tables: 'lightOak', sofa: 'linen', plant: 'terracotta', rug: 'linen', lamp: 'blackSteel' },
    environment: 'morning',
  },
];

export const findTheme = (id: string | undefined) => THEMES.find(t => t.id === id);

const floorFor = (theme: Theme, kind: FloorKind) =>
  kind === 'terrace' ? theme.terraceFloor ?? 'terracotta' : theme.floor;

/** Applies a theme as one document change (one undo step). */
export const applyTheme = (doc: LayoutDocument, id: ThemeId): LayoutDocument => {
  const theme = findTheme(id);
  if (!theme) {
    return doc;
  }
  const finishFor = (assetId: string): MaterialId | undefined => {
    const asset = findAsset(assetId);
    if (!asset) {
      return undefined;
    }
    const family =
      asset.category === 'tables'
        ? theme.finishes.tables
        : asset.model === 'sofa'
        ? theme.finishes.sofa
        : asset.model === 'plant'
        ? theme.finishes.plant
        : asset.model === 'rug'
        ? theme.finishes.rug
        : asset.model === 'floorLamp'
        ? theme.finishes.lamp
        : undefined;
    return family && asset.materials.includes(family) ? family : undefined;
  };
  const p = findPreset(theme.environment)!;
  return touch({
    ...doc,
    theme: theme.id,
    environment: { timeOfDay: p.timeOfDay, preset: p.id },
    floors: doc.floors.map(f => ({
      ...f,
      room: { ...f.room, floorMaterial: floorFor(theme, f.kind), wallMaterial: theme.walls },
      objects: f.objects.map(o => {
        const material = finishFor(o.assetId);
        return material && material !== o.material ? { ...o, material } : o;
      }),
    })),
  });
};
