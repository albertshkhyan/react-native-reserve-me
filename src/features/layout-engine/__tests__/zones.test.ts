import { describe, expect, it } from '@jest/globals';
import { addObject, createLayout, getFloor, makeObject } from '../engine/document';
import { checkPlacement } from '../engine/placement';
import { resizeRoom } from '../engine/rooms';
import { parseLayout, serializeLayout } from '../engine/serialization';
import { allTables, updateTable } from '../engine/tableOps';
import { applyTheme } from '../engine/themes';
import { LayoutDocument } from '../engine/types';
import { addZone, checkZone, findZone, removeZone, updateZone, zonesOf } from '../engine/zoneOps';

const ok = <T extends { ok: boolean }>(r: T) => {
  if (!r.ok) {
    throw new Error((r as any).error);
  }
  return r as Extract<T, { ok: true }>;
};

/** 15 × 20 m room with a 4 × 3 m kitchen centred at (−5, −8). */
const withKitchen = () => {
  const doc = createLayout('r');
  const added = ok(addZone(doc, undefined, 'kitchen', { x: -5, z: -8 }));
  return { doc: added.doc, id: added.id! };
};

const zone = (doc: LayoutDocument, id: string) => findZone(getFloor(doc), id)!;

describe('functional zones', () => {
  it('adds a zone of its default size at the free spot nearest the requested point', () => {
    const { doc, id } = withKitchen();
    expect(zone(doc, id)).toMatchObject({ kind: 'kitchen', width: 4, depth: 3, center: { x: -5, z: -8 } });
    expect(zonesOf(getFloor(createLayout('r')))).toEqual([]);
  });

  it('keeps zones inside the room and apart from each other', () => {
    const { doc, id } = withKitchen();
    expect(updateZone(doc, undefined, id, { center: { x: -6, z: -8 } })).toMatchObject({
      ok: false,
      error: 'Outside the room',
    });
    expect(updateZone(doc, undefined, id, { width: 25 })).toMatchObject({ ok: false });
    // A bar asked for on top of the kitchen lands beside it instead.
    const bar = ok(addZone(doc, undefined, 'bar', { x: -5, z: -8 }));
    const floor = getFloor(bar.doc);
    expect(checkZone(floor, zone(bar.doc, bar.id!))).toBeNull();
    expect(updateZone(bar.doc, undefined, bar.id!, { center: { x: -5, z: -8 } })).toMatchObject({
      ok: false,
      error: 'Overlaps the kitchen',
    });
  });

  it('refuses a bookable table in the kitchen, with the reason', () => {
    const { doc } = withKitchen();
    const floor = getFloor(doc);
    const table = makeObject(doc, 'table.square', { x: -5, z: -8 });
    expect(checkPlacement(floor, table)).toMatchObject({
      validity: 'invalid',
      reason: 'Bookable tables can’t go in the kitchen',
    });
    // A staff table (not bookable) may stand there.
    const staff = { ...table, table: { ...table.table!, reservable: false } };
    expect(checkPlacement(floor, staff).validity).not.toBe('invalid');
    // Plants are not tables.
    expect(checkPlacement(floor, makeObject(doc, 'decor.plant', { x: -5, z: -8 })).validity).not.toBe('invalid');
  });

  it('refuses making a table in the kitchen bookable, and a kitchen over a bookable table', () => {
    const { doc } = withKitchen();
    const staffTable = makeObject(doc, 'table.square', { x: -5, z: -8 });
    const placed = addObject(doc, { ...staffTable, table: { ...staffTable.table!, reservable: false } });
    expect(updateTable(placed, staffTable.id, { reservable: true })).toMatchObject({
      ok: false,
      error: 'Bookable tables can’t go in the kitchen. Move it out first.',
    });
    let dining = createLayout('r');
    const guestTable = makeObject(dining, 'table.square', { x: 0, z: 0 });
    dining = addObject(dining, guestTable);
    const kitchen = ok(addZone(dining, undefined, 'kitchen', { x: 0, z: 0 }));
    const k = zone(kitchen.doc, kitchen.id!);
    expect(Math.abs(k.center.x) + Math.abs(k.center.z)).toBeGreaterThan(0);
    expect(updateZone(kitchen.doc, undefined, kitchen.id!, { center: { x: 0, z: 0 } })).toMatchObject({
      ok: false,
      error: 'Table 1 is bookable and stands here',
    });
  });

  it('allows bookable tables in a bar or reception area', () => {
    const doc = createLayout('r');
    const bar = ok(addZone(doc, undefined, 'bar', { x: 0, z: 0 }));
    const table = makeObject(bar.doc, 'table.square', { x: 0, z: 0 });
    expect(checkPlacement(getFloor(bar.doc), table).validity).not.toBe('invalid');
  });

  it('snaps moves to the 0.25 m grid and sizes to 0.5 m', () => {
    const { doc, id } = withKitchen();
    const moved = ok(updateZone(doc, undefined, id, { center: { x: -4.13, z: -7.9 }, width: 3.2 }));
    expect(zone(moved.doc, id)).toMatchObject({ center: { x: -4.25, z: -8 }, width: 3 });
  });

  it('refuses a room resize that would leave a zone outside', () => {
    const { doc } = withKitchen();
    const floorId = getFloor(doc).id;
    expect(resizeRoom(doc, floorId, 10, 20)).toMatchObject({ ok: false });
    expect(resizeRoom(doc, floorId, 15, 18)).toMatchObject({ ok: false });
    expect(resizeRoom(doc, floorId, 15, 19.5).ok).toBe(true);
  });

  it('removes a zone', () => {
    const { doc, id } = withKitchen();
    expect(zonesOf(getFloor(ok(removeZone(doc, undefined, id)).doc))).toEqual([]);
  });

  it('saves and loads zones; older documents load with none; themes leave them alone', () => {
    const { doc, id } = withKitchen();
    const loaded = parseLayout(serializeLayout(doc));
    expect(loaded.ok && zone(loaded.doc, id)).toEqual(zone(doc, id));
    const bad = JSON.parse(serializeLayout(doc));
    bad.floors[0].zones[0].width = -1;
    expect(parseLayout(JSON.stringify(bad)).ok).toBe(false);
    const newer = JSON.parse(serializeLayout(doc));
    newer.floors[0].zones[0].kind = 'terraceBar';
    expect(parseLayout(JSON.stringify(newer)).ok).toBe(true);
    expect(zonesOf(getFloor(applyTheme(doc, 'garden')))).toEqual(zonesOf(getFloor(doc)));
  });

  it('never changes tables or their availability', () => {
    let doc = createLayout('r');
    doc = addObject(doc, makeObject(doc, 'table.square', { x: 4, z: 4 }));
    const facts = (d: LayoutDocument) =>
      allTables(d).map(t => ({ id: t.object.id, table: t.table, position: t.object.position }));
    const before = facts(doc);
    const added = ok(addZone(doc, undefined, 'restrooms', { x: -5, z: -8 }));
    const moved = ok(updateZone(added.doc, undefined, added.id!, { width: 4 }));
    expect(facts(ok(removeZone(moved.doc, undefined, added.id!)).doc)).toEqual(before);
    expect(facts(moved.doc)).toEqual(before);
  });
});
