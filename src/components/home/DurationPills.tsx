import type { SymbolViewProps } from 'expo-symbols';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { useI18n } from '@/i18n';
import type { DurationKind } from '@/stores/durationSelectionStore';
import { useWorldTheme } from '@/theme/worldTheme';

export interface DurationOption {
  kind: DurationKind;
  label: string;
  pro: boolean;
  icon?: SymbolViewProps['name'];
}

interface DurationPillsProps {
  options: readonly DurationOption[];
  selected: DurationKind;
  locked: (option: DurationOption) => boolean;
  onSelect: (kind: DurationKind) => void;
}

const HEIGHT = 42;
const BORDER = 1.6;

function Pill({ option, active, locked, onPress }: { option: DurationOption; active: boolean; locked: boolean; onPress: () => void }) {
  const t = useWorldTheme();
  const { t: tr } = useI18n();
  const sel = useSharedValue(active ? 1 : 0);
  const pop = useSharedValue(1);

  useEffect(() => {
    sel.value = withTiming(active ? 1 : 0, { duration: 260 });
    if (active) pop.value = withSequence(withTiming(1.06, { duration: 110 }), withSpring(1, { damping: 10, stiffness: 260 }));
  }, [active, sel, pop]);

  const ringStyle = useAnimatedStyle(() => ({ opacity: sel.value }));
  const wrapStyle = useAnimatedStyle(() => ({ shadowOpacity: sel.value * (t.scheme === 'dark' ? 0.55 : 0.3), transform: [{ scale: pop.value }] }));

  const icon = locked ? 'crown.fill' : option.icon;
  const iconColor = locked ? t.amber : t.textSecondary;

  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: active }} accessibilityLabel={locked ? tr('home.duration.proLabel', { label: option.label }) : option.label}>
      <Animated.View style={[styles.wrap, { backgroundColor: t.pillBorder, shadowColor: t.lime }, wrapStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.round, ringStyle]}>
          <LinearGradient colors={[t.blue, '#4FD1C5', t.lime]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[StyleSheet.absoluteFill, styles.round]} />
        </Animated.View>
        <View style={[styles.inner, { backgroundColor: active ? t.pillSelected : t.scheme === 'dark' ? '#0E1416' : '#FBFAF6' }]}>
          {icon ? <Icon name={icon} size={13} color={iconColor} /> : null}
          <Text style={[styles.label, { color: t.text }]} numberOfLines={1}>{option.label}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

/** Session length chips. The chosen one gets the electric blue → lime rim and a soft bloom. */
export function DurationPills({ options, selected, locked, onSelect }: DurationPillsProps) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {options.map((option) => (
        <Pill
          key={option.kind}
          option={option}
          active={option.kind === selected}
          locked={locked(option)}
          onPress={() => onSelect(option.kind)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  wrap: {
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    padding: BORDER,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  round: {
    borderRadius: HEIGHT / 2,
  },
  inner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 20,
    borderRadius: (HEIGHT - BORDER * 2) / 2,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
});
