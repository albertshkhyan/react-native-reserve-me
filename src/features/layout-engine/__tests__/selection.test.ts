import { describe, expect, it } from '@jest/globals';
import { addObject, createLayout, getFloor, makeObject } from '../engine/document';
import { alignToNeighbours, formatDistance, GUIDE_SNAP, measurePoint } from '../engine/guides';
import { parseLayout, serializeLayout } from '../engine/serialization';
import {
  arrangeObjects,
  duplicateObjects,
  expandToGroups,
  groupMembers,
  groupObjects,
  isWholeGroup,
  mirrorObjects,
  moveObjects,
  rotateObjects,
  ungroupObjects,
} from '../engine/selection';
import { LayoutDocument, PlacedObject } from '../engine/types';

const ok = <T extends { ok: boolean }>(r: T) => {
  if (!r.ok) {
    throw new Error((r as any).error);
  }
  return r as Extract<T, { ok: true }>;
};

const PLANT = 'decor.plant';

/** Adds items at the given spots; returns the doc and their ids in order. */
const build = (items: [string, number, number, number?][]) => {
  let doc = createLayout('r');
  const ids: string[] = [];
  for (const [assetId, x, z, rotation] of items) {
    const o = makeObject(doc, assetId, { x, z }, rotation ?? 0);
    doc = addObject(doc, o);
    ids.push(o.id);
  }
  return { doc, ids };
};

const at = (doc: LayoutDocument, id: string) => getFloor(doc).objects.find(o => o.id === id)!;

describe('groups', () => {
  it('groups, expands a selection to whole groups, ungroups, and saves the group', () => {
    const { doc, ids } = build([[PLANT, -2, 0], [PLANT, 2, 0], [PLANT, 0, 3]]);
    const grouped = ok(groupObjects(doc, undefined, [ids[0], ids[1]])).doc;
    const floor = getFloor(grouped);
    expect(groupMembers(floor, ids[0])).toEqual([ids[0], ids[1]]);
    expect(groupMembers(floor, ids[2])).toEqual([ids[2]]);
    expect(expandToGroups(floor, [ids[1], ids[2]])).toEqual(ids);
    expect(isWholeGroup(floor, [ids[0], ids[1]])).toBe(true);
    expect(isWholeGroup(floor, [ids[0]])).toBe(false);
    const loaded = parseLayout(serializeLayout(grouped));
    expect(loaded.ok && at(loaded.doc, ids[1]).groupId).toBe(at(grouped, ids[0]).groupId);
    const apart = ok(ungroupObjects(grouped, undefined, [ids[0], ids[1]])).doc;
    expect(getFloor(apart).objects.every(o => o.groupId === undefined)).toBe(true);
    expect(groupObjects(doc, undefined, [ids[0]])).toEqual({ ok: false, error: 'Select at least two items to group' });
    expect(ungroupObjects(doc, undefined, ids)).toMatchObject({ ok: false });
  });

  it('rejects a saved group id that is not text', () => {
    const { doc, ids } = build([[PLANT, 0, 0]]);
    const raw = JSON.parse(serializeLayout(doc));
    raw.floors[0].objects.find((o: PlacedObject) => o.id === ids[0]).groupId = 7;
    expect(parseLayout(JSON.stringify(raw))).toMatchObject({ ok: false });
  });
});

describe('moving, turning and mirroring several items', () => {
  it('moves all items by one grid-snapped step, or refuses naming the item', () => {
    const { doc, ids } = build([[PLANT, -2, 0], [PLANT, 2, 0]]);
    const moved = ok(moveObjects(doc, undefined, ids, { x: 1.1, z: -0.4 })).doc;
    expect(at(moved, ids[0]).position).toEqual({ x: -1, z: -0.5 });
    expect(at(moved, ids[1]).position).toEqual({ x: 3, z: -0.5 });
    expect(moveObjects(doc, undefined, ids, { x: 5.5, z: 0 })).toEqual({
      ok: false,
      error: 'Potted plant: outside the room',
    });
  });

  it('turns items a quarter turn around their middle; four turns come back', () => {
    const { doc, ids } = build([[PLANT, -1, 0], [PLANT, 1, 0]]);
    const once = ok(rotateObjects(doc, undefined, ids, 1)).doc;
    expect(Math.abs(at(once, ids[0]).position.x)).toBeCloseTo(0);
    expect(Math.abs(at(once, ids[0]).position.z)).toBeCloseTo(1);
    expect(at(once, ids[0]).position.z).toBeCloseTo(-at(once, ids[1]).position.z);
    let d = doc;
    for (let i = 0; i < 4; i++) {
      d = ok(rotateObjects(d, undefined, ids, 1)).doc;
    }
    expect(at(d, ids[0]).position).toEqual({ x: -1, z: 0 });
    expect(Math.cos(at(d, ids[0]).rotation)).toBeCloseTo(1);
  });

  it('mirrors positions across the middle and keeps items facing the mirrored way', () => {
    const { doc, ids } = build([['seating.sofa', -2, 0], [PLANT, 0, 2]]);
    const flipped = ok(mirrorObjects(doc, undefined, ids, 'x')).doc;
    expect(at(flipped, ids[0]).position).toEqual({ x: 0, z: 0 });
    expect(at(flipped, ids[1]).position).toEqual({ x: -2, z: 2 });
    const front = ok(mirrorObjects(doc, undefined, ids, 'z')).doc;
    expect(at(front, ids[0]).position).toEqual({ x: -2, z: 2 });
    expect(Math.cos(at(front, ids[0]).rotation)).toBeCloseTo(-1);
  });
});

