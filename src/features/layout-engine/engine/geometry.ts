import { Footprint } from '../assets/registry';
import { Vec2 } from './types';

/** A footprint placed in the world: a circle or a convex polygon (CCW). */
export type Shape =
  | { kind: 'circle'; center: Vec2; radius: number }
  | { kind: 'poly'; points: Vec2[] };

export interface Bounds {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

export const degToRad = (deg: number) => (deg * Math.PI) / 180;
export const radToDeg = (rad: number) => (rad * 180) / Math.PI;

/** Wraps an angle to [0, 2π). */
export const normalizeAngle = (rad: number) => {
  const full = Math.PI * 2;
  return ((rad % full) + full) % full;
};

/**
 * Rotates a floor point about the vertical axis by `angle` radians, using the
 * same convention as three.js `object.rotation.y` (right-handed, +y up), so a
 * mesh with `rotation.y = angle` lines up with its footprint exactly.
 */
export const rotate = (p: Vec2, angle: number): Vec2 => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: p.x * c + p.z * s, z: -p.x * s + p.z * c };
};

export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, z: a.z + b.z });
export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, z: a.z - b.z });
export const dot = (a: Vec2, b: Vec2) => a.x * b.x + a.z * b.z;
export const length = (a: Vec2) => Math.hypot(a.x, a.z);
export const distance = (a: Vec2, b: Vec2) => length(sub(a, b));

/** Grows a footprint on every side by `margin` meters (chairs, clearance). */
export const inflate = (footprint: Footprint, margin: number): Footprint =>
  footprint.shape === 'circle'
    ? { shape: 'circle', radius: footprint.radius + margin }
    : {
        shape: 'rect',
        width: footprint.width + margin * 2,
        depth: footprint.depth + margin * 2,
      };

export const placeFootprint = (
  footprint: Footprint,
  position: Vec2,
  rotation: number,
): Shape => {
  if (footprint.shape === 'circle') {
    return { kind: 'circle', center: position, radius: footprint.radius };
  }
  const hw = footprint.width / 2;
  const hd = footprint.depth / 2;
  const corners: Vec2[] = [
    { x: -hw, z: -hd },
    { x: hw, z: -hd },
    { x: hw, z: hd },
    { x: -hw, z: hd },
  ];
  return {
    kind: 'poly',
    points: corners.map(c => add(rotate(c, rotation), position)),
  };
};

export const shapeBounds = (shape: Shape): Bounds => {
  if (shape.kind === 'circle') {
    return {
      minX: shape.center.x - shape.radius,
      maxX: shape.center.x + shape.radius,
      minZ: shape.center.z - shape.radius,
      maxZ: shape.center.z + shape.radius,
    };
  }
  const xs = shape.points.map(p => p.x);
  const zs = shape.points.map(p => p.z);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
  };
};

const axesOf = (points: Vec2[]): Vec2[] =>
  points.map((p, i) => {
    const q = points[(i + 1) % points.length];
    const edge = sub(q, p);
    const len = length(edge) || 1;
    return { x: -edge.z / len, z: edge.x / len };
  });

const project = (points: Vec2[], axis: Vec2) => {
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    const d = dot(p, axis);
    min = Math.min(min, d);
    max = Math.max(max, d);
  }
  return { min, max };
};

const closestPointOnSegment = (p: Vec2, a: Vec2, b: Vec2): Vec2 => {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)));
  return { x: a.x + ab.x * t, z: a.z + ab.z * t };
};

const pointInPoly = (p: Vec2, points: Vec2[]) => {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i];
    const b = points[j];
    if (
      a.z > p.z !== b.z > p.z &&
      p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
};

/**
 * Separation between two shapes in meters: negative when they overlap
 * (by roughly that depth), 0 when touching, positive when apart.
 */
export const separation = (a: Shape, b: Shape): number => {
  if (a.kind === 'circle' && b.kind === 'circle') {
    return distance(a.center, b.center) - a.radius - b.radius;
  }
  if (a.kind === 'circle' || b.kind === 'circle') {
    const circle = (a.kind === 'circle' ? a : b) as Extract<Shape, { kind: 'circle' }>;
    const poly = (a.kind === 'poly' ? a : b) as Extract<Shape, { kind: 'poly' }>;
    let best = Infinity;
    for (let i = 0; i < poly.points.length; i++) {
      const q = closestPointOnSegment(
        circle.center,
        poly.points[i],
        poly.points[(i + 1) % poly.points.length],
      );
      best = Math.min(best, distance(q, circle.center));
    }
    const inside = pointInPoly(circle.center, poly.points);
    return inside ? -(best + circle.radius) : best - circle.radius;
  }
  // Two convex polygons: separating axis theorem. The largest gap over all
  // axes is the separation (exact when negative is overlap depth).
  let maxGap = -Infinity;
  for (const axis of [...axesOf(a.points), ...axesOf(b.points)]) {
    const pa = project(a.points, axis);
    const pb = project(b.points, axis);
    const gap = Math.max(pb.min - pa.max, pa.min - pb.max);
    maxGap = Math.max(maxGap, gap);
  }
  return maxGap;
};

export const shapeContainsPoint = (shape: Shape, p: Vec2): boolean =>
  shape.kind === 'circle'
    ? distance(shape.center, p) <= shape.radius
    : pointInPoly(p, shape.points);

/** True when the shape lies fully inside the rectangle [minX,maxX]×[minZ,maxZ]. */
export const shapeInsideBounds = (shape: Shape, b: Bounds) => {
  const s = shapeBounds(shape);
  const eps = 1e-6;
  return (
    s.minX >= b.minX - eps &&
    s.maxX <= b.maxX + eps &&
    s.minZ >= b.minZ - eps &&
    s.maxZ <= b.maxZ + eps
  );
};
