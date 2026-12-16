import { describe, expect, it } from '@jest/globals';
import { getAsset } from '../assets/registry';
import { chairsForTable, clampChairCount, localChairLayout, maxChairs } from '../engine/chairs';
import {
  addObject,
  createLayout,
  deleteObject,
  duplicateObject,
  getFloor,
  layoutStats,
  makeObject,
  moveObject,
  setChairCount,
  setFloorMaterial,
  transformObject,
} from '../engine/document';
import { placeFootprint, rotate, separation } from '../engine/geometry';
import { History } from '../engine/history';
import { checkPlacement, objectShapes } from '../engine/placement';
import { parseLayout, serializeLayout } from '../engine/serialization';
import { snapPosition, snapRotation } from '../engine/snapping';
import { addCombination, findTable, updateTable } from '../engine/tableOps';
import { defaultMinParty } from '../engine/tables';
import { addFloor, removeFloor, resizeRoom, validateRoomSize } from '../engine/rooms';
import { buildLayout, starterLayout } from '../engine/templates';

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

describe('geometry', () => {
  it('rotates like three.js rotation.y (+x turns towards -z)', () => {
    const p = rotate({ x: 1, z: 0 }, Math.PI / 2);
    expect(close(p.x, 0)).toBe(true);
    expect(close(p.z, -1)).toBe(true);
  });

  it('measures separation between circles and rectangles', () => {
    const a = placeFootprint({ shape: 'circle', radius: 0.5 }, { x: 0, z: 0 }, 0);
    const b = placeFootprint({ shape: 'circle', radius: 0.5 }, { x: 1.5, z: 0 }, 0);
    expect(close(separation(a, b), 0.5)).toBe(true);
    const r = placeFootprint({ shape: 'rect', width: 2, depth: 1 }, { x: 0, z: 0 }, 0);
    const c = placeFootprint({ shape: 'circle', radius: 0.5 }, { x: 0, z: 1.5 }, 0);
    expect(close(separation(r, c), 0.5)).toBe(true);
    expect(separation(r, placeFootprint({ shape: 'circle', radius: 0.5 }, { x: 0.2, z: 0 }, 0))).toBeLessThan(0);
  });

  it('uses rotation for rectangles (SAT)', () => {
    const long = { shape: 'rect' as const, width: 2, depth: 0.5 };
    const a = placeFootprint(long, { x: 0, z: 0 }, 0);
    const b = placeFootprint(long, { x: 0, z: 1 }, 0);
    expect(separation(a, b)).toBeGreaterThan(0);
    const turned = placeFootprint(long, { x: 0, z: 1 }, Math.PI / 2);
    expect(separation(a, turned)).toBeLessThan(0);
  });
});

describe('snapping', () => {
  it('snaps positions to 0.25 m and rotations to 15°', () => {
    expect(snapPosition({ x: 1.13, z: -0.12 })).toEqual({ x: 1.25, z: 0 });
    expect(close(snapRotation((44 * Math.PI) / 180), (45 * Math.PI) / 180)).toBe(true);
    expect(snapRotation(Math.PI * 2 - 0.01)).toBe(0);
    expect(close(snapRotation(-Math.PI / 2), (3 * Math.PI) / 2)).toBe(true);
  });
});

describe('chairs', () => {
  const small = getAsset('table.round.small');
  const rect = getAsset('table.rect');

  it('clamps to the asset rule and the physical capacity', () => {
    expect(clampChairCount(small, 0)).toBe(1);
    expect(clampChairCount(small, 99)).toBe(maxChairs(small));
    expect(maxChairs(small)).toBeLessThanOrEqual(6);
  });

  it('places round-table chairs evenly, all facing the centre', () => {
    const chairs = localChairLayout(small, 6);
    expect(chairs).toHaveLength(6);
    for (const c of chairs) {
      // Local +z rotated by the chair rotation must point at the origin.
      const facing = rotate({ x: 0, z: 1 }, c.rotation);
      const toCentre = { x: -c.position.x, z: -c.position.z };
      const len = Math.hypot(toCentre.x, toCentre.z);
      expect(close(facing.x, toCentre.x / len, 1e-6)).toBe(true);
      expect(close(facing.z, toCentre.z / len, 1e-6)).toBe(true);
    }
  });

  it('fills the long sides of a rectangular table first', () => {
    const chairs = localChairLayout(rect, 6);
    expect(chairs).toHaveLength(6);
    // 1.8 m long side fits 3 seats per side, so no chair sits at the ends.
    expect(chairs.every(c => Math.abs(c.position.x) < 0.9)).toBe(true);
  });

  it('moves chairs with the table', () => {
    const doc = createLayout('r1');
    const table = makeObject(doc, 'table.round.small', { x: 2, z: 3 }, Math.PI / 2);
    const chairs = chairsForTable(table, small);
    for (const c of chairs) {
      expect(close(Math.hypot(c.position.x - 2, c.position.z - 3), 0.45 + 0.32, 1e-6)).toBe(true);
    }
  });
});

