import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { addObject, createLayout, LayoutDocument, layoutStats, makeObject } from '@features/layout-engine';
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
});
