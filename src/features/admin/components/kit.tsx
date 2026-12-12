import React from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePullToRefresh } from '@hooks/usePullToRefresh';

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

const noop = () => undefined;

export const Screen = ({
  title,
  subtitle,
  right,
  children,
  testID,
  onRefresh,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  testID?: string;
  /** Pull to refresh. The spinner shows only while a pull the user made is running. */
  onRefresh?: () => Promise<unknown> | unknown;
}) => {
  const insets = useSafeAreaInsets();
  const pull = usePullToRefresh(onRefresh ?? noop);
  return (
    <ScrollView
      style={k.scroll}
      contentContainerStyle={[k.scrollContent, { paddingTop: insets.top + 12 }]}
      refreshControl={onRefresh ? <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} /> : undefined}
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

/** A load failed and there is nothing to show: say so and offer a retry. Never an empty state. */
export const ErrorState = ({
  title = 'Could not load',
  message,
  onRetry,
  testID = 'load-error',
}: {
  title?: string;
  message: string;
  onRetry: () => void;
  testID?: string;
}) => (
  <Card>
    <View testID={testID} accessible accessibilityRole="alert" accessibilityLabel={`${title}. ${message}`}>
      <Text style={k.errorTitle}>{title}</Text>
      <Text style={k.errorBody}>{message}</Text>
    </View>
    <View style={k.gapTop}>
      <Button label="Try again" kind="secondary" onPress={onRetry} testID={`${testID}-retry`} />
    </View>
  </Card>
);

/** Data on screen is from an earlier load because the latest refresh failed. */
export const StaleBanner = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <Pressable
    onPress={onRetry}
    accessibilityRole="button"
    accessibilityLabel={`Showing earlier data. ${message}. Tap to try again.`}
    testID="stale-banner"
    style={k.stale}>
    <Text style={k.staleText}>Showing earlier data · {message} · Tap to retry</Text>
  </Pressable>
);

export const Loading = ({ label = 'Loading…' }: { label?: string }) => (
  <View style={k.loading} accessible accessibilityLabel={label} testID="loading">
    <ActivityIndicator color={C.ink} />
    <Text style={k.loadingText}>{label}</Text>
  </View>
);

export const Pill = ({ label, tone = 'neutral', testID }: { label: string; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'accent'; testID?: string }) => (
  <View style={[k.pill, k[`pill_${tone}`]]} testID={testID}>
    <Text style={[k.pillText, k[`pillText_${tone}`]]}>{label}</Text>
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
  gapTop: { marginTop: 12 },
  errorTitle: { color: C.bad, fontFamily: C.bold, fontSize: 16 },
  errorBody: { color: C.dim, fontFamily: C.font, fontSize: 14, marginTop: 4 },
  stale: { backgroundColor: '#FFF4CC', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 12 },
  staleText: { color: '#7A5B00', fontFamily: C.medium, fontSize: 12 },
  loading: { alignItems: 'center', paddingVertical: 28, gap: 10 },
  loadingText: { color: C.dim, fontFamily: C.font },
  pill: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  pill_neutral: { backgroundColor: '#ECECEF' },
  pill_good: { backgroundColor: '#E3F5EC' },
  pill_warn: { backgroundColor: '#FFF4CC' },
  pill_bad: { backgroundColor: '#FDECEA' },
  pill_accent: { backgroundColor: C.ink },
  pillText: { fontFamily: C.medium, fontSize: 11 },
  pillText_neutral: { color: C.dim },
  pillText_good: { color: C.good },
  pillText_warn: { color: '#7A5B00' },
  pillText_bad: { color: C.bad },
  pillText_accent: { color: '#FFFFFF' },
});
