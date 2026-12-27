import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { AmbientBackdrop } from '@/components/onboarding/flow/AmbientBackdrop';
import { easings, springs, StageContext } from '@/components/onboarding/flow/motion';
import { StageCTA } from '@/components/onboarding/flow/StageCTA';
import { StageHeader } from '@/components/onboarding/flow/StageHeader';
import { GoalScene } from '@/components/onboarding/scenes/GoalScene';
import { JourneyScene } from '@/components/onboarding/scenes/JourneyScene';
import { MagicScene } from '@/components/onboarding/scenes/MagicScene';
import { PersonalizeScene } from '@/components/onboarding/scenes/PersonalizeScene';
import { ProblemScene } from '@/components/onboarding/scenes/ProblemScene';
import { ProRevealScene } from '@/components/onboarding/scenes/ProRevealScene';
import { WelcomeScene } from '@/components/onboarding/scenes/WelcomeScene';
import { BLOCKED_APPS_ENABLED } from '@/config/features';
import { ONBOARDING_STEP_IDS, onboardingSteps } from '@/features/onboarding/onboardingContent';
import { useI18n } from '@/i18n';
import { isProStepAvailable, lastOnboardingStep } from '@/features/onboarding/proStep';
import { useOnboardingPaywall } from '@/features/onboarding/useOnboardingPaywall';
import { haptics } from '@/services/haptics';
import { useSettingsStore } from '@/stores/settingsStore';
import { ob } from '@/theme/onboardingTokens';

const PRO = ONBOARDING_STEP_IDS.indexOf('pro');
const MAGIC = ONBOARDING_STEP_IDS.indexOf('magic');
const PERSONALIZE = ONBOARDING_STEP_IDS.indexOf('personalize');

/** Pro is offered, never required: both paths continue to Screen Time setup. */
function leaveOnboarding() {
  if (!BLOCKED_APPS_ENABLED) {
    useSettingsStore.getState().completeOnboarding();
    router.dismissTo('/(tabs)/home');
    return;
  }
  router.replace('/onboarding/screentime');
}

/**
 * The 7-step onboarding stage. One `progress` timeline drives every scene,
 * the backdrop, the progress capsules and the CTA, so transitions are
 * choreographed across screens instead of being per-screen slides. Only the
 * active scene and its neighbours are mounted.
 */
/** Production: onboarding runs once. A completed user who deep-links here is sent home. */
export default function OnboardingFlowRoute() {
  const onboardingComplete = useSettingsStore((s) => s.onboardingComplete);
  if (!__DEV__ && onboardingComplete) return <Redirect href="/(tabs)/home" />;
  return <OnboardingFlowScreen />;
}

function OnboardingFlowScreen() {
  const { t: tr } = useI18n();
  const insets = useSafeAreaInsets();
  // Starts at -1 so the very first scene plays its own entrance (fade + scale + parallax).
  const progress = useSharedValue(-1);
  const backdrop = useSharedValue(0);
  const calm = useSharedValue(0);
  const [step, setStep] = useState(0);
  const [magicFlipped, setMagicFlipped] = useState(false);
  const [flipSignal, setFlipSignal] = useState(0);
  const intent = useSettingsStore((s) => s.focusIntent);
  const paywall = useOnboardingPaywall();
  const proAvailable = isProStepAvailable(paywall.canPurchase, __DEV__);
  const last = lastOnboardingStep(ONBOARDING_STEP_IDS.length, proAvailable);

  useEffect(() => {
    progress.set(withSpring(0, springs.stage));
  }, [progress]);

  const land = useCallback(
    (target: number) => {
      progress.set(target - 0.5);
      setStep(target);
      progress.set(withSpring(target, springs.stage));
    },
    [progress],
  );

  const goTo = useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(last, target));
      if (next === step) return;
      backdrop.set(withSpring(next, springs.soft));
      if (Math.abs(next - step) === 1) {
        setStep(next);
        progress.set(withSpring(next, springs.stage));
        return;
      }
      // Long jumps (Skip) don't scrub through every scene: fade the current one out, cut, fade the target in.
      progress.set(
        withTiming(step + 0.5, { duration: 260, easing: easings.inOut }, (finished) => {
          if (finished) scheduleOnRN(land, next);
        }),
      );
    },
    [step, progress, backdrop, land, last],
  );

  const next = useCallback(() => {
    haptics.tap();
    goTo(step + 1);
  }, [goTo, step]);

  const handlePrimary = useCallback(async () => {
    if (step === MAGIC && !magicFlipped) {
      setFlipSignal((n) => n + 1);
      return;
    }
    if (step === PRO) {
      const outcome = await paywall.purchase();
      if (outcome !== 'stay') leaveOnboarding();
      return;
    }
    // Last step when Pro cannot be purchased: finish instead of advancing to a dead purchase screen.
    if (step >= last) {
      leaveOnboarding();
      return;
    }
    next();
  }, [step, magicFlipped, paywall, next, last]);

  const current = onboardingSteps(tr)[step];
  const cta = useMemo(() => {
    if (step === MAGIC) return { label: magicFlipped ? tr('common.continue') : current.cta, hint: undefined };
    if (step === PRO) return { label: paywall.ctaLabel, hint: paywall.priceNote };
    return { label: current.cta, hint: current.hint };
  }, [step, magicFlipped, current, paywall.ctaLabel, paywall.priceNote, tr]);

  const visible = (i: number) => Math.abs(i - step) <= 1;
  const stage = useMemo(() => ({ progress, backdrop, calm }), [progress, backdrop, calm]);

  return (
    <StageContext.Provider value={stage}>
      <StatusBar style="light" />
      <View style={styles.root}>
        <AmbientBackdrop />

        <Animated.View entering={FadeInUp.delay(500).duration(600)} style={{ paddingTop: insets.top }}>
          <StageHeader
            total={last + 1}
            canGoBack={step > 0 && step < PRO}
            onBack={() => goTo(step - 1)}
            trailingLabel={step === PRO ? tr('onb.notNow') : step >= last ? null : tr('onb.skip')}
            onTrailing={() => (step === PRO || !proAvailable ? leaveOnboarding() : goTo(PRO))}
          />
        </Animated.View>

        <View style={styles.stage}>
          {visible(0) ? <WelcomeScene index={0} active={step === 0} /> : null}
          {visible(1) ? <ProblemScene index={1} active={step === 1} /> : null}
          {visible(2) ? <PersonalizeScene index={2} active={step === 2} /> : null}
          {visible(3) ? <GoalScene index={3} active={step === 3} /> : null}
          {visible(4) ? (
            <MagicScene
              index={4}
              active={step === 4}
              flipped={magicFlipped}
              onFlipped={() => setMagicFlipped(true)}
              flipSignal={flipSignal}
            />
          ) : null}
          {visible(5) ? <JourneyScene index={5} active={step === 5} /> : null}
          {proAvailable && visible(6) ? <ProRevealScene index={6} active={step === 6} paywall={paywall} onRestored={leaveOnboarding} /> : null}
        </View>

        <Animated.View entering={FadeInDown.delay(650).duration(700).springify().damping(18)} style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
          <StageCTA
            label={cta.label}
            hint={cta.hint}
            onPress={handlePrimary}
            disabled={step === PERSONALIZE && !intent}
            loading={step === PRO && paywall.purchasing}
          />
        </Animated.View>
      </View>
    </StageContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: ob.bg,
  },
  stage: {
    flex: 1,
  },
});
