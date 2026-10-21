import { intlTag, type Locale } from './core';

/** Locale-aware number/date helpers. Always pass the active locale explicitly. */
export function formatNumber(locale: Locale, value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(intlTag(locale), options).format(value);
}

export function formatTimeOfDay(locale: Locale, ms: number): string {
  return new Date(ms).toLocaleTimeString(intlTag(locale), { hour: 'numeric', minute: '2-digit' });
}

export function formatShortDate(locale: Locale, ms: number): string {
  return new Date(ms).toLocaleDateString(intlTag(locale), { month: 'short', day: 'numeric' });
}

export function formatWeekdayShort(locale: Locale, ms: number): string {
  return new Date(ms).toLocaleDateString(intlTag(locale), { weekday: 'short' });
}

export function formatLongDate(locale: Locale, ms: number): string {
  return new Date(ms).toLocaleDateString(intlTag(locale), { weekday: 'long', month: 'long', day: 'numeric' });
}

/** Narrow weekday letters, Monday first ("M T W…" / "P S Ç…"). */
export function mondayFirstNarrowWeekdays(locale: Locale): string[] {
  // 2024-01-01 is a Monday.
  return Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(intlTag(locale), { weekday: 'narrow' }),
  );
}
