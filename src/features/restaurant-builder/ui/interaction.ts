import { createContext, useContext } from 'react';
import * as Haptics from 'expo-haptics';
import {
  getAsset,
  maxChairs,
  addObject,
  deleteObject,
  duplicateObject,
  findFreeSpot,
  getFloor,
  makeObject,
  rotateObject,
  setChairCount,
  setFloorMaterial,
  setTimeOfDay,
  transformObject,
  degToRad,
  checkPlacement,
  snapPosition,
  MaterialId,
  PlacedObject,
  PlacementCheck,
  Vec2,
  updateTable,
  TableConfig,
  addCombination,
  removeCombination,
  resizeRoom,
  setWallHeight,
  setObjectLength,
  objectLength,
  addFloor,
  renameFloor,
  removeFloor,
  FloorKind,
  applyTheme,
  EnvironmentPresetId,
  findTheme,
  findPreset,
  setEnvironmentPreset,
  setObjectMaterial,
  setWallMaterial,
  ThemeId,
  addOpening,
  checkOpening,
  describeOpening,
  findOpening,
  nearestWall,
  OpeningKind,
  OpeningPatch,
  removeOpening,
  snapOffset,
  updateOpening,
  WallOpening,
  addZone,
  checkZone,
  findZone,
  FloorZone,
  removeZone,
  updateZone,
  ZoneKind,
  ZonePatch,
  zoneSpec,
} from '@features/layout-engine';
import { SceneController } from '../render/SceneController';
import { BuilderStore } from '../state/builderStore';

const haptic = {
  tick: () => Haptics.selectionAsync().catch(() => {}),
  place: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  refuse: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
};

export type Notice = { text: string; tone: 'info' | 'warning' | 'error' };

/** A door, window or passage sliding along the walls. */
interface OpeningDrag {
  original: WallOpening;
  candidate: WallOpening;
  error: string | null;
}

/** A functional zone being moved. */
interface ZoneDrag {
  original: FloorZone;
  candidate: FloorZone;
  /** Offset from the finger's floor point to the zone centre. */
  offset: Vec2;
  error: string | null;
}

interface DragSession {
  kind: 'move' | 'new';
  object: PlacedObject;
  /** Offset from the finger's floor point to the object centre. */
  offset: Vec2;
  candidate: PlacedObject;
  check: PlacementCheck;
}

/**
 * Editor actions shared by the viewport gestures and the panels. It talks to
 * the scene imperatively (ghost, hidden object) so a drag re-renders React
 * only when the placement verdict changes, never per finger move.
 */
export class BuilderInteraction {
  scene: SceneController | null = null;
  /** Window-space rectangle of the 3D viewport and the top of the bottom panel. */
  viewport = { x: 0, y: 0, width: 1, height: 1 };
  panelTop = Infinity;
  /** Uncovered part of the viewport (window y), kept for when the scene arrives. */
  band: { top: number; bottom: number } | null = null;

  setVisibleBand(top: number, bottom: number) {
    this.band = { top, bottom };
    this.scene?.setVisibleBand(top, bottom);
  }
  /**
   * Re-reads the window rectangles above. Layout-time measurements can be taken
   * mid screen transition (the iOS push slides in from the right), so tray drags
   * measure again when they start.
   */
  private measurers = new Set<() => void>();

  addMeasurer(measure: () => void) {
    this.measurers.add(measure);
    return () => {
      this.measurers.delete(measure);
    };
  }

