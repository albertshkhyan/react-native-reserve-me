import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GLView, ExpoWebGLRenderingContext } from 'expo-gl';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { getFloor } from '@features/layout-engine';
import { SceneController } from '../render/SceneController';
import { useInteraction } from './interaction';

/**
 * The 3D view. Gestures run on the JS thread and call straight into the
 * scene controller; nothing here sets React state per frame or per move.
 */
/**
 * The GL view renders at a fraction of the screen's pixels and is scaled up.
 * Measured on the iOS simulator, full resolution with 4× MSAA cost ~365 ms
 * of GPU time per frame; this keeps fragment work to roughly a third.
 */
export const RENDER_SCALE = 0.6;

const glStyle = ({ width, height }: { width: number; height: number }) => ({
  position: 'absolute' as const,
  width: width * RENDER_SCALE,
  height: height * RENDER_SCALE,
  left: (width - width * RENDER_SCALE) / 2,
  top: (height - height * RENDER_SCALE) / 2,
  transform: [{ scale: 1 / RENDER_SCALE }],
});

const Viewport = ({ onReady }: { onReady?: (scene: SceneController) => void }) => {
  const interaction = useInteraction();
  const viewRef = useRef<View>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const sceneRef = useRef<SceneController | null>(null);
  const mode = useRef<'none' | 'orbit' | 'move'>('none');
  const cover = useRef(new Animated.Value(1)).current;
  const [covered, setCovered] = useState(true);

  const measure = useCallback(() => {
    viewRef.current?.measureInWindow((x, y, w, h) => {
      interaction.viewport = { x, y, width: w, height: h };
    });
  }, [interaction]);

  useEffect(() => interaction.addMeasurer(measure), [interaction, measure]);

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      setSize(prev => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
      measure();
      sceneRef.current?.setViewSize(width, height);
    },
    [measure],
  );

  const onContextCreate = useCallback(
    (gl: ExpoWebGLRenderingContext) => {
      if (!size) {
        return;
      }
      const scene = new SceneController(gl as any, size.width, size.height);
      sceneRef.current = scene;
      interaction.scene = scene;
      if (interaction.band) {
        scene.setVisibleBand(interaction.band.top, interaction.band.bottom);
      }
      // Shader compilation makes the first frame slow; keep a cover over it.
      scene.onFirstFrame = () => {
        Animated.timing(cover, { toValue: 0, duration: 220, useNativeDriver: true }).start(() =>
          setCovered(false),
        );
        if (__DEV__) {
          // One-off measurement in development builds, for the perf notes.
          setTimeout(() => scene.probeGpu(10), 1500);
          setTimeout(() => {
            const g = [...scene.stats.gpuSamples].sort((a, b) => a - b);
            console.log(
              `Builder perf: first frame ${scene.stats.firstFrameMs} ms JS; GPU per frame median ${
                g[Math.floor(g.length / 2)]
              } ms, max ${g[g.length - 1]} ms (n=${g.length}); ${scene.renderStats().calls} draw calls, ${
                scene.renderStats().triangles
              } triangles`,
            );
          }, 4000);
        }
      };
      AccessibilityInfo.isReduceMotionEnabled().then(r => scene.setReduceMotion(r));

      const store = interaction.store;
      let last = store.getState();
      const sync = (force = false) => {
        const s = store.getState();
        if (force || s.doc !== last.doc || s.floorId !== last.floorId) {
          scene.setFloor(getFloor(s.doc, s.floorId));
          scene.setEnvironment(s.doc.environment);
        }
        if (force || s.selectedId !== last.selectedId) {
          scene.setSelected(s.mode === 'edit' ? s.selectedId : null);
        }
        if (force || s.mode !== last.mode) {
          scene.setPreview(s.mode === 'preview');
          scene.setSelected(s.mode === 'edit' ? s.selectedId : null);
        }
        if (force || s.openingId !== last.openingId || s.mode !== last.mode) {
          scene.setSelectedOpening(s.mode === 'edit' ? s.openingId : null);
        }
        last = s;
      };
      sync(true);
      scene.frameRoom(false);
      const unsubscribe = store.subscribe(() => sync());
      (scene as any).__unsubscribe = unsubscribe;
      onReady?.(scene);
    },
    // The GL context is created once per mount; size is known by then.
    [size !== null],
  );

  useEffect(
    () => () => {
      const scene = sceneRef.current;
      if (scene) {
        (scene as any).__unsubscribe?.();
        scene.dispose();
      }
      interaction.scene = null;
    },
    [interaction],
  );

  const oneFinger = Gesture.Pan()
    .runOnJS(true)
    .maxPointers(1)
    .minDistance(6)
    .onStart(e => {
      // Decide on activation, from where the finger first went down, so a
      // plain tap never starts (or strands) a drag.
      const x0 = e.x - e.translationX;
      const y0 = e.y - e.translationY;
      if (interaction.beginMove(x0, y0)) {
        mode.current = 'move';
        interaction.moveTo(e.x, e.y);
      } else {
        mode.current = 'orbit';
      }
    })
    .onChange(e => {
      if (mode.current === 'move') {
        interaction.moveTo(e.x, e.y);
      } else if (mode.current === 'orbit') {
        sceneRef.current?.orbit(e.changeX, e.changeY);
      }
    })
    .onEnd(() => {
      if (mode.current === 'move') {
        interaction.endDrag();
      }
    })
    .onFinalize(() => {
      if (interaction.dragging) {
        interaction.endDrag(true);
      }
      mode.current = 'none';
    });

  const twoFingerPan = Gesture.Pan()
    .runOnJS(true)
    .minPointers(2)
    .onChange(e => sceneRef.current?.pan(e.changeX, e.changeY));

  const pinch = Gesture.Pinch()
    .runOnJS(true)
    .onChange(e => sceneRef.current?.zoom(e.scaleChange));

  const tap = Gesture.Tap()
    .runOnJS(true)
    .maxDuration(300)
    .onEnd((e, success) => {
      if (success) {
        interaction.tap(e.x, e.y);
      }
    });

  const gesture = Gesture.Race(Gesture.Simultaneous(pinch, twoFingerPan), oneFinger, tap);

  return (
    <GestureDetector gesture={gesture}>
      <View
        ref={viewRef}
        style={StyleSheet.absoluteFill}
        onLayout={onLayout}
        collapsable={false}
        accessible
        accessibilityLabel="3D floor plan. Drag to turn the view, pinch to zoom, two fingers to move. Tap an item to select it."
        testID="builder-viewport">
        {size && (
          <GLView
            style={glStyle(size)}
            msaaSamples={0}
            onContextCreate={onContextCreate}
            pointerEvents="none"
          />
        )}
        {covered && (
          <Animated.View style={[styles.cover, { opacity: cover }]} pointerEvents="none">
            <ActivityIndicator color="#F8C102" />
            <Text style={styles.coverText}>Opening floor plan…</Text>
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#1D1D1F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverText: { color: '#A8ADB1', fontFamily: 'Roboto-Medium', fontSize: 14, marginTop: 12 },
});

export default Viewport;
