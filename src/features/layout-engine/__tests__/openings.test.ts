import { describe, expect, it } from '@jest/globals';
import { addObject, createLayout, getFloor, makeObject } from '../engine/document';
import {
  addOpening,
  checkOpening,
  findOpening,
  openingsOf,
  removeOpening,
  updateOpening,
} from '../engine/openings';
import { checkPlacement } from '../engine/placement';
import { resizeRoom } from '../engine/rooms';
import { parseLayout, serializeLayout } from '../engine/serialization';
import { allTables } from '../engine/tableOps';
import { applyTheme } from '../engine/themes';
import { LayoutDocument } from '../engine/types';
import { nearestWall, openingClearance, openingTop } from '../engine/walls';

const ok = <T extends { ok: boolean }>(r: T) => {
  if (!r.ok) {
    throw new Error((r as any).error);
  }
  return r as Extract<T, { ok: true }>;
};

/** 15 × 20 m room (x −7.5…7.5, z −10…10) with a door added to the back wall. */
const withDoor = () => {
  const doc = createLayout('r');
  const added = ok(addOpening(doc, undefined, 'door'));
  return { doc: added.doc, id: added.id! };
};

const door = (doc: LayoutDocument, id: string) => findOpening(getFloor(doc), id)!;

describe('wall openings', () => {
  it('adds a door in the middle of the preferred wall, as one document change', () => {
    const { doc, id } = withDoor();
    expect(door(doc, id)).toMatchObject({ kind: 'door', side: 'north', offset: 0, width: 0.9, hinge: 'left' });
    expect(openingsOf(getFloor(createLayout('r')))).toEqual([]);
  });

  it('places a second opening beside the first, never overlapping it', () => {
    const { doc } = withDoor();
    const second = ok(addOpening(doc, undefined, 'window'));
    const floor = getFloor(second.doc);
    const [a, b] = openingsOf(floor);
    expect(b.side).toBe('north');
    expect(Math.abs(a.offset - b.offset)).toBeGreaterThanOrEqual((a.width + b.width) / 2 + 0.3 - 1e-9);
    expect(checkOpening(floor, b)).toBeNull();
  });

  it('refuses positions past the wall ends, overlaps and wrong widths', () => {
    const { doc, id } = withDoor();
    // Back wall is 15 m: a 0.9 m door fits up to 7.5 − 0.3 − 0.45 = 6.75 m from the middle.
    expect(updateOpening(doc, undefined, id, { offset: 6.7 }).ok).toBe(true);
    expect(updateOpening(doc, undefined, id, { offset: 6.8 })).toMatchObject({ ok: false });
    expect(updateOpening(doc, undefined, id, { width: 2 })).toMatchObject({
      ok: false,
      error: 'A door is 0.8–1.2 m wide',
    });
    const two = ok(addOpening(doc, undefined, 'window'));
    const windowId = openingsOf(getFloor(two.doc))[1].id;
    expect(updateOpening(two.doc, undefined, windowId, { offset: 0.5 })).toMatchObject({
      ok: false,
      error: 'Too close to the door',
    });
  });

  it('snaps slides to 0.1 m and moves between walls', () => {
    const { doc, id } = withDoor();
    const moved = ok(updateOpening(doc, undefined, id, { side: 'east', offset: 2.437 }));
    expect(door(moved.doc, id)).toMatchObject({ side: 'east', offset: 2.4 });
    expect(nearestWall(getFloor(doc).room, { x: 7.2, z: 3 })).toEqual({ side: 'east', offset: 3 });
  });

  it('keeps one entrance per room, and a window is never one', () => {
    const { doc, id } = withDoor();
    const second = ok(addOpening(doc, undefined, 'doubleDoor', 'south'));
    const first = ok(updateOpening(second.doc, undefined, id, { entrance: true }));
    const moved = ok(updateOpening(first.doc, undefined, second.id!, { entrance: true }));
    const floor = getFloor(moved.doc);
    expect(openingsOf(floor).filter(o => o.entrance).map(o => o.id)).toEqual([second.id]);
    expect(door(moved.doc, id)).not.toHaveProperty('entrance');
    const win = ok(addOpening(moved.doc, undefined, 'window'));
    expect(updateOpening(win.doc, undefined, win.id!, { entrance: true }).ok).toBe(false);
  });

  it('keeps the door swing free: furniture there is refused, with the reason', () => {
    const { doc } = withDoor();
    const floor = getFloor(doc);
    // The door's clearance runs 1 m into the room from the back wall (z −10).
    const blocking = makeObject(doc, 'decor.plant', { x: 0, z: -9.4 });
    expect(checkPlacement(floor, blocking)).toMatchObject({ validity: 'invalid', reason: 'In front of the door' });
    const clear = makeObject(doc, 'table.square', { x: 3, z: -8 });
    expect(checkPlacement(floor, clear).validity).not.toBe('invalid');
    // A rug doesn't collide, so it may lie in front of a door.
    expect(checkPlacement(floor, makeObject(doc, 'decor.rug', { x: 0, z: -8.5 })).validity).not.toBe('invalid');
  });

  it('refuses moving a door onto furniture', () => {
    let doc = createLayout('r');
    doc = addObject(doc, makeObject(doc, 'table.square', { x: 4, z: 9 }));
    const added = ok(addOpening(doc, undefined, 'door', 'south'));
    expect(door(added.doc, added.id!).offset).not.toBe(4);
    expect(updateOpening(added.doc, undefined, added.id!, { offset: 4 })).toMatchObject({
      ok: false,
      error: 'Square table stands in front of it',
    });
  });

  it('refuses a room resize that would leave an opening off its wall', () => {
    const { doc, id } = withDoor();
    const far = ok(updateOpening(doc, undefined, id, { offset: 6 }));
    const floorId = getFloor(far.doc).id;
    expect(resizeRoom(far.doc, floorId, 10, 20)).toMatchObject({ ok: false });
    expect(resizeRoom(doc, floorId, 10, 20).ok).toBe(true);
  });

  it('derives heights and clearances from the room', () => {
    const room = getFloor(createLayout('r', { wallHeight: 2.2 })).room;
    expect(openingTop(room, { kind: 'door' })).toBe(2);
    expect(openingClearance(room, { id: 'w', kind: 'window', side: 'north', offset: 0, width: 1.2 })).toBeNull();
    const wide = openingClearance(room, { id: 'd', kind: 'door', side: 'west', offset: 0, width: 1.2 });
    // A 1.2 m leaf swings deeper than the 1 m approach: clearance follows the leaf.
    expect(wide).toMatchObject({ kind: 'poly' });
    const xs = (wide as any).points.map((p: any) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(1.2);
  });

  it('removes an opening', () => {
    const { doc, id } = withDoor();
    expect(openingsOf(getFloor(ok(removeOpening(doc, undefined, id)).doc))).toEqual([]);
    expect(removeOpening(doc, undefined, 'nope').ok).toBe(false);
  });

  it('saves and loads openings; older documents load with none; themes leave them alone', () => {
    const { doc, id } = withDoor();
    const loaded = parseLayout(serializeLayout(doc));
    expect(loaded.ok && door(loaded.doc, id)).toEqual(door(doc, id));
    const old = JSON.parse(serializeLayout(createLayout('r')));
    delete old.floors[0].openings;
    const oldLoaded = parseLayout(JSON.stringify(old));
    expect(oldLoaded.ok && openingsOf(getFloor(oldLoaded.doc))).toEqual([]);
    const bad = JSON.parse(serializeLayout(doc));
    bad.floors[0].openings[0].side = 'up';
    expect(parseLayout(JSON.stringify(bad))).toMatchObject({ ok: false, error: 'Bad opening' });
    expect(openingsOf(getFloor(applyTheme(doc, 'luxury')))).toEqual(openingsOf(getFloor(doc)));
  });

  it('never touches tables', () => {
    let doc = createLayout('r');
    doc = addObject(doc, makeObject(doc, 'table.square', { x: 0, z: 0 }));
    const before = allTables(doc).map(t => ({ id: t.object.id, table: t.table, position: t.object.position }));
    const added = ok(addOpening(doc, undefined, 'doubleDoor', 'south'));
    const moved = ok(updateOpening(added.doc, undefined, added.id!, { offset: -3, entrance: true }));
    expect(allTables(moved.doc).map(t => ({ id: t.object.id, table: t.table, position: t.object.position }))).toEqual(before);
  });
});
