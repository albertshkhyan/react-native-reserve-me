import { useRef, useSyncExternalStore } from 'react';
import {
  AssetCategory,
  History,
  getFloor,
  LayoutDocument,
  PlacementCheck,
} from '@features/layout-engine';

/**
 * Editor state for one builder session. Lives outside React; components
 * subscribe to slices with `useBuilder(selector)`, so a change re-renders
 * only what reads it. The three.js scene subscribes separately and is never
 * part of this state.
 */

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'error';
export type EditorMode = 'edit' | 'preview';

export interface BuilderState {
  doc: LayoutDocument;
  floorId: string;
  selectedId: string | null;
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
  panel: 'assets' | 'room';
  /** Tray tab, kept here so it survives the inspector replacing the tray. */
  trayCategory: AssetCategory;
}

type Listener = () => void;

export interface BuilderStore {
  getState(): BuilderState;
  subscribe(l: Listener): () => void;
  /** Commits a document change as one undoable step. */
  commit(next: LayoutDocument, patch?: Partial<BuilderState>): void;
  set(patch: Partial<BuilderState>): void;
  undo(): void;
  redo(): void;
  /** Persists now; resolves when the save finished. */
  saveNow(): Promise<void>;
  dispose(): void;
}

export const createBuilderStore = (
  initial: LayoutDocument,
  persist: (doc: LayoutDocument) => Promise<void>,
  autosaveMs = 1200,
): BuilderStore => {
  let state: BuilderState = {
    doc: initial,
    floorId: getFloor(initial).id,
    selectedId: null,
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
  let savedDoc = initial;
  let saving: Promise<void> | null = null;

  const emit = () => listeners.forEach(l => l());

  const setState = (patch: Partial<BuilderState>) => {
    state = { ...state, ...patch };
    emit();
  };

  const keepSelectionValid = (doc: LayoutDocument, selectedId: string | null) =>
    selectedId && getFloor(doc, state.floorId).objects.some(o => o.id === selectedId)
      ? selectedId
      : null;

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
      selectedId: keepSelectionValid(doc, patch.selectedId ?? state.selectedId),
      canUndo: history.canUndo,
      canRedo: history.canRedo,
      save: doc === savedDoc ? 'saved' : 'unsaved',
    });
    scheduleSave();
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
    dispose() {
      // Flush pending edits so leaving the screen never drops work.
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
