import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CommonActions, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useSessionUser } from '@features/session';
import { allTables, getFloor, tableLabel } from '@features/layout-engine';
import { BookingError, deviceTimeZone, Hold, Reservation, TableOption, zonedNow } from '@features/booking';
import { changeFeed, guestRepository, GuestTableState } from '@features/restaurants';
import { FloorViewer, TableMarker } from '@features/restaurant-builder';
import { useResource } from '@hooks/useResource';
import { AppTab, PrivateScreen, PrivateTabs } from '@app/navigation/constants';
import { dateLabel, partyLabel } from '../query';
import { G, GButton, GChip, GError, GLoading, Tag } from '../components/ui';

/** Guest colours: free tables that fit, the chosen one, and everything else muted. */
const MARK = {
  fits: { color: '#34C77B' } as TableMarker,
  vip: { color: '#F8C102' } as TableMarker,
  chosen: { color: '#3D8BFF', emphasis: true } as TableMarker,
  taken: { color: '#818181', strength: 0.2 } as TableMarker,
  other: { color: '#C9C9CB', strength: 0.12 } as TableMarker,
};

const tick = () => Haptics.selectionAsync().catch(() => {});
const refuse = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

const optionTestId = (o: TableOption) => `option-${o.tables.map(t => t.number).join('-')}`;
const mmss = (ms: number) => {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

interface Params {
  restaurantId: string;
  date: string;
  start: string;
  partySize: number;
}

/**
 * Choose a table (3D or list), hold it for a few minutes, then confirm.
 * The hold reserves the table against other guests while this guest decides.
 */
const BookingScreen = () => {
  const user = useSessionUser();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const p: Params = route.params;
  const q = useMemo(() => ({ date: p.date, start: p.start, partySize: p.partySize }), [p.date, p.start, p.partySize]);

  const [view, setView] = useState<'3d' | 'list'>('3d');
  const [floorId, setFloorId] = useState<string | undefined>(undefined);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [hold, setHold] = useState<Hold | null>(null);
  /** The option that was held; it drops out of `options` once held, because it is no longer free. */
  const [held, setHeld] = useState<TableOption | null>(null);
  const [done, setDone] = useState<Reservation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [now, setNow] = useState(Date.now());
  const holdRef = useRef<Hold | null>(null);
  holdRef.current = done ? null : hold;

  // Screen reader users start on the list; the 3D view is not navigable by touch exploration.
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled()
      .then(on => on && setView('list'))
      .catch(() => {});
  }, []);

  const subscribe = useCallback(
    (onChange: () => void) =>
      changeFeed.subscribe(e => {
        if (e.restaurantId === p.restaurantId && e.kind !== 'restaurant') {
          onChange();
        }
      }),
    [p.restaurantId],
  );
  const res = useResource(
    async () => {
      const [info, tables] = await Promise.all([
        guestRepository.getPublished(p.restaurantId),
        guestRepository.tables(p.restaurantId, q),
      ]);
      return { ...info, ...tables };
    },
    [p.restaurantId, q],
    subscribe,
  );
  const data = res.data;
  const options = useMemo(() => data?.options ?? [], [data]);
  const selected = options.find(o => o.key === selectedKey) ?? null;
  const chosen = hold ? held : selected;

  // Best fit is preselected once, so "Hold" works without touching the plan.
  const preselected = useRef(false);
  useEffect(() => {
    if (!preselected.current && options.length) {
      preselected.current = true;
      setSelectedKey(options[0].key);
    }
  }, [options]);

  // If another guest takes the chosen table, say so instead of silently switching.
  useEffect(() => {
    if (selectedKey && data && !hold && !options.some(o => o.key === selectedKey)) {
      setSelectedKey(null);
      setNotice('That table was just taken. Pick another one.');
    }
  }, [data, options, selectedKey, hold]);

  // Release an unconfirmed hold when the guest leaves.
  useEffect(
    () => () => {
      const h = holdRef.current;
      if (h && user) {
        guestRepository.releaseHold(user, p.restaurantId, h.id).catch(() => {});
      }
    },
    [user, p.restaurantId],
  );

  // Countdown while holding.
  useEffect(() => {
    if (!hold || done) {
      return;
    }
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [hold, done]);
  const remaining = hold ? new Date(hold.expiresAt).getTime() - now : 0;
  useEffect(() => {
    if (hold && !done && remaining <= 0) {
      setHold(null);
      setError('Your hold expired. The table is free for others again; pick a table to try again.');
      res.reload();
    }
  }, [hold, done, remaining, res]);

  const floors = data?.layout.floors ?? [];
  const floor = data ? getFloor(data.layout, floorId) : null;

  const markers = useMemo(() => {
    const m = new Map<string, TableMarker>();
    if (!data) {
      return m;
    }
    const fitting = new Set(options.flatMap(o => o.tableIds));
    const mine = new Set(chosen?.tableIds ?? []);
    for (const { object, table } of allTables(data.layout)) {
      const state: GuestTableState = data.states[object.id] ?? 'unavailable';
      m.set(
        object.id,
        mine.has(object.id)
          ? MARK.chosen
          : fitting.has(object.id)
            ? table.vip
              ? MARK.vip
              : MARK.fits
            : state === 'reserved'
              ? MARK.taken
              : MARK.other,
      );
    }
    return m;
  }, [data, options, chosen]);

  const pickTable = (tableId: string | null) => {
    if (!tableId || !data || hold) {
      return;
    }
    // Prefer the table on its own; fall back to a combination that includes it.
    const own = options.find(o => o.kind === 'table' && o.tableIds[0] === tableId);
    const combo = options.find(o => o.tableIds.includes(tableId));
    const pick = own ?? combo;
    const t = allTables(data.layout).find(x => x.object.id === tableId);
    if (pick) {
      setSelectedKey(pick.key);
      setNotice(null);
      tick();
      return;
    }
    refuse();
    const label = t ? tableLabel(t.table) : 'This table';
    const state = data.states[tableId];
    setNotice(
      state === 'reserved'
        ? `${label} is reserved at ${q.start}.`
        : state === 'unavailable'
          ? `${label} cannot be booked online.`
          : `${label} does not fit a party of ${q.partySize}.`,
    );
  };

  const holdIt = async () => {
    if (!user || !selected) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const h = await guestRepository.createHold(user, p.restaurantId, {
        ...q,
        tableIds: selected.tableIds,
        idempotencyKey: `${user.id}:${p.restaurantId}:${q.date}:${q.start}:${selected.key}:${Date.now()}`,
      });
      setNow(Date.now());
      setHeld(selected);
      setHold(h);
      success();
    } catch (e: any) {
      refuse();
      setError(e instanceof BookingError || e?.message ? e.message : 'Could not hold the table');
      res.reload();
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!user || !hold) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await guestRepository.confirmHold(user, p.restaurantId, hold.id, note.trim() || undefined);
      setDone(r);
      success();
    } catch (e: any) {
      refuse();
      setError(e?.message ?? 'Could not confirm the booking');
      if (e instanceof BookingError && (e.code === 'holdExpired' || e.code === 'holdNotFound')) {
        setHold(null);
        res.reload();
      }
    } finally {
      setBusy(false);
    }
  };

  const changeTable = async () => {
    if (user && hold) {
      await guestRepository.releaseHold(user, p.restaurantId, hold.id).catch(() => {});
    }
    setHold(null);
    res.reload();
  };

  const leave = () => {
    if (hold && !done) {
      Alert.alert('Leave without booking?', 'Your held table will be released.', [
        { text: 'Stay', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: () => navigation.goBack() },
      ]);
      return;
    }
    navigation.goBack();
  };

  const openMyBookings = () =>
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [
          {
            name: PrivateTabs,
            state: { routes: [{ name: AppTab.RESERVED, params: { screen: PrivateScreen.RESERVED } }] },
          },
        ],
      }),
    );

  const r = data?.restaurant;
  const today = zonedNow(new Date(), deviceTimeZone()).date;

  if (done && r) {
    return (
      <View style={[s.root, s.doneRoot, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]} testID="booking-confirmed">
        <Text style={s.doneTitle} accessibilityRole="header">
          You're booked
        </Text>
        <Text style={s.doneBody}>
          {r.name}
          {'\n'}
          {dateLabel(done.date, today)} at {done.start} · {partyLabel(done.partySize)}
          {'\n'}
          {done.tables.map(t => t.label).join(' + ')}
        </Text>
        <Text style={s.small}>Booking reference {done.id.slice(-6).toUpperCase()}</Text>
        <View style={s.doneActions}>
          <GButton label="See my bookings" onPress={openMyBookings} testID="go-my-bookings" />
          <GButton label="Done" kind="secondary" onPress={() => navigation.popToTop()} testID="booking-done" />
        </View>
      </View>
    );
  }

  return (
    <View style={[s.root, { paddingTop: insets.top }]} testID="booking-screen">
      <View style={s.topBar}>
        <Pressable onPress={leave} accessibilityRole="button" accessibilityLabel="Back" testID="booking-back" hitSlop={10} style={s.back}>
          <Text style={s.backText}>‹ Back</Text>
        </Pressable>
        <View style={s.flex}>
          <Text style={s.title} numberOfLines={1}>
            {r?.name ?? 'Choose a table'}
          </Text>
          <Text style={s.small} testID="booking-summary">
            {partyLabel(q.partySize)} · {dateLabel(q.date, today)} · {q.start}
          </Text>
        </View>
      </View>

      {res.status === 'loading' && <GLoading label="Loading tables…" />}
      {res.status === 'error' && (
        <View style={s.pad}>
          <GError message={res.error ?? 'Could not load tables'} onRetry={res.reload} testID="booking-error" />
        </View>
      )}

      {data && (
        <>
          <View style={s.toggles}>
            <GChip label="3D" selected={view === '3d'} onPress={() => setView('3d')} testID="view-3d" accessibilityLabel="3D floor plan" />
            <GChip label="List" selected={view === 'list'} onPress={() => setView('list')} testID="view-list" accessibilityLabel="Table list" />
            {floors.length > 1 &&
              view === '3d' &&
              floors.map(f => (
                <GChip key={f.id} label={f.name} selected={f.id === floor?.id} onPress={() => setFloorId(f.id)} testID={`guest-floor-${f.name}`} />
              ))}
          </View>

          {options.length === 0 && !hold && (
            <View style={s.pad}>
              <Text style={s.empty} testID="no-tables">
                No table fits {partyLabel(q.partySize)} at {q.start}. Go back to pick another time.
              </Text>
            </View>
          )}

          {view === '3d' ? (
            <View style={s.viewer}>
              <FloorViewer
                layout={data.layout}
                floorId={floor?.id}
                markers={markers}
                selectedId={chosen?.tableIds[0] ?? null}
                onSelect={pickTable}
                camera="guest"
                testID="guest-viewer"
                accessibilityLabel="3D floor plan. Tap a green table to choose it. The list view has the same tables."
              />
              <View style={s.legend} pointerEvents="none">
                <Legend color={MARK.fits.color} label="Free" />
                <Legend color={MARK.vip.color} label="VIP" />
                <Legend color={MARK.chosen.color} label="Yours" />
                <Legend color={MARK.taken.color} label="Taken" />
                <Legend color={MARK.other.color} label={`Not for ${q.partySize}`} />
              </View>
            </View>
          ) : (
            <ScrollView style={s.list} contentContainerStyle={s.listContent}>
              {(hold && held ? [held] : options).map((o, i) => (
                <Pressable
                  key={o.key}
                  onPress={() => {
                    if (!hold) {
                      setSelectedKey(o.key);
                      setNotice(null);
                      tick();
                    }
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: hold ? true : o.key === selectedKey, disabled: !!hold }}
                  accessibilityLabel={`${o.label}, ${o.seats} seats${o.vip ? ', VIP' : ''}${o.outdoor ? ', outdoor' : ''}${o.accessible ? ', accessible' : ''}${!hold && i === 0 ? ', best fit' : ''}`}
                  testID={optionTestId(o)}
                  style={[s.option, (hold || o.key === selectedKey) && s.optionOn]}>
                  <View style={s.flex}>
                    <Text style={s.optionName}>{o.label}</Text>
                    <Text style={s.small}>{o.seats} seats</Text>
                  </View>
                  {!hold && i === 0 && <Tag label="Best fit" tone="good" />}
                  {o.vip && <Tag label="VIP" tone="accent" />}
                  {o.outdoor && <Tag label="Outdoor" />}
                  {o.accessible && <Tag label="Accessible" />}
                </Pressable>
              ))}
            </ScrollView>
          )}

          <View style={[s.panel, { paddingBottom: insets.bottom + 12 }]}>
            {notice && (
              <Text style={s.notice} accessibilityLiveRegion="polite" testID="booking-notice">
                {notice}
              </Text>
            )}
            {error && <GError message={error} testID="booking-action-error" />}

            {!user && (
              <Text style={s.notice} testID="booking-needs-account">
                Booking needs a guest account. Sign out from My bookings and sign in as a guest.
              </Text>
            )}

            {user && selected && !hold && (
              <>
                <View style={s.selRow}>
                  <View style={s.flex}>
                    <Text style={s.selName} testID="selected-table">
                      {selected.label}
                    </Text>
                    <Text style={s.small}>
                      {selected.seats} seats{selected.key === options[0]?.key ? ' · Best fit for your party' : ''}
                    </Text>
                  </View>
                  {selected.vip && <Tag label="VIP" tone="accent" />}
                  {selected.accessible && <Tag label="Accessible" />}
                </View>
                <View style={s.row}>
                  {options[0] && selected.key !== options[0].key && (
                    <GButton
                      label="Best table"
                      kind="secondary"
                      onPress={() => {
                        setSelectedKey(options[0].key);
                        tick();
                      }}
                      testID="pick-best"
                      style={s.flex}
                    />
                  )}
                  <GButton label="Hold this table" onPress={holdIt} busy={busy} testID="hold-table" style={s.flex} />
                </View>
              </>
            )}

            {hold && (
              <>
                <Text style={s.selName} testID="held-table">
{held?.label ?? 'Your table'} is held for you
                </Text>
                <Text style={s.small} testID="hold-countdown" accessibilityLiveRegion="polite">
                  Confirm within {mmss(remaining)}
                </Text>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Note for the restaurant (optional)"
                  placeholderTextColor={G.dim}
                  maxLength={200}
                  style={s.input}
                  testID="booking-note"
                  accessibilityLabel="Note for the restaurant"
                />
                <View style={s.row}>
                  <GButton label="Change table" kind="secondary" onPress={changeTable} disabled={busy} testID="release-hold" style={s.flex} />
                  <GButton label="Confirm booking" onPress={confirm} busy={busy} testID="confirm-booking" style={s.flex} />
                </View>
              </>
            )}
          </View>
        </>
      )}
    </View>
  );
};

