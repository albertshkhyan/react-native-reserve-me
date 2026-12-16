import { describe, expect, it } from '@jest/globals';
import { getAsset, MATERIALS, listAssets, WALL_MATERIALS, FLOOR_MATERIALS } from '../assets/registry';
import { addObject, createLayout, makeObject, setTimeOfDay } from '../engine/document';
import {
  DAY_LOOK,
  ENVIRONMENT_PRESETS,
  environmentLook,
  NIGHT_LOOK,
  setEnvironmentPreset,
  setWallMaterial,
} from '../engine/environment';
import { addFloor } from '../engine/rooms';
import { parseLayout, serializeLayout } from '../engine/serialization';
import { addCombination, allTables } from '../engine/tableOps';
import { applyTheme, THEMES } from '../engine/themes';
import { LayoutDocument } from '../engine/types';

/** A restaurant with two tables in a combination, a sofa, a lamp and a terrace. */
const restaurant = (): LayoutDocument => {
  let doc = createLayout('r');
  const a = makeObject(doc, 'table.square', { x: -2, z: 0 }, 0);
  doc = addObject(doc, a);
  const b = makeObject(doc, 'table.square', { x: 2, z: 0 }, 0);
  doc = addObject(doc, b);
  doc = addObject(doc, makeObject(doc, 'seating.sofa', { x: 0, z: 4 }, 0));
  doc = addObject(doc, makeObject(doc, 'lighting.floorLamp', { x: 3, z: 4 }, 0));
  const combo = addCombination(doc, [a.id, b.id]);
  doc = combo.ok ? combo.doc : doc;
  const terrace = addFloor(doc, { name: 'Terrace', kind: 'terrace', width: 10, length: 8 });
  return terrace.ok ? terrace.doc : doc;
};

/** Everything a booking can depend on. */
const bookingFacts = (doc: LayoutDocument) => ({
  tables: allTables(doc).map(t => ({ id: t.object.id, floor: t.floor.id, position: t.object.position, rotation: t.object.rotation, table: t.table })),
  objects: doc.floors.map(f => f.objects.map(o => ({ id: o.id, assetId: o.assetId, position: o.position }))),
  rooms: doc.floors.map(f => ({ id: f.id, kind: f.kind, width: f.room.width, length: f.room.length })),
  combinations: doc.combinations,
  nextTableNumber: doc.nextTableNumber,
});

describe('materials', () => {
  it('every asset finish, floor and wall material is defined', () => {
    for (const a of listAssets()) {
      for (const m of a.materials) {
        expect(MATERIALS[m]).toBeDefined();
      }
      expect(a.materials).toContain(a.defaultMaterial);
      expect(a.version).toBeGreaterThanOrEqual(1);
      expect(a.license.length).toBeGreaterThan(0);
    }
    for (const m of [...FLOOR_MATERIALS, ...WALL_MATERIALS]) {
      expect(MATERIALS[m]).toBeDefined();
    }
  });

  it('wall material changes one room as one document change', () => {
    const doc = restaurant();
    const next = setWallMaterial(doc, 'navy', doc.floors[0].id);
    expect(next.floors[0].room.wallMaterial).toBe('navy');
    expect(next.floors[1].room.wallMaterial).toBe(doc.floors[1].room.wallMaterial);
  });
});

describe('environment presets', () => {
  it('a preset sets day or night with it, and plain day/night clears it', () => {
    const doc = createLayout('r');
    const romantic = setEnvironmentPreset(doc, 'romantic');
    expect(romantic.environment).toEqual({ timeOfDay: 'night', preset: 'romantic' });
    expect(environmentLook(romantic.environment).lampsOn).toBe(true);
    const day = setTimeOfDay(romantic, 'day');
    expect(day.environment).toEqual({ timeOfDay: 'day' });
    expect(environmentLook(day.environment)).toBe(DAY_LOOK);
    expect(environmentLook(setTimeOfDay(day, 'night').environment)).toBe(NIGHT_LOOK);
    expect(setEnvironmentPreset(romantic, null).environment).toEqual({ timeOfDay: 'night' });
  });

  it('has the eight moods from the spec, each with a distinct id', () => {
    expect(ENVIRONMENT_PRESETS.map(p => p.id)).toEqual([
      'morning',
      'lunch',
      'sunset',
      'romantic',
      'rainy',
      'winter',
      'grandOpening',
      'specialEvent',
    ]);
  });
});

describe('themes', () => {
  it('change looks only: no table, seat, position or combination changes', () => {
    const doc = restaurant();
    expect(doc.combinations).toHaveLength(1);
    expect(doc.floors).toHaveLength(2);
    for (const theme of THEMES) {
      const themed = applyTheme(doc, theme.id);
      expect(bookingFacts(themed)).toEqual(bookingFacts(doc));
      expect(themed.theme).toBe(theme.id);
      expect(themed.environment.preset).toBe(theme.environment);
    }
  });

  it('set floors, walls and the finishes each asset offers', () => {
    const themed = applyTheme(restaurant(), 'luxury');
    const [main, terrace] = themed.floors;
    expect(main.room).toMatchObject({ floorMaterial: 'marble', wallMaterial: 'navy' });
    expect(terrace.room.floorMaterial).toBe('terracotta');
    for (const o of main.objects) {
      const asset = getAsset(o.assetId);
      expect(asset.materials).toContain(o.material ?? asset.defaultMaterial);
    }
    expect(main.objects.find(o => o.assetId === 'seating.sofa')?.material).toBe('velvet');
    expect(main.objects.find(o => o.assetId === 'table.square')?.material).toBe('marble');
  });

  it('survive a save and load; unknown looks from a newer app fall back to day', () => {
    const themed = applyTheme(restaurant(), 'cyberpunk');
    const loaded = parseLayout(serializeLayout(themed));
    expect(loaded.ok && loaded.doc.theme).toBe('cyberpunk');
    expect(loaded.ok && loaded.doc.environment).toEqual({ timeOfDay: 'night', preset: 'specialEvent' });

    const future = JSON.parse(serializeLayout(themed));
    future.theme = 'artDeco';
    future.environment = { timeOfDay: 'night', preset: 'aurora' };
    const fallback = parseLayout(JSON.stringify(future));
    expect(fallback.ok).toBe(true);
    if (fallback.ok) {
      expect(fallback.doc.theme).toBeUndefined();
      expect(fallback.doc.environment).toEqual({ timeOfDay: 'night' });
    }
  });
});
