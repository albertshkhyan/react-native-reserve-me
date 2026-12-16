import { findAsset } from '../assets/registry';
import { COMFORT_GAP, objectShapes } from './placement';
import { separation } from './geometry';
import { isBookable, tableLabel } from './tables';
import { LayoutDocument, PlacedObject } from './types';

/**
 * Layout hints for the owner. They point at things worth a second look
 * (tight gaps, no table for two). They are not a building-code,
 * fire-safety or accessibility check: those depend on local rules and need
 * a qualified review.
 */
export interface LayoutSuggestion {
  id: string;
  kind: 'crowded' | 'noAccessible' | 'noTableForTwo' | 'notBookable';
  message: string;
  /** Objects the hint is about, to highlight or select. */
  objectIds: string[];
}

export const SUGGESTIONS_DISCLAIMER =
  'Layout hints only. Not a building-code, fire-safety or accessibility check.';

const gapBetween = (a: PlacedObject, b: PlacedObject) => {
  const sa = objectShapes(a);
  const sb = objectShapes(b);
  let best = Infinity;
  for (const x of sa) {
    for (const y of sb) {
      best = Math.min(best, separation(x, y));
    }
  }
  return best;
};

const round1 = (m: number) => Math.round(m * 10) / 10;

export const layoutSuggestions = (doc: LayoutDocument, max = 5): LayoutSuggestion[] => {
  const out: LayoutSuggestion[] = [];
  const tables: { object: PlacedObject; floorName: string }[] = [];

  for (const floor of doc.floors) {
    const solid = floor.objects.filter(o => findAsset(o.assetId)?.collides);
    for (const o of floor.objects) {
      if (o.table) {
        tables.push({ object: o, floorName: floor.name });
      }
    }
    // Tight gaps between a table (with its chairs) and anything solid near it.
    for (let i = 0; i < solid.length; i++) {
      for (let j = i + 1; j < solid.length; j++) {
        const a = solid[i];
        const b = solid[j];
        if (!a.table && !b.table) {
          continue;
        }
        // A column or partition beside a table is like a wall: not a squeeze.
        if (findAsset(a.assetId)?.structural || findAsset(b.assetId)?.structural) {
          continue;
        }
        const gap = gapBetween(a, b);
        if (gap >= 0 && gap < COMFORT_GAP) {
          const name = (o: PlacedObject) => (o.table ? tableLabel(o.table) : findAsset(o.assetId)?.name ?? 'an item');
          out.push({
            id: `crowded:${a.id}:${b.id}`,
            kind: 'crowded',
            message: `${name(a)} and ${name(b)} have about ${round1(gap)} m between them, chairs included. Guests and staff may find it tight to pass.`,
            objectIds: [a.id, b.id],
          });
        }
      }
    }
  }

  const bookable = tables.filter(t => isBookable(t.object.table!));
  if (tables.length && !tables.some(t => t.object.table!.accessible)) {
    out.push({
      id: 'noAccessible',
      kind: 'noAccessible',
      message: 'No table is marked accessible. If a table has step-free access and room for a wheelchair, mark it in its booking settings so guests can find it.',
      objectIds: [],
    });
  }
  const fitsTwo = (min: number, maxParty: number) => min <= 2 && maxParty >= 2;
  if (
    bookable.length &&
    !bookable.some(t => fitsTwo(t.object.table!.minParty, t.object.table!.maxParty)) &&
    !doc.combinations.some(c => fitsTwo(c.minParty, c.maxParty))
  ) {
    out.push({
      id: 'noTableForTwo',
      kind: 'noTableForTwo',
      message: 'No bookable table accepts a party of 2. Lower a table’s minimum party or add a smaller table.',
      objectIds: [],
    });
  }
  const closed = tables.filter(t => !isBookable(t.object.table!));
  if (closed.length) {
    out.push({
      id: 'notBookable',
      kind: 'notBookable',
      message: `${closed.length} ${closed.length === 1 ? 'table is' : 'tables are'} not open for online booking: ${closed
        .slice(0, 4)
        .map(t => tableLabel(t.object.table!))
        .join(', ')}${closed.length > 4 ? '…' : ''}.`,
      objectIds: closed.map(t => t.object.id),
    });
  }
  return out.slice(0, max);
};
