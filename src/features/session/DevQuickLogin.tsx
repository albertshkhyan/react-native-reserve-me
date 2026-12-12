import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDispatch } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QUICK_LOGINS } from './mock/accounts';
import { signInWithAccount } from './session.thunks';

/**
 * Development-only shortcut into each role. SignInScreen requires this file
 * only when `__DEV__` is true, so release builds contain neither this panel
 * nor the mock accounts.
 */
const DevQuickLogin = () => {
  const dispatch = useDispatch<any>();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <View style={[styles.wrap, { top: insets.top + 8 }]} pointerEvents="box-none">
      <Pressable
        onPress={() => setOpen(o => !o)}
        accessibilityRole="button"
        accessibilityLabel="Development sign-in"
        testID="dev-login-toggle"
        style={styles.toggle}>
        <Text style={styles.toggleText}>{open ? 'Close' : 'Dev sign-in'}</Text>
      </Pressable>
      {open && (
        <View style={styles.sheet} testID="dev-quick-login">
          <Text style={styles.heading}>Development sign-in</Text>
          {QUICK_LOGINS.map(q => (
            <Pressable
              key={q.email}
              onPress={() =>
                dispatch(signInWithAccount(q.email))
                  .unwrap()
                  .catch((e: Error) => setError(e.message))
              }
              accessibilityRole="button"
              testID={`dev-login-${q.email}`}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
              <Text style={styles.label}>{q.label}</Text>
              <Text style={styles.email}>{q.email}</Text>
            </Pressable>
          ))}
          {error && <Text style={styles.error}>{error}</Text>}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: 'absolute', right: 16, left: 16, alignItems: 'flex-end' },
  sheet: {
    alignSelf: 'stretch',
    backgroundColor: '#1D1D1F',
    borderRadius: 20,
    padding: 14,
    marginTop: 10,
  },
  heading: { color: '#A8ADB1', fontFamily: 'Roboto-Medium', fontSize: 12, marginBottom: 6 },
  row: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#3A3A3E' },
  label: { color: '#FFFFFF', fontFamily: 'Roboto-Medium', fontSize: 15 },
  email: { color: '#A8ADB1', fontFamily: 'Roboto-Regular', fontSize: 12, marginTop: 2 },
  error: { color: '#F04438', marginTop: 8 },
  toggle: {
    backgroundColor: '#F8C102',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  toggleText: { color: '#1D1D1F', fontFamily: 'Roboto-Bold', fontSize: 13 },
});

export default DevQuickLogin;
