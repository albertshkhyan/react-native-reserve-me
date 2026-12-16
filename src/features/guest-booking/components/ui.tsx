import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';

/** Guest app colours, taken from the app theme (ink and yellow). */
export const G = {
  ink: '#1D1D1F',
  accent: '#F8C102',
  bg: '#FFFFFF',
  soft: '#F1F1F3',
  line: '#EEEEEE',
  dim: '#818181',
  good: '#1F9D63',
  bad: '#D92D20',
  font: 'Roboto-Regular',
  medium: 'Roboto-Medium',
  bold: 'Roboto-Bold',
};

export const GButton = ({
  label,
  onPress,
  kind = 'primary',
  disabled,
  busy,
  testID,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  busy?: boolean;
  testID?: string;
  style?: ViewStyle;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled || busy}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }}
    testID={testID}
    style={({ pressed }) => [
      u.button,
      kind === 'primary' ? u.primary : kind === 'danger' ? u.danger : u.secondary,
      (disabled || busy) && u.disabled,
      pressed && u.pressed,
      style,
    ]}>
    {busy ? (
      <ActivityIndicator color={G.ink} />
    ) : (
      <Text style={[u.buttonText, kind === 'danger' && u.dangerText]}>{label}</Text>
    )}
  </Pressable>
);

export const GChip = ({
  label,
  selected,
  onPress,
  disabled,
  testID,
  accessibilityLabel,
  onCard,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  /** On a grey card the chip needs a white fill to read as a button. */
  onCard?: boolean;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel ?? label}
    accessibilityState={{ selected: !!selected, disabled: !!disabled }}
    testID={testID}
    hitSlop={4}
    style={({ pressed }) => [u.chip, onCard && u.chipOnCard, selected && u.chipOn, disabled && u.chipOff, pressed && u.pressed]}>
    <Text style={[u.chipText, selected && u.chipTextOn, disabled && u.chipTextOff]}>{label}</Text>
  </Pressable>
);

export const GError = ({ message, onRetry, testID = 'guest-error' }: { message: string; onRetry?: () => void; testID?: string }) => (
  <View style={u.errorBox} accessibilityRole="alert" testID={testID}>
    <Text style={u.errorText}>{message}</Text>
    {onRetry && <GButton label="Try again" kind="secondary" onPress={onRetry} testID={`${testID}-retry`} style={u.gapTop} />}
  </View>
);

export const GLoading = ({ label = 'Loading…' }: { label?: string }) => (
  <View style={u.loading} accessible accessibilityLabel={label} testID="guest-loading">
    <ActivityIndicator color={G.ink} />
    <Text style={u.dim}>{label}</Text>
  </View>
);

export const Tag = ({ label, tone = 'plain' }: { label: string; tone?: 'plain' | 'accent' | 'good' }) => (
  <View style={[u.tag, tone === 'accent' && u.tagAccent, tone === 'good' && u.tagGood]}>
    <Text style={[u.tagText, tone === 'good' && u.tagTextGood]}>{label}</Text>
  </View>
);

export const u = StyleSheet.create({
  button: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  primary: { backgroundColor: G.accent },
  secondary: { backgroundColor: G.soft },
  danger: { backgroundColor: '#FDECEA' },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.7 },
  buttonText: { fontFamily: G.bold, fontSize: 16, color: G.ink },
  dangerText: { color: G.bad },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: G.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOnCard: { backgroundColor: G.bg, borderWidth: 1, borderColor: G.line },
  chipOn: { backgroundColor: G.ink },
  chipOff: { opacity: 0.4 },
  chipText: { fontFamily: G.medium, color: G.ink, fontSize: 14 },
  chipTextOn: { color: '#FFFFFF' },
  chipTextOff: { textDecorationLine: 'line-through' },
  errorBox: { backgroundColor: '#FDECEA', borderRadius: 14, padding: 14, marginVertical: 8 },
  errorText: { fontFamily: G.medium, color: G.bad },
  gapTop: { marginTop: 10 },
  loading: { padding: 24, alignItems: 'center', gap: 8 },
  dim: { fontFamily: G.font, color: G.dim },
  tag: { backgroundColor: G.soft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tagAccent: { backgroundColor: '#FFF4C7' },
  tagGood: { backgroundColor: '#E3F5EC' },
  tagText: { fontFamily: G.medium, fontSize: 12, color: G.ink },
  tagTextGood: { color: G.good },
});
