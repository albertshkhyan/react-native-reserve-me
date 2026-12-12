import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { addObject, addOpening, addZone, createLayout, LayoutDocument, layoutStats, makeObject } from '@features/layout-engine';
import { createBuilderStore } from '../state/builderStore';

describe('builder store', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  const withTable = (doc: LayoutDocument) =>
    addObject(doc, makeObject(doc, 'table.round.small', { x: 0, z: 0 }));

  it('commits one undoable step per change and undoes/redoes it', () => {
    const store = createBuilderStore(createLayout('r1'), async () => {});
    store.commit(withTable(store.getState().doc));
    expect(layoutStats(store.getState().doc).tables).toBe(1);
    expect(store.getState().canUndo).toBe(true);
    store.undo();
    expect(layoutStats(store.getState().doc).tables).toBe(0);
    expect(store.getState().canRedo).toBe(true);
    store.redo();
    expect(layoutStats(store.getState().doc).tables).toBe(1);
  });

  it('clears the selection when undo removes the selected object', () => {
    const store = createBuilderStore(createLayout('r1'), async () => {});
    const doc = store.getState().doc;
    const t = makeObject(doc, 'table.square', { x: 0, z: 0 });
    store.commit(addObject(doc, t), { selectedId: t.id });
    expect(store.getState().selectedId).toBe(t.id);
    store.undo();
    expect(store.getState().selectedId).toBeNull();
  });

  it('keeps a multi-selection consistent through selection changes and undo', () => {
    const store = createBuilderStore(createLayout('r1'), async () => {});
    const doc = store.getState().doc;
    const a = makeObject(doc, 'decor.plant', { x: -2, z: 0 });
    const b = makeObject(doc, 'decor.plant', { x: 2, z: 0 });
    store.commit(addObject(addObject(doc, a), b), { selectedId: a.id, extraIds: [b.id], multiSelect: true });
    expect(store.getState()).toMatchObject({ selectedId: a.id, extraIds: [b.id], multiSelect: true });
    // A new primary item starts a new selection.
    store.set({ selectedId: b.id });
    expect(store.getState()).toMatchObject({ selectedId: b.id, extraIds: [], multiSelect: true });
    // Nothing selected: no extras and no "select more".
    store.set({ selectedId: a.id, extraIds: [b.id] });
    store.set({ zoneId: null, selectedId: null });
    expect(store.getState()).toMatchObject({ selectedId: null, extraIds: [], multiSelect: false });
    // Undo drops ids of items that no longer exist.
    const c = makeObject(store.getState().doc, 'decor.plant', { x: 0, z: 3 });
    store.commit(addObject(store.getState().doc, c), { selectedId: a.id, extraIds: [b.id, c.id] });
    store.undo();
    expect(store.getState()).toMatchObject({ selectedId: a.id, extraIds: [b.id] });
  });

  it('autosaves once after edits settle, and reports state', async () => {
    const saved: LayoutDocument[] = [];
    const store = createBuilderStore(createLayout('r1'), async d => {
      saved.push(d);
    }, 1000);
    store.commit(withTable(store.getState().doc));
    store.commit(withTable(store.getState().doc));
    expect(store.getState().save).toBe('unsaved');
    jest.advanceTimersByTime(1000);
    await Promise.resolve();
    await Promise.resolve();
    expect(saved).toHaveLength(1);
    expect(layoutStats(saved[0]).tables).toBe(2);
    expect(store.getState().save).toBe('saved');
  });

  it('reports a failed save without losing the edit', async () => {
    const store = createBuilderStore(createLayout('r1'), async () => {
      throw new Error('disk full');
    });
    store.commit(withTable(store.getState().doc));
    await store.saveNow();
    expect(store.getState().save).toBe('error');
    expect(store.getState().saveError).toBe('disk full');
    expect(layoutStats(store.getState().doc).tables).toBe(1);
  });

  it('keeps a device draft while a save fails and clears it once a save succeeds', async () => {
    const drafts: (LayoutDocument | null)[] = [];
    let fail = true;
    const store = createBuilderStore(
      createLayout('r1'),
      async () => {
        if (fail) {
          throw new Error('offline');
        }
      },
      {
        autosaveMs: 1000,
        backup: {
          write: async d => {
            drafts.push(d);
          },
          clear: async () => {
            drafts.push(null);
          },
        },
      },
    );
    store.commit(withTable(store.getState().doc));
    jest.advanceTimersByTime(300);
    expect(drafts).toHaveLength(1);
    expect(layoutStats(drafts[0]!).tables).toBe(1);
    await store.saveNow();
    expect(store.getState().save).toBe('error');
    expect(store.isClean()).toBe(false);
    expect(drafts[drafts.length - 1]).not.toBeNull();
    fail = false;
    await store.saveNow();
    await Promise.resolve();
    expect(store.getState().save).toBe('saved');
    expect(store.isClean()).toBe(true);
    expect(drafts[drafts.length - 1]).toBeNull();
  });

  it('opens a restored draft as unsaved and saves it', async () => {
    const saved = createLayout('r1');
    const draft = withTable(saved);
    const persisted: LayoutDocument[] = [];
    const store = createBuilderStore(draft, async d => {
      persisted.push(d);
    }, { saved });
    expect(store.getState().save).toBe('unsaved');
    expect(store.isClean()).toBe(false);
    await store.saveNow();
    expect(persisted).toEqual([draft]);
    expect(store.isClean()).toBe(true);
  });

  it('clears the device draft when undo returns to the saved document', async () => {
    const drafts: (LayoutDocument | null)[] = [];
    const persisted: LayoutDocument[] = [];
    const backup = {
      write: async (d: LayoutDocument) => {
        drafts.push(d);
      },
      clear: async () => {
        drafts.push(null);
      },
    };
    const store = createBuilderStore(createLayout('r1'), async d => {
      persisted.push(d);
    }, { autosaveMs: 1000, backup });
    store.commit(withTable(store.getState().doc));
    jest.advanceTimersByTime(300);
    expect(drafts).toHaveLength(1);
    store.undo();
    expect(store.getState().save).toBe('saved');
    jest.advanceTimersByTime(300);
    expect(drafts[drafts.length - 1]).toBeNull();
    // Nothing to save: the undo came back to the saved document.
    jest.advanceTimersByTime(1000);
    await Promise.resolve();
    expect(persisted).toHaveLength(0);
    // Leaving straight after the undo, before the draft timer, also clears it.
    store.commit(withTable(store.getState().doc));
    jest.advanceTimersByTime(300);
    store.undo();
    store.dispose();
    expect(drafts[drafts.length - 1]).toBeNull();
  });

  it('keeps one selection: an object or an opening, and drops an opening that undo removed', () => {
    const store = createBuilderStore(createLayout('r1'), async () => {});
    const table = makeObject(store.getState().doc, 'table.square', { x: 0, z: 0 });
    store.commit(addObject(store.getState().doc, table), { selectedId: table.id });
    const added = addOpening(store.getState().doc, undefined, 'door');
    if (!added.ok) {
      throw new Error(added.error);
    }
    store.commit(added.doc, { openingId: added.id!, selectedId: null });
    expect(store.getState()).toMatchObject({ openingId: added.id, selectedId: null });
    store.set({ selectedId: table.id });
    expect(store.getState()).toMatchObject({ openingId: null, selectedId: table.id });
    store.set({ openingId: added.id! });
    expect(store.getState().selectedId).toBeNull();
    store.undo();
    expect(store.getState().openingId).toBeNull();
    const zone = addZone(store.getState().doc, undefined, 'bar', { x: 4, z: 6 });
    if (!zone.ok) {
      throw new Error(zone.error);
    }
    store.commit(zone.doc, { zoneId: zone.id! });
    expect(store.getState()).toMatchObject({ zoneId: zone.id, selectedId: null, openingId: null });
    store.set({ selectedId: table.id });
    expect(store.getState().zoneId).toBeNull();
  });

  it('writes the draft on dispose when edits are unsaved', () => {
    const writes: LayoutDocument[] = [];
    const store = createBuilderStore(createLayout('r1'), () => new Promise(() => {}), {
      backup: {
        write: async d => {
          writes.push(d);
        },
        clear: async () => {},
      },
    });
    store.commit(withTable(store.getState().doc));
    store.dispose();
    expect(writes).toHaveLength(1);
  });
});
