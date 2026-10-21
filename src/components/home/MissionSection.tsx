import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { Icon } from '@/components/ui/Icon';
import { useI18n } from '@/i18n';
import { GlowIcon } from '@/components/world/GlowIcon';
import type { Mission, MissionTint } from '@/features/home/homeMissions';
import { haptics } from '@/services/haptics';
import { useWorldTheme, type WorldPalette } from '@/theme/worldTheme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING = 22;
const STROKE = 2;

function tintColor(t: WorldPalette, tint: MissionTint): string {
  if (tint === 'blue') return t.blue;
  if (tint === 'gold') return t.amber;
  return t.flame;
}

/** Progress ring that becomes a filled check when the mission is done. */
function MissionRing({ progress, done, delay }: { progress: number; done: boolean; delay: number }) {
  const t = useWorldTheme();
  const r = (RING - STROKE) / 2;
  const c = 2 * Math.PI * r;
  const p = useSharedValue(0);
  const check = useSharedValue(0);

  useEffect(() => {
    p.value = withDelay(delay, withTiming(progress, { duration: 900 }));
    check.value = withDelay(delay + 500, withSpring(done ? 1 : 0, { damping: 11, stiffness: 220 }));
  }, [progress, done, delay, p, check]);

  const arcProps = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  const checkStyle = useAnimatedStyle(() => ({ opacity: check.value, transform: [{ scale: check.value }] }));

  return (
    <View style={{ width: RING, height: RING }}>
      <Svg width={RING} height={RING}>
        <Circle cx={RING / 2} cy={RING / 2} r={r} stroke={t.textTertiary} strokeOpacity={0.6} strokeWidth={1.4} fill="none" />
        <AnimatedCircle
          cx={RING / 2}
          cy={RING / 2}
          r={r}
          stroke={t.lime}
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c} ${c}`}
          animatedProps={arcProps}
          rotation={-90}
          origin={`${RING / 2}, ${RING / 2}`}
        />
      </Svg>
      <Animated.View style={[styles.check, { backgroundColor: t.lime }, checkStyle]}>
        <Icon name="checkmark" size={11} color={t.onLime} weight="bold" />
      </Animated.View>
    </View>
  );
}

function MissionCard({ mission, index }: { mission: Mission; index: number }) {
  const t = useWorldTheme();
  const { t: tr } = useI18n();
  return (
    <View
      style={[styles.card, { backgroundColor: t.card, borderColor: mission.done ? t.heroBorder : t.cardBorder }]}
      accessible
      accessibilityLabel={`${mission.title}. ${mission.done ? tr('home.missions.done') : tr('home.missions.percent', { percent: Math.round(mission.progress * 100) })}. ${mission.status}`}
    >
      <View style={styles.cardIcon}>
        <GlowIcon name={mission.icon} color={tintColor(t, mission.tint)} size={16} phaseMs={index * 700} />
      </View>
      <Text style={[styles.cardTitle, { color: t.text }]} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.75}>
        {mission.title}
      </Text>
      <MissionRing progress={mission.progress} done={mission.done} delay={500 + index * 140} />
    </View>
  );
}

/** "Today's mission": three small goals from real data; "See all" reveals where each stands. */
export function MissionSection({ missions }: { missions: readonly Mission[] }) {
  const t = useWorldTheme();
  const { t: tr } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const doneCount = missions.filter((m) => m.done).length;

  return (
    <Animated.View layout={LinearTransition.springify().damping(18)} style={styles.section}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Icon name="leaf.fill" size={16} color={t.limeText} />
          <Text style={[styles.headerTitle, { color: t.text }]}>{tr('home.missions.title')}</Text>
          {doneCount > 0 ? (
            <Text style={[styles.headerCount, { color: t.limeText }]}>
              {doneCount}/{missions.length}
            </Text>
          ) : null}
        </View>
        <Pressable
          onPress={() => {
            haptics.selection();
            setExpanded((e) => !e);
          }}
          hitSlop={10}
          style={styles.seeAll}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
        >
          <Text style={[styles.seeAllText, { color: t.textSecondary }]}>{expanded ? tr('home.missions.showLess') : tr('home.missions.seeAll')}</Text>
          <Icon name={expanded ? 'chevron.up' : 'chevron.right'} size={11} color={t.textSecondary} weight="semibold" />
        </Pressable>
      </View>

      <View style={styles.row}>
        {missions.map((m, i) => (
          <MissionCard key={m.id} mission={m} index={i} />
        ))}
      </View>

      {expanded ? (
        <Animated.View entering={FadeIn.duration(260)} exiting={FadeOut.duration(150)} style={[styles.details, { backgroundColor: t.card, borderColor: t.cardBorder }]}>
          {missions.map((m, i) => (
            <View key={m.id} style={[styles.detailRow, i > 0 && { borderTopColor: t.cardBorder, borderTopWidth: StyleSheet.hairlineWidth }]}>
              <Icon name={m.done ? 'checkmark.circle.fill' : 'circle.dashed'} size={16} color={m.done ? t.limeText : t.textTertiary} />
              <View style={styles.detailText}>
                <Text style={[styles.detailTitle, { color: t.text }]}>{m.title}</Text>
                <Text style={[styles.detailStatus, { color: t.textSecondary }]}>{m.status}</Text>
              </View>
            </View>
          ))}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  headerCount: {
    fontSize: 13,
    fontWeight: '700',
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    gap: 9,
  },
  card: {
    flex: 1,
    height: 58,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 2,
    paddingRight: 9,
  },
  cardIcon: {
    marginRight: -6,
  },
  cardTitle: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    letterSpacing: -0.2,
    lineHeight: 16,
    marginRight: 4,
  },
  check: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  detailText: {
    flex: 1,
  },
  detailTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  detailStatus: {
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
});
