import { beforeAll, describe, expect, it, jest } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';
import * as THREE from 'three';
import {
  CHAIR_MODEL,
  createLayout,
  getAsset,
  GlbModelId,
  listAssets,
  makeObject,
} from '@features/layout-engine';
import { decodeBase64, decodeUtf8, parseGlb } from '../render/glb';

jest.mock('expo-asset', () => ({ Asset: { fromModule: () => ({}) } }));
jest.mock('expo-file-system', () => ({ EncodingType: { Base64: 'base64' } }));

// After the mocks: these import expo modules.
const { installGlbModel, toLoadedModel, getGlbModel } = require('../render/modelLibrary');
const { buildModel, PART_ROLES, glbScale } = require('../render/models');
const { GLB_SOURCES } = require('../render/glbSources');

const MODELS_DIR = path.resolve(__dirname, '../../../../assets/models/kenney');
const manifest = JSON.parse(fs.readFileSync(path.join(MODELS_DIR, 'manifest.json'), 'utf8'));
const fileOf = (id: GlbModelId) => path.join(MODELS_DIR, `${id.split('/')[1]}.glb`);
const ids = Object.keys(GLB_SOURCES) as GlbModelId[];
const doc = createLayout('r');

/** World-space size of everything in a group except the contact-shadow disc. */
const sizeOf = (g: THREE.Object3D) => {
  const box = new THREE.Box3();
  g.updateMatrixWorld(true);
  g.traverse(n => {
    if ((n as THREE.Mesh).isMesh && !n.userData.blob) {
      box.expandByObject(n);
    }
  });
  return box.getSize(new THREE.Vector3());
};

describe('GLB reader', () => {
  it('reads every bundled model: named parts, normals, sizes and triangles match the manifest', () => {
    for (const id of ids) {
      const glb = parseGlb(new Uint8Array(fs.readFileSync(fileOf(id))));
      const entry = manifest.models[id.split('/')[1]];
      expect(entry).toBeDefined();
      expect(glb.triangles).toBe(entry.triangles);
      expect(glb.max[0] - glb.min[0]).toBeCloseTo(entry.size_m.x, 2);
      expect(glb.max[1] - glb.min[1]).toBeCloseTo(entry.size_m.y, 2);
      expect(glb.max[2] - glb.min[2]).toBeCloseTo(entry.size_m.z, 2);
      // Base on the floor, footprint centred.
      expect(glb.min[1]).toBeCloseTo(0, 3);
      expect(glb.min[0] + glb.max[0]).toBeCloseTo(0, 2);
      expect(glb.min[2] + glb.max[2]).toBeCloseTo(0, 2);
      for (const part of glb.parts) {
        expect(part.normals?.length).toBe(part.positions.length);
        expect(part.indices).not.toBeNull();
        // Every part is drawn with a deliberate surface, not the fallback.
        expect(Object.keys(PART_ROLES[id])).toContain(part.material);
      }
    }
  });

  it('decodes base64 and UTF-8 without atob or TextDecoder', () => {
    const bytes = fs.readFileSync(fileOf('kenney/table'));
    expect(Buffer.from(decodeBase64(bytes.toString('base64'))).equals(bytes)).toBe(true);
    expect(Buffer.from(decodeBase64(Buffer.from('ab').toString('base64'))).toString()).toBe('ab');
    expect(decodeUtf8(new Uint8Array(Buffer.from('Café · 日本 🍽', 'utf8')))).toBe('Café · 日本 🍽');
  });

  it('refuses files it would draw wrong', () => {
    expect(() => parseGlb(new Uint8Array(Buffer.from('not a model at all')))).toThrow('Not a GLB file');
    const bytes = new Uint8Array(fs.readFileSync(fileOf('kenney/table')));
    // Patch the JSON chunk so the node carries a transform.
    const text = Buffer.from(bytes).toString('latin1').replace('"mesh":0,', '"mesh":0,"scale":[2,2,2],');
    const patched = new Uint8Array(Buffer.from(text, 'latin1'));
    const view = new DataView(patched.buffer, patched.byteOffset);
    const added = '"scale":[2,2,2],'.length;
    view.setUint32(12, view.getUint32(12, true) + added, true);
    view.setUint32(8, view.getUint32(8, true) + added, true);
    expect(() => parseGlb(patched)).toThrow('has a transform');
  });
});

