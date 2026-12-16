import * as THREE from 'three';
import {
  DAY_LOOK,
  EnvironmentLook,
  environmentLook,
  findAsset,
  Floor,
  LayoutEnvironment,
  materialOf,
  PlacedObject,
  PlacementValidity,
  Vec2,
  WallOpening,
  WallSide,
  FloorZone,
  Guide,
  zoneShape,
  zoneSpec,
} from '@features/layout-engine';
import { buildModel, coverRadius, modelKey, overrideMaterials, setShadeGlow } from './models';
import { loadModelLibrary } from './modelLibrary';
import { BuiltWall, buildWalls, DoorLeaf } from './walls';

/**
 * Owns the three.js scene for the builder. It is driven imperatively from
 * the editor store (never through React state), renders only when something
 * changed, and keeps no copy of the layout beyond what it needs to diff.
 */

type GL = WebGLRenderingContext & { endFrameEXP(): void };

export const VALIDITY_COLORS: Record<PlacementValidity | 'selected', string> = {
  valid: '#34C77B',
  warning: '#F5A524',
  invalid: '#F04438',
  selected: '#3D8BFF',
};

/** Alignment guides and the measuring line: a colour no placement state uses. */
const GUIDE_COLOR = '#FF4FA3';
/** Reserved label id for the measured distance, sent with the zone labels. */
export const MEASURE_LABEL_ID = '__measure';

/** Camera presets. Isometric is the classic 45° / 35° game angle, with perspective. */
export type CameraView = 'free' | 'isometric' | 'top';
const VIEW_ANGLES: Record<CameraView, { yaw: number; pitch: number }> = {
  free: { yaw: 0.6, pitch: 0.95 },
  isometric: { yaw: Math.PI / 4, pitch: Math.atan(1 / Math.SQRT2) },
  top: { yaw: 0, pitch: 1.55 },
};
const MAX_DISTANCE = 70;
/** Farther than a gesture may go, so Top can fit a long room into a short band (far plane is 300 m). */
const TOP_MAX_DISTANCE = 180;
/**
 * After a change the scene is drawn for a couple of frames, then the loop
 * idles (render on demand) to save battery.
 */
const SETTLE_FRAMES = 2;

interface Entry {
  key: string;
  group: THREE.Group;
  /** Placement animation progress, 0..1; absent once settled. */
  grow?: number;
}

/** How long a newly placed object takes to scale in. */
const GROW_SECONDS = 0.26;
/** Frees the GPU buffers of everything under `root` (geometries, materials). */
const disposeTree = (root: THREE.Object3D) =>
  root.traverse(node => {
    const mesh = node as THREE.Mesh;
    mesh.geometry?.dispose();
    const m = mesh.material;
    (Array.isArray(m) ? m : m ? [m] : []).forEach(x => x.dispose());
  });

/** Screen position of a zone's label, in view points. */
export interface ZoneLabelPosition {
  x: number;
  y: number;
  visible: boolean;
}

/** A door takes this long to swing fully open. */
const DOOR_SECONDS = 0.6;
/** Smooth start and stop for a swinging door. */
const doorEase = (t: number) => t * t * (3 - 2 * t);

/** Ease-out with a small overshoot, so a placed item "lands". */
function landEase(t: number) {
  const c = 1.4;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}

/** A coloured disc under a table: booking state, selection or a heatmap value. */
export interface TableMarker {
  color: string;
  /** Selected / highlighted: brighter and a little larger. */
  emphasis?: boolean;
  /** 0–1 fill strength (heatmaps); default 0.32. */
  strength?: number;
}

export interface CameraPose {
  target: Vec2;
  yaw: number;
  pitch: number;
  distance: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

let glowTex: THREE.DataTexture | null = null;
/** Soft radial falloff, generated once (no image asset needed). */
const glowTexture = () => {
  if (!glowTex) {
    const n = 64;
    const data = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
        const v = Math.max(0, 1 - d);
        const a = Math.round(255 * v * v * 0.85);
        const i = (y * n + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = 255;
        data[i + 3] = a;
      }
    }
    glowTex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    glowTex.needsUpdate = true;
  }
  return glowTex;
};

export class SceneController {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private raycaster = new THREE.Raycaster();
  private objectsRoot = new THREE.Group();
  private entries = new Map<string, Entry>();
  private roomGroup = new THREE.Group();
  private walls: BuiltWall[] = [];
  /** Door leaves per opening id; `open` eases 0 (shut) to 1 (open). */
  private doors = new Map<string, { leaves: DoorLeaf[]; open: number }>();
  private openingMarks = new Map<string, THREE.Mesh>();
  private openingTargets: THREE.Object3D[] = [];
  private openingId: string | null = null;
  /** An opening being dragged: drawn in place of its saved version. */
  private openingPreview: { o: WallOpening; validity: PlacementValidity } | null = null;
  private zoneGroup = new THREE.Group();
  private zonePlanes: THREE.Mesh[] = [];
  private zoneKey = '';
  private zoneId: string | null = null;
  /** A zone being dragged: drawn in place of its saved version. */
  private zonePreview: { z: FloorZone; validity: PlacementValidity } | null = null;
  private labelKey = '';
  /** Receives zone label positions after each drawn frame in which they moved. */
  onZoneLabels?: (positions: Map<string, ZoneLabelPosition>) => void;
  private grid?: THREE.LineSegments;
  private floorMesh?: THREE.Mesh;
  private roomKey = '';
  private hemi = new THREE.HemisphereLight('#FFFFFF', '#B9A98F', 0.95);
  private sun = new THREE.DirectionalLight('#FFF4E0', 2.0);
  private lampGlows: THREE.Mesh[] = [];
  private selectionRing: THREE.Mesh;
  /** Drag previews, one per moving item. */
  private ghosts = new Map<string, { key: string; group: THREE.Group; ring: THREE.Mesh }>();
  /** Rings under the other items of a multi-selection. */
  private extraRings: THREE.Mesh[] = [];
  private extraIds: string[] = [];
  private guideGroup = new THREE.Group();
  private measureGroup = new THREE.Group();
  private measure: { a: Vec2 | null; b: Vec2 | null } | null = null;
  private ghostMaterials: Record<PlacementValidity, THREE.Material>;
  private hidden = new Set<string>();
  private selectedId: string | null = null;
  private floor: Floor | null = null;
  private look: EnvironmentLook = DAY_LOOK;
  private preview = false;
  private markerRoot = new THREE.Group();
  private markers = new Map<string, { disc: THREE.Mesh; ring: THREE.Mesh; scale: number; target: number }>();
  private markerSpec = new Map<string, TableMarker>();
  private markerGeo = { disc: new THREE.CircleGeometry(1, 48), ring: new THREE.RingGeometry(0.9, 1, 64) };