describe('placement', () => {
  it('accepts a free spot, warns when crowded, rejects overlap and outside', () => {
    let doc = createLayout('r1');
    const a = makeObject(doc, 'table.round.small', { x: 0, z: 0 });
    doc = addObject(doc, a);
    const floor = getFloor(doc);
    const probe = makeObject(doc, 'table.round.small', { x: 0, z: 0 });
    expect(checkPlacement(floor, { ...probe, position: { x: 4, z: 0 } }).validity).toBe('valid');
    expect(checkPlacement(floor, { ...probe, position: { x: 1.25, z: 0 } }).validity).toBe('warning');
    expect(checkPlacement(floor, { ...probe, position: { x: 0.5, z: 0 } }).validity).toBe('invalid');
    expect(checkPlacement(floor, { ...probe, position: { x: 7.4, z: 0 } }).reason).toBe('Outside the room');
  });

  it('ignores the object itself while it moves, and rugs never collide', () => {
    let doc = createLayout('r1');
    const a = makeObject(doc, 'table.square', { x: 0, z: 0 });
    doc = addObject(doc, a);
    const floor = getFloor(doc);
    expect(checkPlacement(floor, { ...a, position: { x: 0.25, z: 0 } }).validity).toBe('valid');
    const rug = makeObject(doc, 'decor.rug', { x: 0, z: 0 });
    expect(checkPlacement(floor, rug).validity).toBe('valid');
  });

  it('includes chairs in the collision shapes', () => {
    const doc = createLayout('r1');
    const t = makeObject(doc, 'table.round.large', { x: 0, z: 0 });
    expect(objectShapes(t)).toHaveLength(1 + t.table!.chairCount);
  });
});

describe('document operations', () => {
  it('numbers tables uniquely, including after delete and duplicate', () => {
    let doc = createLayout('r1');
    const t1 = makeObject(doc, 'table.round.small', { x: -3, z: 0 });
    doc = addObject(doc, t1);
    const t2 = makeObject(doc, 'table.square', { x: 3, z: 0 });
    doc = addObject(doc, t2);
    doc = deleteObject(doc, t2.id);
    const dup = duplicateObject(doc, t1.id)!;
    expect(dup).not.toBeNull();
    const numbers = getFloor(dup.doc).objects.map(o => o.table!.number);
    expect(numbers).toEqual([1, 3]);
    const copy = getFloor(dup.doc).objects.find(o => o.id === dup.id)!;
    expect(checkPlacement(getFloor(dup.doc), copy).validity).not.toBe('invalid');
  });

  it('keeps the input document unchanged (immutability)', () => {
    let doc = createLayout('r1');
    const t = makeObject(doc, 'table.round.small', { x: 0, z: 0 });
    doc = addObject(doc, t);
    const before = serializeLayout(doc);
    moveObject(doc, t.id, { x: 2, z: 2 });
    setChairCount(doc, t.id, 6);
    setFloorMaterial(doc, 'marble');
    expect(serializeLayout(doc)).toBe(before);
  });

  it('changes chair count within limits and updates capacity', () => {
    let doc = createLayout('r1');
    const t = makeObject(doc, 'table.round.small', { x: 0, z: 0 });
    doc = addObject(doc, t);
    expect(layoutStats(doc).seats).toBe(2);
    doc = setChairCount(doc, t.id, 6);
    expect(layoutStats(doc).seats).toBe(6);
    expect(getFloor(doc).objects[0].table!.maxParty).toBe(6);
    doc = setChairCount(doc, t.id, 40);
    expect(getFloor(doc).objects[0].table!.chairCount).toBe(maxChairs(getAsset('table.round.small')));
  });

  it('commits a move and rotation together, snapped', () => {
    let doc = createLayout('r1');
    const t = makeObject(doc, 'table.square', { x: 0, z: 0 });
    doc = addObject(doc, t);
    doc = transformObject(doc, t.id, { x: 1.1, z: 2.9 }, 0.27);
    const o = getFloor(doc).objects[0];
    expect(o.position).toEqual({ x: 1, z: 3 });
    expect(close(o.rotation, Math.PI / 12)).toBe(true);
  });
});

