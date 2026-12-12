import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { Icon, IconName } from '@features/restaurant-builder';

const Glyph = ({ name, color }: { name: string; color: string }) => {
  const p = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  switch (name) {
    case 'home':
      return (
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path d="M4 11 L12 4 L20 11 V20 H4 Z" {...p} />
          <Path d="M10 20 V14 H14 V20" {...p} />
        </Svg>
      );
    case 'store':
      return (
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path d="M4 9 L5.5 4 H18.5 L20 9 Z" {...p} />
          <Path d="M5 9 V20 H19 V9 M10 20 V14 H14 V20" {...p} />
        </Svg>
      );
    case 'calendar':
      return (
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Rect x={4} y={5} width={16} height={15} rx={2} {...p} />
          <Path d="M4 10 H20 M8 3 V7 M16 3 V7" {...p} />
        </Svg>
      );
    case 'cog':
      return (
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={3} {...p} />
          <Path d="M12 3 V6 M12 18 V21 M3 12 H6 M18 12 H21 M5.6 5.6 L7.8 7.8 M16.2 16.2 L18.4 18.4 M5.6 18.4 L7.8 16.2 M16.2 7.8 L18.4 5.6" {...p} />
        </Svg>
      );
    default:
      return <Icon name={name as IconName} color={color} size={22} />;
  }
};

export type TabMeta = { label: string; icon: string; center?: boolean };

/**
 * Admin tab bar: four quiet tabs around one raised Build button, which is
 * the way into the 3D editor.
 */
const AdminTabBar = ({
  state,
  navigation,
  meta,
  onCenterPress,
}: BottomTabBarProps & { meta: Record<string, TabMeta>; onCenterPress?: () => void }) => {
    const insets = useSafeAreaInsets();
    return (
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {state.routes.map((route, index) => {
          const m = meta[route.name];
          const focused = state.index === index;
          const onPress = () => {
            if (m.center && onCenterPress) {
              onCenterPress();
              return;
            }
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };
          if (m.center) {
            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel="Build — open the 3D floor plan"
                testID="tab-build"
                style={styles.centerWrap}>
                <View style={styles.center}>
                  <Icon name="cube" color="#1D1D1F" size={28} />
                </View>
                <Text style={[styles.label, styles.onDark]}>{m.label}</Text>
              </Pressable>
            );
          }
          const color = focused ? '#FFFFFF' : '#959595';
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={m.label}
              testID={`tab-${route.name}`}
              style={styles.tab}>
              <Glyph name={m.icon} color={color} />
              <Text style={[styles.label, { color }]}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>
    );
};

export const makeAdminTabBar =
  (meta: Record<string, TabMeta>, onCenterPress?: () => void) => (props: BottomTabBarProps) =>
    <AdminTabBar {...props} meta={meta} onCenterPress={onCenterPress} />;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#1D1D1F',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    paddingHorizontal: 8,
  },
  tab: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 4 },
  label: { fontFamily: 'Roboto-Medium', fontSize: 11 },
  onDark: { color: '#FFFFFF' },
  centerWrap: { flex: 1, alignItems: 'center', gap: 4, marginTop: -30 },
  center: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#F8C102',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: '#1D1D1F',
  },
});
