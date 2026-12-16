import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSessionUser } from '@features/session';
import {
  addDaysISO,
  BookingRules,
  deviceTimeZone,
  hhmm,
  Shift,
  SpecialDay,
  toMinutes,
  validateHours,
  WEEKDAYS,
  WeeklyHours,
  zonedNow,
} from '@features/booking';
import {
  canPublish,
  restaurantRepository,
  Restaurant,
  RULE_LIMITS,
  validateRestaurant,
} from '@features/restaurants';
import { useAdmin } from '../AdminContext';
import { Button, C, Card, Chip, ErrorState, Loading, Screen, SectionTitle } from '../components/kit';
import { StatusPill } from '../components/StatusPill';
import { AdminRoute } from '../navigation/routes';

const CUISINES = ['Modern European', 'Italian', 'Japanese', 'Armenian', 'Cafe & brunch', 'Grill', 'Mediterranean', 'Other'];

const RULE_LABEL: Record<keyof BookingRules, { label: string; unit: string }> = {
  durationMin: { label: 'Sitting length', unit: 'min' },
  bufferMin: { label: 'Turnaround between sittings', unit: 'min' },
  minNoticeMin: { label: 'Book at least', unit: 'min ahead' },
  maxAdvanceDays: { label: 'Book up to', unit: 'days ahead' },
  slotIntervalMin: { label: 'Start times every', unit: 'min' },
};

const clampTime = (m: number) => Math.max(0, Math.min(24 * 60, m));

const TimeStep = ({ value, onChange, label, testID }: { value: string; onChange: (v: string) => void; label: string; testID: string }) => (
  <View style={s.timeStep}>
    <Pressable
      onPress={() => onChange(hhmm(clampTime(toMinutes(value) - 30)))}
      accessibilityRole="button"
      accessibilityLabel={`${label} 30 minutes earlier`}
      testID={`${testID}-minus`}
      style={s.tsBtn}>
      <Text style={s.tsSign}>−</Text>
    </Pressable>
    <Text style={s.tsValue} accessibilityLabel={`${label} ${value}`} testID={testID}>
      {value}
    </Text>
    <Pressable
      onPress={() => onChange(hhmm(clampTime(toMinutes(value) + 30)))}
      accessibilityRole="button"
      accessibilityLabel={`${label} 30 minutes later`}
      testID={`${testID}-plus`}
      style={s.tsBtn}>
      <Text style={s.tsSign}>+</Text>
    </Pressable>
  </View>
);

const ShiftsEditor = ({
  shifts,
  onChange,
  testID,
}: {
  shifts: Shift[];
  onChange: (next: Shift[]) => void;
  testID: string;
}) => (
  <View>
    {shifts.map((sh, i) => (
      <View key={i} style={s.shift}>
        <TimeStep label="Opens" value={sh.open} onChange={v => onChange(shifts.map((x, j) => (j === i ? { ...x, open: v } : x)))} testID={`${testID}-${i}-open`} />
        <Text style={s.dash}>–</Text>
        <TimeStep label="Closes" value={sh.close} onChange={v => onChange(shifts.map((x, j) => (j === i ? { ...x, close: v } : x)))} testID={`${testID}-${i}-close`} />
        <Pressable
          onPress={() => onChange(shifts.filter((_, j) => j !== i))}
          accessibilityRole="button"
          accessibilityLabel="Remove this shift"
          testID={`${testID}-${i}-remove`}
          style={s.remove}>
          <Text style={s.removeText}>×</Text>
        </Pressable>
      </View>
    ))}
    {shifts.length < 3 && (
      <Pressable
        onPress={() => {
          const last = shifts[shifts.length - 1];
          const open = last ? hhmm(Math.min(toMinutes(last.close) + 60, 22 * 60)) : '12:00';
          onChange([...shifts, { open, close: hhmm(Math.min(toMinutes(open) + 180, 24 * 60)) }]);
        }}
        accessibilityRole="button"
        testID={`${testID}-add`}
        style={s.addShift}>
        <Text style={s.addShiftText}>{shifts.length ? '+ Split shift' : '+ Open this day'}</Text>
      </Pressable>
    )}
  </View>
);

