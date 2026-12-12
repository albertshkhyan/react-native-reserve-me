import React, { useCallback } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { changeFeed, guestRepository, SearchResult } from '@features/restaurants';
import { useResource } from '@hooks/useResource';
import { usePullToRefresh } from '@hooks/usePullToRefresh';
import { PrivateScreen } from '@app/navigation/constants';
import { partyLabel, useBookingQuery } from '../query';
import { G, GChip, GError, GLoading, Tag } from './ui';

/**
 * Published restaurants matching the text, each with whether a table fits
 * the guest's party at the chosen time, and nearby times when it does not.
 */
export const SearchResults = ({ text }: { text: string }) => {
  const navigation = useNavigation<any>();
  const { query, setQuery } = useBookingQuery();
  const subscribe = useCallback((onChange: () => void) => changeFeed.subscribe(() => onChange()), []);
  const res = useResource(
    () => guestRepository.search({ ...query, text }),
    [query.date, query.start, query.partySize, text],
    subscribe,
  );

  const pull = usePullToRefresh(res.reload);

  const open = (r: SearchResult, start?: string) => {
    if (start) {
      setQuery({ start });
      navigation.navigate(PrivateScreen.BOOKING, {
        restaurantId: r.restaurant.id,
        date: query.date,
        start,
        partySize: query.partySize,
      });
    } else {
      navigation.navigate(PrivateScreen.RESTAURANT, { restaurantId: r.restaurant.id });
    }
  };

  if (res.status === 'loading') {
    return <GLoading label="Searching…" />;
  }
  if (res.status === 'error') {
    return <GError message={res.error ?? 'Search failed'} onRetry={res.reload} testID="search-error" />;
  }
  return (
    <FlatList
      data={res.data ?? []}
      keyExtractor={r => r.restaurant.id}
      contentContainerStyle={s.list}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />}
      ListHeaderComponent={
        res.stale && res.error ? <GError message={`Showing earlier results. ${res.error}`} onRetry={res.reload} /> : null
      }
      ListEmptyComponent={
        <Text style={s.empty} testID="search-empty">
          {text ? `No restaurants match “${text}”.` : 'No restaurants are taking bookings yet.'}
        </Text>
      }
      renderItem={({ item: r }) => {
        const ok = r.options.length > 0;
        return (
          <View style={s.card} testID={`result-${r.restaurant.id}`}>
            <Pressable
              onPress={() => open(r)}
              accessibilityRole="button"
              accessibilityLabel={`${r.restaurant.name}, ${r.restaurant.cuisine}. ${ok ? `Table available at ${query.start}` : r.reason ?? 'Not available'}`}
              testID={`result-open-${r.restaurant.id}`}>
              <View style={s.row}>
                <Text style={s.name}>{r.restaurant.name}</Text>
                {r.restaurant.isSample && <Tag label="Sample" tone="accent" />}
              </View>
              <Text style={s.meta}>
                {r.restaurant.cuisine}
                {r.restaurant.address ? ` · ${r.restaurant.address}` : ''}
              </Text>
            </Pressable>
            {ok ? (
              <View style={s.row}>
                <Text style={s.ok}>
                  Table for {partyLabel(query.partySize)} at {query.start}
                </Text>
                <GChip
                  label="Book"
                  selected
                  onPress={() => open(r, query.start)}
                  testID={`book-${r.restaurant.id}`}
                  accessibilityLabel={`Book ${r.restaurant.name} at ${query.start}`}
                />
              </View>
            ) : (
              <>
                <Text style={s.no}>{r.reason ?? 'Not available'}</Text>
                {r.alternatives.length > 0 && (
                  <View style={s.alts}>
                    {r.alternatives.map(t => (
                      <GChip
                        key={t}
                        label={t}
                        onCard
                        onPress={() => open(r, t)}
                        testID={`alt-${r.restaurant.id}-${t.replace(':', '')}`}
                        accessibilityLabel={`Book ${r.restaurant.name} at ${t} instead`}
                      />
                    ))}
                  </View>
                )}
              </>
            )}
          </View>
        );
      }}
    />
  );
};

const s = StyleSheet.create({
  list: { gap: 12, paddingBottom: 40 },
  empty: { fontFamily: G.font, color: G.dim, paddingVertical: 20, textAlign: 'center' },
  card: { backgroundColor: G.soft, borderRadius: 16, padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontFamily: G.bold, fontSize: 18, color: G.ink, flex: 1 },
  meta: { fontFamily: G.font, color: G.dim, marginTop: 2 },
  ok: { fontFamily: G.medium, color: G.good, flex: 1 },
  no: { fontFamily: G.medium, color: G.ink },
  alts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
