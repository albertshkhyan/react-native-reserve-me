import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import {
  ASSET_CATEGORIES,
  AssetCategory,
  AssetDefinition,
  FLOOR_MATERIALS,
  getAsset,
  listAssets,
  MATERIALS,
  maxChairs,
  getFloor,
  layoutStats,
} from '@features/layout-engine';
import { VALIDITY_COLORS } from '../render/SceneController';
import { useBuilder } from '../state/builderStore';
import { AssetGlyph, Icon, IconName } from './Icon';
import { Notice, useInteraction } from './interaction';

export const UI = {
  panel: 'rgba(29,29,31,0.94)',
  raised: '#2A2A2E',
  line: 'rgba(255,255,255,0.08)',
  text: '#FFFFFF',
  dim: '#A8ADB1',
  accent: '#F8C102',
  font: 'Roboto-Regular',
  medium: 'Roboto-Medium',
  bold: 'Roboto-Bold',
};

export const IconButton = ({
  icon,
  label,
  onPress,
  disabled,
  active,
  showLabel,
  text,
  testID,
}: {
  icon: IconName;
  label: string;
  /** Shorter visible text; `label` stays the accessible name. */
  text?: string;
  onPress: () => void;
  disabled?: boolean;
  active?: boolean;
  showLabel?: boolean;
  testID?: string;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled: !!disabled, selected: !!active }}
    testID={testID}
    hitSlop={6}
    style={({ pressed }) => [
      styles.iconButton,
      showLabel && styles.iconButtonWide,
      active && styles.iconButtonActive,
      pressed && !disabled && { opacity: 0.6 },
      disabled && { opacity: 0.35 },
    ]}>
    <Icon name={icon} color={active ? '#1D1D1F' : '#FFFFFF'} size={20} />
    {showLabel && (
      <Text style={[styles.iconButtonLabel, active && styles.onAccent]} numberOfLines={1}>
        {text ?? label}
      </Text>
    )}
  </Pressable>
);

// ----- asset tray --------------------------------------------------------------

const seatsLabel = (a: AssetDefinition) =>
  a.chairs ? `${a.chairs.min}–${maxChairs(a)} seats` : a.category === 'decor' ? 'Decor' : a.name;

