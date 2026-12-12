import React, { useCallback, useMemo, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { signOut, useSessionUser } from '@features/session';
import { deviceTimeZone, isTerminal, localStamp, STATUS_LABEL, toMinutes, zonedNow } from '@features/booking';
import { changeFeed, guestRepository } from '@features/restaurants';
import { useResource } from '@hooks/useResource';
import { usePullToRefresh } from '@hooks/usePullToRefresh';
import { dateLabel, partyLabel } from '../query';
import { G, GButton, GError, GLoading, Tag } from '../components/ui';

/** The signed-in guest's own bookings, upcoming first, with cancel for those not started yet. */
const MyBookingsScreen = () => {
  const user = useSessionUser();
  const dispatch = useDispatch<any>();
  const insets = useSafeAreaInsets();
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const subscribe = useCallback(
    (onChange: () => void) => changeFeed.subscribe(e => e.kind !== 'layout' && onChange()),
    [],
  );
  const res = useResource(user ? () => guestRepository.listMine(user) : null, [user?.id], subscribe);
  const pull = usePullToRefresh(res.reload);
  useFocusEffect(
    useCallback(() => {
      res.reload();

    }, []),
  );

  const today = zonedNow(new Date(), deviceTimeZone()).date;
  const { upcoming, past } = useMemo(() => {
    const at = new Date();
    const up: NonNullable<typeof res.data> = [];
    const old: NonNullable<typeof res.data> = [];
    for (const item of res.data ?? []) {
      const now = zonedNow(at, item.restaurant.timeZone);
      const started =
        localStamp(item.reservation.date, toMinutes(item.reservation.start)) <= localStamp(now.date, now.minutes);
      (started || isTerminal(item.reservation.status) ? old : up).push(item);
    }
    return { upcoming: up, past: old.reverse() };
  }, [res.data]);

  const cancel = (restaurantId: string, reservationId: string, label: string) =>
    Alert.alert('Cancel this booking?', label, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel booking',
        style: 'destructive',
        onPress: async () => {
          if (!user) {
            return;
          }
          setCancelling(reservationId);
          setActionError(null);
          try {
            await guestRepository.cancelMine(user, restaurantId, reservationId);
            await res.reload();
          } catch (e: any) {
            setActionError(e?.message ?? 'Could not cancel');
          } finally {
            setCancelling(null);
          }
        },
      },
    ]);

  const Item = ({ item, canCancel }: { item: (typeof upcoming)[number]; canCancel: boolean }) => {
    const { reservation: b, restaurant: r } = item;
    const when = `${dateLabel(b.date, today)} at ${b.start}`;
    return (
      <View style={s.card} testID={`my-booking-${b.id}`}>
        <View style={s.row}>
          <Text style={s.name}>{r.name}</Text>
          <Tag label={STATUS_LABEL[b.status]} tone={b.status === 'confirmed' ? 'good' : 'plain'} />
        </View>
        <Text style={s.meta}>
          {when} · {partyLabel(b.partySize)}
        </Text>
        <Text style={s.meta}>{b.tables.map(t => t.label).join(' + ')}</Text>
        {canCancel && (
          <GButton
            label="Cancel booking"
            kind="danger"
            busy={cancelling === b.id}
            onPress={() => cancel(r.id, b.id, `${r.name}, ${when}`)}
            testID={`cancel-${b.id}`}
            style={s.gapTop}
          />
        )}
      </View>
    );
  };

  return (
    <ScrollView
      style={s.root}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 12 }]}
      refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />}
      testID="my-bookings">
      <Text style={s.h1} accessibilityRole="header">
        My bookings
      </Text>
      <View style={s.account}>
        <Text style={[s.meta, s.grow]} numberOfLines={2} testID="guest-account">
          {user ? `Signed in as ${user.displayName} (${user.email})` : 'Signed in without a booking account'}
        </Text>
        <GButton label="Sign out" kind="secondary" onPress={() => dispatch(signOut())} testID="guest-sign-out" />
      </View>
      {!user && (
        <Text style={s.empty} testID="no-booking-account">
          Bookings are made with a guest account. Sign out and sign in as a guest to book a table.
        </Text>
      )}
      {user && res.status === 'loading' && <GLoading label="Loading your bookings…" />}
      {res.status === 'error' && <GError message={res.error ?? 'Could not load'} onRetry={res.reload} testID="my-bookings-error" />}
      {res.stale && res.error && <GError message={`Showing earlier data. ${res.error}`} onRetry={res.reload} testID="my-bookings-stale" />}
      {actionError && <GError message={actionError} testID="cancel-error" />}
      {res.status === 'ready' && (
        <>
          <Text style={s.section}>Upcoming</Text>
          {upcoming.length === 0 ? (
            <Text style={s.empty} testID="no-upcoming">
              No upcoming bookings.
            </Text>
          ) : (
            upcoming.map(item => (
              <Item
                key={item.reservation.id}
                item={item}
                canCancel={item.reservation.status === 'confirmed' || item.reservation.status === 'pending'}
              />
            ))
          )}
          {past.length > 0 && (
            <>
              <Text style={s.section}>Past and cancelled</Text>
              {past.map(item => (
                <Item key={item.reservation.id} item={item} canCancel={false} />
              ))}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
};

export default MyBookingsScreen;

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: G.bg },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 10 },
  h1: { fontFamily: G.bold, fontSize: 28, color: G.ink },
  section: { fontFamily: G.bold, fontSize: 18, color: G.ink, marginTop: 10 },
  empty: { fontFamily: G.font, color: G.dim },
  card: { backgroundColor: G.soft, borderRadius: 16, padding: 16, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontFamily: G.bold, fontSize: 17, color: G.ink, flex: 1 },
  meta: { fontFamily: G.font, color: G.ink },
  gapTop: { marginTop: 10 },
  grow: { flex: 1 },
  account: { flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'space-between' },
});
