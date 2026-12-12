import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSessionUser } from '@features/session';
import { addDaysISO, Reservation, ReservationStatus, STATUS_LABEL } from '@features/booking';
import { changeFeed, reservationRepository } from '@features/restaurants';
import { useResource } from '@hooks/useResource';
import { useAdmin } from '../AdminContext';
import {
  Button,
  C,
  Card,
  Chip,
  ErrorState,
  Loading,
  Pill,
  SampleBadge,
  Screen,
  StaleBanner,
} from '../components/kit';
import { ReservationActions } from '../components/ReservationActions';
import { StaffBookingForm } from '../components/StaffBookingForm';

const dayLabel = (iso: string, today: string) => {
  if (iso === today) {
    return 'Today';
  }
  if (iso === addDaysISO(today, 1)) {
    return 'Tomorrow';
  }
  if (iso === addDaysISO(today, -1)) {
    return 'Yesterday';
  }
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
};

export const STATUS_TONE: Record<ReservationStatus, 'neutral' | 'good' | 'warn' | 'bad' | 'accent'> = {
  pending: 'warn',
  confirmed: 'neutral',
  seated: 'good',
  completed: 'neutral',
  cancelled: 'bad',
  noShow: 'bad',
};

const SOURCE_LABEL: Record<Reservation['source'], string> = {
  sample: 'Sample',
  guest: 'Online',
  walkIn: 'Walk-in',
  owner: 'Phone',
};

const ReservationsScreen = () => {
  const user = useSessionUser();
  const { active, loaded, error: listError, refresh } = useAdmin();
  const restaurantId = active?.restaurant.id;
  const [date, setDate] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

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
    user && restaurantId
      ? async () => {
          const now = await reservationRepository.localNow(user, restaurantId);
          const day = date ?? now.date;
          return { now, day, list: await reservationRepository.list(user, restaurantId, day, day) };
        }
      : null,
    [user?.id, restaurantId, date],
    subscribe,
  );

  const today = res.data?.now.date;
  const days = useMemo(() => (today ? Array.from({ length: 8 }, (_, i) => addDaysISO(today, i - 1)) : []), [today]);
  const shown = res.data?.day ?? date;

  if (!active) {
    return (
      <Screen title="Reservations" testID="reservations">
        {!loaded && listError ? (
          <ErrorState title="Could not load your restaurants" message={listError} onRetry={refresh} />
        ) : !loaded ? (
          <Loading />
        ) : (
          <Card>
            <Text style={s.empty}>Create a restaurant to take bookings.</Text>
          </Card>
        )}
      </Screen>
    );
  }

  const items = res.data?.list ?? [];
  const live = items.filter(r => r.status !== 'cancelled' && r.status !== 'noShow');
  const isSample = active.restaurant.isSample;

  return (
    <Screen
      title="Reservations"
      subtitle={active.restaurant.name}
      right={isSample ? <SampleBadge /> : undefined}
      onRefresh={res.reload}
      testID="reservations">
      <View style={s.days}>
        {days.map(d => (
          <Chip key={d} label={dayLabel(d, today!)} selected={d === shown} onPress={() => setDate(d)} testID={`day-${d}`} />
        ))}
      </View>
      {res.stale && res.error && <StaleBanner message={res.error} onRetry={res.reload} />}
      {res.status === 'loading' && <Loading label="Loading bookings…" />}
      {res.status === 'error' && (
        <ErrorState title="Could not load bookings" message={res.error ?? ''} onRetry={res.reload} testID="reservations-error" />
      )}
      {res.status === 'ready' && (
        <>
          <View style={s.summaryRow}>
            <Text style={s.summary} testID="reservations-summary">
              {live.length} {isSample ? 'sample ' : ''}bookings · {live.reduce((n, r) => n + r.partySize, 0)} guests
            </Text>
            {!adding && (
              <Button label="+ Booking" kind="secondary" onPress={() => setAdding(true)} testID="add-booking" />
            )}
          </View>
          {adding && shown && (
            <StaffBookingForm
              restaurantId={active.restaurant.id}
              date={shown}
              startMinutes={shown === today ? res.data!.now.minutes + 15 : 19 * 60}
              walkIn={false}
              onDone={() => {
                setAdding(false);
                res.reload();
              }}
              onCancel={() => setAdding(false)}
            />
          )}
          <Card>
            {items.length === 0 ? (
              <Text style={s.empty} testID="reservations-empty">
                {active.restaurant.status === 'published'
                  ? 'No bookings on this day.'
                  : 'No bookings on this day. Guests can book once the restaurant is published.'}
              </Text>
            ) : (
              items.map(r => {
                const expanded = open === r.id;
                return (
                  <View key={r.id} style={s.rowWrap}>
                    <Pressable
                      onPress={() => setOpen(expanded ? null : r.id)}
                      style={s.row}
                      accessibilityRole="button"
                      accessibilityState={{ expanded }}
                      accessibilityLabel={`${r.start}, ${r.guestLabel}, ${r.tables.map(t => t.label).join(' and ')}, ${r.partySize} guests, ${STATUS_LABEL[r.status]}, ${SOURCE_LABEL[r.source]}`}
                      testID={`booking-${r.id}`}>
                      <Text style={s.time}>{r.start}</Text>
                      <View style={s.flex}>
                        <Text style={s.guest}>{r.guestLabel}</Text>
                        <Text style={s.detail}>
                          {r.tables.map(t => `T${t.number}`).join(' + ')} · {r.partySize} {r.partySize === 1 ? 'guest' : 'guests'} · {SOURCE_LABEL[r.source]}
                        </Text>
                      </View>
                      <Pill label={STATUS_LABEL[r.status]} tone={STATUS_TONE[r.status]} testID={`booking-status-${r.id}`} />
                    </Pressable>
                    {expanded && <ReservationActions reservation={r} onDone={() => res.reload()} />}
                  </View>
                );
              })
            )}
          </Card>
        </>
      )}
    </Screen>
  );
};

export default ReservationsScreen;

const s = StyleSheet.create({
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  summary: { fontFamily: C.medium, color: C.dim, flex: 1 },
  empty: { fontFamily: C.font, color: C.dim },
  rowWrap: { paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  time: { width: 50, fontFamily: C.bold, color: C.ink, fontVariant: ['tabular-nums'] },
  flex: { flex: 1 },
  guest: { fontFamily: C.medium, color: C.ink },
  detail: { fontFamily: C.font, color: C.dim, fontSize: 12 },
});
