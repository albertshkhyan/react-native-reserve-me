import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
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
  TABLE_CATEGORIES,
  TableAvailability,
  combinationsWith,
  FLOOR_KINDS,
  FloorKind,
  ROOM_LIMITS,
  allTables,
  layoutSuggestions,
  SUGGESTIONS_DISCLAIMER,
  WALL_MATERIALS,
  MaterialId,
  THEMES,
  ENVIRONMENT_PRESETS,
  describeOpening,
  findOpening,
  OPENING_KINDS,
  OPENING_SPECS,
  openingSpec,
  openingsOf,
  WALL_LABELS,
  WALL_SIDES,
  findZone,
  ZONE_KINDS,
  ZONE_LIMITS,
  ZONE_SPECS,
  ZONE_STEP,
  zoneSpec,
  zonesOf,
  objectLength,
  formatDistance,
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
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabs}>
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
      </ScrollView>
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
  const [more, setMore] = React.useState(false);
  const selected = useBuilder(store, s =>
    s.selectedId ? getFloor(s.doc, s.floorId).objects.find(o => o.id === s.selectedId) : undefined,
  );
  if (!selected) {
    return null;
  }
  const asset = getAsset(selected.assetId);
  const t = selected.table;
  const length = objectLength(selected);
  return (
    <View testID="inspector">
      <View style={styles.inspectorHead}>
        <View style={styles.flex}>
          <Text style={styles.title} testID="inspector-title">
            {t ? (t.name ? `${t.name} · T${t.number}` : `Table ${t.number}`) : asset.name}
          </Text>
          <Text style={styles.sub}>
            {t
              ? `${asset.name} · seats ${t.chairCount} · ${t.minParty === t.maxParty ? t.maxParty : `${t.minParty}–${t.maxParty}`} guests${
                  t.availability !== 'available' ? ` · ${AVAILABILITY_LABEL[t.availability]}` : !t.reservable ? ' · not bookable' : ''
                }`
              : 'Drag it to move'}
          </Text>
        </View>
        {t && (
          <IconButton
            icon={more ? 'minus' : 'plus'}
            label={more ? 'Hide booking settings' : 'Booking settings'}
            onPress={() => setMore(m => !m)}
            active={more}
            testID="inspector-more"
          />
        )}
        <IconButton icon="check" label="Done" onPress={() => store.set({ selectedId: null })} testID="inspector-done" />
      </View>
      {t && more ? (
        <TableSettings />
      ) : (
        <>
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
          {length !== undefined && (
            <View style={styles.stepperRow}>
              <Text style={styles.stepperLabel}>Length</Text>
              <View style={styles.stepper}>
                <IconButton icon="minus" label="Shorter" onPress={() => interaction.changeLength(-1)} testID="length-minus" />
                <Text style={styles.stepperValue} testID="object-length" accessibilityLabel={`Length ${metres(length)}`}>
                  {metres(length)}
                </Text>
                <IconButton icon="plus" label="Longer" onPress={() => interaction.changeLength(1)} testID="length-plus" />
              </View>
            </View>
          )}
          {asset.materials.length > 1 && (
            <Swatches
              ids={asset.materials}
              value={selected.material ?? asset.defaultMaterial}
              onChange={id => interaction.setSelectedFinish(id)}
              what="finish"
              testPrefix="finish"
              compact
            />
          )}
          <View style={styles.actions}>
            <IconButton icon="rotateLeft" label="Rotate left 15 degrees" text="Left" showLabel onPress={() => interaction.rotateSelected(1)} testID="rotate-left" />
            <IconButton icon="rotateRight" label="Rotate right 15 degrees" text="Right" showLabel onPress={() => interaction.rotateSelected(-1)} testID="rotate-right" />
            <IconButton icon="copy" label="Duplicate" showLabel onPress={() => interaction.duplicateSelected()} testID="duplicate" />
            <IconButton icon="trash" label="Delete" showLabel onPress={() => interaction.deleteSelected()} testID="delete" />
          </View>
          <View style={styles.wrapRow}>
            <SmallChip label="Select more" onPress={() => interaction.toggleMultiSelect()} testID="select-more" />
            <SmallChip label="Select all in room" onPress={() => interaction.selectAllInRoom()} testID="select-all" />
          </View>
        </>
      )}
    </View>
  );
};

