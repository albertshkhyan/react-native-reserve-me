import React, { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatShifts, shiftsOn, WEEKDAYS } from '@features/booking';
import { changeFeed, guestRepository } from '@features/restaurants';
import { useResource } from '@hooks/useResource';
import { PrivateScreen } from '@app/navigation/constants';
import { useBookingQuery } from '../query';
import { QueryBar } from '../components/QueryBar';
import { G, GChip, GError, GLoading, Tag } from '../components/ui';

/** Monday-first, as most diners read a week. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const RestaurantDetailsScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const restaurantId: string = route.params?.restaurantId;
  const { query, setQuery } = useBookingQuery();

  const subscribe = useCallback(
    (onChange: () => void) =>
      changeFeed.subscribe(e => {
        if (e.restaurantId === restaurantId || e.restaurantId === '*') {
          onChange();
        }
      }),
    [restaurantId],
  );
  const info = useResource(() => guestRepository.getPublished(restaurantId), [restaurantId], subscribe);
  const slots = useResource(
    () => guestRepository.slots(restaurantId, query.date, query.partySize),
    [restaurantId, query.date, query.partySize],
    subscribe,
  );

  const r = info.data?.restaurant;
  const today = r ? shiftsOn(r.weeklyHours, r.specialDays, query.date) : null;
  const open = (slots.data ?? []).filter(x => x.options > 0);

  const choose = (start: string) => {
    setQuery({ start });
    navigation.navigate(PrivateScreen.BOOKING, {
      restaurantId,
      date: query.date,
      start,
      partySize: query.partySize,
    });
  };

  return (
    <View style={[s.root, { paddingTop: insets.top }]} testID="restaurant-details">
      <View style={s.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          testID="details-back"
          hitSlop={10}
          style={s.back}>
          <Text style={s.backText}>‹ Back</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 32 }]}>
        {info.status === 'loading' && <GLoading label="Loading restaurant…" />}
        {info.status === 'error' && <GError message={info.error ?? 'Could not load'} onRetry={info.reload} testID="details-error" />}
        {r && (
          <>
            <Text style={s.name} accessibilityRole="header" testID="details-name">
              {r.name}
            </Text>
            <View style={s.tags}>
              <Tag label={r.cuisine} />
              {r.isSample && <Tag label="Sample restaurant" tone="accent" />}
            </View>
            {!!r.description && <Text style={s.body}>{r.description}</Text>}
            {!!r.address && <Text style={s.meta}>{r.address}</Text>}
            {!!r.phone && <Text style={s.meta}>{r.phone}</Text>}

            <Text style={s.section}>Find a table</Text>
            <QueryBar testID="details-query" />

            {today && (
              <Text style={s.meta} testID="details-hours-today">
                {today.special ? `${today.special.label || 'Special day'}: ` : 'Open: '}
                {formatShifts(today.shifts)}
              </Text>
            )}

            {slots.status === 'loading' && <GLoading label="Checking times…" />}
            {slots.status === 'error' && (
              <GError message={slots.error ?? 'Could not load times'} onRetry={slots.reload} testID="slots-error" />
            )}
            {slots.status === 'ready' && (
              <>
                {open.length === 0 ? (
                  <Text style={s.empty} testID="slots-empty">
                    {(slots.data ?? []).length === 0
                      ? 'No bookable times on this day.'
                      : `Fully booked for ${query.partySize} on this day. Try another date or party size.`}
                  </Text>
                ) : (
                  <View style={s.slots} testID="slots">
                    {(slots.data ?? []).map(x => (
                      <GChip
                        key={x.time}
                        label={x.time}
                        selected={x.time === query.start && x.options > 0}
                        disabled={x.options === 0}
                        onPress={() => choose(x.time)}
                        accessibilityLabel={x.options > 0 ? `${x.time}, available` : `${x.time}, full`}
                        testID={`slot-${x.time.replace(':', '')}`}
                      />
                    ))}
                  </View>
                )}
              </>
            )}

            <Text style={s.section}>Opening hours</Text>
            {WEEK_ORDER.map(d => (
              <View key={d} style={s.hoursRow}>
                <Text style={s.day}>{WEEKDAYS[d]}</Text>
                <Text style={s.hours}>{formatShifts(r.weeklyHours[d] ?? [])}</Text>
              </View>
            ))}
            <Text style={s.note}>
              Times are local to the restaurant ({r.timeZone}).
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
};

export default RestaurantDetailsScreen;

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: G.bg },
  topBar: { paddingHorizontal: 16, paddingVertical: 6 },
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  backText: { fontFamily: G.medium, fontSize: 17, color: G.ink },
  content: { paddingHorizontal: 20, gap: 10 },
  name: { fontFamily: G.bold, fontSize: 28, color: G.ink },
  tags: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  body: { fontFamily: G.font, fontSize: 15, color: G.ink, lineHeight: 21 },
  meta: { fontFamily: G.font, color: G.dim },
  section: { fontFamily: G.bold, fontSize: 18, color: G.ink, marginTop: 14 },
  empty: { fontFamily: G.font, color: G.dim, paddingVertical: 8 },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hoursRow: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { fontFamily: G.medium, color: G.ink },
  hours: { fontFamily: G.font, color: G.ink },
  note: { fontFamily: G.font, fontSize: 12, color: G.dim, marginTop: 4 },
});
