import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { layoutRepository, restaurantRepository, Restaurant } from '@features/restaurants';
import { useSessionUser } from '@features/session';
import {
  createLayout,
  LayoutDocument,
} from '@features/layout-engine';
import { BuilderStore, createBuilderStore, useBuilder } from '../state/builderStore';
import { BuilderInteraction, InteractionContext, Notice } from './interaction';
import {
  AssetTray,
  FeedbackPill,
  IconButton,
  Inspector,
  NoticeToast,
  PreviewCard,
  RoomPanel,
  SaveBadge,
  StatsLine,
  UI,
} from './panels';
import Viewport from './Viewport';

type Loaded = { restaurant: Restaurant; store: BuilderStore };

/** Full-screen restaurant builder for one restaurant the user may edit. */
const BuilderScreen = ({ route }: { route: { params: { restaurantId: string } } }) => {
  const user = useSessionUser();
  const navigation = useNavigation();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { restaurantId } = route.params;

  useEffect(() => {
    let alive = true;
    let store: BuilderStore | null = null;
    (async () => {
      try {
        if (!user) {
          throw new Error('Signed out');
        }
        const restaurant = await restaurantRepository.get(user, restaurantId);
        const doc: LayoutDocument =
          (await layoutRepository.load(user, restaurantId)) ?? createLayout(restaurantId);
        store = createBuilderStore(doc, d => layoutRepository.save(user, d));
        if (alive) {
          setLoaded({ restaurant, store });
        }
      } catch (e: any) {
        if (alive) {
          setError(e?.message ?? 'Could not open this restaurant');
        }
      }
    })();
    return () => {
      alive = false;
      store?.dispose();
    };
  }, [user, restaurantId]);

  if (error) {
    return (
      <View style={[styles.center, styles.dark]}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable onPress={() => navigation.goBack()} style={styles.errorButton} accessibilityRole="button">
          <Text style={styles.errorButtonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }
  if (!loaded) {
    return (
      <View style={[styles.center, styles.dark]}>
        <ActivityIndicator color={UI.accent} />
        <Text style={[styles.errorText, styles.gapTop]}>Opening floor plan…</Text>
      </View>
    );
  }
  return <Builder restaurant={loaded.restaurant} store={loaded.store} />;
};

const Builder = ({ restaurant, store }: Loaded) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [notice, setNotice] = useState<Notice | null>(null);
  const interaction = useMemo(() => new BuilderInteraction(store, setNotice), [store]);
  const bottomRef = useRef<View>(null);

  const mode = useBuilder(store, s => s.mode);
  const hasSelection = useBuilder(store, s => s.selectedId !== null);
  const panel = useBuilder(store, s => s.panel);
  const canUndo = useBuilder(store, s => s.canUndo);
  const canRedo = useBuilder(store, s => s.canRedo);
  const night = useBuilder(store, s => s.doc.environment.timeOfDay === 'night');

  const leave = async () => {
    await store.saveNow();
    navigation.goBack();
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (store.getState().mode === 'preview') {
        store.set({ mode: 'edit', previewTableId: null });
      } else {
        leave();
      }
      return true;
    });
    return () => sub.remove();
  }, [store]);

  const measurePanel = useCallback(() => {
    bottomRef.current?.measureInWindow((_x, y) => {
      interaction.panelTop = y;
    });
  }, [interaction]);

  useEffect(() => interaction.addMeasurer(measurePanel), [interaction, measurePanel]);

  const onBottomLayout = (_e: LayoutChangeEvent) => measurePanel();

  const preview = mode === 'preview';

  return (
    <InteractionContext.Provider value={interaction}>
      <View style={styles.root} testID="builder-screen">
        <Viewport />

        {/* Top bar */}
        <View style={[styles.top, { paddingTop: insets.top + 6 }]} pointerEvents="box-none">
          <View style={styles.topRow}>
            {preview ? (
              <View style={styles.previewBanner} testID="preview-banner">
                <Icon14 />
                <Text style={styles.previewText}>Guest preview</Text>
              </View>
            ) : (
              <IconButton icon="back" label="Save and close" onPress={leave} testID="builder-back" />
            )}
            <View style={styles.titleBlock} pointerEvents="none">
              <Text style={styles.title} numberOfLines={1}>
                {restaurant.name}
              </Text>
              <StatsLine />
            </View>
            {!preview && (
              <>
                <IconButton icon="undo" label="Undo" onPress={() => store.undo()} disabled={!canUndo} testID="undo" />
                <IconButton icon="redo" label="Redo" onPress={() => store.redo()} disabled={!canRedo} testID="redo" />
              </>
            )}
          </View>
          {!preview && (
            <View style={styles.toolRow}>
              <SaveBadge />
              <View style={styles.flex} />
              <IconButton
                icon={night ? 'moon' : 'sun'}
                label={night ? 'Night — switch to day' : 'Day — switch to night'}
                onPress={() => interaction.toggleTimeOfDay()}
                testID="time-of-day"
              />
              <IconButton
                icon="eye"
                label="Guest preview"
                onPress={() => store.set({ mode: 'preview', selectedId: null, previewTableId: null })}
                testID="guest-preview"
              />
              <IconButton icon="save" label="Save now" onPress={() => store.saveNow()} testID="save-now" />
            </View>
          )}
          <View style={styles.feedback} pointerEvents="none">
            <FeedbackPill />
            <NoticeToast notice={notice} />
          </View>
        </View>

        {/* Bottom panel */}
        <View
          ref={bottomRef}
          onLayout={onBottomLayout}
          style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}
          collapsable={false}>
          {preview ? (
            <>
              <PreviewCard />
              <Pressable
                onPress={() => store.set({ mode: 'edit', previewTableId: null })}
                accessibilityRole="button"
                testID="exit-preview"
                style={styles.primary}>
                <Text style={styles.primaryText}>Return to editing</Text>
              </Pressable>
            </>
          ) : hasSelection ? (
            <Inspector />
          ) : (
            <>
              <View style={styles.segment}>
                <IconButton
                  icon="cube"
                  label="Items"
                  showLabel
                  active={panel === 'assets'}
                  onPress={() => store.set({ panel: 'assets' })}
                  testID="panel-items"
                />
                <IconButton
                  icon="grid"
                  label="Room"
                  showLabel
                  active={panel === 'room'}
                  onPress={() => store.set({ panel: 'room' })}
                  testID="panel-room"
                />
              </View>
              {panel === 'assets' ? <AssetTray /> : <RoomPanel />}
            </>
          )}
        </View>
      </View>
    </InteractionContext.Provider>
  );
};

