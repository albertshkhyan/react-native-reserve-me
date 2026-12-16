import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Reservation, TableOption, TRANSITIONS } from '@features/booking';
import { reservationRepository } from '@features/restaurants';
import { useSessionUser } from '@features/session';
import { Button, C, Chip } from './kit';

type Action = 'seated' | 'completed' | 'cancelled' | 'noShow' | 'confirmed';

const ACTION_LABEL: Record<Action, string> = {
  confirmed: 'Confirm',
  seated: 'Seat guests',
  completed: 'Complete sitting',
  cancelled: 'Cancel booking',
  noShow: 'Mark no-show',
};

/**
 * The actions a reservation allows right now, from the status machine.
 * Sample bookings get none: they are demo data.
 */
export const ReservationActions = ({
  reservation: r,
  onDone,
}: {
  reservation: Reservation;
  onDone?: (r: Reservation) => void;
}) => {
  const user = useSessionUser();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [moving, setMoving] = useState<TableOption[] | null>(null);

  if (r.source === 'sample') {
    return <Text style={s.note}>Sample booking (demo data) — it cannot be changed.</Text>;
  }
  if (!user) {
    return null;
  }
  const allowed = TRANSITIONS[r.status] as Action[];
  const act = async (key: string, fn: () => Promise<Reservation>) => {
    setBusy(key);
    setError(null);
    try {
      const next = await fn();
      setMoving(null);
      onDone?.(next);
    } catch (e: any) {
      setError(e?.message ?? 'That did not work');
    } finally {
      setBusy(null);
    }
  };
  const loadMoves = async () => {
    setError(null);
    try {
      const options = await reservationRepository.findTables(user, r.restaurantId, {
        date: r.date,
        start: r.start,
        partySize: r.partySize,
      });
      setMoving(options);
    } catch (e: any) {
      setError(e?.message ?? 'Could not find free tables');
    }
  };

  return (
    <View style={s.wrap} testID={`actions-${r.id}`}>
      <View style={s.row}>
        {allowed.map(to => (
          <View key={to} style={s.cell}>
            <Button
              label={busy === to ? '…' : ACTION_LABEL[to]}
              kind={to === 'cancelled' || to === 'noShow' ? 'danger' : to === 'seated' || to === 'completed' ? 'primary' : 'secondary'}
              disabled={!!busy}
              onPress={() => act(to, () => reservationRepository.setStatus(user, r.restaurantId, r.id, to))}
              testID={`action-${to}`}
            />
          </View>
        ))}
        {(r.status === 'confirmed' || r.status === 'seated' || r.status === 'pending') && (
          <View style={s.cell}>
            <Button label="Move table" kind="secondary" disabled={!!busy} onPress={loadMoves} testID="action-move" />
          </View>
        )}
      </View>
      {moving && (
        <View style={s.moves}>
          {moving.length === 0 ? (
            <Text style={s.note}>No other table is free for this party at {r.start}.</Text>
          ) : (
            <View style={s.chips}>
              {moving.slice(0, 8).map(o => (
                <Chip
                  key={o.key}
                  label={`${o.label} · ${o.seats} seats`}
                  onPress={() => act('move', () => reservationRepository.assignTables(user, r.restaurantId, r.id, o.tableIds))}
                  testID={`move-to-${o.tables[0].number}`}
                />
              ))}
            </View>
          )}
        </View>
      )}
      {error && (
        <Text style={s.error} accessibilityRole="alert" testID="action-error">
          {error}
        </Text>
      )}
    </View>
  );
};

const s = StyleSheet.create({
  wrap: { marginTop: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { flexGrow: 1, minWidth: 130 },
  moves: { marginTop: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: { fontFamily: C.font, color: C.dim, fontSize: 12, marginTop: 8 },
  error: { fontFamily: C.medium, color: C.bad, marginTop: 8 },
});
