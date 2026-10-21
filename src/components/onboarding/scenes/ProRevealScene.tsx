import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { band, springs, stagger, useLoop, useReveal } from '@/components/onboarding/flow/motion';
import { SceneCopy, SceneShell, useSceneT } from '@/components/onboarding/flow/SceneShell';
import { Icon } from '@/components/ui/Icon';
import { proFeatures, type ProFeature } from '@/features/entitlement/proFeatures';
import { intentOption, onboardingStep } from '@/features/onboarding/onboardingContent';
import { packagePeriod, type OnboardingPaywall } from '@/features/onboarding/useOnboardingPaywall';
import { useI18n } from '@/i18n';
import { goalLabel } from '@/i18n/durations';
import { haptics } from '@/services/haptics';
import { useSettingsStore } from '@/stores/settingsStore';
import { ob, obLayout } from '@/theme/onboardingTokens';
import { Palette } from '@/theme/tokens';

import type { SceneProps } from './types';

const logoMark = require('@/assets/branding/logo-mark-transparent.png');
const PLAN_LABEL_KEY = {
  ANNUAL: 'paywall.yearly',
  SIX_MONTH: 'paywall.period.months6',
  THREE_MONTH: 'paywall.period.months3',
  MONTHLY: 'paywall.monthly',
  WEEKLY: 'paywall.weekly',
} as const;

interface ProRevealSceneProps extends SceneProps {
  paywall: OnboardingPaywall;
  onRestored: () => void;
}

/** The glass "membership card" — the cinematic object of the reveal. */
function Medallion({ t, compact }: { t: SharedValue<number>; compact: boolean }) {
  const { t: tr } = useI18n();
  const float = useLoop(5000);
  const shimmer = useLoop(3200, { reverse: false, delay: 900 });
  const orbit = useLoop(16000, { reverse: false });
  const w = compact ? 150 : 184;
  const h = w * 0.62;

  const cardStyle = useAnimatedStyle(() => {
    const v = t.value;
    // Turns in from edge-on while scaling out of the point the journey cards condensed into.
    const e = band(v, [-0.85, -0.05], [0, 1]);
    return {
      opacity: band(v, [-0.7, -0.35], [0, 1]),
      transform: [
        { perspective: 900 },
        { translateY: (float.value - 0.5) * 10 + (1 - e) * 30 },
        { rotateY: `${(1 - e) * 75 + (float.value - 0.5) * 10}deg` },
        { rotateX: `${(float.value - 0.5) * -6}deg` },
        { scale: 0.4 + 0.6 * e },
      ],
    };
  });
  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: band(shimmer.value, [0, 0.4], [-w, w * 1.4]) }, { rotate: '22deg' }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: band(t.value, [-0.6, 0], [0, 1]) * (0.75 + float.value * 0.25),
    transform: [{ scale: band(t.value, [-0.6, 0], [0.3, 1]) }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: band(t.value, [-0.4, 0], [0, 1]),
    transform: [{ rotate: `${orbit.value * 360}deg` }, { scaleY: 0.32 }],
  }));

  return (
    <View style={styles.medallionStage}>
      <Animated.View pointerEvents="none" style={[styles.medallionGlow, glowStyle]}>
        <Svg width={320} height={260}>
          <Defs>
            <RadialGradient id="proGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={ob.violet} stopOpacity={0.7} />
              <Stop offset="0.5" stopColor={ob.accent} stopOpacity={0.25} />
              <Stop offset="1" stopColor={ob.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={320} height={260} fill="url(#proGlow)" />
        </Svg>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.orbitRing, { width: w * 1.9, height: w * 1.9, borderRadius: w }, ringStyle]} />

      <Animated.View style={[styles.medallion, { width: w, height: h }, cardStyle]}>
        <LinearGradient
          colors={['rgba(91,147,255,0.35)', 'rgba(122,108,255,0.22)', 'rgba(20,24,32,0.9)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View pointerEvents="none" style={[styles.medallionShimmer, shimmerStyle]}>
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <View style={styles.medallionTop}>
          <Image source={logoMark} style={styles.medallionLogo} contentFit="contain" />
          <LinearGradient colors={[Palette.blue, Palette.mint, Palette.lime]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.proBadge}>
            <Text style={styles.proBadgeText}>{tr('onb.pro.badge')}</Text>
          </LinearGradient>
        </View>
        <Text style={styles.medallionName}>Flip2Focus</Text>
      </Animated.View>
    </View>
  );
}