const Icon14 = () => <View style={styles.liveDot} />;

const styles = StyleSheet.create({
  dark: { backgroundColor: '#1D1D1F' },
  gapTop: { marginTop: 12 },
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: '#1D1D1F' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { color: UI.text, fontFamily: UI.medium, fontSize: 15, textAlign: 'center' },
  errorButton: { marginTop: 16, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20, backgroundColor: UI.accent },
  errorButtonText: { color: '#1D1D1F', fontFamily: UI.bold },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 12 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: UI.panel,
    borderRadius: 24,
    padding: 6,
  },
  titleBlock: { flex: 1, paddingHorizontal: 4 },
  title: { color: UI.text, fontFamily: UI.bold, fontSize: 15 },
  toolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    backgroundColor: UI.panel,
    borderRadius: 24,
    padding: 6,
    paddingLeft: 14,
  },
  feedback: { marginTop: 10, gap: 8, alignItems: 'center' },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: UI.panel,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  segment: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  previewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 20,
    backgroundColor: UI.accent,
  },
  previewText: { color: '#1D1D1F', fontFamily: UI.bold, fontSize: 13 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#1D1D1F' },
  primary: {
    marginTop: 14,
    height: 48,
    borderRadius: 24,
    backgroundColor: UI.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: '#1D1D1F', fontFamily: UI.bold, fontSize: 15 },
});

export default BuilderScreen;