describe('history', () => {
  it('undoes and redoes snapshots, and a new commit clears redo', () => {
    const h = new History<number>();
    let v = 1;
    h.push(v);
    v = 2;
    h.push(v);
    v = 3;
    v = h.undo(v)!;
    expect(v).toBe(2);
    v = h.undo(v)!;
    expect(v).toBe(1);
    expect(h.canUndo).toBe(false);
    v = h.redo(v)!;
    expect(v).toBe(2);
    h.push(v);
    v = 9;
    expect(h.canRedo).toBe(false);
  });
});

describe('serialization', () => {
  it('round-trips a layout', () => {
    const doc = starterLayout('r1', { width: 15, length: 20 });
    const parsed = parseLayout(serializeLayout(doc));
    expect(parsed.ok).toBe(true);
    expect(parsed.ok && parsed.doc).toEqual(doc);
  });

  it('rejects broken or future documents', () => {
    expect(parseLayout('{').ok).toBe(false);
    expect(parseLayout(JSON.stringify({ schemaVersion: 99 })).ok).toBe(false);
  });

  it('keeps objects with unknown assets instead of deleting them', () => {
    const doc = createLayout('r1');
    const unknown = { id: 'x', assetId: 'decor.fountain.v9', position: { x: 0, z: 0 }, rotation: 0 };
    doc.floors[0].objects.push(unknown);
    const parsed = parseLayout(serializeLayout(doc));
    expect(parsed.ok && parsed.doc.floors[0].objects).toEqual([unknown]);
    expect(parsed.ok && parsed.missingAssets).toEqual(['x']);
    // And a re-save keeps it.
    const again = parsed.ok ? parseLayout(serializeLayout(parsed.doc)) : parsed;
    expect(again.ok && again.doc.floors[0].objects).toHaveLength(1);
  });
});

describe('templates', () => {
  it('places every requested table without overlaps', () => {
    const doc = buildLayout('r1', {
      room: { width: 15, length: 20 },
      tables: Array.from({ length: 20 }, (_, i) =>
        ['table.round.small', 'table.square', 'table.rect', 'table.square'][i % 4],
      ),
      pitch: { x: 3.25, z: 3.5 },
    });
    const floor = getFloor(doc);
    expect(layoutStats(doc).tables).toBe(20);
    for (const o of floor.objects) {
      expect(checkPlacement(floor, o).validity).not.toBe('invalid');
    }
  });
});

describe('schema v2: tables', () => {
  it('defaults the minimum party to half the seats, rounded up', () => {
    expect([1, 2, 3, 4, 5, 6, 8].map(defaultMinParty)).toEqual([1, 1, 2, 2, 3, 3, 4]);
    const doc = createLayout('r1');
    const table = makeObject(doc, 'table.square', { x: 0, z: 0 });
    expect(table.table).toMatchObject({ chairCount: 4, minParty: 2, maxParty: 4, availability: 'available' });
  });

  it('keeps the minimum following the chairs until the owner sets it', () => {
    let doc = createLayout('r1');
    const t = makeObject(doc, 'table.rect', { x: 0, z: 0 });
    doc = addObject(doc, t);
    doc = setChairCount(doc, t.id, 4);
    expect(findTable(doc, t.id)!.table.minParty).toBe(2);
    const r = updateTable(doc, t.id, { minParty: 1 });
    expect(r.ok).toBe(true);
    doc = r.ok ? r.doc : doc;
    doc = setChairCount(doc, t.id, 6);
    expect(findTable(doc, t.id)!.table).toMatchObject({ minParty: 1, maxParty: 6, minPartyCustom: true });
  });

  it('refuses invalid party ranges and duplicate numbers, keeps the internal id', () => {
    let doc = createLayout('r1');
    const a = makeObject(doc, 'table.square', { x: -3, z: 0 });
    doc = addObject(doc, a);
    const b = makeObject(doc, 'table.square', { x: 3, z: 0 });
    doc = addObject(doc, b);
    expect(updateTable(doc, a.id, { minParty: 5 })).toMatchObject({ ok: false });
    expect(updateTable(doc, a.id, { maxParty: 9 })).toMatchObject({ ok: false });
    expect(updateTable(doc, a.id, { minParty: 3, maxParty: 2 })).toMatchObject({ ok: false });
    expect(updateTable(doc, b.id, { number: a.table!.number })).toMatchObject({ ok: false });
    const renamed = updateTable(doc, b.id, { number: 12, name: 'Window', vip: true });
    expect(renamed.ok).toBe(true);
    const t = renamed.ok ? findTable(renamed.doc, b.id)! : null;
    expect(t?.object.id).toBe(b.id);
    expect(t?.table).toMatchObject({ number: 12, name: 'Window', vip: true });
    expect(renamed.ok && renamed.doc.nextTableNumber).toBe(13);
  });

  it('combines tables in one room and drops a combination when a member is deleted', () => {
    let doc = createLayout('r1');
    const a = makeObject(doc, 'table.square', { x: -2, z: 0 });
    doc = addObject(doc, a);
    const b = makeObject(doc, 'table.square', { x: 2, z: 0 });
    doc = addObject(doc, b);
    expect(addCombination(doc, [a.id]).ok).toBe(false);
    const combined = addCombination(doc, [a.id, b.id]);
    expect(combined.ok).toBe(true);
    doc = combined.ok ? combined.doc : doc;
    expect(doc.combinations[0]).toMatchObject({ minParty: 5, maxParty: 8 });
    expect(addCombination(doc, [b.id, a.id]).ok).toBe(false);
    expect(deleteObject(doc, a.id).combinations).toEqual([]);
  });
});

