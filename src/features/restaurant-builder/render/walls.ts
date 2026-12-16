import * as THREE from 'three';
import {
  Floor,
  inwardNormal,
  leafLength,
  materialOf,
  openingCenter,
  openingClearance,
  openingSpec,
  openingTop,
  WALL_SIDES,
  WallOpening,
  WallSide,
} from '@features/layout-engine';

/**
 * Builds a room's four outer walls with their doors, windows and passages.
 * Each wall is a group laid out from y = 0 so the cutaway can squash it with
 * one scale. Pure three.js; no layout state is kept here.
 */

export const WALL_THICKNESS = 0.15;
const LEAF_THICKNESS = 0.05;

export interface DoorLeaf {
  pivot: THREE.Object3D;
  /** Rotation of the pivot when fully open (inwards, 90°). */
  openAngle: number;
}

export interface BuiltWall {
  side: WallSide;
  group: THREE.Group;
  /** Outward normal, for the cutaway test. */
  normal: THREE.Vector3;
  height: number;
}

export interface BuiltWalls {
  walls: BuiltWall[];
  /** Door leaves per opening id. */
  doors: Map<string, DoorLeaf[]>;
  /** Flat marks on the floor (door swing and approach; a strip under windows), per opening id. */
  marks: Map<string, THREE.Mesh>;
  /** Invisible hit targets in the wall holes, tagged with userData.openingId. */
  targets: THREE.Object3D[];
}

const pickMaterial = new THREE.MeshBasicMaterial({ visible: false });

const box = (w: number, h: number, d: number, m: THREE.Material) =>
  new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

/** +1 when the room is on the group's local +z side. */
const inwardLocalZ = (side: WallSide) => (side === 'north' || side === 'east' ? 1 : -1);

export const buildWalls = (floor: Floor, root: THREE.Group): BuiltWalls => {
  const r = floor.room;
  const t = WALL_THICKNESS;
  const h = r.wallHeight;
  const hw = r.width / 2;
  const hl = r.length / 2;
  const wallMat = new THREE.MeshLambertMaterial({ color: materialOf(r.wallMaterial).color });
  const glassDef = materialOf('glass');
  const glassMat = new THREE.MeshLambertMaterial({
    color: glassDef.color,
    transparent: true,
    opacity: glassDef.opacity ?? 0.45,
    depthWrite: false,
  });
  const leafMat = new THREE.MeshLambertMaterial({ color: materialOf('darkWalnut').color });
  const frameMat = new THREE.MeshLambertMaterial({ color: materialOf('blackSteel').color });

  const out: BuiltWalls = { walls: [], doors: new Map(), marks: new Map(), targets: [] };
  const openings = floor.openings ?? [];

  for (const side of WALL_SIDES) {
    const along = side === 'north' || side === 'south';
    // North and south walls also cover the corners.
    const span = along ? r.width + t * 2 : r.length;
    const group = new THREE.Group();
    const n = inwardNormal(side);
    group.position.set(-n.x * (along ? 0 : hw + t / 2), 0, -n.z * (along ? hl + t / 2 : 0));
    // Local +x runs along the wall in the direction of growing offset.
    group.rotation.y = along ? 0 : -Math.PI / 2;
    const zIn = inwardLocalZ(side);

    const holes = openings
      .filter(o => o.side === side)
      .map(o => ({ o, a: o.offset - o.width / 2, b: o.offset + o.width / 2 }))
      .sort((p, q) => p.a - q.a);

    // Solid wall between holes.
    let x = -span / 2;
    for (const hole of [...holes, { a: span / 2, b: span / 2, o: null }]) {
      if (hole.a - x > 1e-3) {
        const seg = box(hole.a - x, h, t, wallMat);
        seg.position.set((x + hole.a) / 2, h / 2, 0);
        group.add(seg);
      }
      x = Math.max(x, hole.b);
    }

    for (const { o, a, b } of holes) {
      const spec = openingSpec(o.kind);
      const top = openingTop(r, o);
      const sill = o.kind === 'window' ? spec.sill : 0;
      const mid = (a + b) / 2;
      if (h - top > 1e-3) {
        const lintel = box(o.width, h - top, t, wallMat);
        lintel.position.set(mid, (top + h) / 2, 0);
        group.add(lintel);
      }
      if (sill > 0) {
        const below = box(o.width, sill, t, wallMat);
        below.position.set(mid, sill / 2, 0);
        group.add(below);
        const pane = box(o.width, top - sill, 0.02, glassMat);
        pane.position.set(mid, (sill + top) / 2, 0);
        const ledge = box(o.width + 0.06, 0.04, t + 0.08, frameMat);
        ledge.position.set(mid, sill, 0);
        group.add(pane, ledge);
      }
      const target = box(o.width, top - sill, t * 2, pickMaterial);
      target.position.set(mid, (sill + top) / 2, 0);
      target.userData.openingId = o.id;
      group.add(target);
      out.targets.push(target);

      const leaves = buildLeaves(o, a, b, top, zIn, leafMat);
      leaves.forEach(l => group.add(l.pivot));
      if (leaves.length) {
        out.doors.set(o.id, leaves);
      }
    }

    root.add(group);
    out.walls.push({
      side,
      group,
      normal: new THREE.Vector3(-n.x, 0, -n.z),
      height: h,
    });
  }

  for (const o of openings) {
    const mark = buildMark(floor, o);
    mark.userData.openingId = o.id;
    root.add(mark);
    out.marks.set(o.id, mark);
  }
  return out;
};