/**
 * Several selected items (a multi-selection or a group). Every action is one
 * undo step and is refused, with the reason, if any item would not fit.
 */
export const MultiInspector = () => {
  const interaction = useInteraction();
  const { store } = interaction;
  const count = useBuilder(store, s => (s.selectedId ? 1 + s.extraIds.length : 0));
  const multiSelect = useBuilder(store, s => s.multiSelect);
  // Re-read when the plan changes (grouping) or the selection does.
  useBuilder(store, s => s.doc);
  const isGroup = interaction.selectionIsGroup;
  return (
    <View testID="multi-inspector">
      <View style={styles.inspectorHead}>
        <View style={styles.flex}>
          <Text style={styles.title} testID="multi-title">
            {isGroup ? `Group · ${count} items` : `${count} ${count === 1 ? 'item' : 'items'} selected`}
          </Text>
          <Text style={styles.sub}>
            {multiSelect ? 'Tap items to add or remove them' : 'Drag any of them to move all'}
          </Text>
        </View>
        <IconButton icon="check" label="Done" onPress={() => store.set({ selectedId: null })} testID="multi-done" />
      </View>
      <View style={styles.wrapRow}>
        <SmallChip
          label={multiSelect ? 'Selecting…' : 'Select more'}
          active={multiSelect}
          onPress={() => interaction.toggleMultiSelect()}
          testID="select-more"
        />
        <SmallChip label="Select all in room" onPress={() => interaction.selectAllInRoom()} testID="select-all" />
        {isGroup ? (
          <SmallChip label="Ungroup" onPress={() => interaction.ungroupSelection()} testID="ungroup" />
        ) : (
          count > 1 && <SmallChip label="Group" onPress={() => interaction.groupSelection()} testID="group" />
        )}
      </View>
      {count > 1 && (
        <>
          <Text style={[styles.stepperLabel, styles.gap14]}>Line up</Text>
          <View style={styles.wrapRow}>
            <SmallChip label="In a row" onPress={() => interaction.arrangeSelection('row')} testID="arrange-row" />
            <SmallChip label="In a column" onPress={() => interaction.arrangeSelection('column')} testID="arrange-column" />
            {count > 2 && (
              <SmallChip label="Space evenly" onPress={() => interaction.arrangeSelection('spread')} testID="arrange-spread" />
            )}
          </View>
        </>
      )}
      <View style={styles.actions}>
        <IconButton icon="rotateLeft" label="Turn all a quarter left" text="Left" showLabel onPress={() => interaction.rotateSelection(1)} testID="multi-rotate-left" />
        <IconButton icon="mirror" label="Mirror left to right" text="Mirror" showLabel onPress={() => interaction.mirrorSelection('x')} testID="mirror-x" />
        <IconButton icon="copy" label="Duplicate all" text="Duplicate" showLabel onPress={() => interaction.duplicateSelection()} testID="multi-duplicate" />
        <IconButton icon="trash" label="Delete all" text="Delete" showLabel onPress={() => interaction.deleteSelection()} testID="multi-delete" />
      </View>
    </View>
  );
};

/** The measuring tool. Distances are a layout aid, not a survey. */
export const MeasurePanel = () => {
  const interaction = useInteraction();
  const m = useBuilder(interaction.store, s => s.measure);
  const text = m?.a && m.b ? `Distance ${formatDistance(m.a, m.b)}` : m?.a ? 'Tap the second point' : 'Tap the first point on the floor';
  return (
    <View testID="measure-panel">
      <View style={styles.inspectorHead}>
        <View style={styles.flex}>
          <Text style={styles.title}>Measure</Text>
          <Text style={styles.sub}>Snaps to walls and item centres. A layout aid, not a survey.</Text>
        </View>
        <IconButton icon="check" label="Done measuring" onPress={() => interaction.toggleMeasure()} testID="measure-done" />
      </View>
      <Text style={[styles.title, styles.gap14]} testID="measure-distance" accessibilityLiveRegion="polite">
        {text}
      </Text>
      {m?.a && (
        <View style={styles.wrapRow}>
          <SmallChip label="Clear" onPress={() => interaction.clearMeasure()} testID="measure-clear" />
        </View>
      )}
    </View>
  );
};

const metres = (v: number) => `${Number.isInteger(v) ? v : v.toFixed(2).replace(/0$/, '')} m`;

