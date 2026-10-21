import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useCountUp } from '@/components/session/useCountUp';
import { SeedlingOrb } from '@/components/world/SeedlingOrb';
import { useI18n } from '@/i18n';
import { formatHoursMinutes, goalShort } from '@/i18n/durations';
import type { T } from '@/i18n/types';
import { haptics } from '@/services/haptics';
import { useWorldTheme } from '@/theme/worldTheme';

interface TodayFocusCardProps {
  todayFocusedSeconds: number;
  dailyGoalMinutes: number;
}

const ORB_SIZE = 168;
const PRESS = { damping: 18, stiffness: 420, mass: 0.6 };

function microcopy(tr: T, todayMin: number, goal: number): string {
  if (todayMin === 0) return tr('home.today.micro.zero');
  if (todayMin >= goal) return tr('home.today.micro.reached');
  return tr('home.today.micro.left', { left: tr('dur.m', { m: goal - todayMin }) });
}

/**
 * Hero card: today's focused time against the daily goal, with the seedling
 * orb growing as the goal fills. Tapping it gives the orb a little bounce.
 */
export function TodayFocusCard({ todayFocusedSeconds, dailyGoalMinutes }: TodayFocusCardProps) {
  const t = useWorldTheme();
  const { t: tr } = useI18n();
  const [width, setWidth] = useState(0);
  const todayMin = Math.floor(todayFocusedSeconds / 60);
  const counted = useCountUp(todayMin, { durationMs: 1200, delayMs: 300 });
  const progress = Math.min(1, todayMin / Math.max(1, dailyGoalMinutes));

  const fill = useSharedValue(0);
  const poke = useSharedValue(0);
  useEffect(() => {
    fill.value = withDelay(400, withTiming(progress, { duration: 1100, easing: Easing.bezier(0.16, 1, 0.3, 1) }));
  }, [progress, fill]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${Math.max(fill.value, 0) * 100}%`, opacity: fill.value > 0.005 ? 1 : 0 }));
  const orbStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + poke.value * 0.06 }] }));

  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        poke.value = withSpring(1, PRESS, () => {
          poke.value = withSpring(0, { damping: 9, stiffness: 180 });
        });
      }}
      accessibilityRole="summary"
      accessibilityLabel={tr('home.today.a11y', { focused: formatHoursMinutes(tr, todayFocusedSeconds), goal: dailyGoalMinutes })}
    >
      <View
        style={[
          styles.card,
          { borderColor: t.heroBorder, backgroundColor: t.card, shadowColor: t.scheme === 'dark' ? t.lime : t.shadow, shadowOpacity: t.scheme === 'dark' ? 0.12 : 0.1 },
        ]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        <View style={[StyleSheet.absoluteFill, styles.clip]}>
          <LinearGradient colors={[t.heroWash[1], t.heroWash[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          {width > 0 ? (
          <Svg width={width} height={60} style={styles.waves}>
            {[0, 1, 2].map((i) => (
              <Path
                key={i}
                d={`M 0 ${46 - i * 6} C ${width * 0.3} ${58 - i * 4}, ${width * 0.55} ${20 + i * 5}, ${width} ${14 + i * 8}`}
                stroke={t.wave}
                strokeOpacity={0.5 - i * 0.13}
                strokeWidth={1}
                fill="none"
              />
            ))}
          </Svg>
          ) : null}
        </View>

        <Animated.View style={[styles.orb, orbStyle]}>
          <SeedlingOrb size={ORB_SIZE} growth={progress} />
        </Animated.View>

        <View style={styles.left}>
          <Text style={[styles.label, { color: t.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{tr('home.today.title')}</Text>
          <View style={styles.valueRow}>
            <Text style={[styles.value, { color: t.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{formatHoursMinutes(tr, counted * 60)}</Text>
            <Text style={[styles.goal, { color: t.textSecondary }]}>{tr('home.today.goal', { goal: goalShort(tr, dailyGoalMinutes) })}</Text>
          </View>
          <View style={[styles.track, { backgroundColor: t.track, borderColor: t.cardBorder }]}>
            <Animated.View style={[styles.fill, { shadowColor: t.lime }, fillStyle]}>
              <LinearGradient colors={[t.blue, t.lime]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
            </Animated.View>
          </View>
          <Text style={[styles.micro, { color: t.textSecondary }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>{microcopy(tr, todayMin, dailyGoalMinutes)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 148,
    borderRadius: 26,
    borderWidth: 1,
    overflow: 'visible',
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
  },
  clip: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  waves: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
  orb: {
    position: 'absolute',
    right: -14,
    top: (148 - ORB_SIZE) / 2,
  },
  left: {
    paddingTop: 20,
    paddingLeft: 20,
    width: '64%',
  },
  label: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 2,
  },
  value: {
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  goal: {
    fontSize: 15,
    fontWeight: '500',
  },
  track: {
    height: 9,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 8,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 5,
    overflow: 'hidden',
    shadowOpacity: 0.8,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  micro: {
    fontSize: 12.5,
    marginTop: 9,
    letterSpacing: -0.1,
  },
});
