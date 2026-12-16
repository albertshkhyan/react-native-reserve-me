import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSessionUser } from '@features/session';
import { NewRestaurantInput, restaurantRepository } from '@features/restaurants';
import { ROOM_LIMITS, validateRoomSize } from '@features/layout-engine';
import { sameEveryDay } from '@features/booking';
import { useAdmin } from '../AdminContext';
import { AdminRoute } from '../navigation/routes';
import { Button, C, Card, Chip, Screen, SectionTitle } from '../components/kit';

const CUISINES = ['Modern European', 'Italian', 'Cafe & brunch', 'Asian', 'Grill', 'Other'];
const HOURS = [
  { label: 'Breakfast & lunch · 08–16', open: '08:00', close: '16:00' },
  { label: 'Lunch & dinner · 12–23', open: '12:00', close: '23:00' },
  { label: 'Dinner · 17–23:30', open: '17:00', close: '23:30' },
];

const SizeStepper = ({
  label,
  value,
  min,
  max,
  onChange,
  testID,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  testID: string;
}) => (
  <View style={s.stepper}>
    <Text style={s.stepLabel}>{label}</Text>
    <View style={s.stepRow}>
      {[-1, 1].map(d => (
        <Pressable
          key={d}
          onPress={() => onChange(Math.max(min, Math.min(max, value + d)))}
          accessibilityRole="button"
          accessibilityLabel={`${d > 0 ? 'Increase' : 'Decrease'} ${label}`}
          testID={`${testID}-${d > 0 ? 'plus' : 'minus'}`}
          style={s.stepButton}>
          <Text style={s.stepSign}>{d > 0 ? '+' : '−'}</Text>
        </Pressable>
      ))}
    </View>
    <Text style={s.stepValue} testID={testID}>
      {value} m
    </Text>
  </View>
);

const CreateRestaurantScreen = () => {
  const user = useSessionUser();
  const navigation = useNavigation<any>();
  const { refresh, setActiveId } = useAdmin();
  const [name, setName] = useState('');
  const [cuisine, setCuisine] = useState(CUISINES[0]);
  const [hours, setHours] = useState(HOURS[1]);
  const [width, setWidth] = useState(15);
  const [length, setLength] = useState(20);
  const [template, setTemplate] = useState<NewRestaurantInput['template']>('empty');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const roomError = validateRoomSize(width, length);
  const create = async () => {
    if (!user || roomError) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await restaurantRepository.create(user, {
        name,
        cuisine,
        // Same hours every day to start; per-day hours and closed days live in Settings.
        weeklyHours: sameEveryDay(hours.open, hours.close),
        room: { width, length },
        template,
      });
      await refresh();
      setActiveId(r.id);
      navigation.replace(AdminRoute.BUILDER, { restaurantId: r.id });
    } catch (e: any) {
      setError(e?.message ?? 'Could not create the restaurant');
      setBusy(false);
    }
  };

  return (
    <Screen
      title="New restaurant"
      right={<Button label="Cancel" kind="secondary" onPress={() => navigation.goBack()} />}
      testID="create-restaurant">
      <SectionTitle>Name</SectionTitle>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="e.g. Harbour Kitchen"
        placeholderTextColor="#A8ADB1"
        style={s.input}
        accessibilityLabel="Restaurant name"
        testID="name-input"
        returnKeyType="done"
      />
      <SectionTitle>Cuisine</SectionTitle>
      <View style={s.wrap}>
        {CUISINES.map(c => (
          <Chip key={c} label={c} selected={c === cuisine} onPress={() => setCuisine(c)} />
        ))}
      </View>
      <SectionTitle>Opening hours</SectionTitle>
      <View style={s.wrap}>
        {HOURS.map(h => (
          <Chip key={h.label} label={h.label} selected={h === hours} onPress={() => setHours(h)} />
        ))}
      </View>
      <SectionTitle>Room size</SectionTitle>
      <Card style={s.row}>
        <SizeStepper
          label="Width"
          value={width}
          min={ROOM_LIMITS.width.min}
          max={ROOM_LIMITS.width.max}
          onChange={setWidth}
          testID="room-width"
        />
        <SizeStepper
          label="Length"
          value={length}
          min={ROOM_LIMITS.length.min}
          max={ROOM_LIMITS.length.max}
          onChange={setLength}
          testID="room-length"
        />
      </Card>
      <SectionTitle>Start from</SectionTitle>
      <View style={s.templates}>
        <Chip label="Empty room" selected={template === 'empty'} onPress={() => setTemplate('empty')} testID="template-empty" />
        <Chip label="Starter layout · 6 tables" selected={template === 'starter'} onPress={() => setTemplate('starter')} testID="template-starter" />
      </View>
      <Text style={s.hint}>You can change hours per day, add closed days and publish from Settings. New restaurants start as drafts.</Text>
      {(error || roomError) && <Text style={s.error}>{error ?? roomError}</Text>}
      <Button
        label={busy ? 'Creating…' : 'Create and open floor plan'}
        onPress={create}
        disabled={busy || !name.trim() || !!roomError}
        testID="create-submit"
      />
    </Screen>
  );
};

export default CreateRestaurantScreen;

const s = StyleSheet.create({
  stepper: { flex: 1, alignItems: 'center' },
  stepLabel: { fontFamily: C.font, color: C.dim, fontSize: 12 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  stepButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#ECECEF', alignItems: 'center', justifyContent: 'center' },
  stepSign: { fontFamily: C.bold, fontSize: 18, color: C.ink },
  stepValue: { fontFamily: C.bold, fontSize: 22, color: C.ink, marginTop: 6 },
  input: { backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 16, height: 52, fontFamily: C.medium, fontSize: 16, color: C.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row' },
  templates: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  error: { color: C.bad, marginBottom: 10 },
  hint: { fontFamily: C.font, color: C.dim, fontSize: 12, marginBottom: 14 },
});