/** The user's own answers return as chips flanking the card — the flow pays off here. */
function Chip({ label, icon, t, side, offsetY }: { label: string; icon: 'target' | 'sparkles'; t: SharedValue<number>; side: -1 | 1; offsetY: number }) {
  const style = useAnimatedStyle(() => {
    const e = band(t.value, [-0.5, 0], [0, 1]);
    return {
      opacity: e,
      transform: [{ translateX: side * (1 - e) * 60 }, { translateY: offsetY }],
    };
  });
  return (
    <Animated.View style={[styles.chip, side < 0 ? styles.chipLeft : styles.chipRight, style]}>
      <Icon name={icon} size={11} color={ob.accentBright} weight="semibold" />
      <Text style={styles.chipText} numberOfLines={1}>{label}</Text>
    </Animated.View>
  );
}

function FeatureRow({ i, reveal, icon, title, detail, compact }: { i: number; reveal: SharedValue<number>; icon: ProFeature['icon']; title: string; detail: string; compact: boolean }) {
  const style = useAnimatedStyle(() => {
    const e = stagger(reveal.value, i + 1, 0.09, 0.35);
    return { opacity: e, transform: [{ translateX: (1 - e) * 18 }] };
  });
  return (
    <Animated.View style={[styles.featureRow, style]}>
      <View style={styles.featureIcon}>
        <Icon name={icon} size={14} color={ob.accentBright} weight="semibold" />
      </View>
      <View style={styles.featureText}>
        <Text style={styles.featureTitle}>{title}</Text>
        {compact ? null : <Text style={styles.featureDetail}>{detail}</Text>}
      </View>
    </Animated.View>
  );
}

function PlanTile({ label, price, badge, selected, onPress }: { label: string; price: string; badge?: string; selected: boolean; onPress: () => void }) {
  const sel = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    sel.value = withSpring(selected ? 1 : 0, springs.pop);
  }, [selected, sel]);
  const style = useAnimatedStyle(() => ({
    borderColor: interpolateColor(sel.value, [0, 1], [ob.glassBorder, ob.accentBright]),
    backgroundColor: interpolateColor(sel.value, [0, 1], [ob.glass, 'rgba(52,120,246,0.14)']),
    transform: [{ scale: 1 + sel.value * 0.02 }],
  }));
  return (
    <Pressable style={styles.planPressable} onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }}>
      <Animated.View style={[styles.plan, style]}>
        {badge ? (
          <View style={styles.planBadge}>
            <Text style={styles.planBadgeText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{badge}</Text>
          </View>
        ) : null}
        <Text style={styles.planLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{label}</Text>
        <Text style={styles.planPrice} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{price}</Text>
      </Animated.View>
    </Pressable>
  );
}

