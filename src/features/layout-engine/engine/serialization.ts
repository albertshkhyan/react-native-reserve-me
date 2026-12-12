import { findAsset } from '../assets/registry';
import { LAYOUT_SCHEMA_VERSION, LayoutDocument } from './types';

export type ParseResult =
  | { ok: true; doc: LayoutDocument; migratedFrom?: number }
  | { ok: false; error: string };

/**
 * Migrations from version N to N + 1. Add an entry here whenever
 * LAYOUT_SCHEMA_VERSION goes up; old saved layouts are upgraded on load.
 */
const migrations: Record<number, (doc: any) => any> = {};

export const serializeLayout = (doc: LayoutDocument) => JSON.stringify(doc);

const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);

const validate = (doc: any): string | null => {
  if (!doc || typeof doc !== 'object') {
    return 'Not an object';
  }
  if (typeof doc.id !== 'string' || typeof doc.restaurantId !== 'string') {
    return 'Missing ids';
  }
  if (!Array.isArray(doc.floors) || doc.floors.length === 0) {
    return 'No floors';
  }
  for (const floor of doc.floors) {
    const r = floor?.room;
    if (!r || !isNum(r.width) || !isNum(r.length) || r.width <= 0 || r.length <= 0) {
      return 'Bad room size';
    }
    if (!Array.isArray(floor.objects)) {
      return 'Bad object list';
    }
    for (const o of floor.objects) {
      if (typeof o?.id !== 'string' || typeof o.assetId !== 'string') {
        return 'Bad object';
      }
      if (!isNum(o.position?.x) || !isNum(o.position?.z) || !isNum(o.rotation)) {
        return `Bad transform on ${o.id}`;
      }
    }
  }
  return null;
};

export const parseLayout = (json: string): ParseResult => {
  let raw: any;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: 'Invalid JSON' };
  }
  const from = raw?.schemaVersion;
  if (!isNum(from)) {
    return { ok: false, error: 'Missing schema version' };
  }
  if (from > LAYOUT_SCHEMA_VERSION) {
    return { ok: false, error: `Layout is from a newer app (v${from})` };
  }
  let doc = raw;
  for (let v = from; v < LAYOUT_SCHEMA_VERSION; v++) {
    const migrate = migrations[v];
    if (!migrate) {
      return { ok: false, error: `No migration from v${v}` };
    }
    doc = { ...migrate(doc), schemaVersion: v + 1 };
  }
  const error = validate(doc);
  if (error) {
    return { ok: false, error };
  }
  // Drop objects whose asset no longer exists rather than failing the load.
  doc = {
    ...doc,
    floors: doc.floors.map((f: any) => ({
      ...f,
      objects: f.objects.filter((o: any) => findAsset(o.assetId)),
    })),
  };
  return from === LAYOUT_SCHEMA_VERSION
    ? { ok: true, doc }
    : { ok: true, doc, migratedFrom: from };
};