  remeasure() {
    this.measurers.forEach(m => m());
  }
  /** Viewer mode (guest booking, live floor): taps pick tables, nothing can be edited. */
  readOnly = false;
  private drag: DragSession | null = null;
  private openingDrag: OpeningDrag | null = null;
  private zoneDrag: ZoneDrag | null = null;
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    readonly store: BuilderStore,
    private onNotice: (n: Notice | null) => void,
    /** Upcoming real bookings on these tables; deleting or shrinking them is refused. */
    private upcomingFor?: (tableIds: string[]) => Promise<{ count: number; maxParty: number }>,
  ) {}

  private get floor() {
    const s = this.store.getState();
    return getFloor(s.doc, s.floorId);
  }

  notify(text: string, tone: Notice['tone'] = 'info') {
    this.onNotice({ text, tone });
    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
    }
    // Refusals carry a reason to read; they stay longer than confirmations.
    this.noticeTimer = setTimeout(() => this.onNotice(null), tone === 'info' ? 2400 : 4000);
  }

  get editing() {
    return this.store.getState().mode === 'edit';
  }

  // ----- selection / taps ----------------------------------------------------

  tap(x: number, y: number) {
    const id = this.scene?.pick(x, y) ?? null;
    const s = this.store.getState();
    if (this.readOnly) {
      const o = id ? this.floor.objects.find(ob => ob.id === id) : undefined;
      const tableId = o?.table ? o.id : null;
      this.store.set(s.mode === 'preview' ? { previewTableId: tableId } : { selectedId: tableId });
      if (tableId) {
        haptic.tick();
      }
      return;
    }
    if (s.mode !== 'edit') {
      // Guest preview and Live view only inspect tables.
      const o = id ? this.floor.objects.find(ob => ob.id === id) : undefined;
      this.store.set({ previewTableId: o?.table ? o.id : null });
      if (o?.table) {
        haptic.tick();
      }
      return;
    }
    if (id) {
      if (id !== s.selectedId) {
        this.store.set({ selectedId: id });
        haptic.tick();
      }
      return;
    }
    // Nothing on the floor: a door, window or passage in the wall (or its
    // floor mark), else a zone.
    const opening = this.scene?.pickOpening(x, y) ?? null;
    if (opening) {
      if (opening !== s.openingId) {
        this.store.set({ openingId: opening });
        haptic.tick();
      }
      return;
    }
    const zone = this.scene?.pickZone(x, y) ?? null;
    if (zone) {
      if (zone !== s.zoneId) {
        this.store.set({ zoneId: zone });
        haptic.tick();
      }
      return;
    }
    if (s.selectedId || s.openingId || s.zoneId) {
      this.store.set({ selectedId: null, openingId: null, zoneId: null });
    }
  }

  // ----- dragging ------------------------------------------------------------

  private label(check: PlacementCheck) {
    if (check.validity === 'valid') {
      return 'Fits here';
    }
    return check.reason ?? (check.validity === 'invalid' ? 'Does not fit' : 'Tight');
  }

  private updateDrag(floorPoint: Vec2 | null, overPanel: boolean) {
    const d = this.drag;
    if (!d || !this.scene) {
      return;
    }
    if (!floorPoint || overPanel) {
      this.scene.setGhost(null);
      if (this.store.getState().feedback?.label !== 'Release to cancel') {
        this.store.set({
          feedback: { validity: 'invalid', conflicts: [], label: 'Release to cancel' },
        });
      }
      d.check = { validity: 'invalid', conflicts: [], reason: 'cancel' };
      return;
    }
    const position = snapPosition({ x: floorPoint.x + d.offset.x, z: floorPoint.z + d.offset.z });
    const moved =
      position.x !== d.candidate.position.x || position.z !== d.candidate.position.z;
    const candidate = moved ? { ...d.candidate, position } : d.candidate;
    const check = moved || d.check.reason === 'cancel' ? checkPlacement(this.floor, candidate) : d.check;
    const verdictChanged =
      check.validity !== d.check.validity || check.reason !== d.check.reason;
    d.candidate = candidate;
    d.check = check;
    this.scene.setGhost(candidate, check.validity);
    if (verdictChanged) {
      this.store.set({ feedback: { ...check, label: this.label(check) } });
      if (check.validity === 'invalid') {
        haptic.tick();
      }
    }
  }

  /** Starts moving the selected object (or door, window, passage) if the touch is on it. */
  beginMove(x: number, y: number): boolean {
    const s = this.store.getState();
    if (this.scene && !this.readOnly && s.mode === 'edit' && s.openingId) {
      const o = findOpening(this.floor, s.openingId);
      if (!o || this.scene.pickOpening(x, y) !== o.id) {
        return false;
      }
      this.openingDrag = { original: o, candidate: o, error: null };
      this.store.set({ feedback: { validity: 'valid', conflicts: [], label: 'Slide along the walls' } });
      haptic.tick();
      return true;
    }
    if (this.scene && !this.readOnly && s.mode === 'edit' && s.zoneId) {
      const z = findZone(this.floor, s.zoneId);
      const p = this.scene.floorPoint(x, y);
      if (!z || !p || this.scene.pickZone(x, y) !== z.id) {
        return false;
      }
      this.zoneDrag = {
        original: z,
        candidate: z,
        offset: { x: z.center.x - p.x, z: z.center.z - p.z },
        error: null,
      };
      this.store.set({ feedback: { validity: 'valid', conflicts: [], label: 'Fits here' } });
      haptic.tick();
      return true;
    }
    if (!this.scene || this.readOnly || s.mode !== 'edit' || !s.selectedId) {
      return false;
    }
    if (this.scene.pick(x, y) !== s.selectedId) {
      return false;
    }
    const object = this.floor.objects.find(o => o.id === s.selectedId);
    const p = this.scene.floorPoint(x, y);
    if (!object || !p) {
      return false;
    }
    this.drag = {
      kind: 'move',
      object,
      offset: { x: object.position.x - p.x, z: object.position.z - p.z },
      candidate: object,
      check: checkPlacement(this.floor, object),
    };
    this.scene.setHidden(object.id);
    this.scene.setGhost(object, this.drag.check.validity);
    this.store.set({ feedback: { ...this.drag.check, label: this.label(this.drag.check) } });
    haptic.tick();
    return true;
  }

  moveTo(x: number, y: number) {
    if (this.openingDrag) {
      this.updateOpeningDrag(this.scene?.floorPoint(x, y) ?? null);
      return;
    }
    if (this.zoneDrag) {
      this.updateZoneDrag(this.scene?.floorPoint(x, y) ?? null);
      return;
    }
    this.updateDrag(this.scene?.floorPoint(x, y) ?? null, false);
  }

  private updateOpeningDrag(p: Vec2 | null) {
    const d = this.openingDrag;
    if (!d || !this.scene || !p) {
      return;
    }
    const wall = nearestWall(this.floor.room, p);
    const candidate = { ...d.candidate, side: wall.side, offset: snapOffset(wall.offset) };
    if (candidate.side === d.candidate.side && candidate.offset === d.candidate.offset) {
      return;
    }
    const error = checkOpening(this.floor, candidate);
    const verdictChanged = error !== d.error;
    d.candidate = candidate;
    d.error = error;
    this.scene.setOpeningPreview(candidate, error ? 'invalid' : 'valid');
    if (verdictChanged) {
      this.store.set({
        feedback: error
          ? { validity: 'invalid', conflicts: [], reason: error, label: error }
          : { validity: 'valid', conflicts: [], label: 'Fits here' },
      });
      if (error) {
        haptic.tick();
      }
    }
  }

  private updateZoneDrag(p: Vec2 | null) {
    const d = this.zoneDrag;
    if (!d || !this.scene || !p) {
      return;
    }
    const center = snapPosition({ x: p.x + d.offset.x, z: p.z + d.offset.z });
    if (center.x === d.candidate.center.x && center.z === d.candidate.center.z) {
      return;
    }
    const candidate = { ...d.candidate, center };
    const error = checkZone(this.floor, candidate);
    const verdictChanged = error !== d.error;
    d.candidate = candidate;
    d.error = error;
    this.scene.setZonePreview(candidate, error ? 'invalid' : 'valid');
    if (verdictChanged) {
      this.store.set({
        feedback: error
          ? { validity: 'invalid', conflicts: [], reason: error, label: error }
          : { validity: 'valid', conflicts: [], label: 'Fits here' },
      });
      if (error) {
        haptic.tick();
      }
    }
  }

  private endZoneDrag(d: ZoneDrag, cancelled: boolean) {
    this.scene?.setZonePreview(null);
    this.store.set({ feedback: null });
    const moved =
      d.candidate.center.x !== d.original.center.x || d.candidate.center.z !== d.original.center.z;
    if (cancelled || !moved) {
      return;
    }
    if (d.error) {
      haptic.refuse();
      this.notify(`${d.error} — not moved`, 'error');
      return;
    }
    const s = this.store.getState();
    const result = updateZone(s.doc, s.floorId, d.original.id, { center: d.candidate.center });
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc);
    haptic.place();
  }

  private endOpeningDrag(d: OpeningDrag, cancelled: boolean) {
    this.scene?.setOpeningPreview(null);
    this.store.set({ feedback: null });
    const moved = d.candidate.side !== d.original.side || d.candidate.offset !== d.original.offset;
    if (cancelled || !moved) {
      return;
    }
    if (d.error) {
      haptic.refuse();
      this.notify(`${d.error} — not moved`, 'error');
      return;
    }
    const s = this.store.getState();
    const result = updateOpening(s.doc, s.floorId, d.original.id, {
      side: d.candidate.side,
      offset: d.candidate.offset,
    });
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    // The whole slide is one undoable step.
    this.store.commit(result.doc);
    haptic.place();
  }

  /** Starts dragging a new item out of the asset tray. */
  beginNew(assetId: string) {
    if (!this.scene || !this.editing) {
      return;
    }
    this.remeasure();
    const s = this.store.getState();
    const object = makeObject(s.doc, assetId, this.scene.cameraTarget);
    this.drag = {
      kind: 'new',
      object,
      offset: { x: 0, z: 0 },
      candidate: object,
      check: { validity: 'invalid', conflicts: [], reason: 'cancel' },
    };
    this.store.set({ selectedId: null, openingId: null, zoneId: null });
    haptic.tick();
  }

  /** Tray drags report window coordinates. */
  moveNewTo(absX: number, absY: number) {
    const v = this.viewport;
    const overPanel = absY >= this.panelTop;
    this.updateDrag(this.scene?.floorPoint(absX - v.x, absY - v.y) ?? null, overPanel);
  }

  endDrag(cancelled = false) {
    if (this.openingDrag) {
      const od = this.openingDrag;
      this.openingDrag = null;
      this.endOpeningDrag(od, cancelled);
      return;
    }
    if (this.zoneDrag) {
      const zd = this.zoneDrag;
      this.zoneDrag = null;
      this.endZoneDrag(zd, cancelled);
      return;
    }
    const d = this.drag;
    this.drag = null;
    if (!d || !this.scene) {
      return;
    }
    this.scene.setGhost(null);
    this.scene.setHidden(null);
    this.store.set({ feedback: null });
    const s = this.store.getState();
    if (cancelled || d.check.reason === 'cancel') {
      return;
    }
    if (d.check.validity === 'invalid') {
      haptic.refuse();
      this.notify(`${d.check.reason ?? 'Does not fit'} — not placed`, 'error');
      return;
    }
    if (d.kind === 'new') {
      this.store.commit(addObject(s.doc, d.candidate, s.floorId), { selectedId: d.candidate.id });
    } else if (
      d.candidate.position.x !== d.object.position.x ||
      d.candidate.position.z !== d.object.position.z
    ) {
      // The whole drag is one undoable step.
      this.store.commit(
        transformObject(s.doc, d.object.id, d.candidate.position, d.candidate.rotation, s.floorId),
      );
    }
    haptic.place();
  }

  get dragging() {
    return this.drag !== null || this.openingDrag !== null || this.zoneDrag !== null;
  }

  // ----- functional zones --------------------------------------------------------

  /** Adds a zone near the middle of the view. */
  addZone(kind: ZoneKind) {
    const s = this.store.getState();
    const result = addZone(s.doc, s.floorId, kind, this.scene?.cameraTarget ?? { x: 0, z: 0 });
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc, { zoneId: result.id! });
    haptic.place();
  }

  selectZone(id: string | null) {
    this.store.set({ zoneId: id, selectedId: null, openingId: null });
  }

  /** Moves or resizes the selected zone; refused with the reason. */
  editZone(patch: ZonePatch) {
    const s = this.store.getState();
    const z = findZone(this.floor, s.zoneId);
    if (!z) {
      return;
    }
    const result = updateZone(s.doc, s.floorId, z.id, patch);
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc);
    haptic.tick();
  }

  removeSelectedZone() {
    const s = this.store.getState();
    const z = findZone(this.floor, s.zoneId);
    if (!z) {
      return;
    }
    const result = removeZone(s.doc, s.floorId, z.id);
    if (result.ok) {
      this.store.commit(result.doc, { zoneId: null });
      this.notify(`${zoneSpec(z.kind).label} removed — Undo to restore`);
    }
  }

  // ----- doors, windows and passages -------------------------------------------

  /** Adds one to the wall the camera faces, so it appears in view. */
  addOpening(kind: OpeningKind) {
    const s = this.store.getState();
    const result = addOpening(s.doc, s.floorId, kind, this.scene?.facingWall() ?? 'north');
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc, { openingId: result.id! });
    haptic.place();
  }

  selectOpening(id: string | null) {
    this.store.set({ openingId: id, selectedId: null, zoneId: null });
  }

  private get selectedOpening() {
    return findOpening(this.floor, this.store.getState().openingId);
  }

  /** Moves, resizes, flips or marks the selected opening; refused with the reason. */
  editOpening(patch: OpeningPatch) {
    const o = this.selectedOpening;
    if (!o) {
      return;
    }
    const s = this.store.getState();
    const result = updateOpening(s.doc, s.floorId, o.id, patch);
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc);
    haptic.tick();
  }

  removeSelectedOpening() {
    const o = this.selectedOpening;
    if (!o) {
      return;
    }
    const s = this.store.getState();
    const result = removeOpening(s.doc, s.floorId, o.id);
    if (result.ok) {
      this.store.commit(result.doc, { openingId: null });
      this.notify(`${describeOpening(o)} removed — Undo to restore`);
    }
  }

  // ----- panel actions ---------------------------------------------------------

  /** Tap on a tray item: place at the nearest free spot to the view centre. */
  placeAtCenter(assetId: string) {
    if (!this.scene) {
      return;
    }
    const s = this.store.getState();
    const object = makeObject(s.doc, assetId, this.scene.cameraTarget);
    const spot = findFreeSpot(this.floor, object, this.scene.cameraTarget);
    if (!spot) {
      haptic.refuse();
      this.notify('No free space left for this item', 'error');
      return;
    }
    this.store.commit(addObject(s.doc, { ...object, position: spot }, s.floorId), {
      selectedId: object.id,
    });
    haptic.place();
  }

  private selected() {
    const s = this.store.getState();
    return s.selectedId ? this.floor.objects.find(o => o.id === s.selectedId) : undefined;
  }

  rotateSelected(direction: 1 | -1) {
    const o = this.selected();
    if (!o) {
      return;
    }
    const s = this.store.getState();
    const step = degToRad(getAsset(o.assetId).rotationStep);
    const next = rotateObject(s.doc, o.id, o.rotation + direction * step, s.floorId);
    const moved = getFloor(next, s.floorId).objects.find(x => x.id === o.id)!;
    if (checkPlacement(getFloor(next, s.floorId), moved).validity === 'invalid') {
      haptic.refuse();
      this.notify('No room to rotate here', 'error');
      return;
    }
    this.store.commit(next);
    haptic.tick();
  }

  async changeChairs(delta: number) {
    const o = this.selected();
    if (!o?.table) {
      return;
    }
    if (delta < 0 && this.upcomingFor) {
      const up = await this.upcomingFor([o.id]).catch(() => null);
      if (up && up.maxParty > o.table.chairCount + delta) {
        haptic.refuse();
        this.notify(`An upcoming booking for ${up.maxParty} uses this table — move it first`, 'error');
        return;
      }
    }
    const asset = getAsset(o.assetId);
    const target = o.table.chairCount + delta;
    if (target > maxChairs(asset) || target < (asset.chairs?.min ?? 0)) {
      haptic.refuse();
      this.notify(
        delta > 0 ? `This table seats at most ${maxChairs(asset)}` : 'At least one chair stays',
        'warning',
      );
      return;
    }
    const s = this.store.getState();
    const next = setChairCount(s.doc, o.id, target, s.floorId);
    const changed = getFloor(next, s.floorId).objects.find(x => x.id === o.id)!;
    if (checkPlacement(getFloor(next, s.floorId), changed).validity === 'invalid') {
      haptic.refuse();
      this.notify('No room for another chair here', 'error');
      return;
    }
    this.store.commit(next);
    haptic.tick();
  }

  /** Lengthens or shortens the selected partition by `steps` of its asset's step. */
  changeLength(steps: number) {
    const o = this.selected();
    const length = o && objectLength(o);
    const stretch = o && getAsset(o.assetId).stretch;
    if (!o || length === undefined || !stretch) {
      return;
    }
    const s = this.store.getState();
    const result = setObjectLength(s.doc, o.id, length + steps * stretch.step, s.floorId);
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc);
    haptic.tick();
  }

  duplicateSelected() {
    const o = this.selected();
    if (!o) {
      return;
    }
    const s = this.store.getState();
    const result = duplicateObject(s.doc, o.id, s.floorId);
    if (!result) {
      haptic.refuse();
      this.notify('No free space nearby to duplicate', 'error');
      return;
    }
    this.store.commit(result.doc, { selectedId: result.id });
    haptic.place();
  }

  async deleteSelected() {
    const o = this.selected();
    if (!o) {
      return;
    }
    if (o.table && this.upcomingFor) {
      const up = await this.upcomingFor([o.id]).catch(() => null);
      if (up === null) {
        this.notify('Could not check bookings — try again', 'error');
        return;
      }
      if (up.count > 0) {
        haptic.refuse();
        this.notify(
          `Table ${o.table.number} has ${up.count} upcoming ${up.count === 1 ? 'booking' : 'bookings'} — move ${up.count === 1 ? 'it' : 'them'} in Reservations first`,
          'error',
        );
        return;
      }
    }
    const s = this.store.getState();
    this.store.commit(deleteObject(s.doc, o.id, s.floorId), { selectedId: null });
    this.notify(`${getAsset(o.assetId).name} removed — Undo to restore`);
  }

  setFloorMaterial(material: MaterialId) {
    const s = this.store.getState();
    if (getFloor(s.doc, s.floorId).room.floorMaterial !== material) {
      this.store.commit(setFloorMaterial(s.doc, material, s.floorId));
      haptic.tick();
    }
  }

  /** Edits the selected table's booking settings; invalid values are refused with the reason. */
  updateSelectedTable(patch: Partial<Omit<TableConfig, 'chairCount'>>) {
    const o = this.selected();
    if (!o?.table) {
      return false;
    }
    const s = this.store.getState();
    const result = updateTable(s.doc, o.id, patch);
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return false;
    }
    this.store.commit(result.doc);
    haptic.tick();
    return true;
  }

  combineSelectedWith(otherId: string) {
    const o = this.selected();
    if (!o?.table) {
      return;
    }
    const s = this.store.getState();
    const result = addCombination(s.doc, [o.id, otherId]);
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc);
    this.notify('Tables combined for larger parties');
    haptic.place();
  }

  removeCombination(id: string) {
    const s = this.store.getState();
    this.store.commit(removeCombination(s.doc, id));
  }

  resizeRoom(width: number, length: number) {
    const s = this.store.getState();
    const result = resizeRoom(s.doc, s.floorId, width, length);
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc);
    this.scene?.frameRoom();
    haptic.tick();
  }

  setCeilingHeight(height: number) {
    const s = this.store.getState();
    const result = setWallHeight(s.doc, s.floorId, height);
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc);
    haptic.tick();
  }

  switchFloor(floorId: string) {
    const s = this.store.getState();
    if (floorId === s.floorId) {
      return;
    }
    this.store.set({ floorId, selectedId: null, openingId: null, zoneId: null, previewTableId: null });
    // A short fade-and-frame when changing rooms.
    setTimeout(() => this.scene?.frameRoom(), 0);
    haptic.tick();
  }

  addRoom(input: { name: string; kind: FloorKind; width: number; length: number }) {
    const s = this.store.getState();
    const result = addFloor(s.doc, input);
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc, { floorId: result.id!, selectedId: null, openingId: null, zoneId: null });
    setTimeout(() => this.scene?.frameRoom(), 0);
    haptic.place();
  }

  renameRoom(name: string) {
    const s = this.store.getState();
    const result = renameFloor(s.doc, s.floorId, name);
    if (result.ok) {
      this.store.commit(result.doc);
    } else {
      this.notify(result.error, 'error');
    }
  }

  removeRoom() {
    const s = this.store.getState();
    const result = removeFloor(s.doc, s.floorId);
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    this.store.commit(result.doc, { floorId: result.doc.floors[0].id, selectedId: null, openingId: null, zoneId: null });
    setTimeout(() => this.scene?.frameRoom(), 0);
  }

  setWallMaterial(material: MaterialId) {
    const s = this.store.getState();
    if (getFloor(s.doc, s.floorId).room.wallMaterial !== material) {
      this.store.commit(setWallMaterial(s.doc, material, s.floorId));
      haptic.tick();
    }
  }

  /** Finish of the selected item, from the finishes its asset offers. */
  setSelectedFinish(material: MaterialId) {
    const o = this.selected();
    if (!o || !getAsset(o.assetId).materials.includes(material) || o.material === material) {
      return;
    }
    const s = this.store.getState();
    this.store.commit(setObjectMaterial(s.doc, o.id, material, s.floorId));
    haptic.tick();
  }

  /** One undo step: materials and lighting across every room; tables untouched. */
  applyTheme(id: ThemeId) {
    const s = this.store.getState();
    this.store.commit(applyTheme(s.doc, id));
    haptic.place();
    this.notify(`${findTheme(id)?.name ?? 'Theme'} applied · Undo to go back`, 'info');
  }

  setEnvironmentPreset(id: EnvironmentPresetId | null) {
    const s = this.store.getState();
    if ((s.doc.environment.preset ?? null) === id) {
      return;
    }
    this.store.commit(setEnvironmentPreset(s.doc, id));
    haptic.tick();
    if (id) {
      this.notify(findPreset(id)!.name, 'info');
    }
  }

  toggleTimeOfDay() {
    const s = this.store.getState();
    this.store.commit(
      setTimeOfDay(s.doc, s.doc.environment.timeOfDay === 'day' ? 'night' : 'day'),
    );
  }
}

export const InteractionContext = createContext<BuilderInteraction | null>(null);

export const useInteraction = () => {
  const ctx = useContext(InteractionContext);
  if (!ctx) {
    throw new Error('useInteraction outside the builder');
  }
  return ctx;
};
