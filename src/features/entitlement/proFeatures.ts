import type { SymbolViewProps } from 'expo-symbols';

import type { T } from '@/i18n/types';

export interface ProFeature {
  icon: SymbolViewProps['name'];
  title: string;
  detail: string;
}

const FEATURE_META = [
  { id: 'sessions', icon: 'infinity' },
  { id: 'freeFocus', icon: 'timer' },
  { id: 'custom', icon: 'hourglass' },
] as const satisfies readonly { id: string; icon: SymbolViewProps['name'] }[];

/**
 * Single source for what Pro unlocks. Shared by the paywall and the
 * onboarding Pro Reveal so the two can never promise different things —
 * only list features the app actually gates (see useStartSession): unlimited
 * sessions, Free Focus and Custom durations.
 */
export function proFeatures(tr: T): readonly ProFeature[] {
  return FEATURE_META.map((f) => ({
    icon: f.icon,
    title: tr(`pro.feature.${f.id}.title`),
    detail: tr(`pro.feature.${f.id}.detail`),
  }));
}
