import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { SessionUser, authRepository } from '@features/session';
import { useAdmin } from '../AdminContext';
import { C, Card, Screen } from '../components/kit';

const ROLE_LABEL = { user: 'Guest', admin: 'Restaurant owner', superAdmin: 'Super admin' } as const;

const AccountsScreen = () => {
  const { items } = useAdmin();
  const [accounts, setAccounts] = useState<SessionUser[]>([]);
  useEffect(() => {
    authRepository.listAccounts().then(setAccounts);
  }, []);
  return (
    <Screen title="Accounts" subtitle="Mock accounts on this device" testID="accounts">
      {accounts.map(a => {
        const owned = items.filter(i => i.restaurant.ownerId === a.id).length;
        return (
          <Card key={a.id}>
            <Text style={s.email}>{a.email}</Text>
            <Text style={s.role}>
              {ROLE_LABEL[a.role]}
              {a.role === 'admin' ? ` · ${owned} ${owned === 1 ? 'restaurant' : 'restaurants'}` : ''}
            </Text>
          </Card>
        );
      })}
    </Screen>
  );
};

export default AccountsScreen;

const s = StyleSheet.create({
  email: { fontFamily: C.bold, color: C.ink, fontSize: 16 },
  role: { fontFamily: C.font, color: C.dim, marginTop: 2 },
});
