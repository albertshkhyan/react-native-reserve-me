import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, BackHandler, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  changeFeed,
  layoutRepository,
  readiness,
  reservationRepository,
  restaurantRepository,
  Restaurant,
} from '@features/restaurants';
import { useSessionUser } from '@features/session';
import {
  createLayout,
  LayoutDocument,
  missingAssetIds,
} from '@features/layout-engine';
import { BuilderStore, createBuilderStore, EditorMode, useBuilder } from '../state/builderStore';
import { layoutDrafts } from '../state/drafts';
import { BuilderInteraction, InteractionContext, Notice } from './interaction';
import {
  AssetTray,
  FeedbackPill,
  FloorTabs,
  IconButton,
  Inspector,
  NoticeToast,
  OpeningInspector,
  MultiInspector,
  MeasurePanel,
  PreviewCard,
  ZoneInspector,
  RoomPanel,
  SaveBadge,
  StatsLine,
  StylePanel,
  UI,
} from './panels';
import { CameraView } from '../render/SceneController';
import { LivePanel } from './LivePanel';
import Viewport from './Viewport';

type Loaded = {
  restaurant: Restaurant;
  store: BuilderStore;
  missing: number;
  restored: boolean;
  /** Route of the restaurant settings screen, given by the host navigator. */
  settingsRoute?: string;
};

const askRestore = (savedAt: string) =>
  new Promise<boolean>(resolve =>
    Alert.alert(
      'Restore unsaved changes?',
      `This floor plan has edits from ${new Date(savedAt).toLocaleString()} that were not saved.`,
      [
        { text: 'Discard them', style: 'destructive', onPress: () => resolve(false) },
        { text: 'Restore', onPress: () => resolve(true) },
      ],
      { cancelable: false },
    ),
  );

