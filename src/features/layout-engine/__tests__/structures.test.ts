import { describe, expect, it } from '@jest/globals';
import { footprintOf, getAsset, listAssets } from '../assets/registry';
import { addObject, createLayout, duplicateObject, getFloor, makeObject } from '../engine/document';
import { addOpening } from '../engine/openings';
import { checkPlacement, objectShapes } from '../engine/placement';
import { setWallHeight } from '../engine/rooms';
import { parseLayout, serializeLayout } from '../engine/serialization';
import { objectLength, setObjectLength } from '../engine/structures';
import { layoutSuggestions } from '../engine/suggestions';
import { LayoutDocument, PlacedObject } from '../engine/types';

const ok = <T extends { ok: boolean }>(r: T) => {
  if (!r.ok) {
    throw new Error((r as any).error);
  }
  return r as Extract<T, { ok: true }>;
};

const place = (doc: LayoutDocument, assetId: string, x: number, z: number, rotation = 0) => {
  const object = makeObject(doc, assetId, { x, z }, rotation);
  return { doc: addObject(doc, object), object };
};

const COLUMN = 'structure.column.square';
const LOW = 'structure.partition.low';
const PLANT = 'decor.plant';

describe('columns and partitions', () => {
  it('lists them under Structure as solid building elements', () => {
    const ids = listAssets('structure').map(a => a.id);
    expect(ids).toEqual([COLUMN, 'structure.column.round', LOW, 'structure.partition.wall']);
    for (const id of ids) {
      expect(getAsset(id)).toMatchObject({ collides: true, structural: true });
    }
    expect(getAsset(COLUMN).fullHeight).toBe(true);
    expect(getAsset(LOW).fullHeight).toBeUndefined();
  });

  it('collides like furniture but, like a wall, is not flagged as crowding', () => {
    const { doc } = place(createLayout('r'), COLUMN, 0, 0);
    const floor = getFloor(doc);
    const plant = (x: number) => makeObject(doc, PLANT, { x, z: 0 });
    expect(checkPlacement(floor, plant(0.25))).toMatchObject({ validity: 'invalid', reason: 'Overlaps another item' });
    // 0.25 m gap: fine beside a column, a crowding hint beside another plant.
    expect(checkPlacement(floor, plant(0.75)).validity).toBe('valid');
    const { doc: withPlant } = place(createLayout('r'), PLANT, 0, 0);
    expect(checkPlacement(getFloor(withPlant), makeObject(withPlant, PLANT, { x: 0.75, z: 0 })).validity).toBe('warning');
  });

  it('keeps a door’s swing free of partitions', () => {
    const door = ok(addOpening(createLayout('r'), undefined, 'door', 'south'));
    const floor = getFloor(door.doc);
    const partition = makeObject(door.doc, LOW, { x: 0, z: 9.5 });
    expect(checkPlacement(floor, partition)).toMatchObject({ validity: 'invalid', reason: 'In front of the door' });
  });

  it('gives no tight-gap hint for a table beside a column', () => {
    const { doc: base } = place(createLayout('r'), 'table.round.small', 0, 0);
    // Closest spot to the table, chairs included, where a column still fits.
    let x = 0.25;
    while (checkPlacement(getFloor(base), makeObject(base, COLUMN, { x, z: 0 })).validity === 'invalid') {
      x += 0.25;
    }
    const withColumn = place(base, COLUMN, x, 0).doc;
    expect(layoutSuggestions(withColumn).filter(s => s.kind === 'crowded')).toEqual([]);
    const withPlant = place(base, PLANT, x, 0).doc;
    expect(layoutSuggestions(withPlant).filter(s => s.kind === 'crowded')).toHaveLength(1);
  });
});

describe('partition length', () => {
  const setup = () => {
    const a = place(createLayout('r'), LOW, 0, 0);
    const b = place(a.doc, PLANT, 1.5, 0);
    return { doc: b.doc, id: a.object.id };
  };
  const partition = (doc: LayoutDocument, id: string) => getFloor(doc).objects.find(o => o.id === id)!;

  it('defaults to the asset’s width and snaps changes to 0.25 m', () => {
    const { doc, id } = setup();
    expect(objectLength(partition(doc, id))).toBe(2);
    const next = ok(setObjectLength(doc, id, 2.3)).doc;
    expect(partition(next, id).length).toBe(2.25);
    const fp = footprintOf(getAsset(LOW), partition(next, id));
    expect(fp).toMatchObject({ shape: 'rect', width: 2.25 });
    // Collision shapes use the stretched footprint.
    const shape = objectShapes(partition(next, id))[0];
    expect(shape.kind === 'poly' && Math.max(...shape.points.map(p => p.x))).toBeCloseTo(1.125);
  });

  it('is refused when it would reach another item, the walls, or leave its range', () => {
    const { doc, id } = setup();
    expect(setObjectLength(doc, id, 3)).toEqual({ ok: false, error: 'No room for 3 m here (overlaps another item)' });
    expect(setObjectLength(doc, id, 0.25)).toEqual({ ok: false, error: 'A low partition is 0.5–6 m long' });
    expect(setObjectLength(doc, id, 7)).toMatchObject({ ok: false });
    const lone = place(createLayout('r', { width: 6, length: 6 }), LOW, 1, 0);
    expect(setObjectLength(lone.doc, lone.object.id, 5)).toEqual({
      ok: false,
      error: 'No room for 5 m here (outside the room)',
    });
    // Wall to wall is allowed.
    const centred = place(createLayout('r', { width: 6, length: 6 }), LOW, 0, 0);
    expect(setObjectLength(centred.doc, centred.object.id, 6).ok).toBe(true);
    const column = place(doc, COLUMN, -5, -5);
    expect(setObjectLength(column.doc, column.object.id, 1)).toEqual({ ok: false, error: 'This item has a fixed size' });
    expect(objectLength(column.object)).toBeUndefined();
  });

  it('survives save, load and duplicate, and a bad length is rejected', () => {
    const { doc, id } = setup();
    const next = ok(setObjectLength(doc, id, 1.5)).doc;
    const loaded = parseLayout(serializeLayout(next));
    expect(loaded.ok && partition(loaded.doc, id).length).toBe(1.5);
    const copy = duplicateObject(next, id)!;
    expect(partition(copy.doc, copy.id).length).toBe(1.5);
    const broken = JSON.parse(serializeLayout(next));
    broken.floors[0].objects.find((o: PlacedObject) => o.id === id).length = 'long';
    expect(parseLayout(JSON.stringify(broken))).toMatchObject({ ok: false });
  });
});

describe('ceiling height', () => {
  it('is set within 2.4–6 m, rounded to 0.1 m', () => {
    const doc = createLayout('r');
    const floorId = getFloor(doc).id;
    expect(getFloor(ok(setWallHeight(doc, floorId, 3.44)).doc).room.wallHeight).toBe(3.4);
    expect(setWallHeight(doc, floorId, 2.2)).toEqual({ ok: false, error: 'Ceiling height must be between 2.4 and 6 m' });
    expect(setWallHeight(doc, floorId, 6.2)).toMatchObject({ ok: false });
  });

  it('keeps doors and windows fitting at the lowest ceiling', () => {
    let doc = ok(addOpening(createLayout('r'), undefined, 'door', 'south')).doc;
    doc = ok(addOpening(doc, undefined, 'window', 'north')).doc;
    const low = ok(setWallHeight(doc, getFloor(doc).id, 2.4)).doc;
    expect(getFloor(low).room.wallHeight).toBe(2.4);
    expect(getFloor(low).openings).toHaveLength(2);
  });
});