  // Camera rig: `pose` is where the camera is, `goal` where it is heading.
  private pose: CameraPose = { target: { x: 0, z: 0 }, yaw: 0.6, pitch: 0.85, distance: 22 };
  private goal: CameraPose = { target: { x: 0, z: 0 }, yaw: 0.6, pitch: 0.85, distance: 22 };
  private reduceMotion = false;
  /** Edit-mode camera saved on entering guest preview, restored on leaving it. */
  private editGoal: CameraPose | null = null;

  /** Frames still to draw before the loop idles. */
  private pendingFrames = SETTLE_FRAMES;
  private raf = 0;
  private lastTick = 0;
  private disposed = false;
  private viewSize = { width: 1, height: 1 };
  /**
   * The part of the view not covered by the top bars and the bottom panel,
   * in view points. The image centre is shifted into it and the room is
   * framed to fit it. `bandNow` eases towards `band`.
   */
  private band = { top: 0, bottom: 0 };
  private bandNow = { top: 0, bottom: 0 };
  private viewOffsetY = 0;

  /** Rolling render statistics, read by the performance overlay and logs. */
  /** Called once, after the first frame reached the screen. */
  onFirstFrame?: () => void;

  readonly stats = {
    frames: 0,
    firstFrameMs: 0,
    renderMsTotal: 0,
    lastFrameAt: 0,
    intervals: [] as number[],
    /** GPU wait per frame (ms), filled by probeGpu(). */
    gpuSamples: [] as number[],
  };

  private probeFrames = 0;

  /** Draw calls and triangles of the last drawn frame (three.js renderer info). */
  renderStats() {
    const r = this.renderer.info.render;
    return { calls: r.calls, triangles: r.triangles };
  }

  /** Measures the next `frames` frames' GPU time (development only). */
  probeGpu(frames = 10) {
    this.stats.gpuSamples = [];
    this.probeFrames = frames;
    for (let i = 0; i < frames; i++) {
      setTimeout(() => this.invalidate(), i * 120);
    }
  }

  constructor(private gl: GL, viewWidth: number, viewHeight: number) {
    const canvas = {
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      style: {},
      clientWidth: gl.drawingBufferWidth,
      clientHeight: gl.drawingBufferHeight,
      addEventListener: () => {},
      removeEventListener: () => {},
      getContext: () => gl,
    } as unknown as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({ canvas, context: gl as any, antialias: false });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight, false);
    // Shadow maps render incorrectly on expo-gl 13 here (the whole floor reads
    // as shadowed), so objects use contact-shadow discs instead (see models.ts).
    this.renderer.shadowMap.enabled = false;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;

    this.viewSize = { width: viewWidth, height: viewHeight };
    this.camera = new THREE.PerspectiveCamera(42, viewWidth / viewHeight, 0.1, 300);

