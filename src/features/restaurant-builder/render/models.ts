import * as THREE from 'three';
import {
  AssetDefinition,
  chairsForTable,
  footprintOf,
  MaterialId,
  materialOf,
  PlacedObject,
} from '@features/layout-engine';

/**
 * Procedural meshes for every asset. Geometry and materials are cached and
 * shared, so a room with dozens of tables reuses a handful of GPU buffers.
 * Each builder returns a Group whose origin is the footprint centre on the
 * floor, in meters, facing +z at rotation 0 (same frame as the engine).
 */

const geometryCache = new Map<string, THREE.BufferGeometry>();
const materialCache = new Map<string, THREE.Material>();

const geo = (key: string, make: () => THREE.BufferGeometry) => {
  let g = geometryCache.get(key);
  if (!g) {
    g = make();
    geometryCache.set(key, g);
  }
  return g;
};

export const surface = (id: MaterialId | 'foliage' | 'cushion' | 'shade') => {
  let m = materialCache.get(id);
  if (!m) {
    if (id === 'foliage') {
      m = new THREE.MeshLambertMaterial({ color: '#4E7A47' });
    } else if (id === 'cushion') {
      m = new THREE.MeshLambertMaterial({ color: '#3A3A3E' });
    } else if (id === 'shade') {
      m = new THREE.MeshLambertMaterial({
        color: '#F4E6CC',
        emissive: new THREE.Color('#FFC978'),
        emissiveIntensity: 0,
        side: THREE.DoubleSide,
      });
    } else {
      const def = materialOf(id);
      // Lambert keeps shaders small: they compile fast and shade cheaply on
      // phones. Roughness/metalness in MATERIALS are kept for a later PBR pass.
      m = new THREE.MeshLambertMaterial({
        color: def.color,
        ...(def.opacity !== undefined ? { transparent: true, opacity: def.opacity, depthWrite: false } : {}),
        ...(def.emissive ? { emissive: new THREE.Color(def.emissive), emissiveIntensity: 0 } : {}),
      });
      if (def.emissive) {
        glowing.add(m as THREE.MeshLambertMaterial);
      }
    }
    materialCache.set(id, m);
  }
  return m;
};

/** Self-lit materials (neon), switched on with the lamps. */
const glowing = new Set<THREE.MeshLambertMaterial>();

/** Lamp shades and neon glow when the lamps are on; shared materials, so a few calls. */
export const setShadeGlow = (on: boolean) => {
  const m = surface('shade') as THREE.MeshLambertMaterial;
  m.emissiveIntensity = on ? 1.4 : 0;
  glowing.forEach(g => (g.emissiveIntensity = on ? 1.2 : 0.25));
};

/** Legs and chair frames: metal under stone, glass or ceramic tops, else the same finish. */
const frameFor = (id: MaterialId): MaterialId => {
  const kind = materialOf(id).kind;
  return kind === 'stone' || kind === 'glass' || kind === 'ceramic' ? 'brushedMetal' : id;
};

const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const out = new THREE.Mesh(g, m);
  out.position.set(x, y, z);
  out.castShadow = true;
  out.receiveShadow = true;
  return out;
};

const box = (w: number, h: number, d: number) =>
  geo(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d));

