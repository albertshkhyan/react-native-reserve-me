import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { authRepository } from '@features/session';
import { useAdmin } from '../AdminContext';
import { AdminRoute } from '../navigation/routes';
import { Button, C, Card, SampleBadge, Screen } from '../components/kit';

const RestaurantsScreen = ({ showOwner = false }: { showOwner?: boolean }) => {
  const navigation = useNavigation<any>();
  const { items, setActiveId, error } = useAdmin();
  const [emails, setEmails] = useState<Record<string, string>>({});
  useEffect(() => {
    if (showOwner) {
      authRepository
        .listAccounts()
        .then(list => setEmails(Object.fromEntries(list.map(a => [a.id, a.email]))));
    }
  }, [showOwner]);
  return (
    <Screen
      title={showOwner ? 'All restaurants' : 'Restaurants'}
      subtitle={`${items.length} ${items.length === 1 ? 'restaurant' : 'restaurants'}`}
      testID="restaurants">
      {error && <Text style={s.error}>{error}</Text>}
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
            {restaurant.isSample && <SampleBadge />}
          </View>
          <View style={s.action}>
            <Button
              label="Open floor plan"
              kind="secondary"
              testID={`open-${restaurant.id}`}
              onPress={() => {
                setActiveId(restaurant.id);
                navigation.navigate(AdminRoute.BUILDER, { restaurantId: restaurant.id });
              }}
            />
          </View>
        </Card>
      ))}
      {!showOwner && (
        <Button label="New restaurant" onPress={() => navigation.navigate(AdminRoute.CREATE)} testID="new-restaurant" />
      )}
    </Screen>
  );
};

export default RestaurantsScreen;

const s = StyleSheet.create({
  error: { color: C.bad, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  name: { fontFamily: C.bold, fontSize: 18, color: C.ink },
  meta: { fontFamily: C.font, fontSize: 13, color: C.dim, marginTop: 2 },
  owner: { fontFamily: C.font, fontSize: 12, color: C.dim, marginTop: 2 },
  action: { marginTop: 12 },
});
