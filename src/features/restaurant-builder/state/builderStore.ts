import { useRef, useSyncExternalStore } from 'react';
import {
  AssetCategory,
  findOpening,
  findZone,
  History,
  getFloor,
  LayoutDocument,
  PlacementCheck,
  Vec2,
} from '@features/layout-engine';

/**
 * Editor state for one builder session. Lives outside React; components
 * subscribe to slices with `useBuilder(selector)`, so a change re-renders
 * only what reads it. The three.js scene subscribes separately and is never
 * part of this state.
 */

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'error';
/**
 * edit: Design view. live: today's bookings over the plan, read-only.
 * preview: what guests see.
 */
export type EditorMode = 'edit' | 'live' | 'preview';

export interface BuilderState {
  doc: LayoutDocument;
  floorId: string;
  selectedId: string | null;
  /**
   * Further selected items besides `selectedId` (a multi-selection or the
   * rest of its group). Empty whenever `selectedId` is null.
   */
  extraIds: string[];
  /** "Select more": taps on items add them to or take them out of the selection. */
  multiSelect: boolean;
  /**
   * Measuring tool, on when not null: the tapped floor points. Never saved
   * with the plan.
   */
  measure: { a: Vec2 | null; b: Vec2 | null } | null;
  /** Selected door, window or passage. At most one of selectedId, openingId and zoneId is set. */
  openingId: string | null;
  /** Selected functional zone (kitchen, bar, …). */
  zoneId: string | null;
  mode: EditorMode;
  canUndo: boolean;
  canRedo: boolean;
  save: SaveState;
  saveError?: string;
  /** Live placement feedback during a drag; null when not dragging. */
  feedback: (PlacementCheck & { label: string }) | null;
  /** Table tapped in guest preview. */
  previewTableId: string | null;
  /** Panel shown when nothing is selected. */
  panel: 'assets' | 'room' | 'style';
  /** Tray tab, kept here so it survives the inspector replacing the tray. */
  trayCategory: AssetCategory;
}

type Listener = () => void;

const SELECTION_KEYS = ['selectedId', 'openingId', 'zoneId'] as const;

export interface BuilderStore {
  getState(): BuilderState;
  subscribe(l: Listener): () => void;
  /** Commits a document change as one undoable step. */
  commit(next: LayoutDocument, patch?: Partial<BuilderState>): void;
  set(patch: Partial<BuilderState>): void;
  undo(): void;
  redo(): void;
  /** Persists now; resolves when the save finished (check `save` for the result). */
  saveNow(): Promise<void>;
  /** True when every edit has been saved. */
  isClean(): boolean;
  dispose(): void;
}

/** Crash-safe copy of unsaved edits, kept on the device until a save succeeds. */
export interface DraftBackup {
  write(doc: LayoutDocument): Promise<void>;
  clear(): Promise<void>;
}

export interface BuilderStoreOptions {
  autosaveMs?: number;
  /** The last saved document, when `initial` is a restored draft that differs from it. */
  saved?: LayoutDocument;
  backup?: DraftBackup;
}

