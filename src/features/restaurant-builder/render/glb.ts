/* eslint-disable no-bitwise -- byte-level UTF-8 and base64 decoding */
/**
 * A minimal GLB (binary glTF 2.0) reader for the furniture models.
 *
 * three's GLTFLoader needs TextDecoder, which Hermes on React Native 0.72 does
 * not have, and it pulls in texture and animation code the furniture never
 * uses. The models are prepared offline (one mesh, flat-colour materials, no
 * textures, see assets/models/kenney/manifest.json), so this reader handles
 * exactly that: triangle primitives with POSITION, optional NORMAL, optional
 * indices, and a named material with a base colour. Anything else is an error,
 * so a model that needs more is caught by the tests, not drawn wrong.
 *
 * Pure TypeScript, no three.js: unit-tested on the real files in Jest.
 */

export interface GlbPart {
  /** glTF material name, e.g. "wood" or "carpet"; "" when unnamed. */
  material: string;
  /** Base colour as linear RGB 0..1. */
  color: [number, number, number];
  positions: Float32Array;
  normals: Float32Array | null;
  indices: Uint16Array | Uint32Array | null;
}

export interface GlbModel {
  parts: GlbPart[];
  /** Axis-aligned bounds over every part, in the file's units (metres). */
  min: [number, number, number];
  max: [number, number, number];
  triangles: number;
}

const GLB_MAGIC = 0x46546c67; // "glTF"
const CHUNK_JSON = 0x4e4f534a; // "JSON"
const CHUNK_BIN = 0x004e4942; // "BIN\0"
const FLOAT = 5126;
const UNSIGNED_SHORT = 5123;
const UNSIGNED_INT = 5125;
const UNSIGNED_BYTE = 5121;
const TRIANGLES = 4;

interface Accessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  count: number;
  type: string;
}

interface BufferView {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
}

/** UTF-8 to string without TextDecoder (absent on Hermes in RN 0.72). */
export const decodeUtf8 = (bytes: Uint8Array): string => {
  let out = '';
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i++];
    let cp: number;
    if (b < 0x80) {
      cp = b;
    } else if (b < 0xe0) {
      cp = ((b & 0x1f) << 6) | (bytes[i++] & 0x3f);
    } else if (b < 0xf0) {
      cp = ((b & 0x0f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f);
    } else {
      cp = ((b & 0x07) << 18) | ((bytes[i++] & 0x3f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f);
    }
    out += String.fromCodePoint(cp);
  }
  return out;
};

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_INDEX = (() => {
  const t = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64.length; i++) {
    t[B64.charCodeAt(i)] = i;
  }
  return t;
})();

/** Base64 to bytes without atob (absent on Hermes in RN 0.72). */
export const decodeBase64 = (text: string): Uint8Array => {
  const clean = text.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = B64_INDEX[clean.charCodeAt(i)];
    const b = B64_INDEX[clean.charCodeAt(i + 1)];
    const c = i + 2 < clean.length ? B64_INDEX[clean.charCodeAt(i + 2)] : -1;
    const d = i + 3 < clean.length ? B64_INDEX[clean.charCodeAt(i + 3)] : -1;
    out[o++] = (a << 2) | (b >> 4);
    if (c >= 0) {
      out[o++] = ((b & 15) << 4) | (c >> 2);
    }
    if (d >= 0) {
      out[o++] = ((c & 3) << 6) | d;
    }
  }
  return out.subarray(0, o);
};

const COMPONENTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

export const parseGlb = (input: ArrayBuffer | Uint8Array): GlbModel => {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 20 || view.getUint32(0, true) !== GLB_MAGIC) {
    throw new Error('Not a GLB file');
  }
  if (view.getUint32(4, true) !== 2) {
    throw new Error(`Unsupported glTF version ${view.getUint32(4, true)}`);
  }
  let json: any = null;
  let bin: Uint8Array | null = null;
  for (let offset = 12; offset + 8 <= bytes.byteLength; ) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const body = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === CHUNK_JSON) {
      json = JSON.parse(decodeUtf8(body));
    } else if (type === CHUNK_BIN && !bin) {
      bin = body;
    }
    offset += 8 + length;
  }
  if (!json || !bin) {
    throw new Error('GLB without JSON or BIN chunk');
  }
  if (json.extensionsRequired?.length) {
    throw new Error(`GLB needs extensions: ${json.extensionsRequired.join(', ')}`);
  }
  const accessors: Accessor[] = json.accessors ?? [];
  const views: BufferView[] = json.bufferViews ?? [];

  const read = (index: number, expectType: number[]): Float32Array | Uint16Array | Uint32Array => {
    const a = accessors[index];
    if (!a || a.bufferView === undefined) {
      throw new Error(`Accessor ${index} has no data`);
    }
    if (!expectType.includes(a.componentType)) {
      throw new Error(`Accessor ${index}: component type ${a.componentType} not supported`);
    }
    const bv = views[a.bufferView];
    const n = COMPONENTS[a.type];
    const size = a.componentType === FLOAT || a.componentType === UNSIGNED_INT ? 4 : a.componentType === UNSIGNED_SHORT ? 2 : 1;
    if (bv.byteStride && bv.byteStride !== n * size) {
      throw new Error(`Accessor ${index}: interleaved data not supported`);
    }
    const start = bin!.byteOffset + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const count = a.count * n;
    // Copy so the result is aligned and independent of the file buffer.
    const slice = bin!.buffer.slice(start, start + count * size);
    if (a.componentType === FLOAT) {
      return new Float32Array(slice);
    }
    if (a.componentType === UNSIGNED_INT) {
      return new Uint32Array(slice);
    }
    if (a.componentType === UNSIGNED_SHORT) {
      return new Uint16Array(slice);
    }
    return Uint16Array.from(new Uint8Array(slice));
  };

  const parts: GlbPart[] = [];
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  let triangles = 0;
  // Every node that points at a mesh; the prepared models have no node
  // transforms, and one with a transform is refused rather than misplaced.
  for (const node of json.nodes ?? []) {
    if (node.mesh === undefined) {
      continue;
    }
    if (node.matrix || node.translation || node.rotation || node.scale) {
      throw new Error(`Node "${node.name ?? ''}" has a transform; apply it before export`);
    }
    for (const prim of json.meshes[node.mesh].primitives) {
      if ((prim.mode ?? TRIANGLES) !== TRIANGLES) {
        throw new Error('Only triangle primitives are supported');
      }
      const positions = read(prim.attributes.POSITION, [FLOAT]) as Float32Array;
      const normals = prim.attributes.NORMAL !== undefined ? (read(prim.attributes.NORMAL, [FLOAT]) as Float32Array) : null;
      const indices =
        prim.indices !== undefined
          ? (read(prim.indices, [UNSIGNED_SHORT, UNSIGNED_INT, UNSIGNED_BYTE]) as Uint16Array | Uint32Array)
          : null;
      const mat = prim.material !== undefined ? json.materials[prim.material] : undefined;
      const f = mat?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1];
      for (let i = 0; i < positions.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          min[k] = Math.min(min[k], positions[i + k]);
          max[k] = Math.max(max[k], positions[i + k]);
        }
      }
      triangles += (indices ? indices.length : positions.length / 3) / 3;
      parts.push({ material: mat?.name ?? '', color: [f[0], f[1], f[2]], positions, normals, indices });
    }
  }
  if (!parts.length) {
    throw new Error('GLB has no meshes');
  }
  return { parts, min, max, triangles };
};