/** The selected zone. Moving and sizing work with buttons as well as by dragging. */
export const ZoneInspector = () => {
  const interaction = useInteraction();
  const z = useBuilder(interaction.store, s => findZone(getFloor(s.doc, s.floorId), s.zoneId));
  if (!z) {
    return null;
  }
  const spec = zoneSpec(z.kind);
  const { min, max } = ZONE_LIMITS;
  const step = ZONE_STEP;
  return (
    <View testID="zone-inspector">
      <View style={styles.inspectorHead}>
        <View style={styles.flex}>
          <Text style={styles.title} testID="zone-title">
            {spec.label}
          </Text>
          <Text style={styles.sub} testID="zone-note">
            {spec.note} Drag it to move.
          </Text>
        </View>
        <IconButton icon="check" label="Done" onPress={() => interaction.selectZone(null)} testID="zone-done" />
      </View>
      <View style={styles.miniRow}>
        <Mini
          label="Width"
          value={metres(z.width)}
          onMinus={() => interaction.editZone({ width: Math.max(min, z.width - step) })}
          onPlus={() => interaction.editZone({ width: Math.min(max, z.width + step) })}
          testID="zone-width"
        />
        <Mini
          label="Depth"
          value={metres(z.depth)}
          onMinus={() => interaction.editZone({ depth: Math.max(min, z.depth - step) })}
          onPlus={() => interaction.editZone({ depth: Math.min(max, z.depth + step) })}
          testID="zone-depth"
        />
      </View>
      <View style={styles.miniRow}>
        <Mini
          label="Left–right"
          value={metres(z.center.x)}
          onMinus={() => interaction.editZone({ center: { ...z.center, x: z.center.x - step } })}
          onPlus={() => interaction.editZone({ center: { ...z.center, x: z.center.x + step } })}
          testID="zone-x"
        />
        <Mini
          label="Back–front"
          value={metres(z.center.z)}
          onMinus={() => interaction.editZone({ center: { ...z.center, z: z.center.z - step } })}
          onPlus={() => interaction.editZone({ center: { ...z.center, z: z.center.z + step } })}
          testID="zone-z"
        />
      </View>
      <View style={styles.actions}>
        <IconButton
          icon="trash"
          label={`Remove ${spec.label.toLowerCase()}`}
          text="Delete"
          showLabel
          onPress={() => interaction.removeSelectedZone()}
          testID="zone-delete"
        />
      </View>
    </View>
  );
};

const offsetText = (offset: number) =>
  offset === 0 ? 'Middle' : `${offset > 0 ? '+' : '−'}${Math.abs(offset).toFixed(1)} m`;

/** The selected door, window or passage. Every control here also works without dragging. */
export const OpeningInspector = () => {
  const interaction = useInteraction();
  const o = useBuilder(interaction.store, s => findOpening(getFloor(s.doc, s.floorId), s.openingId));
  if (!o) {
    return null;
  }
  const spec = openingSpec(o.kind);
  const isWindow = o.kind === 'window';
  return (
    <View testID="opening-inspector">
      <View style={styles.inspectorHead}>
        <View style={styles.flex}>
          <Text style={styles.title} testID="opening-title">
            {describeOpening(o)}
          </Text>
          <Text style={styles.sub}>
            {isWindow
              ? 'Drag it along the walls'
              : 'Drag it along the walls. The shaded floor in front stays free.'}
          </Text>
        </View>
        <IconButton icon="check" label="Done" onPress={() => interaction.selectOpening(null)} testID="opening-done" />
      </View>
      <View style={styles.wrapRow}>
        {WALL_SIDES.map(side => (
          <SmallChip
            key={side}
            label={WALL_LABELS[side]}
            active={o.side === side}
            onPress={() => o.side !== side && interaction.editOpening({ side, offset: 0 })}
            testID={`opening-wall-${side}`}
          />
        ))}
      </View>
      <View style={styles.miniRow}>
        <Mini
          label="Position"
          value={offsetText(o.offset)}
          onMinus={() => interaction.editOpening({ offset: o.offset - 0.1 })}
          onPlus={() => interaction.editOpening({ offset: o.offset + 0.1 })}
          testID="opening-offset"
        />
        <Mini
          label="Width"
          value={`${o.width.toFixed(1)} m`}
          onMinus={() => interaction.editOpening({ width: Math.max(spec.minWidth, o.width - 0.1) })}
          onPlus={() => interaction.editOpening({ width: Math.min(spec.maxWidth, o.width + 0.1) })}
          testID="opening-width"
        />
      </View>
      <View style={[styles.wrapRow, styles.gap14]}>
        {spec.leaves === 1 && (
          <>
            <SmallChip
              label="Hinge left"
              active={o.hinge !== 'right'}
              onPress={() => interaction.editOpening({ hinge: 'left' })}
              testID="opening-hinge-left"
            />
            <SmallChip
              label="Hinge right"
              active={o.hinge === 'right'}
              onPress={() => interaction.editOpening({ hinge: 'right' })}
              testID="opening-hinge-right"
            />
          </>
        )}
        {!isWindow && (
          <Toggle
            label="Guest entrance"
            value={!!o.entrance}
            onChange={v => interaction.editOpening({ entrance: v })}
            testID="opening-entrance"
          />
        )}
      </View>
      <View style={styles.actions}>
        <IconButton
          icon="trash"
          label={`Remove ${spec.label.toLowerCase()}`}
          text="Delete"
          showLabel
          onPress={() => interaction.removeSelectedOpening()}
          testID="opening-delete"
        />
      </View>
    </View>
  );
};

