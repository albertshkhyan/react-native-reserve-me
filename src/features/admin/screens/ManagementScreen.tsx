import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useDispatch } from 'react-redux';
import { signInWithAccount, signOut, SessionUser, useSessionUser, authRepository } from '@features/session';
import { mockDataAdmin } from '@features/restaurants';
import { useAdmin } from '../AdminContext';
import { Button, C, Card, Chip, Screen, SectionTitle } from '../components/kit';

const ROLE_LABEL = { user: 'Guest', admin: 'Restaurant owner', superAdmin: 'Super admin' } as const;

const ManagementScreen = () => {
  const user = useSessionUser();
  const dispatch = useDispatch<any>();
  const { refresh } = useAdmin();
  const [accounts, setAccounts] = useState<SessionUser[]>([]);

  useEffect(() => {
    if (__DEV__) {
      authRepository.listAccounts().then(setAccounts);
    }
  }, []);

  const reset = () =>
    Alert.alert(
      'Reset mock data?',
      'Deletes every restaurant and floor plan stored on this device and restores the three sample restaurants.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await mockDataAdmin.reset();
            await refresh();
          },
        },
      ],
    );

  return (
    <Screen title="Management" testID="management">
      <Card>
        <Text style={s.name}>{user?.displayName}</Text>
        <Text style={s.email} testID="account-email">
          {user?.email} · {user ? ROLE_LABEL[user.role] : ''}
        </Text>
        <View style={s.action}>
          <Button label="Sign out" kind="secondary" onPress={() => dispatch(signOut())} testID="sign-out" />
        </View>
      </Card>

      {__DEV__ && (
        <>
          <SectionTitle>Development</SectionTitle>
          <Card>
            <Text style={s.label}>Switch account</Text>
            <Text style={s.hint}>
              Mock accounts. This section is not included in release builds.
            </Text>
            <View style={s.wrap}>
              {accounts.map(a => (
                <Chip
                  key={a.id}
                  label={`${ROLE_LABEL[a.role]} · ${a.email}`}
                  selected={a.id === user?.id}
                  onPress={() => a.id !== user?.id && dispatch(signInWithAccount(a.email))}
                  testID={`switch-${a.email}`}
                />
              ))}
            </View>
          </Card>
          <Card>
            <Text style={s.label}>Mock data</Text>
            <Text style={s.hint}>
              Restaurants, floor plans and generated sample bookings live only on this device.
            </Text>
            <Button label="Reset mock data" kind="danger" onPress={reset} testID="reset-mock-data" />
          </Card>
        </>
      )}
    </Screen>
  );
};

export default ManagementScreen;

const s = StyleSheet.create({
  name: { fontFamily: C.bold, fontSize: 17, color: C.ink },
  email: { fontFamily: C.font, color: C.dim, marginTop: 2 },
  action: { marginTop: 14 },
  label: { fontFamily: C.medium, color: C.ink },
  hint: { fontFamily: C.font, color: C.dim, fontSize: 12, marginTop: 2, marginBottom: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
