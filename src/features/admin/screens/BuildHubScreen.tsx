import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAdmin } from '../AdminContext';
import { AdminRoute } from '../navigation/routes';
import { Button, C, Card, Screen } from '../components/kit';

/** Fallback screen for the Build tab; the tab button itself opens the editor. */
const BuildHubScreen = () => {
  const navigation = useNavigation<any>();
  const { active } = useAdmin();
  return (
    <Screen title="Build">
      <Card>
        <Text style={s.body}>
          {active ? `Edit the floor plan of ${active.restaurant.name}.` : 'Create a restaurant to start building.'}
        </Text>
        <Button
          label={active ? 'Open floor plan' : 'Create restaurant'}
          onPress={() =>
            active
              ? navigation.navigate(AdminRoute.BUILDER, { restaurantId: active.restaurant.id })
              : navigation.navigate(AdminRoute.CREATE)
          }
        />
      </Card>
    </Screen>
  );
};

export default BuildHubScreen;

const s = StyleSheet.create({
  body: { fontFamily: C.font, color: C.dim, marginBottom: 12 },
});