export function ProRevealScene({ index, active, paywall, onRestored }: ProRevealSceneProps) {
  const { t: tr } = useI18n();
  const step = onboardingStep(tr, 'pro');
  const { height } = useWindowDimensions();
  const compact = height < 760;
  const t = useSceneT(index);
  const reveal = useReveal(active, 1300, 250);
  const intent = intentOption(tr, useSettingsStore((s) => s.focusIntent));
  const goal = useSettingsStore((s) => s.dailyGoalMinutes);

  const hero = (
    <View style={styles.hero}>
      <Medallion t={t} compact={compact} />
      {intent ? <Chip label={intent.label} icon="sparkles" t={t} side={-1} offsetY={-34} /> : null}
      <Chip label={tr('onb.pro.chipGoal', { goal: goalLabel(tr, goal) })} icon="target" t={t} side={1} offsetY={30} />
    </View>
  );

  const copy = (
    <View>
      <SceneCopy t={t} eyebrow={step.eyebrow} title={step.title} eyebrowColor="#A79CFF" />
      <View style={[styles.features, compact && styles.featuresCompact]}>
        {proFeatures(tr).map((f, i) => (
          <FeatureRow key={f.title} i={i} reveal={reveal} icon={f.icon} title={f.title} detail={f.detail} compact={compact} />
        ))}
      </View>
      {paywall.packages.length > 1 ? (
        <View style={styles.plans}>
          {paywall.packages.map((pkg) => (
            <PlanTile
              key={pkg.identifier}
              label={tr(PLAN_LABEL_KEY[pkg.packageType as keyof typeof PLAN_LABEL_KEY] ?? 'paywall.monthly')}
              price={`${pkg.product.priceString} / ${packagePeriod(tr, pkg)}`}
              badge={pkg.packageType === 'ANNUAL' ? tr('onb.pro.bestValue') : undefined}
              selected={paywall.selected?.identifier === pkg.identifier}
              onPress={() => {
                haptics.selection();
                paywall.select(pkg.identifier);
              }}
            />
          ))}
        </View>
      ) : null}
      {paywall.canRestore ? (
        <Pressable
          style={styles.restore}
          hitSlop={8}
          disabled={paywall.restoring || paywall.purchasing}
          onPress={async () => {
            if (await paywall.restore()) onRestored();
          }}
        >
          <Text style={styles.restoreText}>{paywall.restoring ? tr('onb.pro.restoring') : tr('paywall.restore')}</Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <SceneShell
      index={index}
      active={active}
      layout="hero-first"
      customHeroTransition
      hero={hero}
      heroStyle={{ minHeight: compact ? 120 : 170 }}
      copy={copy}
    />
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallionStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallionGlow: {
    position: 'absolute',
  },
  orbitRing: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(167,156,255,0.35)',
  },
  medallion: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    padding: 14,
    justifyContent: 'space-between',
  },
  medallionShimmer: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 60,
  },
  medallionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  medallionLogo: {
    width: 28,
    height: 28,
  },
  proBadge: {
    paddingHorizontal: 8,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
  },
  proBadgeText: {
    color: ob.ctaInk,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  medallionName: {
    color: ob.text,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  chip: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(20,26,36,0.85)',
    borderWidth: 1,
    borderColor: ob.glassBorderStrong,
  },
  chipLeft: {
    left: obLayout.gutter - 4,
  },
  chipRight: {
    right: obLayout.gutter - 4,
  },
  chipText: {
    color: ob.text,
    fontSize: 12,
    fontWeight: '600',
  },
  features: {
    marginTop: 18,
    paddingHorizontal: obLayout.gutter + 8,
    gap: 12,
  },
  featuresCompact: {
    marginTop: 12,
    gap: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(52,120,246,0.15)',
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    color: ob.text,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  featureDetail: {
    color: ob.textTertiary,
    fontSize: 12.5,
    marginTop: 1,
  },
  plans: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    paddingHorizontal: obLayout.gutter,
  },
  restore: {
    alignSelf: 'center',
    marginTop: 12,
  },
  restoreText: {
    color: ob.textTertiary,
    fontSize: 13,
    fontWeight: '500',
  },
  planPressable: {
    flex: 1,
  },
  plan: {
    borderWidth: 1.5,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  planBadge: {
    position: 'absolute',
    top: -9,
    right: 10,
    paddingHorizontal: 7,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    backgroundColor: ob.reward,
  },
  planBadgeText: {
    color: ob.ctaInk,
    fontSize: 10,
    fontWeight: '700',
  },
  planLabel: {
    color: ob.textSecondary,
    fontSize: 12.5,
    fontWeight: '500',
  },
  planPrice: {
    color: ob.text,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
    letterSpacing: -0.3,
  },
});
