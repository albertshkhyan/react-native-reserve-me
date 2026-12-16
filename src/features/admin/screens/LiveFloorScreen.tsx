import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSessionUser } from '@features/session';
import { allTables, getFloor, tableLabel } from '@features/layout-engine';
import { hhmm, LiveTable, LiveTableState, STATUS_LABEL, toMinutes } from '@features/booking';
import { changeFeed, layoutRepository, reservationRepository } from '@features/restaurants';
import { FloorViewer, TableMarker } from '@features/restaurant-builder';
import { useResource } from '@hooks/useResource';
import { Button, C, Card, Chip, ErrorState, Loading, Pill, SampleBadge, StaleBanner } from '../components/kit';
import { ReservationActions } from '../components/ReservationActions';
import { StaffBookingForm } from '../components/StaffBookingForm';
import { useAdmin } from '../AdminContext';

export const LIVE_STATE: Record<LiveTableState, { label: string; color: string }> = {
  available: { label: 'Available', color: '#34C77B' },
  arriving: { label: 'Arriving soon', color: '#3D8BFF' },
  reserved: { label: 'Due now', color: '#F5A524' },
  seated: { label: 'Seated', color: '#8B5CF6' },
  cleaning: { label: 'Needs cleaning', color: '#A8ADB1' },
  blocked: { label: 'Blocked', color: '#F04438' },
  unavailable: { label: 'Not bookable', color: '#5B5F66' },
};

const ORDER: LiveTableState[] = ['seated', 'reserved', 'arriving', 'available', 'cleaning', 'blocked', 'unavailable'];

/**
 * Live floor: every table's state now, from real bookings and staff actions.
 * Colours and counts are derived from the reservation data; nothing is
 * estimated, and no money figures exist because no payments are recorded.
 */
