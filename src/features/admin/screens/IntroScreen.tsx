import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSessionUser } from '@features/session';
import { AssetGlyph } from '@features/restaurant-builder';
import { AdminRoute } from '../navigation/routes';
import { C } from '../components/kit';

export const introSeenKey = (userId: string) => `rm.intro.v1.${userId}`;

const STEPS = [
  {
    title: 'Shape your room',
    body: 'Set the size of your dining room. Every measurement is in meters.',
    glyph: 'rectTable' as const,
  },
  {
    title: 'Place tables and chairs',
    body: 'Drag tables in from the tray. Chairs arrange themselves, and the floor shows green, amber or red as you go.',
    glyph: 'roundTable' as const,
  },
  {
    title: 'See it as a guest',
    body: 'Switch to guest preview to check the room from a guest’s point of view, then jump straight back.',
    glyph: 'plant' as const,
  },
];

/** Short skippable intro for new owners. Static when Reduce Motion is on. */
const IntroScreen = () => {
  const navigation = useNavigation<any>();
  const user = useSessionUser();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  // The step the owner has asked for. Moves on every tap at once, so quick taps
  // during the fade are not lost; the fade then shows the latest one.
  const target = useRef(0);
  const finishing = useRef(false);
  const fade = useRef(new Animated.Value(1)).current;
  const reduce = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(r => (reduce.current = r));
  }, []);

  const finish = async (create: boolean) => {
    if (finishing.current) {
      return;
    }
    finishing.current = true;
    if (user) {
      await AsyncStorage.setItem(introSeenKey(user.id), '1');
    }
    if (create) {
      navigation.replace(AdminRoute.CREATE);
    } else {
      navigation.goBack();
    }
  };

  const next = () => {
    if (target.current >= STEPS.length - 1) {
      finish(true);
      return;
    }
    target.current += 1;
    if (reduce.current) {
      setStep(target.current);
      return;
    }
    Animated.timing(fade, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
      setStep(target.current);
      Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    });
  };

  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <View style={[styles.root, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 }]} testID="intro">
      <Pressable onPress={() => finish(false)} style={styles.skip} accessibilityRole="button" testID="intro-skip">
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>
      <Animated.View style={[styles.body, { opacity: fade }]}>
        <View style={styles.art}>
          <AssetGlyph model={s.glyph} size={120} color="#F8C102" />
        </View>
        <Text style={styles.count}>
          {step + 1} of {STEPS.length}
        </Text>
        <Text style={styles.title} accessibilityRole="header">
          {s.title}
        </Text>
        <Text style={styles.text}>{s.body}</Text>
      </Animated.View>
      <Pressable
        onPress={next}
        style={styles.next}
        accessibilityRole="button"
        testID="intro-next">
        <Text style={styles.nextText}>{last ? 'Create my restaurant' : 'Next'}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.ink, paddingHorizontal: 24 },
  skip: { alignSelf: 'flex-end', padding: 10 },
  skipText: { color: '#A8ADB1', fontFamily: C.medium, fontSize: 15 },
  body: { flex: 1, justifyContent: 'center' },
  art: {
    width: 180,
    height: 180,
    borderRadius: 40,
    backgroundColor: '#2A2A2E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  count: { color: '#A8ADB1', fontFamily: C.medium, fontSize: 13 },
  title: { color: '#FFFFFF', fontFamily: C.bold, fontSize: 30, marginTop: 8 },
  text: { color: '#D0D2D5', fontFamily: C.font, fontSize: 16, lineHeight: 24, marginTop: 12 },
  next: { height: 54, borderRadius: 27, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  nextText: { color: C.ink, fontFamily: C.bold, fontSize: 16 },
});

export default IntroScreen;