const Legend = ({ color, label }: { color: string; label: string }) => (
  <View style={s.legendItem}>
    <View style={[s.legendDot, legendColor(color)]} />
    <Text style={s.legendText}>{label}</Text>
  </View>
);

/** The legend swatch is data (a marker colour), so it is computed. */
const legendColor = (backgroundColor: string) => ({ backgroundColor });

export default BookingScreen;

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: G.bg },
  flex: { flex: 1 },
  pad: { paddingHorizontal: 20 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12, paddingVertical: 6 },
  back: { minHeight: 44, justifyContent: 'center' },
  backText: { fontFamily: G.medium, fontSize: 17, color: G.ink },
  title: { fontFamily: G.bold, fontSize: 18, color: G.ink },
  small: { fontFamily: G.font, fontSize: 13, color: G.dim },
  toggles: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 8, flexWrap: 'wrap' },
  viewer: { flex: 1, backgroundColor: G.soft },
  legend: {
    position: 'absolute',
    left: 12,
    top: 12,
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontFamily: G.medium, fontSize: 12, color: G.ink },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 16, gap: 8, paddingBottom: 12 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 14,
    backgroundColor: G.soft,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionOn: { borderColor: G.ink, backgroundColor: G.bg },
  optionName: { fontFamily: G.bold, fontSize: 16, color: G.ink },
  empty: { fontFamily: G.font, color: G.dim, paddingVertical: 12 },
  panel: { paddingHorizontal: 16, paddingTop: 12, gap: 10, borderTopWidth: 1, borderTopColor: G.line, backgroundColor: G.bg },
  notice: { fontFamily: G.medium, color: G.ink },
  selRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  selName: { fontFamily: G.bold, fontSize: 17, color: G.ink },
  row: { flexDirection: 'row', gap: 10 },
  input: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: G.soft,
    paddingHorizontal: 12,
    fontFamily: G.font,
    color: G.ink,
  },
  doneRoot: { paddingHorizontal: 24, gap: 14 },
  doneTitle: { fontFamily: G.bold, fontSize: 30, color: G.ink },
  doneBody: { fontFamily: G.medium, fontSize: 17, color: G.ink, lineHeight: 26 },
  doneActions: { gap: 10, marginTop: 20 },
});
