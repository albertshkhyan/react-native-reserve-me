import { describe, expect, it } from '@jest/globals';
import { addObject, createLayout, getFloor, makeObject, updateObject } from '../engine/document';
import { checkPlacement } from '../engine/placement';
import { layoutSuggestions, SUGGESTIONS_DISCLAIMER } from '../engine/suggestions';
import { LayoutDocument } from '../engine/types';

const withTable = (doc: LayoutDocument, x: number) => addObject(doc, makeObject(doc, 'table.round.small', { x, z: 0 }, 0));

/** First distance at which a second table sits in the "crowded" band. */
const crowdedDistance = () => {
  const base = withTable(createLayout('r'), 0);
  for (let x = 1; x < 5; x += 0.05) {
    const probe = makeObject(base, 'table.round.small', { x, z: 0 }, 0);
    if (checkPlacement(getFloor(base), probe).validity === 'warning') {
      return x;
    }
  }
  throw new Error('no crowded band found');
};

describe('layout suggestions', () => {
  it('flags tables placed closer than the comfort gap, and not well-spaced ones', () => {
    const tight = withTable(withTable(createLayout('r'), 0), crowdedDistance());
    const crowded = layoutSuggestions(tight).filter(s => s.kind === 'crowded');
    expect(crowded).toHaveLength(1);
    expect(crowded[0].objectIds).toHaveLength(2);
    expect(crowded[0].message).toMatch(/Table 1 and Table 2 have about \d\.\d m/);

    const roomy = withTable(withTable(createLayout('r'), -3), 3);
    expect(layoutSuggestions(roomy).some(s => s.kind === 'crowded')).toBe(false);
  });

  it('asks for an accessible table and a table for two only when missing', () => {
    let doc = withTable(createLayout('r'), 0);
    expect(layoutSuggestions(doc).map(s => s.kind)).toContain('noAccessible');
    const id = getFloor(doc).objects[0].id;
    doc = updateObject(doc, id, o => ({ ...o, table: { ...o.table!, accessible: true } }));
    expect(layoutSuggestions(doc).map(s => s.kind)).not.toContain('noAccessible');

    expect(layoutSuggestions(doc).map(s => s.kind)).not.toContain('noTableForTwo');
    doc = updateObject(doc, id, o => ({ ...o, table: { ...o.table!, minParty: 3, minPartyCustom: true } }));
    expect(layoutSuggestions(doc).map(s => s.kind)).toContain('noTableForTwo');
  });

  it('lists tables closed to online booking', () => {
    let doc = withTable(createLayout('r'), 0);
    const id = getFloor(doc).objects[0].id;
    doc = updateObject(doc, id, o => ({ ...o, table: { ...o.table!, reservable: false } }));
    const hint = layoutSuggestions(doc).find(s => s.kind === 'notBookable');
    expect(hint?.objectIds).toEqual([id]);
    expect(hint?.message).toContain('Table 1');
  });

  it('says nothing for an empty room and carries the not-a-certification note', () => {
    expect(layoutSuggestions(createLayout('r'))).toEqual([]);
    expect(SUGGESTIONS_DISCLAIMER).toMatch(/not a building-code, fire-safety or accessibility check/i);
  });
});
