import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { ReadinessItem } from '@features/restaurants';
import { C, Card } from './kit';

/**
 * Setup missions: the restaurant's real readiness checklist shown as
 * progress. Every step opens the screen where it is done; nothing here is
 * scored or invented — it reads the same checks the publish button uses.
 */
export const SetupProgress = ({
  items,
  onOpen,
}: {
  items: ReadinessItem[];
  onOpen: (id: ReadinessItem['id']) => void;
}) => {
  const done = items.filter(i => i.done).length;
  const ratio = items.length ? done / items.length : 0;
  const width = useRef(new Animated.Value(ratio)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (reduce) {
        width.setValue(ratio);
      } else {
        Animated.spring(width, { toValue: ratio, useNativeDriver: false, friction: 9 }).start();
      }
    });
  }, [ratio, width]);

  if (done === items.length) {
    return null;
  }
  const next = items.find(i => !i.done);
  return (
    <Card>
      <View style={s.head} accessible accessibilityLabel={`Setup ${done} of ${items.length} done`} testID="setup-progress">
        <Text style={s.title}>Get ready for guests</Text>
        <Text style={s.count}>
          {done}/{items.length}
        </Text>
      </View>
      <View style={s.track}>
        <Animated.View
          style={[s.fill, { width: width.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}
        />
      </View>
      {items.map(i => (
        <Pressable
          key={i.id}
          onPress={() => onOpen(i.id)}
          accessibilityRole="button"
          accessibilityState={{ checked: i.done }}
          accessibilityLabel={`${i.label}. ${i.done ? 'Done' : 'To do'}. ${i.detail}`}
          testID={`mission-${i.id}`}
          style={({ pressed }) => [s.item, pressed && s.pressed, i === next && s.nextItem]}>
          <View style={[s.check, i.done && s.checkDone]}>
            <Text style={s.checkMark}>{i.done ? '✓' : ''}</Text>
          </View>
          <View style={s.flex}>
            <Text style={[s.label, i.done && s.labelDone]}>{i.label}</Text>
            <Text style={s.detail}>{i.detail}</Text>
          </View>
          <Text style={s.chev}>›</Text>
        </Pressable>
      ))}
    </Card>
  );
};

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: C.bold, fontSize: 16, color: C.ink },
  count: { fontFamily: C.bold, fontSize: 14, color: C.ink, fontVariant: ['tabular-nums'] },
  track: { height: 8, borderRadius: 4, backgroundColor: '#ECECEF', marginTop: 10, marginBottom: 6, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: C.accent },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderRadius: 12 },
  nextItem: { backgroundColor: '#FFFBEA', marginHorizontal: -8, paddingHorizontal: 8 },
  pressed: { opacity: 0.6 },
  flex: { flex: 1 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: C.good, borderColor: C.good },
  checkMark: { color: '#FFFFFF', fontFamily: C.bold, fontSize: 13 },
  label: { fontFamily: C.medium, color: C.ink, fontSize: 14 },
  labelDone: { color: C.dim, textDecorationLine: 'line-through' },
  detail: { fontFamily: C.font, color: C.dim, fontSize: 12, marginTop: 1 },
  chev: { color: C.dim, fontSize: 20 },
});
