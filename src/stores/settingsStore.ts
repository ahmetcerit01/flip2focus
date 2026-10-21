import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { LanguagePreference } from '@/i18n/core';
import { zustandAsyncStorage } from '@/services/persistence/kvStorage';
import type { AppearancePreference } from '@/theme/tokens';
import type { DurationPreset, FocusIntent, SettingsState } from '@/types/settings';

interface SettingsActions {
  setAppearance: (value: AppearancePreference) => void;
  setLanguage: (value: LanguagePreference) => void;
  setHapticsEnabled: (value: boolean) => void;
  setSoundsEnabled: (value: boolean) => void;
  setNotificationsEnabled: (value: boolean) => void;
  setDefaultDuration: (value: DurationPreset) => void;
  setGracePeriodSeconds: (value: number) => void;
  setFocusIntent: (value: FocusIntent) => void;
  setDailyGoalMinutes: (value: number) => void;
  completeOnboarding: () => void;
  markNotificationPromptSeen: () => void;
}

const initialState: SettingsState = {
  appearance: 'system',
  language: 'auto',
  hapticsEnabled: true,
  soundsEnabled: true,
  notificationsEnabled: false,
  defaultDurationMinutes: 25,
  gracePeriodSeconds: 5,
  onboardingComplete: false,
  focusIntent: null,
  dailyGoalMinutes: 60,
  hasSeenNotificationPrompt: false,
};

export const useSettingsStore = create<SettingsState & SettingsActions>()(
  persist(
    (set) => ({
      ...initialState,
      setAppearance: (value) => set({ appearance: value }),
      setLanguage: (value) => set({ language: value }),
      setHapticsEnabled: (value) => set({ hapticsEnabled: value }),
      setSoundsEnabled: (value) => set({ soundsEnabled: value }),
      setNotificationsEnabled: (value) => set({ notificationsEnabled: value }),
      setDefaultDuration: (value) => set({ defaultDurationMinutes: value }),
      setGracePeriodSeconds: (value) => set({ gracePeriodSeconds: value }),
      setFocusIntent: (value) => set({ focusIntent: value }),
      setDailyGoalMinutes: (value) => set({ dailyGoalMinutes: value }),
      completeOnboarding: () => set({ onboardingComplete: true }),
      markNotificationPromptSeen: () => set({ hasSeenNotificationPrompt: true }),
    }),
    {
      name: 'flip2focus.settings',
      storage: {
        getItem: async (name) => {
          const value = await zustandAsyncStorage.getItem(name);
          return value ? JSON.parse(value) : null;
        },
        setItem: async (name, value) => zustandAsyncStorage.setItem(name, JSON.stringify(value)),
        removeItem: zustandAsyncStorage.removeItem,
      },
    },
  ),
);