/** Full-screen restaurant builder for one restaurant the user may edit. */
const BuilderScreen = ({
  route,
}: {
  route: { params: { restaurantId: string; settingsRoute?: string } };
}) => {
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
        const saved: LayoutDocument =
          (await layoutRepository.load(user, restaurantId)) ?? createLayout(restaurantId);
        // Edits that never reached a save (crash, failed save, forced close) are offered back.
        const draft = await layoutDrafts.read(restaurantId);
        let initial = saved;
        let restored = false;
        if (draft && draft.updatedAt > saved.updatedAt) {
          if (await askRestore(draft.updatedAt)) {
            initial = draft;
            restored = true;
          } else {
            await layoutDrafts.clear(restaurantId);
          }
        } else if (draft) {
          await layoutDrafts.clear(restaurantId);
        }
        store = createBuilderStore(initial, d => layoutRepository.save(user, d), {
          saved,
          backup: layoutDrafts.backupFor(restaurantId),
        });
        if (alive) {
          setLoaded({ restaurant, store, missing: missingAssetIds(initial).length, restored });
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
  return <Builder {...loaded} settingsRoute={route.params.settingsRoute} />;
};

const Builder = ({ restaurant: initialRestaurant, store, missing, restored, settingsRoute }: Loaded) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const user = useSessionUser();
  // Hours, rules and status change in Settings; keep the next step current.
  const [restaurant, setRestaurant] = useState(initialRestaurant);
  useEffect(
    () =>
      changeFeed.subscribe(e => {
        if (e.kind === 'restaurant' && e.restaurantId === initialRestaurant.id && user) {
          restaurantRepository.get(user, initialRestaurant.id).then(setRestaurant, () => {});
        }
      }),
    [user, initialRestaurant.id],
  );
  const [notice, setNotice] = useState<Notice | null>(null);
  const interaction = useMemo(
    () =>
      new BuilderInteraction(store, setNotice, async tableIds => {
        const list = user ? await reservationRepository.upcomingFor(user, restaurant.id, tableIds) : [];
        return { count: list.length, maxParty: Math.max(0, ...list.map(r => r.partySize)) };
      }),
    [store, user, restaurant.id],
  );

  useEffect(() => {
    if (missing) {
      interaction.notify(
        `${missing} ${missing === 1 ? 'item uses' : 'items use'} a newer asset — kept, but not shown`,
        'warning',
      );
    } else if (restored) {
      interaction.notify('Unsaved changes restored', 'info');
    }
  }, [interaction, missing, restored]);

  // Leaving by any route (back button, swipe, account switch) saves first.
  // If the save fails, the owner chooses; the device draft keeps the edits.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e: any) => {
        if (store.isClean()) {
          return;
        }
        e.preventDefault();
        store.saveNow().then(() => {
          if (store.isClean()) {
            navigation.dispatch(e.data.action);
            return;
          }
          Alert.alert(
            'Changes not saved',
            `${store.getState().saveError ?? 'The save failed.'} Your edits stay on this device and are offered next time.`,
            [
              { text: 'Keep editing', style: 'cancel' },
              { text: 'Leave', style: 'destructive', onPress: () => navigation.dispatch(e.data.action) },
            ],
          );
        });
      }),
    [navigation, store],
  );

  // Going to the background flushes the save; the draft already holds the edits.
  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      if (next !== 'active') {
        store.saveNow();
      }
    });
    return () => sub.remove();
  }, [store]);
  const bottomRef = useRef<View>(null);
  const topRef = useRef<View>(null);

  const mode = useBuilder(store, s => s.mode);
  const hasSelection = useBuilder(store, s => s.selectedId !== null);
  const hasMulti = useBuilder(store, s => s.selectedId !== null && (s.extraIds.length > 0 || s.multiSelect));
  const measuring = useBuilder(store, s => s.measure !== null);
  const hasOpening = useBuilder(store, s => s.openingId !== null);
  const hasZone = useBuilder(store, s => s.zoneId !== null);
  const panel = useBuilder(store, s => s.panel);
  const canUndo = useBuilder(store, s => s.canUndo);
  const canRedo = useBuilder(store, s => s.canRedo);
  const night = useBuilder(store, s => s.doc.environment.timeOfDay === 'night');

  const leave = () => navigation.goBack();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (store.getState().mode !== 'edit') {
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
      topRef.current?.measureInWindow((_tx, ty, _tw, th) => {
        interaction.setVisibleBand(ty + th, y);
      });
    });
  }, [interaction]);

  useEffect(() => interaction.addMeasurer(measurePanel), [interaction, measurePanel]);

  const onBottomLayout = (_e: LayoutChangeEvent) => measurePanel();

  const preview = mode === 'preview';
  const live = mode === 'live';
  const setView = (next: EditorMode) => {
    if (next !== store.getState().mode) {
      store.set({ mode: next, selectedId: null, openingId: null, zoneId: null, previewTableId: null });
    }
  };

  return (
    <InteractionContext.Provider value={interaction}>
      <View style={styles.root} testID="builder-screen">
        <Viewport />

        {/* Top bar */}
        <View
          ref={topRef}
          onLayout={onBottomLayout}
          collapsable={false}
          style={[styles.top, { paddingTop: insets.top + 6 }]}
          pointerEvents="box-none">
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
          <View style={styles.toolRow}>
            <ViewSwitch mode={mode} onChange={setView} />
            <View style={styles.flex} />
            <SaveBadge />
            {!live && !preview && (
              <IconButton
                icon={night ? 'moon' : 'sun'}
                label={night ? 'Night — switch to day' : 'Day — switch to night'}
                onPress={() => interaction.toggleTimeOfDay()}
                testID="time-of-day"
              />
            )}
            <IconButton icon="save" label="Save now" onPress={() => store.saveNow()} testID="save-now" />
          </View>
          {!preview && <FloorTabs />}
          <CameraViews
            onChange={v => interaction.scene?.setView(v)}
            measuring={measuring}
            onMeasure={!preview && !live ? () => interaction.toggleMeasure() : undefined}
          />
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
          ) : live ? (
            <LivePanel restaurant={restaurant} user={user} />
          ) : measuring ? (
            <MeasurePanel />
          ) : hasMulti ? (
            <MultiInspector />
          ) : hasSelection ? (
            <Inspector />
          ) : hasOpening ? (
            <OpeningInspector />
          ) : hasZone ? (
            <ZoneInspector />
          ) : (
            <>
              <NextStep restaurant={restaurant} settingsRoute={settingsRoute} />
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
                <IconButton
                  icon="palette"
                  label="Style"
                  showLabel
                  active={panel === 'style'}
                  onPress={() => store.set({ panel: 'style' })}
                  testID="panel-style"
                />
              </View>
              {panel === 'assets' ? <AssetTray /> : panel === 'room' ? <RoomPanel /> : <StylePanel />}
            </>
          )}
        </View>
      </View>
    </InteractionContext.Provider>
  );
};

const Icon14 = () => <View style={styles.liveDot} />;

const VIEWS: { mode: EditorMode; label: string; hint: string; testID: string }[] = [
  { mode: 'edit', label: 'Design', hint: 'Edit the floor plan', testID: 'view-design' },
  { mode: 'live', label: 'Live', hint: 'Today’s bookings on the plan', testID: 'view-live' },
  { mode: 'preview', label: 'Guest', hint: 'See the plan as guests do', testID: 'guest-preview' },
];

const CAMERA_VIEWS: { view: CameraView; label: string; hint: string }[] = [
  { view: 'free', label: 'Free', hint: 'Default angle; drag to turn' },
  { view: 'isometric', label: 'Iso', hint: 'Isometric angle' },
  { view: 'top', label: 'Top', hint: 'Straight down, like a floor plan' },
];

