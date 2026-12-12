import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { allTables, isBookable, tableLabel } from '@features/layout-engine';
import {
  capacityByHalfHour,
  peakOf,
  Reservation,
  shiftsOn,
  Shift,
  tableOccupancy,
} from '@features/booking';
import { addDays, changeFeed, reservationRepository, Restaurant } from '@features/restaurants';
import { SessionUser } from '@features/session';
import { TableMarker } from '../render/SceneController';
import { useBuilder } from '../state/builderStore';
import { useInteraction } from './interaction';
import { UI } from './panels';

/**
 * Live view of the builder: one day's real bookings over the floor plan
 * (today by default, up to two weeks ahead).
 * Read-only. Table discs get darker the more of today's opening hours they
 * are booked; the strip shows booked guests per half hour against bookable
 * seats. Everything comes from stored bookings; nothing is projected.
 */

type Day = { date: string; offset: number; approximate: boolean; reservations: Reservation[] };

/** How far ahead the Live view can look. */
const MAX_DAYS_AHEAD = 13;

const HEAT = '#F8C102';
const IDLE = '#8A9096';

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayLabel = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAY[wd]} ${d} ${MONTH[m - 1]}`;
};

const swatchStyle = (share: number | null) => ({
  backgroundColor: share === null ? IDLE : HEAT,
  opacity: share === null ? 0.4 : 0.35 + 0.65 * share,
});

const hoursText = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
};

const useDay = (user: SessionUser | null, restaurantId: string, offset: number) => {
  const [day, setDay] = useState<Day | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!user) {
      setError('Signed out');
      return;
    }
    try {
      const now = await reservationRepository.localNow(user, restaurantId);
      const date = addDays(now.date, offset);
      const reservations = await reservationRepository.list(user, restaurantId, date, date);
      setDay({ date, offset, approximate: now.approximate, reservations });
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? 'Could not load today’s bookings');
    }
  }, [user, restaurantId, offset]);
  useEffect(() => {
    load();
    return changeFeed.subscribe(e => {
      if (e.restaurantId === restaurantId && e.kind === 'bookings') {
        load();
      }
    });
  }, [load, restaurantId]);
  return { day, error, retry: load };
};

export const LivePanel = ({ restaurant, user }: { restaurant: Restaurant; user: SessionUser | null }) => {
  const interaction = useInteraction();
  const { store } = interaction;
  const doc = useBuilder(store, s => s.doc);
  const inspected = useBuilder(store, s => s.previewTableId);
  const [offset, setOffset] = useState(0);
  const { day: loadedDay, error, retry } = useDay(user, restaurant.id, offset);
  // While another day loads, keep showing nothing stale.
  const day = loadedDay?.offset === offset ? loadedDay : null;

  const shifts: Shift[] = useMemo(
    () => (day ? shiftsOn(restaurant.weeklyHours, restaurant.specialDays, day.date).shifts : []),
    [day, restaurant.weeklyHours, restaurant.specialDays],
  );
  const tables = useMemo(() => allTables(doc), [doc]);
  const seats = useMemo(
    () => tables.filter(t => isBookable(t.table)).reduce((n, t) => n + t.table.maxParty, 0),
    [tables],
  );
  const occupancy = useMemo(() => tableOccupancy(day?.reservations ?? [], shifts), [day, shifts]);
  const steps = useMemo(() => capacityByHalfHour(day?.reservations ?? [], shifts), [day, shifts]);
  const peak = peakOf(steps);

  // Heatmap on the 3D plan; cleared when the Live view closes.
  useEffect(() => {
    const markers = new Map<string, TableMarker>();
    for (const t of tables) {
      const o = occupancy.get(t.object.id);
      markers.set(t.object.id, {
        color: o?.bookings ? HEAT : IDLE,
        strength: o?.bookings ? 0.22 + 0.6 * o.share : 0.16,
        emphasis: t.object.id === inspected,
      });
    }
    interaction.scene?.setMarkers(markers);
  }, [interaction, tables, occupancy, inspected]);
  useEffect(() => () => interaction.scene?.setMarkers(new Map()), [interaction]);

  const inspect = (id: string) => {
    const floor = doc.floors.find(f => f.objects.some(o => o.id === id));
    store.set({ previewTableId: id, ...(floor ? { floorId: floor.id } : {}) });
    interaction.scene?.focusOn(id);
  };

  if (error) {
    return (
      <View style={s.center} testID="live-error">
        <Text style={s.sub}>{error}</Text>
        <Pressable onPress={retry} accessibilityRole="button" style={s.retry} testID="live-retry">
          <Text style={s.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }
  const stepper = (
    <View style={s.dayRow}>
      <Pressable
        onPress={() => setOffset(o => Math.max(0, o - 1))}
        disabled={offset === 0}
        accessibilityRole="button"
        accessibilityLabel="Previous day"
        testID="live-prev-day"
        hitSlop={8}
        style={[s.dayButton, offset === 0 && s.disabled]}>
        <Text style={s.dayArrow}>‹</Text>
      </Pressable>
      <Text style={[s.title, s.flex]} testID="live-title" accessibilityRole="header">
        {offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : 'Bookings'}
        {day ? ` · ${dayLabel(day.date)}` : ''}
      </Text>
      <Pressable
        onPress={() => setOffset(o => Math.min(MAX_DAYS_AHEAD, o + 1))}
        disabled={offset === MAX_DAYS_AHEAD}
        accessibilityRole="button"
        accessibilityLabel="Next day"
        testID="live-next-day"
        hitSlop={8}
        style={[s.dayButton, offset === MAX_DAYS_AHEAD && s.disabled]}>
        <Text style={s.dayArrow}>›</Text>
      </Pressable>
    </View>
  );

  if (!day) {
    return (
      <View>
        {stepper}
        <View style={s.center}>
          <ActivityIndicator color={UI.accent} />
        </View>
      </View>
    );
  }

  const booked = day.reservations.filter(r => r.status !== 'cancelled' && r.status !== 'noShow');
  const max = Math.max(seats, peak?.guests ?? 0, 1);
  const rows = [...tables].sort(
    (a, b) => (occupancy.get(b.object.id)?.bookedMin ?? 0) - (occupancy.get(a.object.id)?.bookedMin ?? 0),
  );
  const strip =
    steps.length === 0
      ? 'Closed this day'
      : peak
      ? `Busiest at ${peak.time}: ${peak.guests} of ${seats} bookable seats booked`
      : 'No bookings yet';

  return (
    <ScrollView style={s.scroll} testID="live-panel">
      {stepper}
      <Text style={s.sub}>
        {booked.length} {booked.length === 1 ? 'booking' : 'bookings'} · {booked.reduce((n, r) => n + r.partySize, 0)} guests
        {day.approximate ? ' · device time zone' : ''}
      </Text>
      {restaurant.isSample && (
        <Text style={s.sample} testID="live-sample">
          Sample restaurant: these bookings are generated demo data, not real guests.
        </Text>
      )}

      {steps.length > 0 && (
        <View style={s.strip} accessible accessibilityLabel={strip} testID="capacity-strip">
          {steps.map(st => (
            <View key={st.time} style={s.barSlot}>
              <View
                style={[
                  s.bar,
                  { height: `${Math.max(4, (st.guests / max) * 100)}%` },
                  st.guests === 0 ? s.barEmpty : st === peak ? s.barPeak : s.barBooked,
                ]}
              />
            </View>
          ))}
        </View>
      )}
      {steps.length > 0 && (
        <View style={s.axis} importantForAccessibility="no-hide-descendants">
          <Text style={s.axisText}>{steps[0].time}</Text>
          <Text style={s.axisText}>{steps[steps.length - 1].time}</Text>
        </View>
      )}
      <Text style={[s.sub, s.gap]} testID="capacity-caption">
        {strip}
      </Text>

      <Text style={[s.label, s.gap]}>Tables</Text>
      {rows.length === 0 && <Text style={s.sub}>No tables on the plan yet.</Text>}
      {rows.map(t => {
        const o = occupancy.get(t.object.id);
        const share = o ? Math.round(o.share * 100) : 0;
        const text = o?.bookings
          ? `${o.bookings} ${o.bookings === 1 ? 'booking' : 'bookings'} · ${hoursText(o.bookedMin)} (${share}% of open hours)`
          : isBookable(t.table)
          ? 'No bookings'
          : 'Not open for booking';
        const active = t.object.id === inspected;
        return (
          <Pressable
            key={t.object.id}
            onPress={() => inspect(t.object.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${tableLabel(t.table)}, ${text}`}
            testID={`live-table-${t.table.number}`}
            style={[s.row, active && s.rowActive]}>
            <View style={[s.swatch, swatchStyle(o?.bookings ? o.share : null)]} />
            <Text style={s.rowName}>{tableLabel(t.table)}</Text>
            <Text style={s.rowText} numberOfLines={1}>
              {text}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const s = StyleSheet.create({
  scroll: { maxHeight: 300 },
  center: { alignItems: 'center', paddingVertical: 24 },
  flex: { flex: 1, textAlign: 'center' },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dayButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: UI.raised, alignItems: 'center', justifyContent: 'center' },
  dayArrow: { color: UI.text, fontFamily: UI.bold, fontSize: 20, lineHeight: 22 },
  disabled: { opacity: 0.35 },
  title: { color: UI.text, fontFamily: UI.bold, fontSize: 16 },
  sub: { color: UI.dim, fontFamily: UI.font, fontSize: 13, marginTop: 2, textAlign: 'center' },
  sample: { color: UI.accent, fontFamily: UI.medium, fontSize: 12, marginTop: 8 },
  label: { color: UI.dim, fontFamily: UI.medium, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  gap: { marginTop: 10 },
  strip: { flexDirection: 'row', alignItems: 'flex-end', height: 56, marginTop: 14, gap: 2 },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { borderRadius: 2 },
  barEmpty: { backgroundColor: UI.line },
  barBooked: { backgroundColor: 'rgba(248,193,2,0.55)' },
  barPeak: { backgroundColor: UI.accent },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  axisText: { color: UI.dim, fontFamily: UI.font, fontSize: 11 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 8, borderRadius: 12 },
  rowActive: { backgroundColor: UI.raised },
  swatch: { width: 12, height: 12, borderRadius: 6 },
  rowName: { color: UI.text, fontFamily: UI.medium, fontSize: 14, minWidth: 64 },
  rowText: { color: UI.dim, fontFamily: UI.font, fontSize: 13, flex: 1 },
  retry: { marginTop: 12, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18, backgroundColor: UI.accent },
  retryText: { color: '#1D1D1F', fontFamily: UI.bold },
});
