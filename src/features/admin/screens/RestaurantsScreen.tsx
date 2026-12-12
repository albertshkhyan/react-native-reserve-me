import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { authRepository } from '@features/session';
import { useAdmin } from '../AdminContext';
import { AdminRoute } from '../navigation/routes';
import { Button, C, Card, ErrorState, Loading, SampleBadge, Screen, StaleBanner } from '../components/kit';
import { StatusPill } from '../components/StatusPill';

const RestaurantsScreen = ({ showOwner = false }: { showOwner?: boolean }) => {
  const navigation = useNavigation<any>();
  const { items, setActiveId, error, loading, loaded, refresh } = useAdmin();
  const [emails, setEmails] = useState<Record<string, string>>({});
  useEffect(() => {
    if (showOwner) {
      authRepository
        .listAccounts()
        .then(list => setEmails(Object.fromEntries(list.map(a => [a.id, a.email]))))
        // Owner emails are a convenience; the ids below still identify the owner.
        .catch(() => undefined);
    }
  }, [showOwner]);
  return (
    <Screen
      title={showOwner ? 'All restaurants' : 'Restaurants'}
      subtitle={loaded ? `${items.length} ${items.length === 1 ? 'restaurant' : 'restaurants'}` : undefined}
      onRefresh={refresh}
      testID="restaurants">
      {loading && !loaded && <Loading label="Loading restaurants…" />}
      {error && !loaded && <ErrorState message={error} onRetry={refresh} testID="restaurants-error" />}
      {error && loaded && <StaleBanner message={error} onRetry={refresh} />}
      {loaded && items.length === 0 && (
        <Card>
          <Text style={s.meta} testID="restaurants-empty">
            No restaurants yet.
          </Text>
        </Card>
      )}
      {items.map(({ restaurant, stats }) => (
        <Card key={restaurant.id}>
          <View style={s.row}>
            <View style={s.flex}>
              <Text style={s.name}>{restaurant.name}</Text>
              <Text style={s.meta}>
                {restaurant.cuisine} · {stats.tables} tables · {stats.seats} seats
              </Text>
              {showOwner && (
                <Text style={s.owner}>
                  Owner: {emails[restaurant.ownerId] ?? restaurant.ownerId}
                </Text>
              )}
            </View>
            <View style={s.badges}>
              <StatusPill status={restaurant.status} />
              {restaurant.isSample && <SampleBadge />}
            </View>
          </View>
          <View style={[s.action, s.actions]}>
            <Button
              label="Open floor plan"
              kind="secondary"
              testID={`open-${restaurant.id}`}
              onPress={() => {
                setActiveId(restaurant.id);
                navigation.navigate(AdminRoute.BUILDER, { restaurantId: restaurant.id });
              }}
            />
            <Button
              label="Settings"
              kind="secondary"
              testID={`settings-${restaurant.id}`}
              onPress={() => {
                setActiveId(restaurant.id);
                navigation.navigate(AdminRoute.SETTINGS, { restaurantId: restaurant.id });
              }}
            />
          </View>
        </Card>
      ))}
      {!showOwner && loaded && (
        <Button label="New restaurant" onPress={() => navigation.navigate(AdminRoute.CREATE)} testID="new-restaurant" />
      )}
    </Screen>
  );
};

export default RestaurantsScreen;

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  name: { fontFamily: C.bold, fontSize: 18, color: C.ink },
  meta: { fontFamily: C.font, fontSize: 13, color: C.dim, marginTop: 2 },
  owner: { fontFamily: C.font, fontSize: 12, color: C.dim, marginTop: 2 },
  action: { marginTop: 12 },
  actions: { flexDirection: 'row', gap: 8 },
  badges: { alignItems: 'flex-end', gap: 6 },
});
