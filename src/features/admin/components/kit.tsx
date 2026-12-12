import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const C = {
  bg: '#F6F6F8',
  card: '#FFFFFF',
  ink: '#1D1D1F',
  dim: '#6B6F74',
  line: '#E6E6EA',
  accent: '#F8C102',
  good: '#1F9D63',
  warn: '#B7791F',
  bad: '#D92D20',
  font: 'Roboto-Regular',
  medium: 'Roboto-Medium',
  bold: 'Roboto-Bold',
};

export const Screen = ({
  title,
  subtitle,
  right,
  children,
  testID,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  testID?: string;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={k.scroll}
      contentContainerStyle={[k.scrollContent, { paddingTop: insets.top + 12 }]}
      testID={testID}>
      <View style={k.header}>
        <View style={k.flex}>
          <Text style={k.h1} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? <Text style={k.subtitle}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
      {children}
    </ScrollView>
  );
};

export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[k.card, style]}>{children}</View>
);

export const Button = ({
  label,
  onPress,
  kind = 'primary',
  testID,
  disabled,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  testID?: string;
  disabled?: boolean;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityState={{ disabled: !!disabled }}
    testID={testID}
    style={({ pressed }) => [
      k.button,
      kind === 'primary' && k.buttonPrimary,
      kind === 'secondary' && k.buttonSecondary,
      kind === 'danger' && k.buttonDanger,
      (pressed || disabled) && (disabled ? k.disabled : k.pressed),
    ]}>
    <Text
      style={[
        k.buttonText,
        kind === 'primary' && k.onDark,
        kind === 'danger' && k.dangerText,
      ]}>
      {label}
    </Text>
  </Pressable>
);

export const Chip = ({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  testID?: string;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="radio"
    accessibilityState={{ checked: !!selected }}
    testID={testID}
    style={[k.chip, selected && k.chipOn]}>
    <Text style={[k.chipText, selected && k.onDark]}>{label}</Text>
  </Pressable>
);

export const Stat = ({ label, value, testID }: { label: string; value: string | number; testID?: string }) => (
  <View style={k.stat} testID={testID} accessible accessibilityLabel={`${value} ${label}`}>
    <Text style={k.statValue}>{value}</Text>
    <Text style={k.statLabel}>{label}</Text>
  </View>
);

export const SampleBadge = () => (
  <View style={k.badge} accessibilityLabel="Sample data">
    <Text style={k.badgeText}>Sample data</Text>
  </View>
);

export const SectionTitle = ({ children }: { children: string }) => (
  <Text style={k.section}>{children}</Text>
);

export const k = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flex: 1, backgroundColor: C.bg },
  scrollContent: { paddingHorizontal: 18, paddingBottom: 140 },
  buttonPrimary: { backgroundColor: C.ink },
  buttonSecondary: { backgroundColor: '#ECECEF' },
  buttonDanger: { backgroundColor: '#FDECEA' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.4 },
  onDark: { color: '#FFFFFF' },
  dangerText: { color: C.bad },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  h1: { color: C.ink, fontFamily: C.bold, fontSize: 28 },
  subtitle: { color: C.dim, fontFamily: C.font, fontSize: 14, marginTop: 4 },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 16, marginBottom: 12 },
  button: { height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  buttonText: { color: C.ink, fontFamily: C.bold, fontSize: 15 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.card,
  },
  chipText: { color: C.ink, fontFamily: C.medium, fontSize: 13 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 18, padding: 14 },
  statValue: { color: C.ink, fontFamily: C.bold, fontSize: 24, fontVariant: ['tabular-nums'] },
  statLabel: { color: C.dim, fontFamily: C.font, fontSize: 12, marginTop: 2 },
  badge: { alignSelf: 'flex-start', backgroundColor: '#FFF4CC', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: '#7A5B00', fontFamily: C.medium, fontSize: 11 },
  section: { color: C.ink, fontFamily: C.bold, fontSize: 17, marginTop: 12, marginBottom: 10 },
});
