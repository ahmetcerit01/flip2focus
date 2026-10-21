import type { SymbolViewProps } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { useCountUp } from '@/components/session/useCountUp';
import { GlowIcon } from '@/components/world/GlowIcon';
import { formatHoursMinutes } from '@/i18n/durations';
import type { T } from '@/i18n/types';
import { useWorldTheme } from '@/theme/worldTheme';

export interface StatCardSpec {
  key: string;
  icon: SymbolViewProps['name'];
  color: string;
  /** Raw number that counts up on appear. */
  value: number;
  format: (value: number) => string;
  label: string;
}

function StatCard({ spec, index }: { spec: StatCardSpec; index: number }) {
  const t = useWorldTheme();
  const counted = useCountUp(spec.value, { durationMs: 900, delayMs: 350 + index * 110 });
  return (
    <View
      style={[styles.card, { backgroundColor: t.card, borderColor: t.cardBorder, shadowColor: t.shadow, shadowOpacity: t.shadowOpacity * 0.6 }]}
      accessible
      accessibilityLabel={`${spec.label}: ${spec.format(spec.value)}`}
    >
      <View style={styles.icon}>
        <GlowIcon name={spec.icon} color={spec.color} size={17} phaseMs={index * 600} />
      </View>
      <Text style={[styles.value, { color: t.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {spec.format(counted)}
      </Text>
      <Text style={[styles.label, { color: t.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {spec.label}
      </Text>
    </View>
  );
}

export function StatCards({ specs }: { specs: readonly StatCardSpec[] }) {
  return (
    <View style={styles.row}>
      {specs.map((spec, i) => (
        <StatCard key={spec.key} spec={spec} index={i} />
      ))}
    </View>
  );
}

export const statFormats = (tr: T) => ({
  days: (v: number) => tr('unit.daysShort', { n: v }),
  count: (v: number) => String(v),
  /** Value in minutes. */
  minutes: (v: number) => formatHoursMinutes(tr, v * 60),
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 9,
  },
  card: {
    flex: 1,
    height: 86,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  icon: {
    position: 'absolute',
    top: -7,
  },
  value: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 1,
  },
});
