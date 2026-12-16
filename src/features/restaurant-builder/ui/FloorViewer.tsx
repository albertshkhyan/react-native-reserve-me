import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LayoutDocument, getFloor } from '@features/layout-engine';
import { SceneController, TableMarker } from '../render/SceneController';
import { createBuilderStore } from '../state/builderStore';
import { BuilderInteraction, InteractionContext } from './interaction';
import Viewport from './Viewport';

/**
 * Read-only 3D floor plan built on the builder's renderer: guests choose a
 * table, staff watch the live floor. Nothing here can edit or save the
 * layout. Table colours come from `markers`; the caller owns the meaning.
 */
export const FloorViewer = ({
  layout,
  floorId,
  markers,
  selectedId,
  onSelect,
  camera = 'overview',
  testID = 'floor-viewer',
  accessibilityLabel,
}: {
  layout: LayoutDocument;
  floorId?: string;
  markers: Map<string, TableMarker>;
  selectedId: string | null;
  onSelect: (tableId: string | null) => void;
  /** 'guest' looks in from eye level; 'overview' is the owner's top view. */
  camera?: 'guest' | 'overview';
  testID?: string;
  accessibilityLabel?: string;
}) => {
  const store = useMemo(
    () => createBuilderStore(layout, async () => {}, { autosaveMs: 1e9 }),
    // A new layout document means a new viewer session.
    [layout],
  );
  const interaction = useMemo(() => {
    const i = new BuilderInteraction(store, () => {});
    i.readOnly = true;
    return i;
  }, [store]);
  const sceneRef = useRef<SceneController | null>(null);
  const [ready, setReady] = useState(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    store.set({ mode: camera === 'guest' ? 'preview' : 'edit', floorId: getFloor(layout, floorId).id });
  }, [store, camera, layout, floorId]);

  // Taps → caller.
  useEffect(() => {
    let last = camera === 'guest' ? store.getState().previewTableId : store.getState().selectedId;
    return store.subscribe(() => {
      const s = store.getState();
      const next = camera === 'guest' ? s.previewTableId : s.selectedId;
      if (next !== last) {
        last = next;
        onSelectRef.current(next);
      }
    });
  }, [store, camera]);

  // Caller → scene.
  useEffect(() => {
    if (camera === 'guest') {
      if (store.getState().previewTableId !== selectedId) {
        store.set({ previewTableId: selectedId });
      }
    } else if (store.getState().selectedId !== selectedId) {
      store.set({ selectedId });
    }
    if (selectedId && sceneRef.current) {
      sceneRef.current.focusOn(selectedId, camera === 'guest' ? 8 : 12);
    }
  }, [selectedId, store, camera, ready]);

  useEffect(() => {
    sceneRef.current?.setMarkers(markers);
  }, [markers, ready]);

  useEffect(() => () => store.dispose(), [store]);

  return (
    <InteractionContext.Provider value={interaction}>
      <View style={styles.fill} testID={testID} accessibilityLabel={accessibilityLabel}>
        <Viewport
          onReady={scene => {
            sceneRef.current = scene;
            scene.setMarkers(markers);
            setReady(true);
          }}
        />
      </View>
    </InteractionContext.Provider>
  );
};

const styles = StyleSheet.create({ fill: { flex: 1, overflow: 'hidden' } });
