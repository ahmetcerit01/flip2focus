import type { SymbolViewProps } from 'expo-symbols';

import type { T } from '@/i18n/types';
import type { DailyGoalMinutes, FocusIntent } from '@/types/settings';

export type OnboardingStepId = 'welcome' | 'problem' | 'personalize' | 'goal' | 'magic' | 'journey' | 'pro';

export interface OnboardingStep {
  id: OnboardingStepId;
  eyebrow: string;
  title: string;
  subtitle?: string;
  cta: string;
  /** Quiet line under the CTA. */
  hint?: string;
}

/** Step order. Scenes and the stage index into this, so reordering never touches motion code. */
export const ONBOARDING_STEP_IDS: readonly OnboardingStepId[] = [
  'welcome',
  'problem',
  'personalize',
  'goal',
  'magic',
  'journey',
  'pro',
];

/**
 * The flow is data-driven: scenes read their copy from here and the stage
 * reads CTA labels. Copy comes from the i18n dictionaries, so it follows the
 * selected language.
 */
export function onboardingSteps(tr: T): readonly OnboardingStep[] {
  return [
    {
      id: 'welcome',
      eyebrow: tr('onb.welcome.eyebrow'),
      title: tr('onb.welcome.title'),
      subtitle: tr('onb.welcome.subtitle'),
      cta: tr('onb.welcome.cta'),
    },
    {
      id: 'problem',
      eyebrow: tr('onb.problem.eyebrow'),
      title: tr('onb.problem.title'),
      subtitle: tr('onb.problem.subtitle'),
      cta: tr('onb.problem.cta'),
      hint: tr('onb.problem.hint'),
    },
    {
      id: 'personalize',
      eyebrow: tr('onb.personalize.eyebrow'),
      title: tr('onb.personalize.title'),
      subtitle: tr('onb.personalize.subtitle'),
      cta: tr('onb.personalize.cta'),
      hint: tr('onb.personalize.hint'),
    },
    {
      id: 'goal',
      eyebrow: tr('onb.goal.eyebrow'),
      title: tr('onb.goal.title'),
      cta: tr('onb.goal.cta'),
    },
    {
      id: 'magic',
      eyebrow: tr('onb.magic.eyebrow'),
      title: tr('onb.magic.title'),
      subtitle: tr('onb.magic.subtitle'),
      cta: tr('onb.magic.cta'),
    },
    {
      id: 'journey',
      eyebrow: tr('onb.journey.eyebrow'),
      title: tr('onb.journey.title'),
      subtitle: tr('onb.journey.subtitle'),
      cta: tr('onb.journey.cta'),
    },
    {
      id: 'pro',
      eyebrow: tr('onb.pro.eyebrow'),
      title: tr('onb.pro.title'),
      cta: tr('onb.pro.cta'),
    },
  ];
}

export function onboardingStep(tr: T, id: OnboardingStepId): OnboardingStep {
  return onboardingSteps(tr).find((s) => s.id === id)!;
}

export interface IntentOption {
  id: FocusIntent;
  label: string;
  detail: string;
  icon: SymbolViewProps['name'];
  /** Goal pre-selected on the next screen for this intent. */
  suggestedGoal: DailyGoalMinutes;
  /** Noun used later in the flow ("Coding session"). */
  sessionNoun: string;
}

const INTENT_META: readonly { id: FocusIntent; icon: SymbolViewProps['name']; suggestedGoal: DailyGoalMinutes }[] = [
  { id: 'study', icon: 'graduationcap.fill', suggestedGoal: 60 },
  { id: 'work', icon: 'briefcase.fill', suggestedGoal: 60 },
  { id: 'coding', icon: 'chevron.left.forwardslash.chevron.right', suggestedGoal: 120 },
  { id: 'reading', icon: 'book.fill', suggestedGoal: 30 },
  { id: 'creative', icon: 'paintbrush.pointed.fill', suggestedGoal: 60 },
  { id: 'other', icon: 'sparkles', suggestedGoal: 30 },
];

export function intentOptions(tr: T): readonly IntentOption[] {
  return INTENT_META.map((m) => ({
    ...m,
    label: tr(`onb.intent.${m.id}.label`),
    detail: tr(`onb.intent.${m.id}.detail`),
    sessionNoun: tr(`onb.intent.${m.id}.noun`),
  }));
}

export function intentOption(tr: T, id: FocusIntent | null): IntentOption | undefined {
  return intentOptions(tr).find((o) => o.id === id);
}

export const GOAL_OPTIONS: readonly DailyGoalMinutes[] = [15, 30, 60, 120];

export const GOAL_MIN_MINUTES = 5;
export const GOAL_MAX_MINUTES = 120;
export const GOAL_STEP_MINUTES = 5;

/**
 * Continuous position of a goal along the preset chips (15 → 0 … 120 → 3), so
 * the chip thumb can glide between presets while the dial is dragged.
 */
export function goalPresetPosition(minutes: number): number {
  const presets = GOAL_OPTIONS;
  if (minutes <= presets[0]) return 0;
  for (let i = 1; i < presets.length; i++) {
    if (minutes <= presets[i]) return i - 1 + (minutes - presets[i - 1]) / (presets[i] - presets[i - 1]);
  }
  return presets.length - 1;
}
