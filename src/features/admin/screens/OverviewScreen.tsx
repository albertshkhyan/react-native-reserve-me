import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSessionUser } from '@features/session';
import { formatShifts, hhmm, shiftsOn, STATUS_LABEL } from '@features/booking';
import { changeFeed, reservationRepository } from '@features/restaurants';
import { useResource } from '@hooks/useResource';
import { useAdmin } from '../AdminContext';
import { AdminRoute } from '../navigation/routes';
import {
  Button,
  C,
  Card,
  Chip,
  ErrorState,
  Loading,
  SampleBadge,
  Screen,
  SectionTitle,
  StaleBanner,
  Stat,
} from '../components/kit';
import { StatusPill } from '../components/StatusPill';
import { SetupProgress } from '../components/SetupProgress';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

const OverviewScreen = () => {
  const user = useSessionUser();
  const navigation = useNavigation<any>();
  const { loading, loaded, error, stale, items, active, setActiveId, refresh } = useAdmin();
  const restaurantId = active?.restaurant.id;

  const subscribe = useCallback(
    (onChange: () => void) =>
      changeFeed.subscribe(e => {
        if (e.restaurantId === restaurantId) {
          onChange();
        }
      }),
    [restaurantId],
  );
  const today = useResource(
    user && restaurantId
      ? async () => {
          const now = await reservationRepository.localNow(user, restaurantId);
          const list = await reservationRepository.list(user, restaurantId, now.date, now.date);
          return { now, list };
        }
      : null,
    [user?.id, restaurantId],
    subscribe,
  );

  if (loading && !loaded) {
    return (
      <Screen title="Overview" testID="overview-loading">
        <Loading label="Loading your restaurants…" />
      </Screen>
    );
  }

  // A failed first load is never shown as "no restaurants".
  if (!loaded && error) {
    return (
      <Screen title="Overview" testID="overview-error">
        <ErrorState title="Could not load your restaurants" message={error} onRetry={refresh} />
      </Screen>
    );
  }

  if (!active) {
    return (
      <Screen title={`${greeting()}`} subtitle={user?.email} testID="overview-empty" onRefresh={refresh}>
        {stale && error && <StaleBanner message={error} onRetry={refresh} />}
        <Card>
          <Text style={s.title}>Build your first restaurant</Text>
          <Text style={s.body}>
            Set up the room, place tables and chairs in 3D, and see what guests will see. It takes a few minutes.
          </Text>
          <View style={s.actions}>
            <Button label="Create restaurant" onPress={() => navigation.navigate(AdminRoute.CREATE)} testID="create-first" />
            <Button label="How it works" kind="secondary" onPress={() => navigation.navigate(AdminRoute.INTRO)} />
          </View>
        </Card>
      </Screen>
    );
  }

  const r = active.restaurant;
  const list = today.data?.list ?? [];
  const now = today.data?.now;
  const live = list.filter(x => x.status !== 'cancelled' && x.status !== 'noShow');
  const guests = live.reduce((n, x) => n + x.partySize, 0);
  const nowHHMM = now ? hhmm(now.minutes) : '00:00';
  const upcoming = live.filter(x => x.status === 'confirmed' && x.start >= nowHHMM).slice(0, 4);
  const todaysHours = now ? formatShifts(shiftsOn(r.weeklyHours, r.specialDays, now.date).shifts) : '';
  const open = (route: string) => navigation.navigate(route, { restaurantId: r.id });

  return (
    <Screen title={greeting()} subtitle={user?.email} testID="overview" onRefresh={refresh}>
      {stale && error && <StaleBanner message={error} onRetry={refresh} />}
      {items.length > 1 && (
        <View style={s.chips}>
          {items.map(i => (
            <Chip
              key={i.restaurant.id}
              label={i.restaurant.name}
              selected={i.restaurant.id === r.id}
              onPress={() => setActiveId(i.restaurant.id)}
              testID={`overview-pick-${i.restaurant.id}`}
            />
          ))}
        </View>
      )}
      <Card>
        <View style={s.row}>
          <View style={s.flex}>
            <Text style={s.title} testID="overview-name">
              {r.name}
            </Text>
            <Text style={s.meta}>
              {r.cuisine} · {todaysHours ? `Today ${todaysHours}` : 'Hours not set'}
            </Text>
          </View>
          <View style={s.badges}>
            <StatusPill status={r.status} />
            {r.isSample && <SampleBadge />}
          </View>
        </View>
        <View style={s.buttonRow}>
          <View style={s.flex}>
            <Button label="Floor plan" onPress={() => open(AdminRoute.BUILDER)} testID="overview-open-builder" />
          </View>
          <View style={s.flex}>
            <Button label="Live floor" kind="secondary" onPress={() => open(AdminRoute.LIVE)} testID="overview-open-live" />
          </View>
        </View>
        <Pressable onPress={() => open(AdminRoute.SETTINGS)} accessibilityRole="button" testID="overview-open-settings" style={s.link}>
          <Text style={s.linkText}>Restaurant settings, hours and publishing ›</Text>
        </Pressable>
      </Card>

      <SetupProgress items={active.readiness} onOpen={id => open(id === 'tables' ? AdminRoute.BUILDER : AdminRoute.SETTINGS)} />

      <View style={[s.stats, s.statsGap]}>
        <Stat label="Tables" value={active.stats.tables} testID="stat-tables" />
        <Stat label="Seats" value={active.stats.seats} testID="stat-seats" />
      </View>
      <View style={s.stats}>
        <Stat label={r.isSample ? 'Sample bookings today' : 'Bookings today'} value={today.data ? live.length : '–'} testID="stat-bookings" />
        <Stat label="Guests expected" value={today.data ? guests : '–'} testID="stat-guests" />
      </View>

      <SectionTitle>Next bookings today</SectionTitle>
      {today.status === 'loading' && <Loading label="Loading today's bookings…" />}
      {today.status === 'error' && (
        <ErrorState title="Could not load today's bookings" message={today.error ?? ''} onRetry={today.reload} testID="bookings-error" />
      )}
      {today.stale && today.error && <StaleBanner message={today.error} onRetry={today.reload} />}
      {today.status === 'ready' && (
        <Card>
          {upcoming.length === 0 ? (
            <Text style={s.dim} testID="no-upcoming">
              {r.status !== 'published' && !r.isSample
                ? 'No bookings yet. Publish the restaurant so guests can book.'
                : 'No more bookings today.'}
            </Text>
          ) : (
            upcoming.map(x => (
              <View key={x.id} style={s.booking} accessible accessibilityLabel={`${x.start}, ${x.guestLabel}, ${x.partySize} guests, ${STATUS_LABEL[x.status]}`}>
                <Text style={s.time}>{x.start}</Text>
                <Text style={s.guest}>{x.guestLabel}</Text>
                <Text style={s.dim}>
                  {x.tables.map(t => `T${t.number}`).join('+')} · {x.partySize}p
                </Text>
              </View>
            ))
          )}
        </Card>
      )}
    </Screen>
  );
};

export default OverviewScreen;

const s = StyleSheet.create({
  title: { fontFamily: C.bold, fontSize: 20, color: C.ink },
  body: { fontFamily: C.font, fontSize: 14, color: C.dim, marginTop: 6, lineHeight: 20 },
  actions: { marginTop: 16, gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  badges: { alignItems: 'flex-end', gap: 6 },
  flex: { flex: 1 },
  meta: { fontFamily: C.font, fontSize: 13, color: C.dim, marginTop: 2 },
  buttonRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  link: { marginTop: 12, paddingVertical: 4 },
  linkText: { fontFamily: C.medium, color: C.ink, fontSize: 13 },
  stats: { flexDirection: 'row', gap: 10 },
  statsGap: { marginBottom: 10 },
  dim: { fontFamily: C.font, color: C.dim },
  booking: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line },
  time: { width: 56, fontFamily: C.bold, color: C.ink },
  guest: { flex: 1, fontFamily: C.font, color: C.ink },
});
