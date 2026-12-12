import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSessionUser } from '@features/session';
import { Reservation } from '@features/layout-engine';
import { reservationRepository, todayISO, nowHHMM } from '@features/restaurants';
import { useAdmin } from '../AdminContext';
import { AdminRoute } from '../navigation/routes';
import { Button, C, Card, Chip, SampleBadge, Screen, SectionTitle, Stat } from '../components/kit';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

const OverviewScreen = () => {
  const user = useSessionUser();
  const navigation = useNavigation<any>();
  const { loading, items, active, setActiveId } = useAdmin();
  const [today, setToday] = useState<Reservation[] | null>(null);

  useEffect(() => {
    if (!user || !active) {
      setToday(null);
      return;
    }
    const d = todayISO();
    reservationRepository.list(user, active.restaurant.id, d, d).then(setToday).catch(() => setToday([]));
  }, [user, active]);

  if (loading) {
    return (
      <Screen title="Overview">
        <ActivityIndicator />
      </Screen>
    );
  }

  if (!active) {
    return (
      <Screen title={`${greeting()}`} subtitle={user?.email} testID="overview-empty">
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

  const live = (today ?? []).filter(r => r.status !== 'cancelled');
  const guests = live.reduce((n, r) => n + r.partySize, 0);
  const now = nowHHMM();
  const upcoming = live.filter(r => r.status === 'confirmed' && r.start >= now).slice(0, 4);

  return (
    <Screen title={greeting()} subtitle={user?.email} testID="overview">
      {items.length > 1 && (
        <View style={s.chips}>
          {items.map(i => (
            <Chip
              key={i.restaurant.id}
              label={i.restaurant.name}
              selected={i.restaurant.id === active.restaurant.id}
              onPress={() => setActiveId(i.restaurant.id)}
            />
          ))}
        </View>
      )}
      <Card>
        <View style={s.row}>
          <View style={s.flex}>
            <Text style={s.title} testID="overview-name">
              {active.restaurant.name}
            </Text>
            <Text style={s.meta}>
              {active.restaurant.cuisine} · {active.restaurant.hours.open}–{active.restaurant.hours.close}
            </Text>
          </View>
          {active.restaurant.isSample && <SampleBadge />}
        </View>
        <View style={s.action}>
          <Button
            label="Open floor plan"
            onPress={() => navigation.navigate(AdminRoute.BUILDER, { restaurantId: active.restaurant.id })}
            testID="overview-open-builder"
          />
        </View>
      </Card>
      <View style={[s.stats, s.statsGap]}>
        <Stat label="Tables" value={active.stats.tables} testID="stat-tables" />
        <Stat label="Seats" value={active.stats.seats} testID="stat-seats" />
      </View>
      <View style={s.stats}>
        <Stat label="Bookings today" value={today ? live.length : '–'} />
        <Stat label="Guests expected" value={today ? guests : '–'} />
      </View>
      <SectionTitle>Next bookings today</SectionTitle>
      <Card>
        {upcoming.length === 0 ? (
          <Text style={s.dim}>
            {active.restaurant.isSample ? 'No more bookings today.' : 'No bookings yet. Online booking for new restaurants is not connected in this build.'}
          </Text>
        ) : (
          upcoming.map(r => (
            <View key={r.id} style={s.booking}>
              <Text style={s.time}>{r.start}</Text>
              <Text style={s.guest}>{r.guestLabel}</Text>
              <Text style={s.dim}>
                T{r.tableNumber} · {r.partySize}p
              </Text>
            </View>
          ))
        )}
      </Card>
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
  flex: { flex: 1 },
  meta: { fontFamily: C.font, fontSize: 13, color: C.dim, marginTop: 2 },
  action: { marginTop: 14 },
  stats: { flexDirection: 'row', gap: 10 },
  statsGap: { marginBottom: 10 },
  dim: { fontFamily: C.font, color: C.dim },
  booking: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line },
  time: { width: 56, fontFamily: C.bold, color: C.ink },
  guest: { flex: 1, fontFamily: C.font, color: C.ink },
});
