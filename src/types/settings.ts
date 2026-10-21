import type { LanguagePreference } from '@/i18n/core';
import type { AppearancePreference } from '@/theme/tokens';

export type DurationPreset = 25 | 50;

/** What the user said they focus on during onboarding. Drives copy, not gating. */
export type FocusIntent = 'study' | 'work' | 'coding' | 'reading' | 'creative' | 'other';

/** Preset goals offered as chips; the dial allows any 5-minute step in between. */
export type DailyGoalMinutes = 15 | 30 | 60 | 120;

export interface SettingsState {
  appearance: AppearancePreference;
  /** 'auto' follows the device language (Turkish → Turkish, anything else → English). */
  language: LanguagePreference;
  hapticsEnabled: boolean;
  soundsEnabled: boolean;
  notificationsEnabled: boolean;
  defaultDurationMinutes: DurationPreset;
  gracePeriodSeconds: number;
  onboardingComplete: boolean;
  focusIntent: FocusIntent | null;
  /** Daily focus goal in minutes (5–120, in 5-minute steps). */
  dailyGoalMinutes: number;
  hasSeenNotificationPrompt: boolean;
}