/** A row of material swatches; scrolls sideways when there are many. */
const Swatches = ({
  ids,
  value,
  onChange,
  what,
  testPrefix,
  compact,
}: {
  ids: MaterialId[];
  value: MaterialId;
  onChange: (id: MaterialId) => void;
  what: string;
  testPrefix: string;
  compact?: boolean;
}) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.swatches}
    accessibilityRole="radiogroup"
    accessibilityLabel={what}>
    {ids.map(id => {
      const m = MATERIALS[id];
      const active = value === id;
      return (
        <Pressable
          key={id}
          onPress={() => onChange(id)}
          accessibilityRole="radio"
          accessibilityState={{ checked: active, selected: active }}
          accessibilityLabel={`${m.name} ${what}`}
          testID={`${testPrefix}-${id}`}
          style={styles.swatchWrap}>
          <View
            style={[
              compact ? styles.swatchSmall : styles.swatch,
              { backgroundColor: m.color },
              m.opacity !== undefined && styles.swatchSeeThrough,
              active && styles.swatchActive,
            ]}
          />
          <Text style={[styles.swatchLabel, active && styles.swatchLabelActive]} numberOfLines={1}>
            {m.name}
          </Text>
        </Pressable>
      );
    })}
  </ScrollView>
);

const AVAILABILITY_LABEL: Record<TableAvailability, string> = {
  available: 'Available',
  unavailable: 'Temporarily unavailable',
  maintenance: 'Maintenance',
};

const Toggle = ({ label, value, onChange, testID }: { label: string; value: boolean; onChange: (v: boolean) => void; testID: string }) => (
  <Pressable
    onPress={() => onChange(!value)}
    accessibilityRole="switch"
    accessibilityState={{ checked: value }}
    accessibilityLabel={label}
    testID={testID}
    style={[styles.toggle, value && styles.toggleOn]}>
    <View style={[styles.toggleDot, value && styles.toggleDotOn]} />
    <Text style={[styles.toggleText, value && styles.onAccent]}>{label}</Text>
  </Pressable>
);

const Mini = ({ label, value, onMinus, onPlus, testID }: { label: string; value: string; onMinus: () => void; onPlus: () => void; testID: string }) => (
  <View style={styles.mini}>
    <Text style={styles.miniLabel}>{label}</Text>
    <View style={styles.stepper}>
      <IconButton icon="minus" label={`Decrease ${label}`} onPress={onMinus} testID={`${testID}-minus`} />
      <Text style={styles.stepperValue} testID={testID} accessibilityLabel={`${label} ${value}`}>
        {value}
      </Text>
      <IconButton icon="plus" label={`Increase ${label}`} onPress={onPlus} testID={`${testID}-plus`} />
    </View>
  </View>
);

const SmallChip = ({ label, active, onPress, testID }: { label: string; active?: boolean; onPress: () => void; testID?: string }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="radio"
    accessibilityState={{ checked: !!active, selected: !!active }}
    testID={testID}
    style={[styles.smallChip, active && styles.smallChipOn]}>
    <Text style={[styles.smallChipText, active && styles.onAccent]}>{label}</Text>
  </Pressable>
);

