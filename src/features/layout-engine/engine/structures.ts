import { findAsset } from '../assets/registry';
import { getFloor, updateObject } from './document';
import { checkPlacement } from './placement';
import { OpResult } from './tableOps';
import { LayoutDocument } from './types';

const fmt = (m: number) => `${Number.isInteger(m) ? m : m.toFixed(2).replace(/0$/, '')} m`;

/** Length of a stretchable item (a partition), or undefined for fixed-size items. */
export const objectLength = (object: { assetId: string; length?: number }): number | undefined => {
  const asset = findAsset(object.assetId);
  if (!asset?.stretch || asset.footprint.shape !== 'rect') {
    return undefined;
  }
  return object.length ?? asset.footprint.width;
};

/**
 * Sets a partition's length (snapped to the asset's step). It grows from its
 * middle, so it is refused when either end would hit something.
 */
export const setObjectLength = (
  doc: LayoutDocument,
  objectId: string,
  length: number,
  floorId?: string,
): OpResult => {
  const floor = getFloor(doc, floorId);
  const object = floor.objects.find(o => o.id === objectId);
  const asset = object && findAsset(object.assetId);
  if (!object || !asset) {
    return { ok: false, error: 'Item not found' };
  }
  const stretch = asset.stretch;
  if (!stretch || asset.footprint.shape !== 'rect') {
    return { ok: false, error: 'This item has a fixed size' };
  }
  const snapped = Math.round(length / stretch.step) * stretch.step;
  if (!Number.isFinite(snapped) || snapped < stretch.min - 1e-6 || snapped > stretch.max + 1e-6) {
    return { ok: false, error: `A ${asset.name.toLowerCase()} is ${stretch.min}–${fmt(stretch.max)} long` };
  }
  const changed = { ...object, length: Math.round(snapped * 100) / 100 };
  const check = checkPlacement(floor, changed);
  if (check.validity === 'invalid') {
    const why = check.reason ? ` (${check.reason.charAt(0).toLowerCase()}${check.reason.slice(1)})` : '';
    return { ok: false, error: `No room for ${fmt(changed.length)} here${why}` };
  }
  return { ok: true, doc: updateObject(doc, objectId, () => changed, floor.id) };
};
