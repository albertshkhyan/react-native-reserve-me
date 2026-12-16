import { getAsset } from '../assets/registry';
import { maxChairs } from './chairs';
import { createId } from './ids';
import { getFloor, touch, updateObject } from './document';
import { validateTableConfig } from './tables';
import { staffZoneFor } from './placement';
import { zoneSpec } from './areas';
import { LayoutDocument, PlacedObject, TableCombination, TableConfig } from './types';

export type OpResult = { ok: true; doc: LayoutDocument } | { ok: false; error: string };

/** Every table object in the document, across floors. */
export const allTables = (doc: LayoutDocument) =>
  doc.floors.flatMap(f =>
    f.objects
      .filter((o): o is PlacedObject & { table: TableConfig } => !!o.table)
      .map(o => ({ object: o, table: o.table, floor: f })),
  );

export const findTable = (doc: LayoutDocument, objectId: string) =>
  allTables(doc).find(t => t.object.id === objectId);

/**
 * Edits a table's booking attributes. The internal id never changes; the
 * number must stay unique and the party range must fit the chairs.
 */
export const updateTable = (
  doc: LayoutDocument,
  objectId: string,
  patch: Partial<Omit<TableConfig, 'chairCount'>>,
): OpResult => {
  const found = findTable(doc, objectId);
  if (!found) {
    return { ok: false, error: 'Table not found' };
  }
  const next: TableConfig = { ...found.table, ...patch };
  if (patch.minParty !== undefined) {
    next.minPartyCustom = true;
  }
  if (patch.name !== undefined) {
    next.name = patch.name.trim() ? patch.name.trim() : undefined;
  }
  if (patch.maxParty !== undefined && patch.maxParty > maxChairs(getAsset(found.object.assetId))) {
    return { ok: false, error: 'More guests than this table can seat' };
  }
  const errors = validateTableConfig(next);
  if (errors.length) {
    return { ok: false, error: errors[0] };
  }
  if (
    next.number !== found.table.number &&
    allTables(doc).some(t => t.table.number === next.number)
  ) {
    return { ok: false, error: `Table ${next.number} already exists` };
  }
  const staffZone = staffZoneFor(found.floor, { ...found.object, table: next });
  if (staffZone) {
    return {
      ok: false,
      error: `Bookable tables can’t go in the ${zoneSpec(staffZone.kind).label.toLowerCase()}. Move it out first.`,
    };
  }
  let out = updateObject(doc, objectId, o => ({ ...o, table: next }), found.floor.id);
  if (next.number >= out.nextTableNumber) {
    out = { ...out, nextTableNumber: next.number + 1 };
  }
  return { ok: true, doc: out };
};

/** Validates a combination against the document; returns an error or null. */
export const checkCombination = (
  doc: LayoutDocument,
  c: Pick<TableCombination, 'tableIds' | 'minParty' | 'maxParty'>,
): string | null => {
  if (c.tableIds.length < 2) {
    return 'A combination joins at least two tables';
  }
  if (new Set(c.tableIds).size !== c.tableIds.length) {
    return 'A table appears twice';
  }
  const tables = c.tableIds.map(id => findTable(doc, id));
  if (tables.some(t => !t)) {
    return 'A table in the combination no longer exists';
  }
  if (new Set(tables.map(t => t!.floor.id)).size > 1) {
    return 'Combined tables must be in the same room';
  }
  const seats = tables.reduce((n, t) => n + t!.table.chairCount, 0);
  if (c.maxParty > seats) {
    return `The combined tables seat ${seats}`;
  }
  if (c.minParty < 1 || c.minParty > c.maxParty) {
    return 'Minimum party cannot be larger than the maximum';
  }
  return null;
};

export const addCombination = (
  doc: LayoutDocument,
  tableIds: string[],
  name?: string,
): OpResult & { id?: string } => {
  const tables = tableIds.map(id => findTable(doc, id));
  const seats = tables.reduce((n, t) => n + (t?.table.chairCount ?? 0), 0);
  const largest = Math.max(0, ...tables.map(t => t?.table.maxParty ?? 0));
  const combo: TableCombination = {
    id: createId('combo'),
    name:
      name?.trim() ||
      tables
        .map(t => `T${t?.table.number}`)
        .join(' + '),
    tableIds,
    minParty: Math.min(seats, largest + 1),
    maxParty: seats,
  };
  const error = checkCombination(doc, combo);
  if (error) {
    return { ok: false, error };
  }
  const key = [...tableIds].sort().join('|');
  if (doc.combinations.some(c => [...c.tableIds].sort().join('|') === key)) {
    return { ok: false, error: 'These tables are already combined' };
  }
  return { ok: true, doc: touch({ ...doc, combinations: [...doc.combinations, combo] }), id: combo.id };
};

export const removeCombination = (doc: LayoutDocument, id: string): LayoutDocument =>
  touch({ ...doc, combinations: doc.combinations.filter(c => c.id !== id) });

/** Combinations a table belongs to. */
export const combinationsWith = (doc: LayoutDocument, objectId: string) =>
  doc.combinations.filter(c => c.tableIds.includes(objectId));

/** Is the table on a terrace (outdoor)? */
export const isOutdoor = (doc: LayoutDocument, objectId: string) =>
  findTable(doc, objectId)?.floor.kind === 'terrace';

/** The floor holding an object, if any. */
export const floorOf = (doc: LayoutDocument, objectId: string) =>
  doc.floors.find(f => f.objects.some(o => o.id === objectId)) ?? getFloor(doc);