describe('asset records', () => {
  it('every GLB-backed asset has a bundled file and a CC0 licence record', () => {
    const backed = [...listAssets().filter(a => a.glb), CHAIR_MODEL];
    expect(backed.length).toBeGreaterThanOrEqual(7);
    for (const a of backed) {
      expect(ids).toContain(a.glb);
      expect(fs.existsSync(fileOf(a.glb!))).toBe(true);
      expect(a.license).toMatch(/^CC0 1\.0/);
      expect(a.source).toContain('kenney.nl');
      expect(a.version).toBeGreaterThanOrEqual(2);
    }
    expect(fs.readFileSync(path.join(MODELS_DIR, 'License.txt'), 'utf8')).toContain('Creative Commons Zero, CC0');
  });
});

describe('drawing with GLB models', () => {
  beforeAll(() => {
    for (const id of ids) {
      installGlbModel(id, toLoadedModel(parseGlb(new Uint8Array(fs.readFileSync(fileOf(id))))));
    }
  });

  it('stretches tables, sofas and rugs to their footprint and height', () => {
    for (const assetId of ['table.rect', 'table.square', 'seating.sofa', 'decor.rug']) {
      const asset = getAsset(assetId);
      // The model itself is the first child; table chairs follow it.
      const size = sizeOf(buildModel(makeObject(doc, assetId, { x: 0, z: 0 }), asset).children[0]);
      if (asset.footprint.shape !== 'rect') {
        throw new Error('rect expected');
      }
      expect(size.x).toBeCloseTo(asset.footprint.width, 2);
      expect(size.z).toBeCloseTo(asset.footprint.depth, 2);
      expect(size.y).toBeCloseTo(asset.height, 2);
    }
  });

  it('scales plants and lamps evenly to their height and keeps them inside their circle', () => {
    for (const assetId of ['decor.plant', 'lighting.floorLamp']) {
      const asset = getAsset(assetId);
      const size = sizeOf(buildModel(makeObject(doc, assetId, { x: 0, z: 0 }), asset));
      expect(size.y).toBeCloseTo(asset.height, 2);
      const model = getGlbModel(asset.glb)!;
      expect(size.x / size.y).toBeCloseTo(model.size.x / model.size.y, 3);
      if (asset.footprint.shape === 'circle') {
        expect(Math.hypot(size.x, size.z) / 2).toBeLessThan(asset.footprint.radius * 1.3);
      }
    }
  });

  it('draws table chairs with the chair model, one per seat', () => {
    const asset = getAsset('table.rect');
    const table = makeObject(doc, 'table.rect', { x: 0, z: 0 });
    const g = buildModel(table, asset);
    const chairMeshes = getGlbModel(CHAIR_MODEL.glb)!.parts.length;
    const tableMeshes = getGlbModel(asset.glb)!.parts.length;
    let meshes = 0;
    g.traverse((n: THREE.Object3D) => {
      if ((n as THREE.Mesh).isMesh && !n.userData.blob) {
        meshes++;
      }
    });
    expect(meshes).toBe(tableMeshes + table.table!.chairCount * chairMeshes);
  });

  it('round tables have no GLB and keep their procedural shape', () => {
    expect(getAsset('table.round.small').glb).toBeUndefined();
    const size = sizeOf(buildModel(makeObject(doc, 'table.round.small', { x: 0, z: 0 }), getAsset('table.round.small')));
    expect(size.y).toBeGreaterThan(0.7);
  });

  it('fits by footprint, height or not at all', () => {
    const size = { x: 2, y: 1, z: 1 };
    expect(glbScale('none', size, { shape: 'rect', width: 1, depth: 1 }, 2)).toEqual([1, 1, 1]);
    expect(glbScale('height', size, { shape: 'rect', width: 1, depth: 1 }, 2)).toEqual([2, 2, 2]);
    expect(glbScale('footprint', size, { shape: 'circle', radius: 0.5 }, 2)).toEqual([0.5, 2, 1]);
  });
});