/** Booking attributes of the selected table. The internal id never changes. */
const TableSettings = () => {
  const interaction = useInteraction();
  const { store } = interaction;
  const selected = useBuilder(store, s => getFloor(s.doc, s.floorId).objects.find(o => o.id === s.selectedId));
  const floor = useBuilder(store, s => getFloor(s.doc, s.floorId));
  const combos = useBuilder(store, s => (s.selectedId ? combinationsWith(s.doc, s.selectedId) : []));
  const others = useBuilder(store, s =>
    allTables(s.doc).filter(x => x.floor.id === s.floorId && x.object.id !== s.selectedId),
  );
  const [name, setName] = React.useState(selected?.table?.name ?? '');
  React.useEffect(() => setName(selected?.table?.name ?? ''), [selected?.id, selected?.table?.name]);
  const t = selected?.table;
  if (!selected || !t) {
    return null;
  }
  const set = (patch: Parameters<typeof interaction.updateSelectedTable>[0]) => interaction.updateSelectedTable(patch);
  return (
    <ScrollView style={styles.settings} contentContainerStyle={styles.settingsBody} keyboardShouldPersistTaps="handled" testID="table-settings">
      <View style={styles.rowGap}>
        <TextInput
          value={name}
          onChangeText={setName}
          onEndEditing={() => name !== (t.name ?? '') && set({ name })}
          placeholder="Name (optional), e.g. Window booth"
          placeholderTextColor={UI.dim}
          style={styles.input}
          maxLength={40}
          accessibilityLabel="Table name"
          testID="table-name"
          returnKeyType="done"
        />
      </View>
      <View style={styles.miniRow}>
        <Mini label="Number" value={String(t.number)} onMinus={() => set({ number: t.number - 1 })} onPlus={() => set({ number: t.number + 1 })} testID="table-number" />
        <Mini label="Min guests" value={String(t.minParty)} onMinus={() => set({ minParty: t.minParty - 1 })} onPlus={() => set({ minParty: t.minParty + 1 })} testID="min-party" />
        <Mini label="Max guests" value={String(t.maxParty)} onMinus={() => set({ maxParty: t.maxParty - 1 })} onPlus={() => set({ maxParty: t.maxParty + 1 })} testID="max-party" />
      </View>
      <Text style={styles.note}>
        {t.minPartyCustom ? 'Minimum set by you.' : 'Minimum follows the chairs (half, rounded up).'} {floor.kind === 'terrace' ? 'Outdoor table (terrace).' : floor.kind === 'vip' ? 'In the VIP room.' : 'Indoor table.'}
      </Text>
      <View style={styles.wrapRow}>
        <Toggle label="Online booking" value={t.reservable} onChange={v => set({ reservable: v })} testID="toggle-reservable" />
        <Toggle label="VIP" value={t.vip} onChange={v => set({ vip: v })} testID="toggle-vip" />
        <Toggle label="Step-free access" value={t.accessible} onChange={v => set({ accessible: v })} testID="toggle-accessible" />
      </View>
      <Text style={styles.sectionLabel}>Type</Text>
      <View style={styles.wrapRow}>
        {TABLE_CATEGORIES.map(c => (
          <SmallChip key={c.id} label={c.label} active={t.category === c.id} onPress={() => set({ category: c.id })} testID={`category-${c.id}`} />
        ))}
      </View>
      <Text style={styles.sectionLabel}>Availability</Text>
      <View style={styles.wrapRow}>
        {(Object.keys(AVAILABILITY_LABEL) as TableAvailability[]).map(a => (
          <SmallChip key={a} label={AVAILABILITY_LABEL[a]} active={t.availability === a} onPress={() => set({ availability: a })} testID={`availability-${a}`} />
        ))}
      </View>
      <Text style={styles.note}>Unavailable tables leave online booking; existing bookings stay.</Text>
      <Text style={styles.sectionLabel}>Combine for larger parties</Text>
      {combos.map(c => (
        <View key={c.id} style={styles.comboRow}>
          <Text style={styles.comboText}>
            {c.name} · {c.minParty}–{c.maxParty} guests
          </Text>
          <IconButton icon="trash" label={`Remove combination ${c.name}`} onPress={() => interaction.removeCombination(c.id)} testID={`combo-remove-${c.id}`} />
        </View>
      ))}
      <View style={styles.wrapRow}>
        {others.length === 0 ? (
          <Text style={styles.note}>Add another table in this room to combine them.</Text>
        ) : (
          others
            .filter(o => !combos.some(c => c.tableIds.includes(o.object.id)))
            .slice(0, 10)
            .map(o => (
              <SmallChip key={o.object.id} label={`+ T${o.table.number}`} onPress={() => interaction.combineSelectedWith(o.object.id)} testID={`combine-${o.table.number}`} />
            ))
        )}
      </View>
    </ScrollView>
  );
};