/** Camera presets. A gesture takes over at any time. */
const CameraViews = ({
  onChange,
  onMeasure,
  measuring,
}: {
  onChange: (v: CameraView) => void;
  /** Design view only: the measuring tool's switch. */
  onMeasure?: () => void;
  measuring?: boolean;
}) => (
  <View style={styles.cameraViews} accessibilityLabel="Camera" pointerEvents="box-none">
    {onMeasure && (
      <Pressable
        onPress={onMeasure}
        accessibilityRole="button"
        accessibilityLabel={measuring ? 'Stop measuring' : 'Measure a distance'}
        accessibilityState={{ selected: !!measuring }}
        testID="measure-tool"
        hitSlop={4}
        style={[styles.cameraButton, styles.measureButton, measuring && styles.measureOn]}>
        <Text style={[styles.cameraText, measuring && styles.measureOnText]}>Measure</Text>
      </Pressable>
    )}
    {CAMERA_VIEWS.map(c => (
      <Pressable
        key={c.view}
        onPress={() => onChange(c.view)}
        accessibilityRole="button"
        accessibilityLabel={`${c.label === 'Iso' ? 'Isometric' : c.label} view`}
        accessibilityHint={c.hint}
        testID={`camera-${c.view}`}
        hitSlop={4}
        style={styles.cameraButton}>
        <Text style={styles.cameraText}>{c.label}</Text>
      </Pressable>
    ))}
  </View>
);

/** Design / Live / Guest. Only Design edits the plan. */
const ViewSwitch = ({ mode, onChange }: { mode: EditorMode; onChange: (m: EditorMode) => void }) => (
  <View style={styles.views} accessibilityRole="tablist">
    {VIEWS.map(v => {
      const active = v.mode === mode;
      return (
        <Pressable
          key={v.mode}
          onPress={() => onChange(v.mode)}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          accessibilityLabel={v.label}
          accessibilityHint={v.hint}
          testID={v.testID}
          hitSlop={4}
          style={[styles.view, active && styles.viewActive]}>
          <Text style={[styles.viewText, active && styles.viewTextActive]}>{v.label}</Text>
        </Pressable>
      );
    })}
  </View>
);

/**
 * The first unfinished setup step, from the same checklist that gates
 * publishing. Tables are placed here; the rest opens Settings.
 */
const NextStep = ({ restaurant, settingsRoute }: { restaurant: Restaurant; settingsRoute?: string }) => {
  const { store } = React.useContext(InteractionContext)!;
  const navigation = useNavigation<any>();
  const doc = useBuilder(store, s => s.doc);
  const items = useMemo(() => readiness(restaurant, doc), [restaurant, doc]);
  const next = items.find(i => !i.done);
  if (!next) {
    return null;
  }
  const done = items.filter(i => i.done).length;
  const inBuilder = next.id === 'tables';
  if (!inBuilder && !settingsRoute) {
    return null;
  }
  const open = () =>
    inBuilder
      ? store.set({ panel: 'assets' })
      : navigation.navigate(settingsRoute, { restaurantId: restaurant.id });
  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`Next step, ${done} of ${items.length} done: ${next.label}. ${next.detail}`}
      testID={`next-step-${next.id}`}
      style={styles.next}>
      <View style={styles.nextTrack}>
        {items.map(i => (
          <View key={i.id} style={[styles.nextPip, i.done && styles.nextPipDone]} />
        ))}
      </View>
      <View style={styles.flex}>
        <Text style={styles.nextLabel} numberOfLines={1}>
          Next: {next.label}
        </Text>
        <Text style={styles.nextDetail} numberOfLines={1}>
          {next.detail}
        </Text>
      </View>
      <Text style={styles.nextGo}>{inBuilder ? 'Items' : 'Settings'}</Text>
    </Pressable>
  );
};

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
  cameraViews: { alignSelf: 'flex-end', flexDirection: 'row', marginTop: 8, gap: 6 },
  cameraButton: {
    width: 44,
    height: 32,
    borderRadius: 16,
    backgroundColor: UI.panel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraText: { color: UI.text, fontFamily: UI.medium, fontSize: 12 },
  measureButton: { width: 72, marginRight: 6 },
  measureOn: { backgroundColor: UI.accent },
  measureOnText: { color: '#1D1D1F' },
  views: { flexDirection: 'row', backgroundColor: UI.raised, borderRadius: 20, padding: 3 },
  view: { height: 34, paddingHorizontal: 12, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  viewActive: { backgroundColor: UI.accent },
  viewText: { color: UI.dim, fontFamily: UI.medium, fontSize: 13 },
  viewTextActive: { color: '#1D1D1F', fontFamily: UI.bold },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: UI.raised,
  },
  nextTrack: { flexDirection: 'row', gap: 3 },
  nextPip: { width: 6, height: 18, borderRadius: 3, backgroundColor: UI.line },
  nextPipDone: { backgroundColor: UI.accent },
  nextLabel: { color: UI.text, fontFamily: UI.medium, fontSize: 14 },
  nextDetail: { color: UI.dim, fontFamily: UI.font, fontSize: 12, marginTop: 1 },
  nextGo: { color: UI.accent, fontFamily: UI.bold, fontSize: 13 },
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