describe('lining up', () => {
  it('puts items in a row or a column on the grid', () => {
    const { doc, ids } = build([[PLANT, -3, 0], [PLANT, 0, 0.5], [PLANT, 3, 1]]);
    const row = ok(arrangeObjects(doc, undefined, ids, 'row')).doc;
    expect(ids.map(id => at(row, id).position.z)).toEqual([0.5, 0.5, 0.5]);
    const { doc: d2, ids: i2 } = build([[PLANT, 0, -3], [PLANT, 1, 0]]);
    const column = ok(arrangeObjects(d2, undefined, i2, 'column')).doc;
    expect(i2.map(id => at(column, id).position.x)).toEqual([0.5, 0.5]);
  });

  it('spaces items evenly along the longer side, ends staying put', () => {
    const { doc, ids } = build([[PLANT, -3, 0], [PLANT, -2, 0], [PLANT, 3, 0]]);
    const spread = ok(arrangeObjects(doc, undefined, ids, 'spread')).doc;
    expect(ids.map(id => at(spread, id).position.x)).toEqual([-3, 0, 3]);
    expect(arrangeObjects(doc, undefined, ids.slice(0, 2), 'spread')).toMatchObject({ ok: false });
    expect(arrangeObjects(doc, undefined, ids.slice(0, 1), 'row')).toEqual({ ok: false, error: 'Select at least two items' });
  });

  it('refuses a line-up that would make items overlap', () => {
    const { doc, ids } = build([[PLANT, 0, -1], [PLANT, 0, 1]]);
    expect(arrangeObjects(doc, undefined, ids, 'row')).toMatchObject({ ok: false, error: 'Potted plant: overlaps another item' });
  });
});

describe('duplicating several items', () => {
  it('copies the layout beside it, with new table numbers and a new group', () => {
    const { doc, ids } = build([['table.round.small', -3, 0], ['table.round.small', -0.5, 0]]);
    const grouped = ok(groupObjects(doc, undefined, ids)).doc;
    const result = ok(duplicateObjects(grouped, undefined, ids));
    const copies = result.ids!.map(id => at(result.doc, id));
    expect(copies.map(c => c.table!.number)).toEqual([3, 4]);
    expect(result.doc.nextTableNumber).toBe(5);
    expect(copies[0].groupId).toBeDefined();
    expect(copies[0].groupId).toBe(copies[1].groupId);
    expect(copies[0].groupId).not.toBe(at(grouped, ids[0]).groupId);
    // Same spacing as the originals.
    expect(copies[1].position.x - copies[0].position.x).toBeCloseTo(2.5);
  });
});

describe('alignment guides', () => {
  it('snaps an edge onto a nearby item’s edge and reports the guide', () => {
    const { doc } = build([['structure.column.square', 0, 0]]);
    const plant = makeObject(doc, PLANT, { x: 3, z: 0 });
    // Plant edge at −0.15, column edge at −0.2: 5 cm apart (centres 15 cm apart).
    const { position, guides } = alignToNeighbours(getFloor(doc), { ...plant, position: { x: 3, z: 0.15 } });
    expect(position).toEqual({ x: 3, z: 0.1 });
    expect(guides).toEqual([{ axis: 'z', value: -0.2, from: -0.2, to: 3.3, kind: 'edge' }]);
  });

  it('matches centres, ignores items moving along, and leaves far items alone', () => {
    const { doc, ids } = build([[PLANT, 0, 0]]);
    const plant = makeObject(doc, PLANT, { x: 0, z: 0 });
    const near = alignToNeighbours(getFloor(doc), { ...plant, position: { x: 2, z: GUIDE_SNAP } });
    expect(near.position).toEqual({ x: 2, z: 0 });
    expect(near.guides[0]).toMatchObject({ axis: 'z', value: 0, kind: 'centre' });
    expect(alignToNeighbours(getFloor(doc), { ...plant, position: { x: 2, z: 0.1 } }, ids).guides).toEqual([]);
    expect(alignToNeighbours(getFloor(doc), { ...plant, position: { x: 2, z: 1 } }).guides).toEqual([]);
  });
});

describe('measuring', () => {
  it('snaps to walls and item centres, else to 5 cm, and stays in the room', () => {
    const { doc } = build([[PLANT, 2, 2]]);
    const floor = getFloor(doc);
    expect(measurePoint(floor, { x: 7.4, z: 0.33 })).toEqual({ x: 7.5, z: 0.35 });
    expect(measurePoint(floor, { x: 20, z: -20 })).toEqual({ x: 7.5, z: -10 });
    expect(measurePoint(floor, { x: 2.1, z: 1.9 })).toEqual({ x: 2, z: 2 });
    expect(measurePoint(floor, { x: -1.02, z: 0.04 })).toEqual({ x: -1, z: 0.05 });
    expect(formatDistance({ x: 0, z: 0 }, { x: 3, z: 4 })).toBe('5.00 m');
  });
});