/** Door leaves hinged at the jambs, closed (pivot rotation 0). */
const buildLeaves = (
  o: WallOpening,
  a: number,
  b: number,
  top: number,
  zIn: number,
  material: THREE.Material,
): DoorLeaf[] => {
  const len = leafLength(o);
  if (!len) {
    return [];
  }
  // Seen from inside facing the wall, "left" is towards local −x on the
  // north and east walls and towards +x on the south and west walls.
  const leftIsMin = zIn > 0;
  const hingeAtMin = (o.hinge !== 'right') === leftIsMin;
  const hinges: { x: number; dir: 1 | -1 }[] =
    openingSpec(o.kind).leaves === 2
      ? [
          { x: a, dir: 1 },
          { x: b, dir: -1 },
        ]
      : [hingeAtMin ? { x: a, dir: 1 } : { x: b, dir: -1 }];
  return hinges.map(({ x, dir }) => {
    const pivot = new THREE.Object3D();
    // Hinge on the room-side face of the wall.
    pivot.position.set(x, 0, (zIn * WALL_THICKNESS) / 2);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(len - 0.01, top - 0.01, LEAF_THICKNESS), material);
    leaf.position.set((dir * len) / 2, top / 2, (-zIn * LEAF_THICKNESS) / 2);
    pivot.add(leaf);
    // A tip at local (dir·len, 0, 0) rotated by θ about y lands at
    // (dir·len·cosθ, 0, −dir·len·sinθ): inward needs −dir·sinθ = zIn.
    return { pivot, openAngle: -zIn * dir * (Math.PI / 2) };
  });
};

const markMaterial = () =>
  new THREE.MeshBasicMaterial({ color: '#1B1B1F', transparent: true, opacity: 0.1, depthWrite: false });

/** The keep-clear area of a door or passage; a thin strip in front of a window. */
const buildMark = (floor: Floor, o: WallOpening) => {
  const zone = openingClearance(floor.room, o);
  let w: number;
  let d: number;
  let cx: number;
  let cz: number;
  if (zone && zone.kind === 'poly') {
    const xs = zone.points.map(p => p.x);
    const zs = zone.points.map(p => p.z);
    w = Math.max(...xs) - Math.min(...xs);
    d = Math.max(...zs) - Math.min(...zs);
    cx = (Math.max(...xs) + Math.min(...xs)) / 2;
    cz = (Math.max(...zs) + Math.min(...zs)) / 2;
  } else {
    const n = inwardNormal(o.side);
    const depth = 0.35;
    const along = o.side === 'north' || o.side === 'south';
    w = along ? o.width : depth;
    d = along ? depth : o.width;
    const base = openingCenter(floor.room, o);
    cx = base.x + (n.x * depth) / 2;
    cz = base.z + (n.z * depth) / 2;
  }
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(w, d), markMaterial());
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(cx, 0.005, cz);
  return mark;
};