// ----- room panel --------------------------------------------------------------

export const RoomPanel = () => {
  const interaction = useInteraction();
  const room = useBuilder(interaction.store, s => getFloor(s.doc, s.floorId).room);
  const floor = useBuilder(interaction.store, s => getFloor(s.doc, s.floorId));
  const floorCount = useBuilder(interaction.store, s => s.doc.floors.length);
  const [adding, setAdding] = React.useState(false);
  const step = 0.5;
  return (
    <ScrollView style={styles.settings} contentContainerStyle={styles.settingsBody} testID="room-panel">
      <LayoutHints />
      <Text style={[styles.title, styles.gap14]}>
        {floor.name} · {FLOOR_KINDS.find(k => k.id === floor.kind)?.label}
      </Text>
      <Text style={styles.sub}>
        {room.width} × {room.length} m · ceiling {room.wallHeight} m
      </Text>
      <View style={styles.miniRow}>
        <Mini
          label="Width"
          value={`${room.width} m`}
          onMinus={() => interaction.resizeRoom(Math.max(ROOM_LIMITS.width.min, room.width - step), room.length)}
          onPlus={() => interaction.resizeRoom(Math.min(ROOM_LIMITS.width.max, room.width + step), room.length)}
          testID="room-width"
        />
        <Mini
          label="Length"
          value={`${room.length} m`}
          onMinus={() => interaction.resizeRoom(room.width, Math.max(ROOM_LIMITS.length.min, room.length - step))}
          onPlus={() => interaction.resizeRoom(room.width, Math.min(ROOM_LIMITS.length.max, room.length + step))}
          testID="room-length"
        />
      </View>
      <View style={styles.miniRow}>
        <Mini
          label="Ceiling"
          value={metres(room.wallHeight)}
          onMinus={() => interaction.setCeilingHeight(Math.max(ROOM_LIMITS.wallHeight.min, room.wallHeight - ROOM_LIMITS.wallHeight.step))}
          onPlus={() => interaction.setCeilingHeight(Math.min(ROOM_LIMITS.wallHeight.max, room.wallHeight + ROOM_LIMITS.wallHeight.step))}
          testID="room-height"
        />
        <View style={styles.mini} />
      </View>
      <Text style={[styles.stepperLabel, styles.gap14]}>Floor</Text>
      <Swatches
        ids={FLOOR_MATERIALS}
        value={room.floorMaterial}
        onChange={id => interaction.setFloorMaterial(id)}
        what="floor"
        testPrefix="floor"
      />
      <Text style={[styles.stepperLabel, styles.gap14]}>Walls</Text>
      <Swatches
        ids={WALL_MATERIALS}
        value={room.wallMaterial}
        onChange={id => interaction.setWallMaterial(id)}
        what="walls"
        testPrefix="wall"
      />
      <Text style={[styles.stepperLabel, styles.gap14]}>Doors and windows</Text>
      <View style={styles.wrapRow}>
        {OPENING_KINDS.map(kind => (
          <SmallChip
            key={kind}
            label={`+ ${OPENING_SPECS[kind].label}`}
            onPress={() => interaction.addOpening(kind)}
            testID={`add-${kind}`}
          />
        ))}
      </View>
      {openingsOf(floor).length > 0 && (
        <View style={styles.wrapRow}>
          {openingsOf(floor).map((o, i) => (
            <SmallChip
              key={o.id}
              label={describeOpening(o)}
              onPress={() => interaction.selectOpening(o.id)}
              testID={`opening-${i}`}
            />
          ))}
        </View>
      )}
      <Text style={[styles.stepperLabel, styles.gap14]}>Areas</Text>
      <View style={styles.wrapRow}>
        {ZONE_KINDS.map(kind => (
          <SmallChip
            key={kind}
            label={`+ ${ZONE_SPECS[kind].label}`}
            onPress={() => interaction.addZone(kind)}
            testID={`add-zone-${kind}`}
          />
        ))}
      </View>
      {zonesOf(floor).length > 0 && (
        <View style={styles.wrapRow}>
          {zonesOf(floor).map((z, i) => (
            <SmallChip
              key={z.id}
              label={zoneSpec(z.kind).label}
              onPress={() => interaction.selectZone(z.id)}
              testID={`zone-${i}`}
            />
          ))}
        </View>
      )}
      <Text style={[styles.stepperLabel, styles.gap14]}>Rooms</Text>
      {adding ? (
        <View style={styles.wrapRow}>
          {FLOOR_KINDS.map(k => (
            <SmallChip
              key={k.id}
              label={`+ ${k.label}`}
              onPress={() => {
                setAdding(false);
                interaction.addRoom({ name: k.label, kind: k.id as FloorKind, width: k.id === 'terrace' ? 12 : 8, length: k.id === 'terrace' ? 8 : 8 });
              }}
              testID={`add-room-${k.id}`}
            />
          ))}
          <SmallChip label="Cancel" onPress={() => setAdding(false)} />
        </View>
      ) : (
        <View style={styles.wrapRow}>
          <SmallChip label="+ Add room or terrace" onPress={() => setAdding(true)} testID="add-room" />
          {floorCount > 1 && (
            <SmallChip label="Remove this room" onPress={() => interaction.removeRoom()} testID="remove-room" />
          )}
        </View>
      )}
    </ScrollView>
  );
};