const TrayItem = ({ asset }: { asset: AssetDefinition }) => {
  const interaction = useInteraction();
  // Dragging up out of the tray places the item; sideways scrolls the tray.
  const drag = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetY([-12, 12])
    .failOffsetX([-14, 14])
    .onStart(() => interaction.beginNew(asset.id))
    .onUpdate(e => interaction.moveNewTo(e.absoluteX, e.absoluteY))
    .onEnd(() => interaction.endDrag())
    .onFinalize(() => {
      if (interaction.dragging) {
        interaction.endDrag(true);
      }
    });
  const tap = Gesture.Tap()
    .runOnJS(true)
    .onEnd((_e, ok) => ok && interaction.placeAtCenter(asset.id));
  return (
    <GestureDetector gesture={Gesture.Exclusive(drag, tap)}>
      <View
        style={styles.trayItem}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Add ${asset.name}`}
        accessibilityHint="Adds it to the room. Drag it up into the room to choose the spot."
        testID={`tray-${asset.id}`}>
        <AssetGlyph model={asset.model} />
        <Text style={styles.trayName} numberOfLines={1}>
          {asset.name}
        </Text>
        <Text style={styles.traySub} numberOfLines={1}>
          {seatsLabel(asset)}
        </Text>
      </View>
    </GestureDetector>
  );
};

export const AssetTray = () => {
  const { store } = useInteraction();
  const category = useBuilder(store, s => s.trayCategory);
  const setCategory = (trayCategory: AssetCategory) => store.set({ trayCategory });
  return (
    <View>
      <View style={styles.tabs}>
        {ASSET_CATEGORIES.map(c => (
          <Pressable
            key={c.id}
            onPress={() => setCategory(c.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: c.id === category }}
            testID={`tray-tab-${c.id}`}
            style={[styles.tab, c.id === category && styles.tabActive]}>
            <Text style={[styles.tabText, c.id === category && styles.tabTextActive]}>
              {c.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.trayRow}>
        {listAssets(category).map(a => (
          <TrayItem key={a.id} asset={a} />
        ))}
      </ScrollView>
      <Text style={styles.hint}>Tap to add · Drag up into the room to place</Text>
    </View>
  );
};

// ----- inspector ---------------------------------------------------------------

export const Inspector = () => {
  const interaction = useInteraction();
  const { store } = interaction;
  const selected = useBuilder(store, s =>
    s.selectedId ? getFloor(s.doc, s.floorId).objects.find(o => o.id === s.selectedId) : undefined,
  );
  if (!selected) {
    return null;
  }
  const asset = getAsset(selected.assetId);
  const t = selected.table;
  return (
    <View testID="inspector">
      <View style={styles.inspectorHead}>
        <View style={styles.flex}>
          <Text style={styles.title}>
            {t ? `Table ${t.number}` : asset.name}
          </Text>
          <Text style={styles.sub}>
            {t ? `${asset.name} · seats ${t.chairCount}` : 'Drag it to move'}
          </Text>
        </View>
        <IconButton icon="check" label="Done" onPress={() => store.set({ selectedId: null })} testID="inspector-done" />
      </View>
      {t && (
        <View style={styles.stepperRow}>
          <Text style={styles.stepperLabel}>Chairs</Text>
          <View style={styles.stepper}>
            <IconButton icon="minus" label="Remove a chair" onPress={() => interaction.changeChairs(-1)} testID="chairs-minus" />
            <Text style={styles.stepperValue} testID="chair-count" accessibilityLabel={`${t.chairCount} chairs`}>
              {t.chairCount}
            </Text>
            <IconButton icon="plus" label="Add a chair" onPress={() => interaction.changeChairs(1)} testID="chairs-plus" />
          </View>
          <Text style={styles.sub}>max {maxChairs(asset)}</Text>
        </View>
      )}
      <View style={styles.actions}>
        <IconButton icon="rotateLeft" label="Rotate left 15 degrees" text="Left" showLabel onPress={() => interaction.rotateSelected(1)} testID="rotate-left" />
        <IconButton icon="rotateRight" label="Rotate right 15 degrees" text="Right" showLabel onPress={() => interaction.rotateSelected(-1)} testID="rotate-right" />
        <IconButton icon="copy" label="Duplicate" showLabel onPress={() => interaction.duplicateSelected()} testID="duplicate" />
        <IconButton icon="trash" label="Delete" showLabel onPress={() => interaction.deleteSelected()} testID="delete" />
      </View>
    </View>
  );
};

// ----- room panel --------------------------------------------------------------

export const RoomPanel = () => {
  const interaction = useInteraction();
  const room = useBuilder(interaction.store, s => getFloor(s.doc, s.floorId).room);
  return (
    <View testID="room-panel">
      <Text style={styles.title}>Room</Text>
      <Text style={styles.sub}>
        {room.width} × {room.length} m · walls {room.wallHeight} m
      </Text>
      <Text style={[styles.stepperLabel, styles.gap14]}>Floor</Text>
      <View style={styles.swatches}>
        {FLOOR_MATERIALS.map(id => {
          const m = MATERIALS[id];
          const active = room.floorMaterial === id;
          return (
            <Pressable
              key={id}
              onPress={() => interaction.setFloorMaterial(id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              accessibilityLabel={`${m.name} floor`}
              testID={`floor-${id}`}
              style={styles.swatchWrap}>
              <View style={[styles.swatch, { backgroundColor: m.color }, active && styles.swatchActive]} />
              <Text style={[styles.swatchLabel, active && { color: UI.text }]} numberOfLines={1}>
                {m.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

// ----- status pills ------------------------------------------------------------

export const FeedbackPill = () => {
  const { store } = useInteraction();
  const feedback = useBuilder(store, s => s.feedback);
  if (!feedback) {
    return null;
  }
  const color = VALIDITY_COLORS[feedback.validity];
  return (
    <View style={[styles.pill, { borderColor: color }]} accessibilityLiveRegion="polite" testID="placement-feedback">
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.pillText}>{feedback.label}</Text>
    </View>
  );
};

export const NoticeToast = ({ notice }: { notice: Notice | null }) => {
  if (!notice) {
    return null;
  }
  const color =
    notice.tone === 'error' ? VALIDITY_COLORS.invalid : notice.tone === 'warning' ? VALIDITY_COLORS.warning : UI.dim;
  return (
    <View style={[styles.pill, { borderColor: color }]} accessibilityLiveRegion="polite" testID="builder-notice">
      <Text style={styles.pillText}>{notice.text}</Text>
    </View>
  );
};

export const StatsLine = () => {
  const { store } = useInteraction();
  const stats = useBuilder(store, s => {
    const st = layoutStats(s.doc);
    return `${st.tables} ${st.tables === 1 ? 'table' : 'tables'} · ${st.seats} seats`;
  });
  return (
    <Text style={styles.sub} testID="layout-stats">
      {stats}
    </Text>
  );
};

export const SaveBadge = () => {
  const { store } = useInteraction();
  const save = useBuilder(store, s => s.save);
  const label = { saved: 'Saved', unsaved: 'Unsaved', saving: 'Saving…', error: 'Save failed' }[save];
  const color = { saved: VALIDITY_COLORS.valid, unsaved: UI.dim, saving: UI.dim, error: VALIDITY_COLORS.invalid }[save];
  return (
    <View style={styles.saveBadge} testID="save-state" accessibilityLabel={label}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.saveText}>{label}</Text>
    </View>
  );
};

// ----- guest preview -----------------------------------------------------------

export const PreviewCard = () => {
  const { store } = useInteraction();
  const table = useBuilder(store, s =>
    s.previewTableId
      ? getFloor(s.doc, s.floorId).objects.find(o => o.id === s.previewTableId)
      : undefined,
  );
  if (!table?.table) {
    return (
      <Text style={[styles.sub, styles.centerText]}>
        Tap a table to see what guests see
      </Text>
    );
  }
  const t = table.table;
  return (
    <View testID="preview-card">
      <Text style={styles.title}>Table {t.number}</Text>
      <Text style={styles.sub}>
        {getAsset(table.assetId).name} · {t.minParty === t.maxParty ? t.maxParty : `${t.minParty}–${t.maxParty}`} guests
      </Text>
      <Text style={[styles.sub, styles.gap8]}>
        {t.reservable ? 'Guests can request this table when booking.' : 'Not offered for online booking.'}
      </Text>
    </View>
  );
};

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap14: { marginTop: 14 },
  gap8: { marginTop: 8 },
  centerText: { textAlign: 'center' },
  iconButton: {
    height: 40,
    minWidth: 40,
    borderRadius: 20,
    backgroundColor: UI.raised,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  iconButtonWide: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, flex: 1 },
  iconButtonActive: { backgroundColor: UI.accent },
  onAccent: { color: '#1D1D1F' },
  iconButtonLabel: { color: UI.text, fontFamily: UI.medium, fontSize: 12 },
  tabs: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  tab: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16 },
  tabActive: { backgroundColor: UI.raised },
  tabText: { color: UI.dim, fontFamily: UI.medium, fontSize: 13 },
  tabTextActive: { color: UI.text },
  trayRow: { gap: 10, paddingRight: 8 },
  trayItem: {
    width: 96,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: UI.raised,
    alignItems: 'center',
  },
  trayName: { color: UI.text, fontFamily: UI.medium, fontSize: 12, marginTop: 6 },
  traySub: { color: UI.dim, fontFamily: UI.font, fontSize: 11, marginTop: 2 },
  hint: { color: UI.dim, fontFamily: UI.font, fontSize: 11, marginTop: 10, textAlign: 'center' },
  inspectorHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  title: { color: UI.text, fontFamily: UI.bold, fontSize: 17 },
  sub: { color: UI.dim, fontFamily: UI.font, fontSize: 13, marginTop: 2 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  stepperLabel: { color: UI.text, fontFamily: UI.medium, fontSize: 14 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepperValue: {
    color: UI.text,
    fontFamily: UI.bold,
    fontSize: 18,
    minWidth: 24,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  actions: { flexDirection: 'row', gap: 8 },
  swatches: { flexDirection: 'row', gap: 10, marginTop: 8 },
  swatchWrap: { alignItems: 'center', width: 58 },
  swatch: { width: 44, height: 44, borderRadius: 12, borderWidth: 2, borderColor: 'transparent' },
  swatchActive: { borderColor: UI.accent },
  swatchLabel: { color: UI.dim, fontFamily: UI.font, fontSize: 11, marginTop: 4 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1.5,
    backgroundColor: UI.panel,
  },
  pillText: { color: UI.text, fontFamily: UI.medium, fontSize: 13 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  saveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  saveText: { color: UI.dim, fontFamily: UI.font, fontSize: 12 },
});
