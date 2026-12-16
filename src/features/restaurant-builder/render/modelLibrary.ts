import * as THREE from 'three';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system';
import { GlbModelId } from '@features/layout-engine';
import { decodeBase64, GlbModel, parseGlb } from './glb';
import { GLB_SOURCES } from './glbSources';

/**
 * Loads the bundled GLB models once and keeps their GPU geometry for the
 * whole session (shared by every placed object, never disposed, like the
 * procedural geometry cache). Drawing never waits for it: `getGlbModel`
 * returns undefined until a model is ready, and the renderer draws the
 * procedural shape meanwhile, then rebuilds when `loadModelLibrary` resolves.
 */

export interface LoadedPart {
  /** glTF material name ("wood", "carpet", ...), mapped to a finish by the renderer. */
  material: string;
  geometry: THREE.BufferGeometry;
}

export interface LoadedModel {
  parts: LoadedPart[];
  /** Size in metres: x width, y height, z depth (footprint centred, base at y=0). */
  size: { x: number; y: number; z: number };
  triangles: number;
}

const loaded = new Map<GlbModelId, LoadedModel>();
const failed = new Map<GlbModelId, string>();
let pending: Promise<void> | null = null;
let generation = 0;

export const toLoadedModel = (glb: GlbModel): LoadedModel => ({
  parts: glb.parts.map(p => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p.positions, 3));
    if (p.indices) {
      g.setIndex(new THREE.BufferAttribute(p.indices, 1));
    }
    if (p.normals) {
      g.setAttribute('normal', new THREE.BufferAttribute(p.normals, 3));
    } else {
      g.computeVertexNormals();
    }
    g.computeBoundingSphere();
    return { material: p.material, geometry: g };
  }),
  size: { x: glb.max[0] - glb.min[0], y: glb.max[1] - glb.min[1], z: glb.max[2] - glb.min[2] },
  triangles: glb.triangles,
});

const loadOne = async (id: GlbModelId) => {
  const asset = Asset.fromModule(GLB_SOURCES[id]);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  loaded.set(id, toLoadedModel(parseGlb(decodeBase64(base64))));
};

/**
 * Loads every bundled model; resolves when all have loaded or failed (a
 * failed model keeps its procedural shape and is logged). Safe to call often.
 */
export const loadModelLibrary = (): Promise<void> =>
  (pending ??= (async () => {
    const started = Date.now();
    const ids = Object.keys(GLB_SOURCES) as GlbModelId[];
    await Promise.all(
      ids.map(id =>
        loadOne(id).catch(e => {
          failed.set(id, String(e?.message ?? e));
          console.warn(`GLB model ${id} failed to load: ${failed.get(id)}`);
        }),
      ),
    );
    generation++;
    if (__DEV__) {
      const tris = [...loaded.values()].reduce((n, m) => n + m.triangles, 0);
      console.log(`Model library: ${loaded.size}/${ids.length} GLB models in ${Date.now() - started} ms, ${tris} triangles`);
    }
  })());

export const getGlbModel = (id: GlbModelId | undefined): LoadedModel | undefined =>
  id ? loaded.get(id) : undefined;

/** Bumped when models finish loading; part of the model key, so objects rebuild. */
export const modelLibraryGeneration = () => generation;

/** For tests: install a model without the file system. */
export const installGlbModel = (id: GlbModelId, model: LoadedModel) => {
  loaded.set(id, model);
  generation++;
};