describe('schema v2: rooms', () => {
  it('validates sizes in one shared place', () => {
    expect(validateRoomSize(15, 20)).toBeNull();
    expect(validateRoomSize(5, 20)).toMatch('Width');
    expect(validateRoomSize(15, 41)).toMatch('Length');
  });

  it('refuses a resize that would leave items outside the walls', () => {
    let doc = createLayout('r1', { width: 15, length: 20 });
    const t = makeObject(doc, 'table.square', { x: 6, z: 0 });
    doc = addObject(doc, t);
    const floorId = getFloor(doc).id;
    const shrink = resizeRoom(doc, floorId, 8, 20);
    expect(shrink.ok).toBe(false);
    expect(!shrink.ok && shrink.outside).toEqual([t.id]);
    expect(resizeRoom(doc, floorId, 16, 22).ok).toBe(true);
  });

  it('adds terraces and VIP rooms and only removes empty ones', () => {
    const doc = createLayout('r1');
    const added = addFloor(doc, { name: 'Terrace', kind: 'terrace', width: 10, length: 8 });
    expect(added.ok).toBe(true);
    const next = added.ok ? added.doc : doc;
    expect(next.floors.map(f => f.kind)).toEqual(['indoor', 'terrace']);
    expect(removeFloor(next, next.floors[1].id).ok).toBe(true);
    expect(removeFloor(doc, doc.floors[0].id).ok).toBe(false);
  });
});

describe('schema migration', () => {
  it('upgrades a v1 layout: table attributes, room kind, combinations', () => {
    const v1 = {
      schemaVersion: 1,
      id: 'l1',
      restaurantId: 'r1',
      environment: { timeOfDay: 'day' },
      nextTableNumber: 2,
      updatedAt: '2026-12-01T00:00:00.000Z',
      floors: [
        {
          id: 'f1',
          name: 'Main floor',
          room: { width: 15, length: 20, wallHeight: 3, floorMaterial: 'lightOak', wallMaterial: 'linen' },
          objects: [
            {
              id: 'o1',
              assetId: 'table.square',
              position: { x: 0, z: 0 },
              rotation: 0,
              table: { number: 1, chairCount: 4, minParty: 1, maxParty: 4, reservable: true },
            },
          ],
        },
      ],
    };
    const parsed = parseLayout(JSON.stringify(v1));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    expect(parsed.migratedFrom).toBe(1);
    expect(parsed.doc.schemaVersion).toBe(2);
    expect(parsed.doc.combinations).toEqual([]);
    expect(parsed.doc.floors[0].kind).toBe('indoor');
    expect(parsed.doc.floors[0].objects[0].table).toMatchObject({
      number: 1,
      minParty: 2,
      category: 'standard',
      vip: false,
      accessible: false,
      availability: 'available',
    });
  });
});
