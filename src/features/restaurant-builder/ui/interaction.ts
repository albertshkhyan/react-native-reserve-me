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
  alignToNeighbours,
  arrangeObjects,
  Arrangement,
  duplicateObjects,
  expandToGroups,
  Guide,
  groupMembers,
  groupObjects,
  isWholeGroup,
  measurePoint,
  mirrorObjects,
  moveObjects,
  nameOf,
  OpResult,
  rotateObjects,
  ungroupObjects,
  updateObject,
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

/** Several selected items dragged together. */
interface GroupDrag {
  originals: PlacedObject[];
  /** Floor point where the finger went down. */
  start: Vec2;
  delta: Vec2;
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
  private groupDrag: GroupDrag | null = null;
  private guideKey = '';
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
    if (s.measure) {
      // Measuring: each tap is a point; a third tap starts a new measurement.
      const p = this.scene?.floorPoint(x, y) ?? null;
      if (p) {
        const point = measurePoint(this.floor, p);
        const m = s.measure;
        this.store.set({ measure: m.a && !m.b ? { a: m.a, b: point } : { a: point, b: null } });
        haptic.tick();
      }
      return;
    }
    if (id) {
      this.tapObject(id);
      return;
    }
    if (s.multiSelect) {
      // A missed tap while picking several items keeps the selection.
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

  /** The selected items: the primary one first. */
  selectionIds(): string[] {
    const s = this.store.getState();
    return s.selectedId ? [s.selectedId, ...s.extraIds] : [];
  }

  private setSelection(ids: string[], patch: Partial<ReturnType<BuilderStore['getState']>> = {}) {
    this.store.set({ selectedId: ids[0] ?? null, extraIds: ids.slice(1), ...patch });
  }

  /**
   * A tap on an item. Grouped items are selected together; a tap on a
   * member of the selected group then picks that one item. With "Select
   * more" on, taps add items (whole groups) or take them out.
   */
  private tapObject(id: string) {
    const s = this.store.getState();
    const floor = this.floor;
    const current = this.selectionIds();
    if (s.multiSelect && current.length) {
      const touched = expandToGroups(floor, [id]);
      const allIn = touched.every(t => current.includes(t));
      const next = allIn ? current.filter(c => !touched.includes(c)) : [...current, ...touched.filter(t => !current.includes(t))];
      this.setSelection(next, { multiSelect: next.length > 0 });
      haptic.tick();
      return;
    }
    const members = groupMembers(floor, id);
    if (members.length > 1) {
      const groupSelected = current.length === members.length && members.every(m => current.includes(m));
      this.setSelection(groupSelected ? [id] : [id, ...members.filter(m => m !== id)]);
      haptic.tick();
      return;
    }
    if (id !== s.selectedId || s.extraIds.length) {
      this.setSelection([id]);
      haptic.tick();
    }
  }

  // ----- dragging ------------------------------------------------------------

  private label(check: PlacementCheck) {
    if (check.validity === 'valid') {
      return 'Fits here';
    }
    return check.reason ?? (check.validity === 'invalid' ? 'Does not fit' : 'Tight');
  }

  private showGuides(guides: Guide[]) {
    const key = JSON.stringify(guides);
    if (key !== this.guideKey) {
      this.guideKey = key;
      this.scene?.setGuides(guides);
    }
  }

  private updateDrag(floorPoint: Vec2 | null, overPanel: boolean) {
    const d = this.drag;
    if (!d || !this.scene) {
      return;
    }
    if (!floorPoint || overPanel) {
      this.showGuides([]);
      this.scene.setGhost(null);
      if (this.store.getState().feedback?.label !== 'Release to cancel') {
        this.store.set({
          feedback: { validity: 'invalid', conflicts: [], label: 'Release to cancel' },
        });
      }
      d.check = { validity: 'invalid', conflicts: [], reason: 'cancel' };
      return;
    }
    const snapped = snapPosition({ x: floorPoint.x + d.offset.x, z: floorPoint.z + d.offset.z });
    // Line up with nearby items' edges or centres (a few cm at most).
    const aligned = alignToNeighbours(this.floor, { ...d.candidate, position: snapped });
    const position = aligned.position;
    this.showGuides(aligned.guides);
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
    if (!this.scene || this.readOnly || s.mode !== 'edit' || !s.selectedId || s.measure) {
      return false;
    }
    const ids = this.selectionIds();
    if (ids.length > 1) {
      const touched = this.scene.pick(x, y);
      const p = this.scene.floorPoint(x, y);
      if (!touched || !ids.includes(touched) || !p) {
        return false;
      }
      this.groupDrag = {
        originals: this.floor.objects.filter(o => ids.includes(o.id)),
        start: p,
        delta: { x: 0, z: 0 },
        error: null,
      };
      this.scene.setHidden(ids);
      this.scene.setGhosts(this.groupDrag.originals, 'valid');
      this.store.set({ feedback: { validity: 'valid', conflicts: [], label: `Moving ${ids.length} items` } });
      haptic.tick();
      return true;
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
    if (this.groupDrag) {
      this.updateGroupDrag(this.scene?.floorPoint(x, y) ?? null);
      return;
    }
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

  private updateGroupDrag(p: Vec2 | null) {
    const d = this.groupDrag;
    if (!d || !this.scene || !p) {
      return;
    }
    const delta = snapPosition({ x: p.x - d.start.x, z: p.z - d.start.z });
    if (delta.x === d.delta.x && delta.z === d.delta.z) {
      return;
    }
    d.delta = delta;
    const s = this.store.getState();
    const ids = d.originals.map(o => o.id);
    const result = moveObjects(s.doc, s.floorId, ids, delta);
    const error = result.ok ? null : result.error;
    const candidates = d.originals.map(o => ({
      ...o,
      position: { x: o.position.x + delta.x, z: o.position.z + delta.z },
    }));
    this.scene.setGhosts(candidates, error ? 'invalid' : 'valid');
    if (error !== d.error) {
      d.error = error;
      this.store.set({
        feedback: error
          ? { validity: 'invalid', conflicts: [], label: error }
          : { validity: 'valid', conflicts: [], label: `Moving ${ids.length} items` },
      });
      if (error) {
        haptic.tick();
      }
    }
  }

  private endGroupDrag(d: GroupDrag, cancelled: boolean) {
    this.scene?.setGhosts([]);
    this.scene?.setHidden(null);
    this.store.set({ feedback: null });
    if (cancelled || (d.delta.x === 0 && d.delta.z === 0)) {
      return;
    }
    const s = this.store.getState();
    const result = moveObjects(s.doc, s.floorId, d.originals.map(o => o.id), d.delta);
    if (!result.ok) {
      haptic.refuse();
      this.notify(`${result.error} — not moved`, 'error');
      return;
    }
    // The whole group move is one undoable step.
    this.store.commit(result.doc);
    haptic.place();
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
    if (this.groupDrag) {
      const gd = this.groupDrag;
      this.groupDrag = null;
      this.endGroupDrag(gd, cancelled);
      return;
    }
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
    this.showGuides([]);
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
      // The whole drag is one undoable step. The position is kept as placed:
      // it is on the grid, or lined up with a neighbour by the guides.
      const { position } = d.candidate;
      this.store.commit(updateObject(s.doc, d.object.id, o => ({ ...o, position }), s.floorId));
    }
    haptic.place();
  }

  get dragging() {
    return this.drag !== null || this.openingDrag !== null || this.zoneDrag !== null || this.groupDrag !== null;
  }

  // ----- several items ---------------------------------------------------------

  /** "Select more": the next taps on items add them to the selection. */
  toggleMultiSelect() {
    const s = this.store.getState();
    if (s.selectedId) {
      this.store.set({ multiSelect: !s.multiSelect });
      haptic.tick();
    }
  }

  selectAllInRoom() {
    const ids = this.floor.objects.map(o => o.id);
    const primary = this.store.getState().selectedId;
    const ordered = primary && ids.includes(primary) ? [primary, ...ids.filter(i => i !== primary)] : ids;
    if (ordered.length) {
      this.setSelection(ordered, { multiSelect: true });
      haptic.tick();
    }
  }

  /** Runs an operation on the selection; refusals are explained, success is one undo step. */
  private onSelection(op: (ids: string[]) => OpResult & { ids?: string[] }, done?: string) {
    const ids = this.selectionIds();
    if (!ids.length) {
      return;
    }
    const result = op(ids);
    if (!result.ok) {
      haptic.refuse();
      this.notify(result.error, 'error');
      return;
    }
    const s = this.store.getState();
    const nextIds = result.ids ?? ids;
    this.store.commit(result.doc, { selectedId: nextIds[0], extraIds: nextIds.slice(1), multiSelect: s.multiSelect });
    haptic.tick();
    if (done) {
      this.notify(done);
    }
  }

  groupSelection() {
    const s = this.store.getState();
    this.onSelection(ids => groupObjects(s.doc, s.floorId, ids), 'Grouped — tap any of them to select all');
  }

  ungroupSelection() {
    const s = this.store.getState();
    this.onSelection(ids => ungroupObjects(s.doc, s.floorId, ids), 'Ungrouped');
  }

  rotateSelection(direction: 1 | -1) {
    const s = this.store.getState();
    this.onSelection(ids => rotateObjects(s.doc, s.floorId, ids, direction));
  }

  mirrorSelection(axis: 'x' | 'z') {
    const s = this.store.getState();
    this.onSelection(ids => mirrorObjects(s.doc, s.floorId, ids, axis));
  }

  arrangeSelection(how: Arrangement) {
    const s = this.store.getState();
    this.onSelection(ids => arrangeObjects(s.doc, s.floorId, ids, how));
  }

  duplicateSelection() {
    const s = this.store.getState();
    this.onSelection(ids => duplicateObjects(s.doc, s.floorId, ids), 'Copies placed beside them');
  }

  /** Deletes every selected item; refused if a selected table has upcoming bookings. */
  async deleteSelection() {
    const ids = this.selectionIds();
    const objects = this.floor.objects.filter(o => ids.includes(o.id));
    const tables = objects.filter(o => o.table);
    if (tables.length && this.upcomingFor) {
      for (const t of tables) {
        const up = await this.upcomingFor([t.id]).catch(() => null);
        if (up === null) {
          this.notify('Could not check bookings — try again', 'error');
          return;
        }
        if (up.count > 0) {
          haptic.refuse();
          this.notify(`${nameOf(t)} has upcoming bookings — move them in Reservations first, or leave it out of the selection`, 'error');
          return;
        }
      }
    }
    const s = this.store.getState();
    let next = s.doc;
    for (const o of objects) {
      next = deleteObject(next, o.id, s.floorId);
    }
    this.store.commit(next, { selectedId: null });
    this.notify(`${objects.length} items removed — Undo to restore`);
  }

  /** True when the selection is exactly one whole group. */
  get selectionIsGroup() {
    return isWholeGroup(this.floor, this.selectionIds());
  }

  // ----- measuring ---------------------------------------------------------------

  toggleMeasure() {
    const s = this.store.getState();
    this.store.set({
      measure: s.measure ? null : { a: null, b: null },
      selectedId: null,
      openingId: null,
      zoneId: null,
    });
    haptic.tick();
  }

  clearMeasure() {
    if (this.store.getState().measure) {
      this.store.set({ measure: { a: null, b: null } });
    }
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
