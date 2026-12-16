import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { addDaysISO, deviceTimeZone, hhmm, MAX_PARTY, zonedNow } from '@features/booking';
import { BookingQuery, dateLabel, partyLabel, useBookingQuery } from '../query';
import { G, GChip } from './ui';

const DAYS_AHEAD = 30;
/** Half-hour steps; each restaurant's own hours decide what is bookable. */
const TIMES = Array.from({ length: 34 }, (_, i) => hhmm(7 * 60 + i * 30));

/**
 * Party, date and time. Collapsed it reads as one line; tapping opens the
 * pickers. Plain JS controls, so no native date picker is needed.
 */
export const QueryBar = ({
  onChange,
  initiallyOpen = false,
  testID = 'query',
}: {
  onChange?: (q: BookingQuery) => void;
  initiallyOpen?: boolean;
  testID?: string;
}) => {
  const { query, setQuery } = useBookingQuery();
  const [open, setOpen] = useState(initiallyOpen);
  const today = useMemo(() => zonedNow(new Date(), deviceTimeZone()).date, []);
  const dates = useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, i) => addDaysISO(today, i)), [today]);

  const set = (patch: Partial<BookingQuery>) => {
    setQuery(patch);
    onChange?.({ ...query, ...patch });
  };

  return (
    <View style={s.wrap}>
      <Pressable
        onPress={() => setOpen(o => !o)}
        accessibilityRole="button"
        accessibilityLabel={`${partyLabel(query.partySize)}, ${dateLabel(query.date, today)}, ${query.start}. ${open ? 'Hide' : 'Change'}`}
        accessibilityState={{ expanded: open }}
        testID={`${testID}-toggle`}
        style={s.summary}>
        <Text style={s.summaryText} testID={`${testID}-summary`}>
          {partyLabel(query.partySize)} · {dateLabel(query.date, today)} · {query.start}
        </Text>
        <Text style={s.change}>{open ? 'Done' : 'Change'}</Text>
      </Pressable>

      {open && (
        <View style={s.panel}>
          <View style={s.partyRow}>
            <Text style={s.label}>Guests</Text>
            <View style={s.stepper}>
              <Pressable
                onPress={() => set({ partySize: Math.max(1, query.partySize - 1) })}
                disabled={query.partySize <= 1}
                accessibilityRole="button"
                accessibilityLabel="Fewer guests"
                testID={`${testID}-party-minus`}
                hitSlop={8}
                style={[s.step, query.partySize <= 1 && s.stepOff]}>
                <Text style={s.stepText}>−</Text>
              </Pressable>
              <Text style={s.party} testID={`${testID}-party`} accessibilityLabel={partyLabel(query.partySize)}>
                {query.partySize}
              </Text>
              <Pressable
                onPress={() => set({ partySize: Math.min(MAX_PARTY, query.partySize + 1) })}
                disabled={query.partySize >= MAX_PARTY}
                accessibilityRole="button"
                accessibilityLabel="More guests"
                testID={`${testID}-party-plus`}
                hitSlop={8}
                style={[s.step, query.partySize >= MAX_PARTY && s.stepOff]}>
                <Text style={s.stepText}>+</Text>
              </Pressable>
            </View>
          </View>

          <Text style={s.label}>Date</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
            {dates.map(d => (
              <GChip
                onCard
                key={d}
                label={dateLabel(d, today)}
                selected={d === query.date}
                onPress={() => set({ date: d })}
                testID={`${testID}-date-${d}`}
              />
            ))}
          </ScrollView>

          <Text style={s.label}>Time</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
            {TIMES.map(t => (
              <GChip
                onCard
                key={t}
                label={t}
                selected={t === query.start}
                onPress={() => set({ start: t })}
                testID={`${testID}-time-${t.replace(':', '')}`}
              />
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const s = StyleSheet.create({
  wrap: { backgroundColor: G.soft, borderRadius: 16, overflow: 'hidden' },
  summary: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 48 },
  summaryText: { flex: 1, fontFamily: G.medium, fontSize: 15, color: G.ink },
  change: { fontFamily: G.bold, color: G.ink, textDecorationLine: 'underline' },
  panel: { paddingHorizontal: 16, paddingBottom: 14, gap: 8 },
  label: { fontFamily: G.medium, color: G.dim, fontSize: 13, marginTop: 6 },
  partyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  step: { width: 40, height: 40, borderRadius: 20, backgroundColor: G.bg, alignItems: 'center', justifyContent: 'center' },
  stepOff: { opacity: 0.35 },
  stepText: { fontFamily: G.bold, fontSize: 20, color: G.ink },
  party: { fontFamily: G.bold, fontSize: 18, color: G.ink, minWidth: 24, textAlign: 'center' },
  chips: { gap: 8, paddingVertical: 2 },
});
