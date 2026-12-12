import { degToRad, normalizeAngle } from './geometry';
import { Vec2 } from './types';

/** Grid step for positions, in meters. */
export const GRID_STEP = 0.25;

export const snapValue = (value: number, step = GRID_STEP) =>
  Math.round(value / step) * step;

export const snapPosition = (p: Vec2, step = GRID_STEP): Vec2 => ({
  // `+ 0` turns -0 into 0 so snapped values compare and serialise cleanly.
  x: snapValue(p.x, step) + 0,
  z: snapValue(p.z, step) + 0,
});

/** Snaps an angle (radians) to the nearest `stepDeg` and wraps it to [0, 2π). */
export const snapRotation = (rad: number, stepDeg = 15) => {
  const step = degToRad(stepDeg);
  const snapped = normalizeAngle(Math.round(rad / step) * step);
  // Guard against 2π - ε after wrapping.
  return Math.abs(snapped - Math.PI * 2) < 1e-9 ? 0 : snapped;
};
