import { PropsWithChildren } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { Icon } from '@/components/ui/Icon';
import { useI18n } from '@/i18n';
import { ob, obLayout } from '@/theme/onboardingTokens';
import { Palette } from '@/theme/tokens';

import type { SymbolViewProps } from 'expo-symbols';

/** Frosted surface used by every card in the flow. */
export function GlassCard({ children, style }: PropsWithChildren<{ style?: ViewStyle | ViewStyle[] }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Static brand ring for illustrations (phone screens, previews). */
export function BrandRing({ size, stroke, progress, id }: { size: number; stroke: number; progress: number; id: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={Palette.blue} />
          <Stop offset="60%" stopColor={Palette.mint} />
          <Stop offset="100%" stopColor={Palette.lime} />
        </LinearGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={ob.track} strokeWidth={stroke} fill="none" />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={`url(#${id})`}
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${c} ${c}`}
        strokeDashoffset={c * (1 - progress)}
        rotation={-90}
        origin={`${size / 2}, ${size / 2}`}
      />
    </Svg>
  );
}

/** Copy for each id lives in the i18n dictionaries (`onb.notif.<id>.app` / `.text`). */
export interface NotificationSpec {
  id: 'msg' | 'social' | 'mail' | 'news' | 'group' | 'video' | 'shop';
  icon: SymbolViewProps['name'];
  tint: string;
}

/** Generic, brand-free notification banner — the visual unit of distraction. */
export function NotificationBanner({ spec, scale = 1, style }: { spec: NotificationSpec; scale?: number; style?: ViewStyle }) {
  const { t: tr } = useI18n();
  const tile = 30 * scale;
  return (
    <View style={[styles.banner, { padding: 10 * scale, borderRadius: 16 * scale, gap: 10 * scale }, style]}>
      <View style={[styles.bannerIcon, { width: tile, height: tile, borderRadius: tile * 0.28, backgroundColor: spec.tint }]}>
        <Icon name={spec.icon} size={15 * scale} color="#FFFFFF" weight="semibold" />
      </View>
      <View style={styles.bannerText}>
        <View style={styles.bannerTop}>
          <Text style={[styles.bannerApp, { fontSize: 12 * scale }]} numberOfLines={1}>
            {tr(`onb.notif.${spec.id}.app`)}
          </Text>
          <Text style={[styles.bannerTime, { fontSize: 10.5 * scale }]}>{tr('onb.notif.now')}</Text>
        </View>
        <Text style={[styles.bannerBody, { fontSize: 12.5 * scale }]} numberOfLines={1}>
          {tr(`onb.notif.${spec.id}.text`)}
        </Text>
      </View>
    </View>
  );
}

export const DISTRACTIONS: readonly NotificationSpec[] = [
  { id: 'msg', icon: 'message.fill', tint: '#30C85A' },
  { id: 'social', icon: 'heart.fill', tint: '#FF4F7B' },
  { id: 'mail', icon: 'envelope.fill', tint: '#3A8DFF' },
  { id: 'news', icon: 'newspaper.fill', tint: '#FF6A55' },
  { id: 'group', icon: 'person.3.fill', tint: '#8E6CFF' },
  { id: 'video', icon: 'play.rectangle.fill', tint: '#FF3B30' },
  { id: 'shop', icon: 'bag.fill', tint: '#F5A524' },
];

const styles = StyleSheet.create({
  card: {
    backgroundColor: ob.glass,
    borderColor: ob.glassBorder,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: obLayout.cardRadius,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,46,54,0.82)',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  bannerIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerText: {
    flex: 1,
  },
  bannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerApp: {
    color: ob.text,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  bannerTime: {
    color: ob.textTertiary,
  },
  bannerBody: {
    color: 'rgba(235,240,245,0.75)',
    marginTop: 1,
    letterSpacing: -0.1,
  },
});
