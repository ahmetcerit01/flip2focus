import { useMemo } from 'react';
import { NativeModules, Platform } from 'react-native';

import { useSettingsStore } from '@/stores/settingsStore';

import { createTranslator, resolveLocale, type LanguagePreference, type Locale, type Params } from './core';
import * as format from './formatters';
import { dictionaries, type TKey } from './locales';

export type { LanguagePreference, Locale, TKey };

/** Device language preference order, most preferred first (e.g. ["tr-TR", "en-US"]). */
export function getDeviceLanguages(): string[] {
  try {
    if (Platform.OS === 'ios') {
      const settings = NativeModules.SettingsManager?.settings;
      const languages: unknown = settings?.AppleLanguages;
      if (Array.isArray(languages) && languages.length > 0) return languages.map(String);
      if (typeof settings?.AppleLocale === 'string') return [settings.AppleLocale];
    }
    return [Intl.DateTimeFormat().resolvedOptions().locale];
  } catch {
    return [];
  }
}

export function getLocale(preference: LanguagePreference = useSettingsStore.getState().language): Locale {
  return resolveLocale(preference, getDeviceLanguages());
}

/** For non-React code (notifications, stores, services). Reads the current language at call time. */
export function t(key: TKey, params?: Params): string {
  return createTranslator<TKey>(getLocale(), dictionaries)(key, params);
}

/**
 * Hook for components. Subscribes to the persisted language preference, so
 * changing it in Settings re-renders every mounted screen immediately.
 */
export function useI18n() {
  const preference = useSettingsStore((s) => s.language);
  return useMemo(() => {
    const locale = getLocale(preference);
    return {
      locale,
      t: createTranslator<TKey>(locale, dictionaries),
      formatNumber: (value: number, options?: Intl.NumberFormatOptions) => format.formatNumber(locale, value, options),
      formatTimeOfDay: (ms: number) => format.formatTimeOfDay(locale, ms),
      formatShortDate: (ms: number) => format.formatShortDate(locale, ms),
      formatWeekdayShort: (ms: number) => format.formatWeekdayShort(locale, ms),
      narrowWeekdays: () => format.mondayFirstNarrowWeekdays(locale),
      formatLongDate: (ms: number) => format.formatLongDate(locale, ms),
    };
  }, [preference]);
}

export type I18n = ReturnType<typeof useI18n>;