    this.sun.castShadow = false;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0005;
    this.scene.add(
      this.hemi,
      this.sun,
      this.sun.target,
      this.roomGroup,
      this.zoneGroup,
      this.markerRoot,
      this.objectsRoot,
    );

    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1, 64),
      new THREE.MeshBasicMaterial({
        color: VALIDITY_COLORS.selected,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.012;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing, this.guideGroup, this.measureGroup);

    const ghostMat = (c: string) =>
      new THREE.MeshLambertMaterial({
        color: c,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      });
    this.ghostMaterials = {
      valid: ghostMat(VALIDITY_COLORS.valid),
      warning: ghostMat(VALIDITY_COLORS.warning),
      invalid: ghostMat(VALIDITY_COLORS.invalid),
    };

    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
    // GLB furniture loads in the background; procedural shapes show until
    // then. The model key includes the library generation, so this rebuilds.
    loadModelLibrary().then(() => {
      if (!this.disposed && this.floor) {
        this.setFloor(this.floor);
      }
    });
  }

  // ----- lifecycle -------------------------------------------------------

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.renderer.dispose();
  }

  setViewSize(width: number, height: number) {
    this.viewSize = { width, height };
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.invalidate();
  }

  setReduceMotion(reduce: boolean) {
    this.reduceMotion = reduce;
  }

  invalidate() {
    this.pendingFrames = SETTLE_FRAMES;
  }

  // ----- layout sync -----------------------------------------------------

  /** Diffs the floor into the scene. Cheap when little changed. */
  setFloor(floor: Floor) {
    // Animate only items added to the floor already on screen, not a first
    // load, a floor switch or a model rebuilt after a resize.
    const animateNew = !this.reduceMotion && this.floor?.id === floor.id;
    this.floor = floor;
    this.syncRoom(floor);
    this.syncZones();
    const seen = new Set<string>();
    for (const o of floor.objects) {
      seen.add(o.id);
      const asset = findAsset(o.assetId);
      if (!asset) {
        continue;
      }
      const key = modelKey(o, asset, floor.room.wallHeight);
      let entry = this.entries.get(o.id);
      if (!entry || entry.key !== key) {
        const isNew = !entry;
        if (entry) {
          this.objectsRoot.remove(entry.group);
        }
        const group = buildModel(o, asset, floor.room.wallHeight);
        group.userData.objectId = o.id;
        entry = { key, group, grow: isNew && animateNew ? 0 : undefined };
        if (entry.grow !== undefined) {
          group.scale.setScalar(0.5);
        }
        this.entries.set(o.id, entry);
        this.objectsRoot.add(group);
      }
      entry.group.position.set(o.position.x, 0, o.position.z);
      entry.group.rotation.y = o.rotation;
      entry.group.visible = !this.hidden.has(o.id);
    }
    for (const [id, entry] of this.entries) {
      if (!seen.has(id)) {
        this.objectsRoot.remove(entry.group);
        this.entries.delete(id);
      }
    }
    this.syncLamps();
    this.syncSelection();
    this.syncMarkers();
    this.invalidate();
  }

  /**
   * Replaces the table markers. Markers for objects not on the current floor
   * are kept and shown when that floor is.
   */
  setMarkers(markers: Map<string, TableMarker>) {
    this.markerSpec = markers;
    this.syncMarkers();
    this.invalidate();
  }

  private syncMarkers() {
    const onFloor = new Map((this.floor?.objects ?? []).map(o => [o.id, o]));
    for (const [id, m] of this.markers) {
      if (!this.markerSpec.has(id) || !onFloor.has(id)) {
        this.markerRoot.remove(m.disc, m.ring);
        this.markers.delete(id);
      }
    }
    for (const [id, spec] of this.markerSpec) {
      const o = onFloor.get(id);
      const asset = o ? findAsset(o.assetId) : undefined;
      if (!o || !asset) {
        continue;
      }
      let m = this.markers.get(id);
      if (!m) {
        const disc = new THREE.Mesh(
          this.markerGeo.disc,
          new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }),
        );
        const ring = new THREE.Mesh(
          this.markerGeo.ring,
          new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }),
        );
        disc.rotation.x = ring.rotation.x = -Math.PI / 2;
        disc.position.y = 0.006;
        ring.position.y = 0.01;
        this.markerRoot.add(disc, ring);
        m = { disc, ring, scale: this.reduceMotion ? 1 : 0.6, target: 1 };
        this.markers.set(id, m);
      }
      const r = coverRadius(asset, o);
      (m.disc.material as THREE.MeshBasicMaterial).color.set(spec.color);
      (m.disc.material as THREE.MeshBasicMaterial).opacity = spec.strength ?? (spec.emphasis ? 0.5 : 0.32);
      (m.ring.material as THREE.MeshBasicMaterial).color.set(spec.color);
      (m.ring.material as THREE.MeshBasicMaterial).opacity = spec.emphasis ? 1 : 0.75;
      m.target = spec.emphasis ? 1.12 : 1;
      m.disc.position.x = m.ring.position.x = o.position.x;
      m.disc.position.z = m.ring.position.z = o.position.z;
      m.disc.userData.radius = r;
      this.applyMarkerScale(m);
    }
  }

  private applyMarkerScale(m: { disc: THREE.Mesh; ring: THREE.Mesh; scale: number }) {
    const r = (m.disc.userData.radius as number) ?? 1;
    m.disc.scale.setScalar(r * m.scale);
    m.ring.scale.setScalar(r * m.scale);
  }

  /** Eases markers toward their size; returns true while any is still moving. */
  private stepMarkers(dt: number) {
    let moving = false;
    const k = 1 - Math.exp(-dt * 12);
    for (const m of this.markers.values()) {
      if (this.reduceMotion) {
        m.scale = m.target;
      } else {
        m.scale += (m.target - m.scale) * k;
      }
      if (Math.abs(m.target - m.scale) > 1e-3) {
        moving = true;
      } else {
        m.scale = m.target;
      }
      this.applyMarkerScale(m);
    }
    return moving;
  }

  /** Scales newly placed objects in; returns true while any is growing. */
  private stepGrowth(dt: number) {
    let moving = false;
    for (const e of this.entries.values()) {
      if (e.grow === undefined) {
        continue;
      }
      e.grow = this.reduceMotion ? 1 : Math.min(1, e.grow + dt / GROW_SECONDS);
      if (e.grow >= 1) {
        e.grow = undefined;
        e.group.scale.setScalar(1);
      } else {
        e.group.scale.setScalar(0.5 + 0.5 * landEase(e.grow));
        moving = true;
      }
    }
    return moving;
  }

  /** Moves the camera to look at one object, closer in. */
  focusOn(objectId: string, distance = 9) {
    const o = this.floor?.objects.find(x => x.id === objectId);
    if (!o) {
      return;
    }
    this.goal = {
      ...this.goal,
      target: { x: o.position.x, z: o.position.z },
      distance: Math.min(this.goal.distance, distance),
    };
    this.invalidate();
  }

  private syncRoom(saved: Floor) {
    const p = this.openingPreview;
    const floor = p
      ? { ...saved, openings: (saved.openings ?? []).map(o => (o.id === p.o.id ? p.o : o)) }
      : saved;
    const r = floor.room;
    const key = `${r.width}|${r.length}|${r.wallHeight}|${r.floorMaterial}|${r.wallMaterial}|${JSON.stringify(floor.openings ?? [])}`;
    if (key === this.roomKey) {
      return;
    }
    const sizeChanged = !this.roomKey.startsWith(`${r.width}|${r.length}|`);
    this.roomKey = key;
    disposeTree(this.roomGroup);
    this.roomGroup.clear();
    this.walls = [];

    const fm = materialOf(r.floorMaterial);
    // Tiled, not one quad: the iOS simulator's GL dropped one of the two
    // room-sized triangles when the camera was far enough back (seen on
    // screenshots), and 2 m tiles still lost one at the screen edge. 1 m tiles: ~600 triangles.
    this.floorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(r.width, 0.1, r.length, Math.ceil(r.width), 1, Math.ceil(r.length)),
      new THREE.MeshLambertMaterial({ color: fm.color }),
    );
    this.floorMesh.position.y = -0.05;
    this.floorMesh.receiveShadow = true;
    this.roomGroup.add(this.floorMesh);

    // 1 m grid, drawn just above the floor.
    const pts: number[] = [];
    const hw = r.width / 2;
    const hl = r.length / 2;
    for (let x = -Math.floor(hw); x <= hw; x++) {
      pts.push(x, 0.004, -hl, x, 0.004, hl);
    }
    for (let z = -Math.floor(hl); z <= hl; z++) {
      pts.push(-hw, 0.004, z, hw, 0.004, z);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.grid = new THREE.LineSegments(
      gridGeo,
      new THREE.LineBasicMaterial({ color: '#000000', transparent: true, opacity: 0.12 }),
    );
    this.grid.visible = !this.preview;
    this.roomGroup.add(this.grid);

    const built = buildWalls(floor, this.roomGroup);
    this.walls = built.walls;
    this.openingTargets = built.targets;
    this.openingMarks = built.marks;
    // Doors keep their swing across rebuilds (a resize, a material change).
    const doors = new Map<string, { leaves: DoorLeaf[]; open: number }>();
    for (const [id, leaves] of built.doors) {
      const open = this.doors.get(id)?.open ?? 0;
      leaves.forEach(l => (l.pivot.rotation.y = l.openAngle * doorEase(open)));
      doors.set(id, { leaves, open });
    }
    this.doors = doors;
    this.syncOpeningMarks();

    const span = Math.max(r.width, r.length) / 2 + 3;
    const cam = this.sun.shadow.camera;
    cam.left = -span;
    cam.right = span;
    cam.top = span;
    cam.bottom = -span;
    cam.near = 1;
    cam.far = 80;
    cam.updateProjectionMatrix();
    this.sun.target.position.set(0, 0, 0);

    if (sizeChanged) {
      this.frameRoom(false);
    }
    this.applyEnvironment();
  }

  /** Applies a lighting preset or plain day/night. Cheap: a few light values. */
  setEnvironment(env: LayoutEnvironment) {
    const look = environmentLook(env);
    if (look !== this.look) {
      this.look = look;
      this.applyEnvironment();
      this.syncLamps();
      this.invalidate();
    }
  }

  private applyEnvironment() {
    const l = this.look;
    this.scene.background = new THREE.Color(l.sky);
    this.hemi.color.set(l.ambientSky);
    this.hemi.groundColor.set(l.ambientGround);
    this.hemi.intensity = l.ambient;
    this.sun.color.set(l.sunColor);
    this.sun.intensity = l.sun;
    const r = this.floor?.room;
    const reach = Math.max(18, r ? Math.max(r.width, r.length) : 18);
    const flat = Math.cos(l.sunElevation) * reach;
    this.sun.position.set(Math.sin(l.sunAzimuth) * flat, Math.sin(l.sunElevation) * reach, Math.cos(l.sunAzimuth) * flat);
    this.renderer.toneMappingExposure = l.exposure;
    setShadeGlow(l.lampsOn);
  }

  /**
   * At night each floor lamp throws a warm pool of light on the floor. Real
   * point lights cost ~270 ms per frame on the simulator at full resolution
   * (measured), so the pool is an additive textured disc instead.
   */
  private syncLamps() {
    const lamps =
      this.look.lampsOn && this.floor
        ? this.floor.objects.filter(o => findAsset(o.assetId)?.light)
        : [];
    while (this.lampGlows.length < lamps.length) {
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: glowTexture(),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      glow.rotation.x = -Math.PI / 2;
      glow.renderOrder = 1;
      this.scene.add(glow);
      this.lampGlows.push(glow);
    }
    this.lampGlows.forEach((glow, i) => {
      const lamp = lamps[i];
      glow.visible = !!lamp;
      if (lamp) {
        const def = findAsset(lamp.assetId)!.light!;
        (glow.material as THREE.MeshBasicMaterial).color.set(def.color);
        glow.scale.setScalar(def.intensity * 2.4);
        glow.position.set(lamp.position.x, 0.008, lamp.position.z);
      }
    });
  }

  /** `extras`: the rest of a multi-selection, drawn with lighter rings. */
  setSelected(id: string | null, extras: string[] = []) {
    this.selectedId = id;
    this.extraIds = id ? extras : [];
    this.syncSelection();
    this.invalidate();
  }

  private syncSelection() {
    const ringFor = (ring: THREE.Mesh, o: PlacedObject | undefined) => {
      const asset = o ? findAsset(o.assetId) : undefined;
      if (!o || !asset || this.preview || this.hidden.has(o.id)) {
        ring.visible = false;
        return;
      }
      ring.visible = true;
      ring.position.x = o.position.x;
      ring.position.z = o.position.z;
      ring.scale.setScalar(coverRadius(asset, o));
    };
    const find = (id: string | null) => (id ? this.floor?.objects.find(x => x.id === id) : undefined);
    ringFor(this.selectionRing, find(this.selectedId));
    while (this.extraRings.length < this.extraIds.length) {
      const ring = new THREE.Mesh(
        this.selectionRing.geometry,
        new THREE.MeshBasicMaterial({
          color: VALIDITY_COLORS.selected,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.012;
      this.scene.add(ring);
      this.extraRings.push(ring);
    }
    this.extraRings.forEach((ring, i) => ringFor(ring, find(this.extraIds[i] ?? null)));
  }

  /** Hides the real objects while their ghosts are being dragged. */
  setHidden(ids: string | string[] | null) {
    this.hidden = new Set(ids === null ? [] : Array.isArray(ids) ? ids : [ids]);
    for (const [oid, e] of this.entries) {
      e.group.visible = !this.hidden.has(oid);
    }
    this.syncSelection();
    this.invalidate();
  }

  setGhost(candidate: PlacedObject | null, validity: PlacementValidity = 'valid') {
    this.setGhosts(candidate ? [candidate] : [], validity);
  }

  /** Drag previews for several items moving together (one verdict for all). */
  setGhosts(candidates: PlacedObject[], validity: PlacementValidity = 'valid') {
    const keep = new Set(candidates.map(c => c.id));
    for (const [id, g] of this.ghosts) {
      if (!keep.has(id)) {
        this.scene.remove(g.group, g.ring);
        this.ghosts.delete(id);
      }
    }
    const ceiling = this.floor?.room.wallHeight ?? 3;
    for (const candidate of candidates) {
      const asset = findAsset(candidate.assetId);
      if (!asset) {
        continue;
      }
      const key = modelKey(candidate, asset, ceiling);
      let ghost = this.ghosts.get(candidate.id);
      if (!ghost || ghost.key !== key) {
        if (ghost) {
          this.scene.remove(ghost.group, ghost.ring);
        }
        const group = buildModel(candidate, asset, ceiling);
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.9, 1, 64),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.014;
        ring.scale.setScalar(coverRadius(asset, candidate));
        this.scene.add(group, ring);
        ghost = { key, group, ring };
        this.ghosts.set(candidate.id, ghost);
      }
      overrideMaterials(ghost.group, this.ghostMaterials[validity]);
      (ghost.ring.material as THREE.MeshBasicMaterial).color.set(VALIDITY_COLORS[validity]);
      ghost.group.position.set(candidate.position.x, 0.02, candidate.position.z);
      ghost.group.rotation.y = candidate.rotation;
      ghost.ring.position.x = candidate.position.x;
      ghost.ring.position.z = candidate.position.z;
    }
    this.invalidate();
  }

  /** Alignment guides while dragging: thin lines on the floor. */
  setGuides(guides: Guide[]) {
    disposeTree(this.guideGroup);
    this.guideGroup.clear();
    const material = new THREE.MeshBasicMaterial({ color: GUIDE_COLOR, transparent: true, opacity: 0.9, depthWrite: false });
    for (const g of guides) {
      const from = g.from - 0.4;
      const len = g.to + 0.4 - from;
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(g.axis === 'x' ? 0.03 : len, g.axis === 'x' ? len : 0.03), material);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(g.axis === 'x' ? g.value : from + len / 2, 0.018, g.axis === 'x' ? from + len / 2 : g.value);
      bar.renderOrder = 2;
      this.guideGroup.add(bar);
    }
    if (!guides.length) {
      material.dispose();
    }
    this.invalidate();
  }

  /** The measuring tool's points and the line between them. */
  setMeasure(m: { a: Vec2 | null; b: Vec2 | null } | null) {
    this.measure = m;
    disposeTree(this.measureGroup);
    this.measureGroup.clear();
    if (m) {
      const material = new THREE.MeshBasicMaterial({ color: GUIDE_COLOR, depthWrite: false, depthTest: false });
      for (const p of [m.a, m.b]) {
        if (p) {
          const dot = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), material);
          dot.rotation.x = -Math.PI / 2;
          dot.position.set(p.x, 0.03, p.z);
          dot.renderOrder = 3;
          this.measureGroup.add(dot);
        }
      }
      if (m.a && m.b) {
        const dx = m.b.x - m.a.x;
        const dz = m.b.z - m.a.z;
        const len = Math.hypot(dx, dz);
        const line = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.08), material);
        line.rotation.order = 'YXZ';
        line.rotation.y = -Math.atan2(dz, dx);
        line.rotation.x = -Math.PI / 2;
        line.position.set((m.a.x + m.b.x) / 2, 0.028, (m.a.z + m.b.z) / 2);
        line.renderOrder = 3;
        this.measureGroup.add(line);
      }
    }
    this.labelKey = '';
    this.invalidate();
  }

  setPreview(preview: boolean) {
    if (preview === this.preview) {
      return;
    }
    this.preview = preview;
    if (this.grid) {
      this.grid.visible = !preview;
    }
    this.syncSelection();
    this.syncOpeningMarks();
    this.syncZones();
    // Guests see the room lower and closer, like walking in. Leaving the
    // preview returns the owner to exactly the view they were editing from.
    if (preview) {
      this.editGoal = { ...this.goal, target: { ...this.goal.target } };
      this.goal = { ...this.goal, pitch: 0.42, distance: Math.min(this.goal.distance, 13) };
    } else {
      this.goal = this.editGoal ?? { ...this.goal, pitch: 0.95 };
      this.editGoal = null;
    }
    this.invalidate();
  }

  // ----- camera ------------------------------------------------------------

  /** Sets the uncovered part of the view, in view points (see `band`). */
  setVisibleBand(top: number, bottom: number) {
    const h = this.viewSize.height;
    const t = clamp(top, 0, h);
    const b = clamp(bottom, t + 1, h);
    if (t === this.band.top && b === this.band.bottom) {
      return;
    }
    const first = this.band.bottom === 0;
    this.band = { top: t, bottom: b };
    if (first || this.reduceMotion) {
      this.bandNow = { ...this.band };
    }
    this.invalidate();
  }

  /** Vertical half field of view that the visible band covers. */
  private bandHalfFov() {
    const vHalf = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const h = Math.max(1, this.viewSize.height);
    const share = this.band.bottom > 0 ? clamp((this.band.bottom - this.band.top) / h, 0.2, 1) : 1;
    return Math.atan(Math.tan(vHalf) * share);
  }

  /** Points the camera at the whole room. */
  frameRoom(animate = true) {
    const r = this.floor?.room;
    const span = r ? Math.hypot(r.width, r.length) : 25;
    // Fit the room's diagonal into the narrower of the two fields of view,
    // counting only the part of the screen the panels leave visible.
    const vHalf = this.bandHalfFov();
    const hHalf = Math.atan(Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect);
    const fit = span / 2 / Math.tan(Math.min(vHalf, hHalf));
    this.goal = {
      target: { x: 0, z: 0 },
      yaw: 0.6,
      pitch: this.preview ? 0.42 : 0.95,
      distance: clamp(fit * 0.6, 6, MAX_DISTANCE),
    };
    if (!animate) {
      this.pose = { ...this.goal, target: { ...this.goal.target } };
    }
    this.invalidate();
  }

  /** Moves to a camera preset, framing the room. Any gesture takes over again. */
  setView(view: CameraView) {
    this.frameRoom(true);
    const a = VIEW_ANGLES[view];
    // Turn the short way round from wherever the owner has orbited to.
    const turns = Math.round((this.pose.yaw - a.yaw) / (Math.PI * 2));
    this.goal = { ...this.goal, yaw: a.yaw + turns * Math.PI * 2, pitch: a.pitch };
    const r = this.floor?.room;
    if (view === 'top' && r) {
      // Straight down nothing is foreshortened: fit length to the band, width to the view.
      const vHalf = this.bandHalfFov();
      const hHalf = Math.atan(Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect);
      const fit = Math.max((r.length / 2 + 0.6) / Math.tan(vHalf), (r.width / 2 + 0.6) / Math.tan(hHalf));
      this.goal.distance = clamp(fit, 6, TOP_MAX_DISTANCE);
    }
    this.invalidate();
  }

  orbit(dxPoints: number, dyPoints: number) {
    this.goal.yaw -= dxPoints * 0.008;
    this.goal.pitch = clamp(this.goal.pitch + dyPoints * 0.006, 0.22, 1.42);
    this.invalidate();
  }

  zoom(scale: number) {
    // A Top framing may sit beyond MAX_DISTANCE: pinching in from there must not jump.
    const max = Math.max(MAX_DISTANCE, Math.min(this.goal.distance, TOP_MAX_DISTANCE));
    this.goal.distance = clamp(this.goal.distance / scale, 4, max);
    this.invalidate();
  }

  /** Moves the look-at point so the floor follows the fingers. */
  pan(dxPoints: number, dyPoints: number) {
    const g = this.goal;
    // Meters per screen point at the target distance.
    const k = (2 * g.distance * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) /
      Math.max(1, this.viewSize.height);
    const along = k / Math.max(0.35, Math.sin(g.pitch)); // ground is foreshortened
    const right = { x: Math.cos(g.yaw), z: -Math.sin(g.yaw) };
    const forward = { x: -Math.sin(g.yaw), z: -Math.cos(g.yaw) };
    const r = this.floor?.room;
    const hw = r ? r.width / 2 : 10;
    const hl = r ? r.length / 2 : 10;
    g.target = {
      x: clamp(g.target.x - right.x * dxPoints * k + forward.x * dyPoints * along, -hw, hw),
      z: clamp(g.target.z - right.z * dxPoints * k + forward.z * dyPoints * along, -hl, hl),
    };
    this.invalidate();
  }

  get cameraTarget(): Vec2 {
    return { ...this.goal.target };
  }

  private applyCamera() {
    // Centre the image on the visible band rather than the whole view.
    const { width, height } = this.viewSize;
    const dy = this.bandNow.bottom > 0 ? (this.bandNow.top + this.bandNow.bottom) / 2 - height / 2 : 0;
    if (Math.abs(dy - this.viewOffsetY) > 0.25) {
      this.viewOffsetY = dy;
      if (Math.abs(dy) > 0.25) {
        this.camera.setViewOffset(width, height, 0, -dy, width, height);
      } else {
        this.camera.clearViewOffset();
      }
    }
    const p = this.pose;
    const cp = Math.cos(p.pitch);
    this.camera.position.set(
      p.target.x + Math.sin(p.yaw) * cp * p.distance,
      Math.sin(p.pitch) * p.distance,
      p.target.z + Math.cos(p.yaw) * cp * p.distance,
    );
    this.camera.lookAt(p.target.x, 0, p.target.z);
    this.camera.updateMatrixWorld();

    // Cutaway: walls between the camera and the room drop to a low stub.
    const eye = this.camera.position;
    for (const w of this.walls) {
      const at = w.group.position;
      const toward = w.normal.x * (eye.x - at.x) + w.normal.z * (eye.z - at.z);
      w.group.scale.y = toward > 0 ? 0.12 / w.height : 1;
    }
  }

  /** Eases pose towards goal. Returns true while still moving. */
  private stepCamera(dt: number) {
    const g = this.goal;
    const p = this.pose;
    if (this.reduceMotion) {
      this.pose = { ...g, target: { ...g.target } };
      this.bandNow = { ...this.band };
      return false;
    }
    const k = 1 - Math.exp(-dt * 14);
    const bandMoving =
      Math.abs(this.band.top - this.bandNow.top) > 0.5 || Math.abs(this.band.bottom - this.bandNow.bottom) > 0.5;
    if (bandMoving) {
      this.bandNow.top += (this.band.top - this.bandNow.top) * k;
      this.bandNow.bottom += (this.band.bottom - this.bandNow.bottom) * k;
    } else {
      this.bandNow = { ...this.band };
    }
    p.yaw += (g.yaw - p.yaw) * k;
    p.pitch += (g.pitch - p.pitch) * k;
    p.distance += (g.distance - p.distance) * k;
    p.target.x += (g.target.x - p.target.x) * k;
    p.target.z += (g.target.z - p.target.z) * k;
    const moving =
      Math.abs(g.yaw - p.yaw) > 1e-4 ||
      Math.abs(g.pitch - p.pitch) > 1e-4 ||
      Math.abs(g.distance - p.distance) > 1e-3 ||
      Math.abs(g.target.x - p.target.x) > 1e-3 ||
      Math.abs(g.target.z - p.target.z) > 1e-3;
    if (!moving) {
      this.pose = { ...g, target: { ...g.target } };
    }
    return moving || bandMoving;
  }

  // ----- picking -------------------------------------------------------------

  private setRay(x: number, y: number) {
    const ndc = new THREE.Vector2(
      (x / this.viewSize.width) * 2 - 1,
      -(y / this.viewSize.height) * 2 + 1,
    );
    // Pick against where the camera is heading so taps match the settled view.
    this.raycaster.setFromCamera(ndc, this.camera);
  }

  /** Floor point under a view coordinate (points), or null above the horizon. */
  floorPoint(x: number, y: number): Vec2 | null {
    this.setRay(x, y);
    const { origin, direction } = this.raycaster.ray;
    if (direction.y > -1e-4) {
      return null;
    }
    const t = -origin.y / direction.y;
    return { x: origin.x + direction.x * t, z: origin.z + direction.z * t };
  }

  // ----- functional zones ------------------------------------------------------

  /** Zones of the floor on screen, with a dragged zone in place of its saved version. */
  private get shownZones(): FloorZone[] {
    const p = this.zonePreview;
    const zones = this.floor?.zones ?? [];
    return p ? zones.map(z => (z.id === p.z.id ? p.z : z)) : zones;
  }

  private syncZones() {
    const zones = this.shownZones;
    const p = this.zonePreview;
    const key = `${JSON.stringify(zones)}|${this.zoneId}|${p?.validity}|${this.preview}`;
    if (key === this.zoneKey) {
      return;
    }
    this.zoneKey = key;
    disposeTree(this.zoneGroup);
    this.zoneGroup.clear();
    this.zonePlanes = [];
    for (const z of zones) {
      const spec = zoneSpec(z.kind);
      const selected = z.id === this.zoneId;
      const dragged = p?.z.id === z.id;
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(z.width, z.depth),
        new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: this.preview ? 0.14 : selected || dragged ? 0.38 : 0.24,
          depthWrite: false,
        }),
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(z.center.x, 0.003, z.center.z);
      plane.userData.zoneId = z.id;
      const shape = zoneShape(z);
      const pts = shape.kind === 'poly' ? shape.points : [];
      const outline = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(pts.map(q => new THREE.Vector3(q.x, 0.006, q.z))),
        new THREE.LineBasicMaterial({
          color: dragged ? VALIDITY_COLORS[p!.validity] : selected ? VALIDITY_COLORS.selected : spec.color,
        }),
      );
      this.zoneGroup.add(plane, outline);
      this.zonePlanes.push(plane);
    }
    this.labelKey = '';
    this.invalidate();
  }

  /** Id of the zone under a view coordinate, if any. */
  pickZone(x: number, y: number): string | null {
    this.setRay(x, y);
    const hits = this.raycaster.intersectObjects(this.zonePlanes, false);
    return (hits[0]?.object.userData.zoneId as string | undefined) ?? null;
  }

  setSelectedZone(id: string | null) {
    if (id === this.zoneId) {
      return;
    }
    this.zoneId = id;
    this.syncZones();
  }

  /** Draws `z` in place of the saved zone with the same id while it is dragged; null ends it. */
  setZonePreview(z: FloorZone | null, validity: PlacementValidity = 'valid') {
    this.zonePreview = z ? { z, validity } : null;
    this.syncZones();
  }

  /** Projects zone centres to the view and reports them when they moved. */
  private reportZoneLabels() {
    if (!this.onZoneLabels) {
      return;
    }
    const { width, height } = this.viewSize;
    const out = new Map<string, ZoneLabelPosition>();
    const v = new THREE.Vector3();
    for (const z of this.shownZones) {
      v.set(z.center.x, 0, z.center.z).project(this.camera);
      const x = ((v.x + 1) / 2) * width;
      const y = ((1 - v.y) / 2) * height;
      out.set(z.id, {
        x: Math.round(x),
        y: Math.round(y),
        visible: v.z > -1 && v.z < 1 && x >= 0 && x <= width && y >= 0 && y <= height,
      });
    }
    const m = this.measure;
    if (m?.a && m.b) {
      v.set((m.a.x + m.b.x) / 2, 0, (m.a.z + m.b.z) / 2).project(this.camera);
      const x = ((v.x + 1) / 2) * width;
      const y = ((1 - v.y) / 2) * height;
      out.set(MEASURE_LABEL_ID, {
        x: Math.round(x),
        y: Math.round(y) - 22,
        visible: v.z > -1 && v.z < 1 && x >= 0 && x <= width && y >= 0 && y <= height,
      });
    }
    const key = JSON.stringify([...out]);
    if (key !== this.labelKey) {
      this.labelKey = key;
      this.onZoneLabels(out);
    }
  }

  /** Id of the door, window or passage under a view coordinate (in the wall or its floor mark). */
  pickOpening(x: number, y: number): string | null {
    this.setRay(x, y);
    const marks = [...this.openingMarks.values()].filter(m => m.visible);
    const hits = this.raycaster.intersectObjects([...this.openingTargets, ...marks], false);
    return (hits[0]?.object.userData.openingId as string | undefined) ?? null;
  }

  /** Selects a door, window or passage: its floor mark is highlighted and a door swings open. */
  setSelectedOpening(id: string | null) {
    if (id === this.openingId) {
      return;
    }
    this.openingId = id;
    this.syncOpeningMarks();
    this.invalidate();
  }

  private syncOpeningMarks() {
    const dragged = this.openingPreview;
    for (const [id, mark] of this.openingMarks) {
      const m = mark.material as THREE.MeshBasicMaterial;
      const selected = id === this.openingId;
      mark.visible = !this.preview;
      m.color.set(
        dragged?.o.id === id
          ? VALIDITY_COLORS[dragged.validity]
          : selected
          ? VALIDITY_COLORS.selected
          : '#1B1B1F',
      );
      m.opacity = selected || dragged?.o.id === id ? 0.4 : 0.1;
    }
  }

  /** Draws `o` in place of the saved opening with the same id while it is dragged; null ends it. */
  setOpeningPreview(o: WallOpening | null, validity: PlacementValidity = 'valid') {
    this.openingPreview = o ? { o, validity } : null;
    if (this.floor) {
      this.syncRoom(this.floor);
    }
    this.syncOpeningMarks();
    this.invalidate();
  }

  /** The wall the camera faces across the room, where a new door is easiest to see. */
  facingWall(): WallSide {
    const ex = Math.sin(this.goal.yaw);
    const ez = Math.cos(this.goal.yaw);
    if (Math.abs(ez) >= Math.abs(ex)) {
      return ez > 0 ? 'north' : 'south';
    }
    return ex > 0 ? 'west' : 'east';
  }

  /** Opens the selected door, and the entrance for guests; returns true while any door moves. */
  private stepDoors(dt: number) {
    let moving = false;
    const entrance = this.floor?.openings?.find(o => o.entrance)?.id;
    for (const [id, d] of this.doors) {
      const target = id === this.openingId || (this.preview && id === entrance) ? 1 : 0;
      if (d.open === target) {
        continue;
      }
      d.open = this.reduceMotion
        ? target
        : target > d.open
        ? Math.min(target, d.open + dt / DOOR_SECONDS)
        : Math.max(target, d.open - dt / DOOR_SECONDS);
      d.leaves.forEach(l => (l.pivot.rotation.y = l.openAngle * doorEase(d.open)));
      moving = moving || d.open !== target;
    }
    return moving;
  }

  /** Id of the object under a view coordinate, if any. */
  pick(x: number, y: number): string | null {
    this.setRay(x, y);
    const hits = this.raycaster.intersectObjects(this.objectsRoot.children, true);
    for (const hit of hits) {
      let node: THREE.Object3D | null = hit.object;
      while (node && node.userData.objectId === undefined) {
        node = node.parent;
      }
      if (node && node.visible) {
        return node.userData.objectId as string;
      }
    }
    return null;
  }

  // ----- frame loop ------------------------------------------------------

  private loop(now: number) {
    if (this.disposed) {
      return;
    }
    const dt = this.lastTick ? Math.min(0.05, (now - this.lastTick) / 1000) : 1 / 60;
    this.lastTick = now;
    const camMoving = this.stepCamera(dt);
    const growing = this.stepGrowth(dt);
    const swinging = this.stepDoors(dt);
    const moving = this.stepMarkers(dt) || growing || camMoving || swinging;
    if (moving || this.pendingFrames > 0) {
      this.pendingFrames = moving ? SETTLE_FRAMES : Math.max(0, this.pendingFrames - 1);
      const t0 = Date.now();
      try {
        this.applyCamera();
        this.renderer.render(this.scene, this.camera);
        this.reportZoneLabels();
        // expo-gl 13 on this setup only presents flushed frames.
        this.gl.flush();
        this.gl.endFrameEXP();
        if (this.probeFrames > 0) {
          // Development measurement: wait for the GPU to finish this frame.
          this.probeFrames--;
          const a = Date.now();
          this.gl.readPixels(0, 0, 1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, new Uint8Array(4));
          this.stats.gpuSamples.push(Date.now() - a);
        }
      } catch (e: any) {
        // Keep the loop alive; one bad frame must not freeze the editor.
        if (__DEV__ && this.stats.frames % 120 === 0) {
          console.warn('Builder render failed', e?.message);
        }
      }
      const t1 = Date.now();
      this.stats.frames++;
      if (this.stats.frames === 1) {
        this.stats.firstFrameMs = t1 - t0;
        this.onFirstFrame?.();
      }
      this.stats.renderMsTotal += t1 - t0;
      if (this.stats.lastFrameAt) {
        this.stats.intervals.push(now - this.stats.lastFrameAt);
        if (this.stats.intervals.length > 240) {
          this.stats.intervals.shift();
        }
      }
      this.stats.lastFrameAt = now;
    } else {
      this.stats.lastFrameAt = 0;
    }
    this.raf = requestAnimationFrame(this.loop);
  }
}