type Draft = Omit<Restaurant, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'schemaVersion' | 'isSample' | 'status'>;

const toDraft = (r: Restaurant): Draft => ({
  name: r.name,
  description: r.description,
  cuisine: r.cuisine,
  address: r.address,
  phone: r.phone,
  email: r.email,
  timeZone: r.timeZone,
  weeklyHours: r.weeklyHours,
  specialDays: r.specialDays,
  booking: r.booking,
});

const SettingsScreen = () => {
  const user = useSessionUser();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { items, loaded, error: listError, refresh } = useAdmin();
  const summary = items.find(i => i.restaurant.id === route.params?.restaurantId);
  const r = summary?.restaurant;
  const [draft, setDraft] = useState<Draft | null>(r ? toDraft(r) : null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: 'good' | 'bad' } | null>(null);
  const [specialOffset, setSpecialOffset] = useState(7);

  useEffect(() => {
    if (r && !draft) {
      setDraft(toDraft(r));
    }
  }, [r, draft]);

  const errors = useMemo(() => (draft ? validateRestaurant(draft) : []), [draft]);
  const dirty = !!(r && draft && JSON.stringify(toDraft(r)) !== JSON.stringify(draft));

  if (!r || !draft || !user) {
    return (
      <Screen title="Settings" right={<Button label="Close" kind="secondary" onPress={() => navigation.goBack()} />}>
        {!loaded && listError ? <ErrorState message={listError} onRetry={refresh} /> : <Loading />}
      </Screen>
    );
  }

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft(d => (d ? { ...d, [k]: v } : d));
    setMessage(null);
  };
  const setDay = (day: number, shifts: Shift[]) =>
    set('weeklyHours', draft.weeklyHours.map((x, i) => (i === day ? shifts : x)) as WeeklyHours);

  const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key);
    setMessage(null);
    try {
      await fn();
      await refresh();
      setMessage({ text: ok, tone: 'good' });
    } catch (e: any) {
      const details: string[] = e?.details ?? [];
      setMessage({ text: [e?.message ?? 'That did not work', ...details.filter(d => d !== e?.message)].join('\n'), tone: 'bad' });
    } finally {
      setBusy(null);
    }
  };

  const save = () => run('save', () => restaurantRepository.update(user, r.id, draft), 'Saved');
  const ready = canPublish(summary!.readiness);
  const today = zonedNow(new Date(), draft.timeZone).date;
  const hoursErrors = validateHours(draft.weeklyHours, draft.specialDays);

  const confirmDelete = () =>
    Alert.alert('Delete restaurant?', `${r.name}, its floor plan and its booking history are removed from this device.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          run(
            'delete',
            async () => {
              await restaurantRepository.remove(user, r.id);
              navigation.navigate(AdminRoute.TABS);
            },
            'Deleted',
          ),
      },
    ]);

  return (
    <Screen
      title="Settings"
      subtitle={r.name}
      right={<Button label="Close" kind="secondary" onPress={() => navigation.goBack()} testID="settings-close" />}
      testID="settings">
      {/* Publishing */}
      <Card>
        <View style={s.row}>
          <Text style={s.cardTitle}>Guest booking</Text>
          <StatusPill status={r.status} />
        </View>
        <Text style={s.body}>
          {r.status === 'published'
            ? 'Guests can find this restaurant and book tables.'
            : r.status === 'archived'
            ? 'Archived: hidden from guests. Existing bookings stay valid.'
            : 'Draft: only you can see it. Publish when the checklist is done.'}
        </Text>
        {summary!.readiness
          .filter(i => i.required && !i.done)
          .map(i => (
            <Text key={i.id} style={s.missing}>
              • {i.label}
            </Text>
          ))}
        <View style={s.buttons}>
          {r.status !== 'published' && (
            <Button
              label={busy === 'publish' ? 'Publishing…' : 'Publish'}
              disabled={!ready || !!busy || dirty}
              onPress={() => run('publish', () => restaurantRepository.setStatus(user, r.id, 'published'), 'Published — guests can book now')}
              testID="publish"
            />
          )}
          {r.status === 'published' && (
            <Button
              label="Unpublish"
              kind="secondary"
              disabled={!!busy}
              onPress={() => run('draft', () => restaurantRepository.setStatus(user, r.id, 'draft'), 'Unpublished — back to draft')}
              testID="unpublish"
            />
          )}
          {r.status !== 'archived' && !r.isSample && (
            <Button
              label="Archive"
              kind="secondary"
              disabled={!!busy}
              onPress={() => run('archive', () => restaurantRepository.setStatus(user, r.id, 'archived'), 'Archived')}
              testID="archive"
            />
          )}
        </View>
        {dirty && r.status !== 'published' && <Text style={s.hint}>Save your changes before publishing.</Text>}
      </Card>
      {message && (
        <Text style={[s.message, message.tone === 'bad' ? s.bad : s.good]} accessibilityLiveRegion="polite" testID="settings-message">
          {message.text}
        </Text>
      )}

      {/* Details */}
      <SectionTitle>Details</SectionTitle>
      <Card>
        <Text style={s.label}>Name</Text>
        <TextInput value={draft.name} onChangeText={v => set('name', v)} style={s.input} maxLength={60} accessibilityLabel="Name" testID="settings-name" />
        <Text style={s.label}>Description</Text>
        <TextInput
          value={draft.description}
          onChangeText={v => set('description', v)}
          style={[s.input, s.multiline]}
          multiline
          maxLength={500}
          placeholder="What guests should know"
          placeholderTextColor="#A8ADB1"
          accessibilityLabel="Description"
          testID="settings-description"
        />
        <Text style={s.label}>Cuisine</Text>
        <View style={s.wrap}>
          {CUISINES.map(c => (
            <Chip key={c} label={c} selected={draft.cuisine === c} onPress={() => set('cuisine', c)} />
          ))}
        </View>
        <Text style={s.label}>Address</Text>
        <TextInput
          value={draft.address}
          onChangeText={v => set('address', v)}
          style={s.input}
          placeholder="Street, city"
          placeholderTextColor="#A8ADB1"
          accessibilityLabel="Address"
          testID="settings-address"
        />
        <Text style={s.label}>Phone</Text>
        <TextInput value={draft.phone} onChangeText={v => set('phone', v)} style={s.input} keyboardType="phone-pad" accessibilityLabel="Phone" testID="settings-phone" />
        <Text style={s.label}>Email</Text>
        <TextInput
          value={draft.email}
          onChangeText={v => set('email', v)}
          style={s.input}
          keyboardType="email-address"
          autoCapitalize="none"
          accessibilityLabel="Email"
          testID="settings-email"
        />
        <Text style={s.hint}>Photos: uploading needs an image picker, which is not part of this build yet.</Text>
      </Card>

      {/* Weekly hours */}
      <SectionTitle>Opening hours</SectionTitle>
      <Card>
        {draft.weeklyHours.map((shifts, day) => (
          <View key={day} style={s.day} testID={`hours-${day}`}>
            <View style={s.row}>
              <Text style={s.dayName}>{WEEKDAYS[day]}</Text>
              {shifts.length ? (
                <Pressable onPress={() => setDay(day, [])} accessibilityRole="button" testID={`closed-${day}`}>
                  <Text style={s.link}>Set closed</Text>
                </Pressable>
              ) : (
                <Text style={s.closed}>Closed</Text>
              )}
            </View>
            <ShiftsEditor shifts={shifts} onChange={next => setDay(day, next)} testID={`day-${day}`} />
          </View>
        ))}
        <Pressable
          onPress={() => set('weeklyHours', draft.weeklyHours.map(() => draft.weeklyHours[1].map(x => ({ ...x }))) as WeeklyHours)}
          accessibilityRole="button"
          testID="copy-monday"
          style={s.copy}>
          <Text style={s.link}>Copy Monday's hours to every day</Text>
        </Pressable>
      </Card>

      {/* Special days */}
      <SectionTitle>Holidays and special hours</SectionTitle>
      <Card>
        {draft.specialDays.length === 0 && <Text style={s.body}>No special days. Add holidays or events that change the usual hours.</Text>}
        {draft.specialDays.map((sp, i) => (
          <View key={sp.date} style={s.day}>
            <View style={s.row}>
              <Text style={s.dayName}>
                {sp.date} · {sp.label}
              </Text>
              <Pressable
                onPress={() => set('specialDays', draft.specialDays.filter((_, j) => j !== i))}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${sp.label}`}>
                <Text style={s.link}>Remove</Text>
              </Pressable>
            </View>
            {sp.closed ? (
              <Text style={s.closed}>Closed all day</Text>
            ) : (
              <ShiftsEditor
                shifts={sp.shifts}
                onChange={next => set('specialDays', draft.specialDays.map((x, j) => (j === i ? { ...x, shifts: next } : x)))}
                testID={`special-${i}`}
              />
            )}
          </View>
        ))}
        <View style={s.addSpecial}>
          <Text style={s.label}>New date</Text>
          <View style={s.row}>
            <TimeStepDate value={addDaysISO(today, specialOffset)} onChange={d => setSpecialOffset(Math.max(0, specialOffset + d))} />
          </View>
          <View style={s.buttons}>
            {(['closed', 'special'] as const).map(kind => (
              <Button
                key={kind}
                label={kind === 'closed' ? '+ Closed day' : '+ Special hours'}
                kind="secondary"
                onPress={() => {
                  const date = addDaysISO(today, specialOffset);
                  if (draft.specialDays.some(x => x.date === date)) {
                    setMessage({ text: `${date} is already listed`, tone: 'bad' });
                    return;
                  }
                  const next: SpecialDay = {
                    date,
                    label: kind === 'closed' ? 'Holiday' : 'Special hours',
                    closed: kind === 'closed',
                    shifts: kind === 'closed' ? [] : [{ open: '18:00', close: '23:00' }],
                  };
                  set('specialDays', [...draft.specialDays, next].sort((a, b) => a.date.localeCompare(b.date)));
                }}
                testID={`add-special-${kind}`}
              />
            ))}
          </View>
        </View>
        {hoursErrors.length > 0 && <Text style={[s.message, s.bad]}>{hoursErrors[0]}</Text>}
      </Card>

      {/* Booking rules */}
      <SectionTitle>Booking rules</SectionTitle>
      <Card>
        {(Object.keys(RULE_LABEL) as (keyof BookingRules)[]).map(k => {
          const lim = RULE_LIMITS[k];
          const v = draft.booking[k];
          const change = (d: number) =>
            set('booking', { ...draft.booking, [k]: Math.max(lim.min, Math.min(lim.max, v + d * lim.step)) });
          return (
            <View key={k} style={s.rule}>
              <Text style={s.ruleLabel}>{RULE_LABEL[k].label}</Text>
              <View style={s.ruleStep}>
                <Pressable onPress={() => change(-1)} accessibilityRole="button" accessibilityLabel={`Decrease ${RULE_LABEL[k].label}`} testID={`rule-${k}-minus`} style={s.tsBtn}>
                  <Text style={s.tsSign}>−</Text>
                </Pressable>
                <Text style={s.ruleValue} testID={`rule-${k}`}>
                  {v} {RULE_LABEL[k].unit}
                </Text>
                <Pressable onPress={() => change(1)} accessibilityRole="button" accessibilityLabel={`Increase ${RULE_LABEL[k].label}`} testID={`rule-${k}-plus`} style={s.tsBtn}>
                  <Text style={s.tsSign}>+</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
        <Text style={s.hint}>
          A table is held for the sitting plus the turnaround, so a {draft.booking.durationMin}-minute sitting at 19:00 frees the table at{' '}
          {hhmm(19 * 60 + draft.booking.durationMin + draft.booking.bufferMin)}.
        </Text>
      </Card>

      {/* Time zone */}
      <SectionTitle>Time zone</SectionTitle>
      <Card>
        <Text style={s.body}>Booking times are in {draft.timeZone}.</Text>
        {draft.timeZone !== deviceTimeZone() && (
          <Button label={`Use this device's zone (${deviceTimeZone()})`} kind="secondary" onPress={() => set('timeZone', deviceTimeZone())} />
        )}
      </Card>

      {/* Rooms */}
      <SectionTitle>Rooms</SectionTitle>
      <Card>
        <Text style={s.body}>
          Resize rooms and add terraces or VIP rooms in the floor plan, where every change is checked against the walls and the furniture.
        </Text>
        <Button label="Open floor plan" kind="secondary" onPress={() => navigation.navigate(AdminRoute.BUILDER, { restaurantId: r.id })} />
      </Card>

      <View style={s.saveBar}>
        {errors.length > 0 && <Text style={[s.message, s.bad]}>{errors[0]}</Text>}
        <Button label={busy === 'save' ? 'Saving…' : dirty ? 'Save changes' : 'Saved'} disabled={!dirty || errors.length > 0 || !!busy} onPress={save} testID="settings-save" />
      </View>

      {!r.isSample && (
        <>
          <SectionTitle>Delete</SectionTitle>
          <Card>
            <Text style={s.body}>Deleting is refused while there are upcoming bookings; archive instead.</Text>
            <Button label="Delete restaurant" kind="danger" disabled={!!busy} onPress={confirmDelete} testID="delete-restaurant" />
          </Card>
        </>
      )}
    </Screen>
  );
};

const TimeStepDate = ({ value, onChange }: { value: string; onChange: (delta: number) => void }) => (
  <View style={s.timeStep}>
    <Pressable onPress={() => onChange(-1)} accessibilityRole="button" accessibilityLabel="Previous day" style={s.tsBtn} testID="special-date-minus">
      <Text style={s.tsSign}>−</Text>
    </Pressable>
    <Text style={[s.tsValue, s.dateValue]} testID="special-date">
      {value}
    </Text>
    <Pressable onPress={() => onChange(1)} accessibilityRole="button" accessibilityLabel="Next day" style={s.tsBtn} testID="special-date-plus">
      <Text style={s.tsSign}>+</Text>
    </Pressable>
  </View>
);

export default SettingsScreen;

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontFamily: C.bold, fontSize: 17, color: C.ink },
  body: { fontFamily: C.font, color: C.dim, marginTop: 6, marginBottom: 6, lineHeight: 20 },
  missing: { fontFamily: C.medium, color: C.warn, marginTop: 2 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  hint: { fontFamily: C.font, color: C.dim, fontSize: 12, marginTop: 10 },
  message: { fontFamily: C.medium, marginBottom: 10 },
  bad: { color: C.bad },
  good: { color: C.good },
  label: { fontFamily: C.medium, color: C.ink, marginTop: 10, marginBottom: 6 },
  input: { backgroundColor: '#F2F2F5', borderRadius: 14, paddingHorizontal: 14, minHeight: 46, fontFamily: C.medium, fontSize: 15, color: C.ink },
  multiline: { minHeight: 80, paddingTop: 12, textAlignVertical: 'top' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  day: { paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line },
  dayName: { fontFamily: C.bold, color: C.ink },
  closed: { fontFamily: C.font, color: C.dim },
  link: { fontFamily: C.medium, color: C.ink, textDecorationLine: 'underline' },
  shift: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  dash: { color: C.dim },
  remove: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FDECEA', alignItems: 'center', justifyContent: 'center', marginLeft: 'auto' },
  removeText: { color: C.bad, fontFamily: C.bold, fontSize: 16 },
  addShift: { marginTop: 8 },
  addShiftText: { fontFamily: C.medium, color: C.ink },
  copy: { marginTop: 12 },
  timeStep: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tsBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#ECECEF', alignItems: 'center', justifyContent: 'center' },
  tsSign: { fontFamily: C.bold, fontSize: 16, color: C.ink },
  tsValue: { fontFamily: C.bold, color: C.ink, minWidth: 48, textAlign: 'center', fontVariant: ['tabular-nums'] },
  dateValue: { minWidth: 100 },
  addSpecial: { marginTop: 6 },
  rule: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  ruleLabel: { fontFamily: C.medium, color: C.ink, flex: 1 },
  ruleStep: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ruleValue: { fontFamily: C.bold, color: C.ink, minWidth: 104, textAlign: 'center', fontVariant: ['tabular-nums'] },
  saveBar: { marginTop: 16, marginBottom: 8 },
});
