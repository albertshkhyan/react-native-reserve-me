import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSessionUser } from '@features/session';
import { Reservation } from '@features/layout-engine';
import { addDays, reservationRepository, todayISO } from '@features/restaurants';
import { useAdmin } from '../AdminContext';
import { C, Card, Chip, SampleBadge, Screen } from '../components/kit';

const dayLabel = (iso: string, today: string) => {
  if (iso === today) {
    return 'Today';
  }
  if (iso === addDays(today, 1)) {
    return 'Tomorrow';
  }
  if (iso === addDays(today, -1)) {
    return 'Yesterday';
  }
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
};

const STATUS: Record<Reservation['status'], { label: string; color: string }> = {
  confirmed: { label: 'Confirmed', color: C.ink },
  seated: { label: 'Seated', color: C.good },
  cancelled: { label: 'Cancelled', color: C.bad },
};

const ReservationsScreen = () => {
  const user = useSessionUser();
  const { active } = useAdmin();
  const today = todayISO();
  const days = useMemo(() => Array.from({ length: 8 }, (_, i) => addDays(today, i - 1)), [today]);
  const [date, setDate] = useState(today);
  const [items, setItems] = useState<Reservation[] | null>(null);

  useEffect(() => {
    if (!user || !active) {
      setItems([]);
      return;
    }
    setItems(null);
    reservationRepository
      .list(user, active.restaurant.id, date, date)
      .then(setItems)
      .catch(() => setItems([]));
  }, [user, active, date]);

  const live = (items ?? []).filter(r => r.status !== 'cancelled');
  return (
    <Screen
      title="Reservations"
      subtitle={active ? active.restaurant.name : 'No restaurant yet'}
      right={active?.restaurant.isSample ? <SampleBadge /> : undefined}
      testID="reservations">
      <View style={s.days}>
        {days.map(d => (
          <Chip key={d} label={dayLabel(d, today)} selected={d === date} onPress={() => setDate(d)} testID={`day-${d}`} />
        ))}
      </View>
      <Text style={s.summary}>
        {items === null ? 'Loading…' : `${live.length} bookings · ${live.reduce((n, r) => n + r.partySize, 0)} guests`}
      </Text>
      <Card>
        {items && items.length === 0 ? (
          <Text style={s.empty}>
            {active?.restaurant.isSample
              ? 'No bookings on this day.'
              : 'No bookings. Guest booking for new restaurants is not connected in this build.'}
          </Text>
        ) : (
          (items ?? []).map(r => (
            <View
              key={r.id}
              style={s.row}
              accessible
              accessibilityLabel={`${r.start}, ${r.guestLabel}, table ${r.tableNumber}, ${r.partySize} guests, ${STATUS[r.status].label}`}>
              <Text style={s.time}>{r.start}</Text>
              <View style={s.flex}>
                <Text style={s.guest}>{r.guestLabel}</Text>
                <Text style={s.detail}>
                  Table {r.tableNumber} · {r.partySize} {r.partySize === 1 ? 'guest' : 'guests'}
                </Text>
              </View>
              <Text style={[s.status, { color: STATUS[r.status].color }]}>
                {STATUS[r.status].label}
              </Text>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
};

export default ReservationsScreen;

const s = StyleSheet.create({
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  summary: { fontFamily: C.medium, color: C.dim, marginBottom: 8 },
  empty: { fontFamily: C.font, color: C.dim },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line },
  time: { width: 56, fontFamily: C.bold, color: C.ink, fontVariant: ['tabular-nums'] },
  flex: { flex: 1 },
  guest: { fontFamily: C.medium, color: C.ink },
  detail: { fontFamily: C.font, color: C.dim, fontSize: 12 },
  status: { fontFamily: C.medium, fontSize: 12 },
});
