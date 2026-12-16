import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { hhmm, Reservation, TableOption, toMinutes } from '@features/booking';
import { reservationRepository } from '@features/restaurants';
import { useSessionUser } from '@features/session';
import { Button, C, Card, Chip } from './kit';

const Stepper = ({ label, value, onChange, testID }: { label: string; value: string; onChange: (d: number) => void; testID: string }) => (
  <View style={s.stepper}>
    <Text style={s.stepLabel}>{label}</Text>
    <View style={s.stepRow}>
      <Button label="−" kind="secondary" onPress={() => onChange(-1)} testID={`${testID}-minus`} />
      <Text style={s.stepValue} testID={testID}>
        {value}
      </Text>
      <Button label="+" kind="secondary" onPress={() => onChange(1)} testID={`${testID}-plus`} />
    </View>
  </View>
);

/**
 * Staff booking: a phone booking for later, or a walk-in seated now. Staff
 * bookings skip the online notice and hours rules, never availability.
 */
export const StaffBookingForm = ({
  restaurantId,
  date,
  startMinutes,
  walkIn,
  tableIds,
  onDone,
  onCancel,
}: {
  restaurantId: string;
  date: string;
  startMinutes: number;
  walkIn: boolean;
  /** Preselected table (live floor). */
  tableIds?: string[];
  onDone: (r: Reservation) => void;
  onCancel: () => void;
}) => {
  const user = useSessionUser();
  const [party, setParty] = useState(2);
  const [start, setStart] = useState(Math.ceil(startMinutes / 15) * 15);
  const [name, setName] = useState('');
  const [options, setOptions] = useState<TableOption[] | null>(null);
  const [pick, setPick] = useState<string[] | undefined>(tableIds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = useMemo(() => `staff-${Date.now()}-${Math.random()}`, []);

  if (!user) {
    return null;
  }
  const time = hhmm(Math.min(start, 23 * 60 + 45));
  const find = async () => {
    setError(null);
    try {
      const found = await reservationRepository.findTables(user, restaurantId, { date, start: time, partySize: party });
      setOptions(found);
      if (tableIds && !found.some(o => o.tableIds.join() === tableIds.join())) {
        setPick(undefined);
        setError('The selected table is not free for this party and time. Pick another.');
      }
    } catch (e: any) {
      setError(e?.message ?? 'Could not search tables');
    }
  };
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await reservationRepository.create(user, restaurantId, {
        date,
        start: time,
        partySize: party,
        tableIds: pick,
        guestLabel: name,
        source: walkIn ? 'walkIn' : 'owner',
        idempotencyKey: key,
        seatNow: walkIn,
      });
      onDone(r);
    } catch (e: any) {
      setError(e?.message ?? 'Could not save the booking');
      setBusy(false);
    }
  };

  return (
    <Card>
      <Text style={s.title}>{walkIn ? 'Seat a walk-in' : 'New phone booking'}</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={walkIn ? 'Name (optional)' : 'Guest name'}
        placeholderTextColor="#A8ADB1"
        style={s.input}
        accessibilityLabel="Guest name"
        testID="staff-name"
      />
      <View style={s.row}>
        <Stepper
          label="Guests"
          value={String(party)}
          onChange={d => {
            setParty(p => Math.max(1, Math.min(30, p + d)));
            setOptions(null);
          }}
          testID="staff-party"
        />
        {!walkIn && (
          <Stepper
            label="Time"
            value={time}
            onChange={d => {
              setStart(m => Math.max(0, Math.min(23 * 60 + 45, m + d * 15)));
              setOptions(null);
            }}
            testID="staff-time"
          />
        )}
      </View>
      {options === null ? (
        <Button label="Find a table" kind="secondary" onPress={find} testID="staff-find" />
      ) : options.length === 0 ? (
        <Text style={s.note}>No free table fits {party} at {time}.</Text>
      ) : (
        <View style={s.chips}>
          {options.slice(0, 8).map((o, i) => (
            <Chip
              key={o.key}
              label={`${i === 0 ? 'Best: ' : ''}${o.label} · ${o.seats}`}
              selected={pick ? pick.join() === o.tableIds.join() : i === 0}
              onPress={() => setPick(o.tableIds)}
              testID={`staff-table-${o.tables[0].number}`}
            />
          ))}
        </View>
      )}
      {error && <Text style={s.error}>{error}</Text>}
      <View style={s.actions}>
        <View style={s.flex}>
          <Button label="Cancel" kind="secondary" onPress={onCancel} />
        </View>
        <View style={s.flex}>
          <Button
            label={busy ? 'Saving…' : walkIn ? 'Seat now' : 'Save booking'}
            onPress={save}
            disabled={busy || !options?.length || (!walkIn && !name.trim())}
            testID="staff-save"
          />
        </View>
      </View>
    </Card>
  );
};

export const nextQuarter = (minutes: number) => toMinutes(hhmm(Math.ceil(minutes / 15) * 15));

const s = StyleSheet.create({
  title: { fontFamily: C.bold, fontSize: 17, color: C.ink, marginBottom: 10 },
  input: { backgroundColor: '#F2F2F5', borderRadius: 14, paddingHorizontal: 14, height: 46, fontFamily: C.medium, fontSize: 15, color: C.ink, marginBottom: 12 },
  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  stepper: { flex: 1 },
  stepLabel: { fontFamily: C.font, color: C.dim, fontSize: 12, marginBottom: 6 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepValue: { fontFamily: C.bold, fontSize: 18, color: C.ink, minWidth: 54, textAlign: 'center', fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: { fontFamily: C.font, color: C.dim },
  error: { fontFamily: C.medium, color: C.bad, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  flex: { flex: 1 },
});