/**
 * Plain hints about the plan (tight gaps, no accessible table, …). Tapping
 * one selects the item it is about. Hints, never a compliance check.
 */
export const LayoutHints = () => {
  const interaction = useInteraction();
  const { store } = interaction;
  const doc = useBuilder(store, s => s.doc);
  const hints = React.useMemo(() => layoutSuggestions(doc, 3), [doc]);
  const select = (id: string | undefined) => {
    const floor = id ? doc.floors.find(f => f.objects.some(o => o.id === id)) : undefined;
    if (!id || !floor) {
      return;
    }
    store.set({ floorId: floor.id, selectedId: id });
    interaction.scene?.focusOn(id);
  };
  return (
    <View testID="layout-hints">
      <Text style={styles.stepperLabel}>Layout hints</Text>
      {hints.length === 0 ? (
        <Text style={[styles.sub, styles.gap8]} testID="layout-hints-none">
          Nothing to flag right now.
        </Text>
      ) : (
        hints.map(h => (
          <Pressable
            key={h.id}
            onPress={() => select(h.objectIds[0])}
            disabled={!h.objectIds.length}
            accessibilityRole={h.objectIds.length ? 'button' : 'text'}
            accessibilityHint={h.objectIds.length ? 'Selects the item' : undefined}
            testID={`hint-${h.kind}`}
            style={styles.hintRow}>
            <View style={styles.hintDot} />
            <Text style={styles.hintText}>{h.message}</Text>
          </Pressable>
        ))
      )}
      <Text style={styles.disclaimer}>{SUGGESTIONS_DISCLAIMER}</Text>
    </View>
  );
};

/**
 * Themes and lighting moods. Both change how the restaurant looks, never its
 * tables or bookings, and each is one undo step.
 */
