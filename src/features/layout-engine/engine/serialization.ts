import { findAsset } from '../assets/registry';
import { findPreset } from './environment';
import { findTheme } from './themes';
import { WALL_SIDES } from './walls';
import { defaultMinParty } from './tables';
import { LAYOUT_SCHEMA_VERSION, LayoutDocument } from './types';

export type ParseResult =
  | {
      ok: true;
      doc: LayoutDocument;
      migratedFrom?: number;
      /** Objects kept as they are but not drawn: their asset is unknown to this app version. */
      missingAssets: string[];
    }
  | { ok: false; error: string };

/**
 * Migrations from version N to N + 1. Add an entry here whenever
 * LAYOUT_SCHEMA_VERSION goes up; old saved layouts are upgraded on load.
 */
export const migrations: Record<number, (doc: any) => any> = {
  // v1 → v2: table booking attributes, room kinds, combinations. v1 had no way
  // to set a minimum party (it was always 1), so it takes the new default.
  1: doc => ({
    ...doc,
    combinations: Array.isArray(doc.combinations) ? doc.combinations : [],
    floors: (doc.floors ?? []).map((f: any) => ({
      ...f,
      kind: f?.kind ?? 'indoor',
      objects: (f?.objects ?? []).map((o: any) =>
        o?.table
          ? {
              ...o,
              table: {
                category: 'standard',
                vip: false,
                accessible: false,
                availability: 'available',
                ...o.table,
                minParty: defaultMinParty(o.table.chairCount ?? 1),
              },
            }
          : o,
      ),
    })),
  }),
};

/** Ids of objects whose asset this app version does not know. */
export const missingAssetIds = (doc: LayoutDocument) =>
  doc.floors.flatMap(f => f.objects.filter(o => !findAsset(o.assetId)).map(o => o.id));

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
  if (!Array.isArray(doc.combinations)) {
    return 'Bad combinations';
  }
  for (const floor of doc.floors) {
    const r = floor?.room;
    if (!r || !isNum(r.width) || !isNum(r.length) || r.width <= 0 || r.length <= 0) {
      return 'Bad room size';
    }
    if (!Array.isArray(floor.objects)) {
      return 'Bad object list';
    }
    if (floor.openings !== undefined) {
      if (!Array.isArray(floor.openings)) {
        return 'Bad opening list';
      }
      for (const o of floor.openings) {
        // An unknown kind (newer app) is kept and drawn as an open passage.
        if (typeof o?.id !== 'string' || typeof o.kind !== 'string' || !WALL_SIDES.includes(o.side)) {
          return 'Bad opening';
        }
        if (!isNum(o.offset) || !isNum(o.width) || o.width <= 0) {
          return `Bad opening size on ${o.id}`;
        }
      }
    }
    if (floor.zones !== undefined) {
      if (!Array.isArray(floor.zones)) {
        return 'Bad zone list';
      }
      for (const z of floor.zones) {
        // An unknown kind (newer app) is kept and drawn grey, with no rules.
        if (typeof z?.id !== 'string' || typeof z.kind !== 'string') {
          return 'Bad zone';
        }
        if (!isNum(z.center?.x) || !isNum(z.center?.z) || !isNum(z.width) || !isNum(z.depth) || z.width <= 0 || z.depth <= 0) {
          return `Bad zone size on ${z.id}`;
        }
      }
    }
    for (const o of floor.objects) {
      if (typeof o?.id !== 'string' || typeof o.assetId !== 'string') {
        return 'Bad object';
      }
      if (!isNum(o.position?.x) || !isNum(o.position?.z) || !isNum(o.rotation)) {
        return `Bad transform on ${o.id}`;
      }
      if (o.groupId !== undefined && typeof o.groupId !== 'string') {
        return `Bad group on ${o.id}`;
      }
      if (o.length !== undefined && (!isNum(o.length) || o.length <= 0)) {
        return `Bad length on ${o.id}`;
      }
      if (o.table && (!isNum(o.table.number) || !isNum(o.table.minParty) || !isNum(o.table.maxParty))) {
        return `Bad table settings on ${o.id}`;
      }
    }
  }
  return null;
};

/**
 * Lighting presets and themes are looks only: an unknown one (saved by a
 * newer app) falls back to plain day or night instead of failing the load.
 */
const sanitizeLook = (doc: any): LayoutDocument => {
  const env = doc.environment ?? {};
  const timeOfDay = env.timeOfDay === 'night' ? 'night' : 'day';
  const environment = findPreset(env.preset) ? { timeOfDay, preset: env.preset } : { timeOfDay };
  const { theme, ...rest } = doc;
  return findTheme(theme) ? { ...rest, theme, environment } : { ...rest, environment };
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
  doc = sanitizeLook(doc);
  // Objects whose asset is unknown (e.g. saved by a newer app) are kept
  // untouched so a later save cannot delete them; the editor skips drawing them.
  const missingAssets = missingAssetIds(doc);
  return from === LAYOUT_SCHEMA_VERSION
    ? { ok: true, doc, missingAssets }
    : { ok: true, doc, migratedFrom: from, missingAssets };
};