const cyl = (rt: number, rb: number, h: number, seg = 24) =>
  geo(`cyl:${rt}:${rb}:${h}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));

const TABLE_H = 0.75;

const roundTable = (radius: number, m: THREE.Material) => {
  const g = new THREE.Group();
  g.add(mesh(cyl(radius, radius, 0.04, 40), m, 0, TABLE_H - 0.02, 0));
  g.add(mesh(cyl(0.05, 0.05, TABLE_H - 0.06, 12), surface('brushedMetal'), 0, (TABLE_H - 0.04) / 2, 0));
  g.add(mesh(cyl(radius * 0.45, radius * 0.5, 0.03, 28), surface('brushedMetal'), 0, 0.015, 0));
  return g;
};

const rectTable = (w: number, d: number, m: THREE.Material, legs: THREE.Material) => {
  const g = new THREE.Group();
  g.add(mesh(box(w, 0.04, d), m, 0, TABLE_H - 0.02, 0));
  const lx = w / 2 - 0.07;
  const lz = d / 2 - 0.07;
  const leg = box(0.05, TABLE_H - 0.04, 0.05);
  for (const [x, z] of [
    [lx, lz],
    [-lx, lz],
    [lx, -lz],
    [-lx, -lz],
  ]) {
    g.add(mesh(leg, legs, x, (TABLE_H - 0.04) / 2, z));
  }
  return g;
};

/** A chair whose seat faces local +z (towards the table). */
const chair = (frame: THREE.Material) => {
  const g = new THREE.Group();
  g.add(mesh(box(0.44, 0.05, 0.42), surface('cushion'), 0, 0.45, 0));
  g.add(mesh(box(0.44, 0.42, 0.04), frame, 0, 0.68, -0.2));
  const leg = box(0.035, 0.43, 0.035);
  for (const [x, z] of [
    [0.19, 0.18],
    [-0.19, 0.18],
    [0.19, -0.18],
    [-0.19, -0.18],
  ]) {
    g.add(mesh(leg, frame, x, 0.215, z));
  }
  return g;
};

const plant = (pot: THREE.Material) => {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.22, 0.17, 0.42, 20), pot, 0, 0.21, 0));
  const leaf = geo('foliage', () => new THREE.IcosahedronGeometry(0.3, 1));
  const f = surface('foliage');
  g.add(mesh(leaf, f, 0, 0.72, 0));
  const a = mesh(leaf, f, 0.1, 1.0, 0.05);
  a.scale.setScalar(0.8);
  g.add(a);
  const b = mesh(leaf, f, -0.08, 1.22, -0.04);
  b.scale.setScalar(0.6);
  g.add(b);
  return g;
};

const floorLamp = (m: THREE.Material) => {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.18, 0.2, 0.03, 24), m, 0, 0.015, 0));
  g.add(mesh(cyl(0.015, 0.015, 1.42, 8), m, 0, 0.74, 0));
  const shade = mesh(
    geo('lampShade', () => new THREE.CylinderGeometry(0.12, 0.22, 0.26, 24, 1, true)),
    surface('shade'),
    0,
    1.45,
    0,
  );
  shade.castShadow = false;
  g.add(shade);
  return g;
};

const sofa = (w: number, d: number, m: THREE.Material) => {
  const g = new THREE.Group();
  g.add(mesh(box(w, 0.4, d), m, 0, 0.2, 0));
  g.add(mesh(box(w, 0.45, 0.2), m, 0, 0.62, -d / 2 + 0.1));
  g.add(mesh(box(0.18, 0.22, d), m, w / 2 - 0.09, 0.5, 0));
  g.add(mesh(box(0.18, 0.22, d), m, -w / 2 + 0.09, 0.5, 0));
  return g;
};

const rug = (w: number, d: number, m: THREE.Material) => {
  const g = new THREE.Group();
  const r = mesh(box(w, 0.01, d), m, 0, 0.005, 0);
  r.castShadow = false;
  g.add(r);
  return g;
};

/** Plinth and capital of a column, in meters. */
const COLUMN_BAND = 0.12;

const column = (w: number, d: number, h: number, m: THREE.Material) => {
  const g = new THREE.Group();
  const band = box(w + 0.08, COLUMN_BAND, d + 0.08);
  g.add(mesh(band, m, 0, COLUMN_BAND / 2, 0));
  g.add(mesh(box(w, h - 2 * COLUMN_BAND, d), m, 0, h / 2, 0));
  g.add(mesh(band, m, 0, h - COLUMN_BAND / 2, 0));
  return g;
};

const roundColumn = (r: number, h: number, m: THREE.Material) => {
  const g = new THREE.Group();
  const band = cyl(r + 0.05, r + 0.05, COLUMN_BAND, 28);
  g.add(mesh(band, m, 0, COLUMN_BAND / 2, 0));
  g.add(mesh(cyl(r, r, h - 2 * COLUMN_BAND, 28), m, 0, h / 2, 0));
  g.add(mesh(band, m, 0, h - COLUMN_BAND / 2, 0));
  return g;
};

/**
 * A straight partition along x. Glass gets a slim steel frame; solid panels
 * get a capping rail (low) or a dark skirting (full height).
 */
const partition = (w: number, d: number, h: number, finish: MaterialId, full: boolean) => {
  const g = new THREE.Group();
  const m = surface(finish);
  if (materialOf(finish).kind === 'glass') {
    const frame = surface('blackSteel');
    const rail = box(w, 0.04, d + 0.02);
    const post = box(0.04, h, d + 0.02);
    g.add(mesh(box(w - 0.08, h - 0.08, d * 0.4), m, 0, h / 2, 0));
    g.add(mesh(rail, frame, 0, 0.02, 0), mesh(rail, frame, 0, h - 0.02, 0));
    g.add(mesh(post, frame, -w / 2 + 0.02, h / 2, 0), mesh(post, frame, w / 2 - 0.02, h / 2, 0));
    return g;
  }
  g.add(mesh(box(w, h, d), m, 0, h / 2, 0));
  if (full) {
    g.add(mesh(box(w + 0.01, 0.08, d + 0.02), surface('charcoal'), 0, 0.04, 0));
  } else {
    g.add(mesh(box(w + 0.02, 0.035, d + 0.04), surface(frameFor(finish)), 0, h + 0.0175, 0));
  }
  return g;
};

/** Key that changes whenever an object's mesh must be rebuilt. */
export const modelKey = (o: PlacedObject, asset?: AssetDefinition, ceiling = 3) =>
  `${o.assetId}|${o.material ?? ''}|${o.table?.chairCount ?? 0}|${o.length ?? ''}|${asset?.fullHeight ? ceiling : ''}`;

/** `ceiling` is the room's wall height, used by full-height items (columns). */
export const buildModel = (o: PlacedObject, asset: AssetDefinition, ceiling = 3): THREE.Group => {
  const finish = o.material ?? asset.defaultMaterial;
  const m = surface(finish);
  const fp = footprintOf(asset, o);
  const height = asset.fullHeight ? ceiling : asset.height;
  let g: THREE.Group;
  switch (asset.model) {
    case 'roundTable':
      g = roundTable(fp.shape === 'circle' ? fp.radius : 0.5, m);
      break;
    case 'squareTable':
    case 'rectTable':
      g = fp.shape === 'rect' ? rectTable(fp.width, fp.depth, m, surface(frameFor(finish))) : roundTable(0.5, m);
      break;
    case 'plant':
      g = plant(m);
      break;
    case 'floorLamp':
      g = floorLamp(m);
      break;
    case 'sofa':
      g = fp.shape === 'rect' ? sofa(fp.width, fp.depth, m) : new THREE.Group();
      break;
    case 'rug':
      g = fp.shape === 'rect' ? rug(fp.width, fp.depth, m) : new THREE.Group();
      break;
    case 'column':
      g = fp.shape === 'rect' ? column(fp.width, fp.depth, height, m) : roundColumn(fp.radius, height, m);
      break;
    case 'roundColumn':
      g = roundColumn(fp.shape === 'circle' ? fp.radius : 0.2, height, m);
      break;
    case 'partition':
      g = fp.shape === 'rect' ? partition(fp.width, fp.depth, height, finish, !!asset.fullHeight) : new THREE.Group();
      break;
    default:
      g = new THREE.Group();
  }
  if (asset.model !== 'rug' && asset.model !== 'partition') {
    // Soft contact shadow under the object; cheaper than shadow maps.
    const blob = new THREE.Mesh(
      geo('blob', () => new THREE.CircleGeometry(1, 40)),
      blobMaterial(),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.003;
    blob.scale.setScalar(coverRadius(asset, o) * 0.85);
    blob.userData.blob = true;
    blob.renderOrder = -1;
    g.add(blob);
  }
  if (asset.chairs && o.table) {
    // Chairs are children of the table in the table's local frame.
    const local = chairsForTable({ ...o, position: { x: 0, z: 0 }, rotation: 0 }, asset);
    const frame = surface(o.material ? frameFor(o.material) : 'darkWalnut');
    for (const c of local) {
      const ch = chair(frame);
      ch.position.set(c.position.x, 0, c.position.z);
      ch.rotation.y = c.rotation;
      g.add(ch);
    }
  }
  return g;
};

let blobMat: THREE.Material | null = null;
const blobMaterial = () =>
  (blobMat ??= new THREE.MeshBasicMaterial({
    color: '#000000',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  }));

/** Replaces every material in a model, for translucent drag ghosts. */
export const overrideMaterials = (g: THREE.Object3D, m: THREE.Material) => {
  g.traverse(node => {
    if (node.userData.blob) {
      node.visible = false;
    } else if ((node as THREE.Mesh).isMesh) {
      const n = node as THREE.Mesh;
      n.material = m;
      n.castShadow = false;
      n.receiveShadow = false;
    }
  });
};

/** Radius of a circle that covers the object and its chairs (selection ring). */
export const coverRadius = (asset: AssetDefinition, o: PlacedObject) => {
  const fp = footprintOf(asset, o);
  const base = fp.shape === 'circle' ? fp.radius : Math.hypot(fp.width, fp.depth) / 2;
  return base + (asset.chairs && o.table && o.table.chairCount > 0 ? 0.55 : 0.12);
};