export const StylePanel = () => {
  const interaction = useInteraction();
  const theme = useBuilder(interaction.store, s => s.doc.theme);
  const preset = useBuilder(interaction.store, s => s.doc.environment.preset);
  return (
    <ScrollView style={styles.settings} contentContainerStyle={styles.settingsBody} testID="style-panel">
      <Text style={styles.stepperLabel}>Themes</Text>
      <Text style={styles.sub}>Floors, walls, finishes and lighting. Tables and bookings stay as they are.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.themeRow}>
        {THEMES.map(t => {
          const active = theme === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => interaction.applyTheme(t.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${t.name} theme`}
              testID={`theme-${t.id}`}
              style={[styles.themeCard, active && styles.themeCardActive]}>
              <View style={styles.themeSwatches}>
                {[t.floor, t.walls, t.finishes.tables, t.finishes.sofa].map((m, i) => (
                  <View key={i} style={[styles.themeChip, { backgroundColor: MATERIALS[m].color }]} />
                ))}
              </View>
              <Text style={[styles.themeName, active && styles.swatchLabelActive]} numberOfLines={2}>
                {t.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Text style={[styles.stepperLabel, styles.gap14]}>Lighting</Text>
      <View style={styles.wrapRow}>
        <SmallChip
          label="Plain"
          active={!preset}
          onPress={() => interaction.setEnvironmentPreset(null)}
          testID="light-plain"
        />
        {ENVIRONMENT_PRESETS.map(p => (
          <SmallChip
            key={p.id}
            label={p.name}
            active={preset === p.id}
            onPress={() => interaction.setEnvironmentPreset(p.id)}
            testID={`light-${p.id}`}
          />
        ))}
      </View>
    </ScrollView>
  );
};

/** Room tabs, shown when the restaurant has more than one room. */
export const FloorTabs = () => {
  const interaction = useInteraction();
  const floors = useBuilder(interaction.store, s => s.doc.floors.map(f => `${f.id}|${f.name}|${f.kind}`).join(','));
  const current = useBuilder(interaction.store, s => s.floorId);
  const list = floors.split(',').map(x => {
    const [id, name, kind] = x.split('|');
    return { id, name, kind };
  });
  if (list.length < 2) {
    return null;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.floorTabs} testID="floor-tabs">
      {list.map(f => (
        <SmallChip
          key={f.id}
          label={f.kind === 'terrace' ? `${f.name} ☀︎` : f.kind === 'vip' ? `${f.name} ★` : f.name}
          active={f.id === current}
          onPress={() => interaction.switchFloor(f.id)}
          testID={`floor-tab-${f.name}`}
        />
      ))}
    </ScrollView>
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
  hintRow: { flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'flex-start' },
  hintDot: { width: 6, height: 6, borderRadius: 3, marginTop: 7, backgroundColor: UI.accent },
  hintText: { flex: 1, color: UI.text, fontFamily: UI.font, fontSize: 13, lineHeight: 19 },
  disclaimer: { color: UI.dim, fontFamily: UI.font, fontSize: 11, marginTop: 8 },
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
  tabsScroll: { flexGrow: 0, marginBottom: 10 },
  tabs: { flexDirection: 'row', gap: 6 },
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
  swatches: { flexDirection: 'row', gap: 10, marginTop: 8, paddingRight: 8 },
  swatchSmall: { width: 34, height: 34, borderRadius: 10, borderWidth: 2, borderColor: 'transparent' },
  swatchSeeThrough: { opacity: 0.6 },
  swatchLabelActive: { color: UI.text },
  themeRow: { flexDirection: 'row', gap: 10, marginTop: 10, paddingRight: 8 },
  themeCard: { width: 96, padding: 8, borderRadius: 14, backgroundColor: UI.raised, borderWidth: 2, borderColor: 'transparent' },
  themeCardActive: { borderColor: UI.accent },
  themeSwatches: { flexDirection: 'row', height: 36, borderRadius: 8, overflow: 'hidden' },
  themeChip: { flex: 1 },
  themeName: { color: UI.dim, fontFamily: UI.medium, fontSize: 12, marginTop: 6, minHeight: 30 },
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
  settings: { maxHeight: 340 },
  settingsBody: { paddingBottom: 6 },
  rowGap: { marginBottom: 10 },
  input: { backgroundColor: UI.raised, borderRadius: 14, paddingHorizontal: 14, height: 44, color: UI.text, fontFamily: UI.medium, fontSize: 14 },
  miniRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  mini: { flex: 1 },
  miniLabel: { color: UI.dim, fontFamily: UI.font, fontSize: 11, marginBottom: 6 },
  note: { color: UI.dim, fontFamily: UI.font, fontSize: 11, marginTop: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  sectionLabel: { color: UI.text, fontFamily: UI.medium, fontSize: 13, marginTop: 14 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: UI.raised, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  toggleOn: { backgroundColor: UI.accent },
  toggleDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: UI.dim },
  toggleDotOn: { backgroundColor: '#1D1D1F' },
  toggleText: { color: UI.text, fontFamily: UI.medium, fontSize: 12 },
  smallChip: { backgroundColor: UI.raised, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 7 },
  smallChipOn: { backgroundColor: UI.accent },
  smallChipText: { color: UI.text, fontFamily: UI.medium, fontSize: 12 },
  comboRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  comboText: { color: UI.text, fontFamily: UI.font, fontSize: 13 },
  floorTabs: { gap: 8, paddingTop: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  saveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  saveText: { color: UI.dim, fontFamily: UI.font, fontSize: 12 },
});