const LiveFloorScreen = () => {
  const user = useSessionUser();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { items } = useAdmin();
  const restaurantId: string = route.params?.restaurantId;
  const restaurant = items.find(i => i.restaurant.id === restaurantId)?.restaurant;
  const [selected, setSelected] = useState<string | null>(null);
  const [floorId, setFloorId] = useState<string | undefined>(undefined);
  const [view, setView] = useState<'3d' | 'list'>('3d');
  const [walkIn, setWalkIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const subscribe = useCallback(
    (onChange: () => void) =>
      changeFeed.subscribe(e => {
        if (e.restaurantId === restaurantId) {
          onChange();
        }
      }),
    [restaurantId],
  );
  const res = useResource(
    user
      ? async () => {
          const [layout, live, now] = await Promise.all([
            layoutRepository.load(user, restaurantId),
            reservationRepository.live(user, restaurantId),
            reservationRepository.localNow(user, restaurantId),
          ]);
          const today = await reservationRepository.list(user, restaurantId, now.date, now.date);
          return { layout, live, now, today };
        }
      : null,
    [user?.id, restaurantId],
    subscribe,
  );
  // States change with the clock too (arrivals, overruns): refresh every minute.
  useEffect(() => {
    const t = setInterval(() => res.reload(), 60000);
    return () => clearInterval(t);
  }, [res.reload]);

  const data = res.data;
  const markers = useMemo(() => {
    const m = new Map<string, TableMarker>();
    data?.live.forEach((v, id) => m.set(id, { color: LIVE_STATE[v.state].color, emphasis: id === selected }));
    return m;
  }, [data, selected]);

  const counts = useMemo(() => {
    const c: Record<LiveTableState, number> = { available: 0, arriving: 0, reserved: 0, seated: 0, cleaning: 0, blocked: 0, unavailable: 0 };
    data?.live.forEach(v => c[v.state]++);
    return c;
  }, [data]);

  if (!user) {
    return null;
  }
  if (res.status === 'loading') {
    return (
      <View style={[s.root, { paddingTop: insets.top + 12 }]}>
        <Loading label="Opening live floor…" />
      </View>
    );
  }
  if (res.status === 'error' || !data || !data.layout) {
    return (
      <View style={[s.root, s.pad, { paddingTop: insets.top + 12 }]}>
        <ErrorState title="Could not open the live floor" message={res.error ?? 'No floor plan'} onRetry={res.reload} />
        <Button label="Back" kind="secondary" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const layout = data.layout;
  const floor = getFloor(layout, floorId);
  const tables = allTables(layout);
  const seats = tables.reduce((n, t) => n + t.table.chairCount, 0);
  const seatedGuests = data.today.filter(r => r.status === 'seated').reduce((n, r) => n + r.partySize, 0);
  const nowMin = data.now.minutes;
  const arrivals = data.today
    .filter(r => r.status === 'confirmed' && toMinutes(r.start) >= nowMin - 30 && toMinutes(r.start) <= nowMin + 120)
    .slice(0, 6);
  const sel = selected ? data.live.get(selected) : undefined;
  const selTable = selected ? tables.find(t => t.object.id === selected) : undefined;

  const tableOps = async (patch: Parameters<typeof reservationRepository.setTableOps>[3]) => {
    if (!selected) {
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await reservationRepository.setTableOps(user, restaurantId, selected, patch);
    } catch (e: any) {
      setActionError(e?.message ?? 'That did not work');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={s.root} testID="live-floor">
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <View style={s.row}>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back" testID="live-back" style={s.back}>
            <Text style={s.backText}>‹</Text>
          </Pressable>
          <View style={s.flex}>
            <Text style={s.title} numberOfLines={1}>
              Live floor · {hhmm(nowMin)}
            </Text>
            <Text style={s.sub} numberOfLines={1}>
              {restaurant?.name}
              {data.now.approximate ? ' · device time' : ''}
            </Text>
          </View>
          {restaurant?.isSample && <SampleBadge />}
        </View>
        <View style={s.metrics} accessible accessibilityLabel={`${seatedGuests} of ${seats} seats occupied. ${counts.available} tables available.`} testID="live-metrics">
          <Metric label="Seated guests" value={`${seatedGuests}/${seats}`} />
          <Metric label="Available" value={counts.available} />
          <Metric label="Due / soon" value={counts.reserved + counts.arriving} />
          <Metric label="Cleaning" value={counts.cleaning} />
        </View>
        <View style={s.row}>
          <Chip label="3D floor" selected={view === '3d'} onPress={() => setView('3d')} testID="live-view-3d" />
          <Chip label="List" selected={view === 'list'} onPress={() => setView('list')} testID="live-view-list" />
          {layout.floors.length > 1 &&
            layout.floors.map(f => (
              <Chip key={f.id} label={f.name} selected={f.id === floor.id} onPress={() => setFloorId(f.id)} />
            ))}
        </View>
      </View>
      {res.stale && res.error && (
        <View style={s.pad}>
          <StaleBanner message={res.error} onRetry={res.reload} />
        </View>
      )}

      {view === '3d' ? (
        <View style={s.viewer}>
          <FloorViewer
            layout={layout}
            floorId={floor.id}
            markers={markers}
            selectedId={selected}
            onSelect={id => {
              setSelected(id);
              setWalkIn(false);
              setActionError(null);
            }}
            camera="overview"
            testID="live-viewer"
            accessibilityLabel="Live floor in 3D. Tap a table to see its booking and actions. The list view has the same information."
          />
          <View style={s.legend} pointerEvents="none">
            {ORDER.filter(k => counts[k] > 0).map(k => (
              <View key={k} style={s.legendItem}>
                <View style={[s.dot, { backgroundColor: LIVE_STATE[k].color }]} />
                <Text style={s.legendText}>
                  {LIVE_STATE[k].label} {counts[k]}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <ScrollView style={view === '3d' ? s.sheet : s.sheetFull} contentContainerStyle={s.sheetBody} testID="live-sheet">
        {sel && selTable ? (
          <Card>
            <View style={s.row}>
              <View style={s.flex}>
                <Text style={s.cardTitle} testID="live-table-title">
                  {tableLabel(selTable.table)}
                </Text>
                <Text style={s.cardSub}>
                  {selTable.table.chairCount} seats · {selTable.floor.name}
                </Text>
              </View>
              <Pill label={LIVE_STATE[sel.state].label} tone="neutral" testID="live-table-state" />
            </View>
            {sel.reservation && (
              <View style={s.block}>
                <Text style={s.label}>
                  {sel.reservation.start} · {sel.reservation.guestLabel} · {sel.reservation.partySize} guests · {STATUS_LABEL[sel.reservation.status]}
                </Text>
                <ReservationActions reservation={sel.reservation} onDone={() => res.reload()} />
              </View>
            )}
            {!sel.reservation && sel.next && (
              <View style={s.block}>
                <Text style={s.label}>
                  Next: {sel.next.start} · {sel.next.guestLabel} · {sel.next.partySize} guests
                </Text>
                <ReservationActions reservation={sel.next} onDone={() => res.reload()} />
              </View>
            )}
            <TableButtons
              live={sel}
              busy={busy}
              onWalkIn={() => setWalkIn(true)}
              onBlock={() => tableOps({ blocked: { reason: 'Blocked by staff', at: new Date().toISOString() } })}
              onUnblock={() => tableOps({ blocked: undefined })}
              onReady={() => tableOps({ needsCleaning: false })}
            />
            {actionError && <Text style={s.error}>{actionError}</Text>}
          </Card>
        ) : (
          <Text style={s.hint}>Tap a table to see its booking and actions.</Text>
        )}
        {walkIn && selected && (
          <StaffBookingForm
            restaurantId={restaurantId}
            date={data.now.date}
            startMinutes={nowMin}
            walkIn
            tableIds={[selected]}
            onDone={() => {
              setWalkIn(false);
              res.reload();
            }}
            onCancel={() => setWalkIn(false)}
          />
        )}

        {view === 'list' && (
          <Card>
            <Text style={s.cardTitle}>Tables</Text>
            {tables
              .filter(t => t.floor.id === floor.id)
              .sort((a, b) => a.table.number - b.table.number)
              .map(t => {
                const v = data.live.get(t.object.id);
                return (
                  <Pressable
                    key={t.object.id}
                    onPress={() => setSelected(t.object.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: selected === t.object.id }}
                    testID={`live-row-${t.table.number}`}
                    style={s.listRow}>
                    <View style={[s.dot, dotColor(v ? LIVE_STATE[v.state].color : C.line)]} />
                    <Text style={s.listName}>{tableLabel(t.table)}</Text>
                    <Text style={s.listState}>{v ? LIVE_STATE[v.state].label : ''}</Text>
                  </Pressable>
                );
              })}
          </Card>
        )}

        <Card>
          <Text style={s.cardTitle}>Arrivals next 2 hours</Text>
          {arrivals.length === 0 ? (
            <Text style={s.cardSub}>No confirmed arrivals in the next two hours.</Text>
          ) : (
            arrivals.map(r => (
              <Pressable key={r.id} onPress={() => setSelected(r.tableIds[0])} accessibilityRole="button" style={s.arrival} testID={`arrival-${r.id}`}>
                <Text style={s.arrivalTime}>{r.start}</Text>
                <Text style={s.flex}>{r.guestLabel}</Text>
                <Text style={s.cardSub}>
                  {r.tables.map(t => `T${t.number}`).join('+')} · {r.partySize}p
                </Text>
              </Pressable>
            ))
          )}
        </Card>
      </ScrollView>
    </View>
  );
};

const Metric = ({ label, value }: { label: string; value: string | number }) => (
  <View style={s.metric}>
    <Text style={s.metricValue}>{value}</Text>
    <Text style={s.metricLabel}>{label}</Text>
  </View>
);

const TableButtons = ({
  live,
  busy,
  onWalkIn,
  onBlock,
  onUnblock,
  onReady,
}: {
  live: LiveTable;
  busy: boolean;
  onWalkIn: () => void;
  onBlock: () => void;
  onUnblock: () => void;
  onReady: () => void;
}) => (
  <View style={s.buttons}>
    {(live.state === 'available' || live.state === 'arriving') && (
      <View style={s.flex}>
        <Button label="Seat walk-in" onPress={onWalkIn} disabled={busy} testID="live-walk-in" />
      </View>
    )}
    {live.state === 'cleaning' && (
      <View style={s.flex}>
        <Button label="Mark ready" onPress={onReady} disabled={busy} testID="live-ready" />
      </View>
    )}
    {live.state === 'blocked' ? (
      <View style={s.flex}>
        <Button label="Unblock" kind="secondary" onPress={onUnblock} disabled={busy} testID="live-unblock" />
      </View>
    ) : live.state !== 'seated' ? (
      <View style={s.flex}>
        <Button label="Block table" kind="secondary" onPress={onBlock} disabled={busy} testID="live-block" />
      </View>
    ) : null}
  </View>
);

export default LiveFloorScreen;

/** The dot colour is data (the table's state), so it is computed, not a fixed style. */
const dotColor = (backgroundColor: string) => ({ backgroundColor });

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  pad: { paddingHorizontal: 16 },
  header: { paddingHorizontal: 16, paddingBottom: 10, gap: 10, backgroundColor: C.bg },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  flex: { flex: 1 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#ECECEF', alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: C.bold, fontSize: 24, color: C.ink, marginTop: -2 },
  title: { fontFamily: C.bold, fontSize: 20, color: C.ink },
  sub: { fontFamily: C.font, fontSize: 13, color: C.dim },
  metrics: { flexDirection: 'row', gap: 8 },
  metric: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 10 },
  metricValue: { fontFamily: C.bold, fontSize: 18, color: C.ink, fontVariant: ['tabular-nums'] },
  metricLabel: { fontFamily: C.font, fontSize: 11, color: C.dim },
  viewer: { height: 300, marginHorizontal: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: '#1D1D1F' },
  legend: { position: 'absolute', left: 10, bottom: 10, right: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(29,29,31,0.8)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  legendText: { color: '#FFFFFF', fontFamily: C.medium, fontSize: 11 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  sheet: { flex: 1 },
  sheetFull: { flex: 1 },
  sheetBody: { padding: 16, paddingBottom: 60 },
  hint: { fontFamily: C.font, color: C.dim, textAlign: 'center', marginBottom: 12 },
  cardTitle: { fontFamily: C.bold, fontSize: 17, color: C.ink },
  cardSub: { fontFamily: C.font, fontSize: 13, color: C.dim },
  block: { marginTop: 12 },
  label: { fontFamily: C.medium, color: C.ink },
  buttons: { flexDirection: 'row', gap: 8, marginTop: 12 },
  error: { color: C.bad, fontFamily: C.medium, marginTop: 8 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line },
  listName: { flex: 1, fontFamily: C.medium, color: C.ink },
  listState: { fontFamily: C.font, color: C.dim },
  arrival: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line },
  arrivalTime: { width: 48, fontFamily: C.bold, color: C.ink },
});