export const createBuilderStore = (
  initial: LayoutDocument,
  persist: (doc: LayoutDocument) => Promise<void>,
  options: BuilderStoreOptions | number = {},
): BuilderStore => {
  const opts: BuilderStoreOptions = typeof options === 'number' ? { autosaveMs: options } : options;
  const autosaveMs = opts.autosaveMs ?? 1200;
  const backup = opts.backup;
  let state: BuilderState = {
    doc: initial,
    floorId: getFloor(initial).id,
    selectedId: null,
    extraIds: [],
    multiSelect: false,
    measure: null,
    openingId: null,
    zoneId: null,
    mode: 'edit',
    canUndo: false,
    canRedo: false,
    save: 'saved',
    feedback: null,
    previewTableId: null,
    panel: 'assets',
    trayCategory: 'tables',
  };
  const listeners = new Set<Listener>();
  const history = new History<LayoutDocument>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let savedDoc = opts.saved ?? initial;
  let saving: Promise<void> | null = null;
  let backupTimer: ReturnType<typeof setTimeout> | null = null;
  if (savedDoc !== initial) {
    state = { ...state, save: 'unsaved' };
  }

  // Unsaved edits are mirrored to the device so a failed save, a crash or a
  // forced close never loses them. Cleared once the server copy matches,
  // including when undo walks back to the saved document: a draft left behind
  // then would be offered as "unsaved changes" that no longer exist.
  const scheduleBackup = () => {
    if (!backup) {
      return;
    }
    if (backupTimer) {
      clearTimeout(backupTimer);
    }
    backupTimer = setTimeout(() => {
      backupTimer = null;
      if (state.doc !== savedDoc) {
        backup.write(state.doc).catch(() => {});
      } else {
        backup.clear().catch(() => {});
      }
    }, 250);
  };

  const emit = () => listeners.forEach(l => l());

  const setState = (patch: Partial<BuilderState>) => {
    state = { ...state, ...patch };
    // One selection at a time: the one this patch sets wins.
    const picked = SELECTION_KEYS.find(k => patch[k]);
    if (picked) {
      for (const k of SELECTION_KEYS) {
        if (k !== picked) {
          state[k] = null;
        }
      }
    }
    // A new primary item starts a new selection unless the patch says otherwise.
    if (!state.selectedId || ('selectedId' in patch && !('extraIds' in patch))) {
      state.extraIds = [];
    }
    if (!state.selectedId) {
      state.multiSelect = false;
    }
    emit();
  };

  const keepSelectionValid = (doc: LayoutDocument, selectedId: string | null) =>
    selectedId && getFloor(doc, state.floorId).objects.some(o => o.id === selectedId)
      ? selectedId
      : null;

  const keepExtrasValid = (doc: LayoutDocument, ids: string[]) => {
    if (!ids.length) {
      return ids;
    }
    const floor = getFloor(doc, state.floorId);
    const kept = ids.filter(id => floor.objects.some(o => o.id === id));
    return kept.length === ids.length ? ids : kept;
  };

  const keepOpeningValid = (doc: LayoutDocument, id: string | null) =>
    id && findOpening(getFloor(doc, state.floorId), id) ? id : null;
  const keepZoneValid = (doc: LayoutDocument, id: string | null) =>
    id && findZone(getFloor(doc, state.floorId), id) ? id : null;

  const saveNow = async () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (saving) {
      await saving;
    }
    const doc = state.doc;
    if (doc === savedDoc) {
      if (state.save !== 'saved') {
        setState({ save: 'saved' });
      }
      return;
    }
    setState({ save: 'saving', saveError: undefined });
    saving = persist(doc)
      .then(() => {
        savedDoc = doc;
        setState({ save: state.doc === doc ? 'saved' : 'unsaved' });
        if (state.doc === doc) {
          backup?.clear().catch(() => {});
        }
      })
      .catch((e: Error) => setState({ save: 'error', saveError: e.message }))
      .finally(() => {
        saving = null;
      });
    await saving;
  };

  const scheduleSave = () => {
    if (timer) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      timer = null;
      saveNow();
    }, autosaveMs);
  };

  const afterDocChange = (doc: LayoutDocument, patch: Partial<BuilderState> = {}) => {
    setState({
      ...patch,
      doc,
      selectedId: keepSelectionValid(doc, 'selectedId' in patch ? patch.selectedId ?? null : state.selectedId),
      openingId: keepOpeningValid(doc, 'openingId' in patch ? patch.openingId ?? null : state.openingId),
      zoneId: keepZoneValid(doc, 'zoneId' in patch ? patch.zoneId ?? null : state.zoneId),
      extraIds: keepExtrasValid(doc, 'extraIds' in patch ? patch.extraIds ?? [] : state.extraIds),
      canUndo: history.canUndo,
      canRedo: history.canRedo,
      save: doc === savedDoc ? 'saved' : 'unsaved',
    });
    scheduleSave();
    scheduleBackup();
  };

  return {
    getState: () => state,
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    commit(next, patch) {
      if (next === state.doc) {
        return;
      }
      history.push(state.doc);
      afterDocChange(next, patch);
    },
    set: setState,
    undo() {
      const prev = history.undo(state.doc);
      if (prev) {
        afterDocChange(prev);
      }
    },
    redo() {
      const next = history.redo(state.doc);
      if (next) {
        afterDocChange(next);
      }
    },
    saveNow,
    isClean: () => state.doc === savedDoc && !saving,
    dispose() {
      // Flush pending edits so leaving the screen never drops work. If the
      // save fails, the device draft written above is kept for next time.
      if (backupTimer) {
        clearTimeout(backupTimer);
        backupTimer = null;
      }
      if (state.doc !== savedDoc) {
        backup?.write(state.doc).catch(() => {});
      } else if (!saving) {
        backup?.clear().catch(() => {});
      }
      if (timer || state.doc !== savedDoc) {
        saveNow();
      }
      listeners.clear();
    },
  };
};

export const useBuilder = <T>(store: BuilderStore, selector: (s: BuilderState) => T): T => {
  const selectorRef = useRef(selector);
  selectorRef.current = selector;
  return useSyncExternalStore(store.subscribe, () => selectorRef.current(store.getState()));
};
