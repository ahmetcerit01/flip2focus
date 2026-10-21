import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildInterruptedCopy } from '@/features/focus/interruptedCopy';
import type { SessionReward } from '@/features/focus/sessionReward';
import { buildSummaryMessages } from '@/features/focus/summaryCopy';
import { getHistoryRange } from '@/features/history/historyRanges';
import { buildMissions } from '@/features/home/homeMissions';
import { onboardingSteps, intentOptions } from '@/features/onboarding/onboardingContent';
import { proFeatures } from '@/features/entitlement/proFeatures';

import { createTranslator, matchLocale, resolveLocale, type Locale } from './core';
import { formatFocusedTime, formatHoursMinutes, goalLabel, goalShort } from './durations';
import { formatNumber, mondayFirstNarrowWeekdays } from './formatters';
import { dictionaries } from './locales';
import { en } from './locales/en';
import { tr as trDict } from './locales/tr';
import type { T } from './types';

const translator = (locale: Locale) => createTranslator(locale, dictionaries) as T;
const tEn = translator('en');
const tTr = translator('tr');

// ── Locale resolution
test('automatic follows the device: Turkish → Turkish, anything else → English', () => {
  assert.equal(resolveLocale('auto', ['tr-TR', 'en-US']), 'tr');
  assert.equal(resolveLocale('auto', ['tr']), 'tr');
  assert.equal(resolveLocale('auto', ['de-DE']), 'en');
  assert.equal(resolveLocale('auto', ['ja-JP', 'tr-TR']), 'tr'); // first supported preference wins
  assert.equal(resolveLocale('auto', []), 'en');
});

test('an explicit choice beats the device language', () => {
  assert.equal(resolveLocale('en', ['tr-TR']), 'en');
  assert.equal(resolveLocale('tr', ['en-US']), 'tr');
});

test('matchLocale accepts BCP-47 and iOS underscore tags', () => {
  assert.equal(matchLocale('tr_TR'), 'tr');
  assert.equal(matchLocale('TR-tr'), 'tr');
  assert.equal(matchLocale('en-GB'), 'en');
  assert.equal(matchLocale('fr'), null);
  assert.equal(matchLocale(undefined), null);
});

// ── Translator behaviour
test('missing Turkish keys fall back to English; unknown keys return the key', () => {
  const partial = createTranslator('tr', { en: { a: 'English A', b: 'English B' }, tr: { a: 'Türkçe A' } });
  assert.equal(partial('a'), 'Türkçe A');
  assert.equal(partial('b'), 'English B');
  assert.equal(partial('nope'), 'nope');
});

test('interpolates params and leaves unknown placeholders intact', () => {
  const tr = createTranslator('en', { en: { x: 'Hi {name}, {n} left, {missing}' }, tr: {} });
  assert.equal(tr('x', { name: 'Ada', n: 3 }), 'Hi Ada, 3 left, {missing}');
});

test('plural forms follow Intl.PluralRules per locale', () => {
  assert.equal(tEn('apps.selected', { count: 1 }), '1 app selected');
  assert.equal(tEn('apps.selected', { count: 3 }), '3 apps selected');
  assert.equal(tTr('apps.selected', { count: 1 }), '1 uygulama seçildi');
  assert.equal(tTr('apps.selected', { count: 5 }), '5 uygulama seçildi');
});

// ── Dictionary integrity
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

test('every Turkish key exists in English (no orphan translations)', () => {
  const orphans = Object.keys(trDict).filter((k) => !(k in en));
  assert.deepEqual(orphans, []);
});

test('Turkish strings use the same placeholders as English', () => {
  const mismatched = Object.entries(trDict)
    .filter(([k, v]) => placeholders(v as string) !== placeholders((en as Record<string, string>)[k]))
    .map(([k]) => k);
  assert.deepEqual(mismatched, []);
});

test('no empty strings, and Turkish covers every English key', () => {
  for (const [k, v] of Object.entries(en)) assert.ok(v.trim().length > 0, `empty en: ${k}`);
  const untranslated = Object.keys(en).filter((k) => !(k in trDict));
  // Allowed: identical-by-design strings (language endonyms).
  assert.deepEqual(untranslated.sort(), ['settings.language.en', 'settings.language.tr', 'onb.welcome.eyebrow', 'onb.pro.badge'].sort());
});

// ── Locale-aware formatting
test('durations are formatted per language', () => {
  assert.equal(formatHoursMinutes(tEn, 65 * 60), '1h 5m');
  assert.equal(formatHoursMinutes(tTr, 65 * 60), '1sa 5dk');
  assert.equal(formatHoursMinutes(tTr, 120 * 60), '2sa');
  assert.equal(formatHoursMinutes(tEn, 12 * 60), '12m');
  assert.deepEqual(formatFocusedTime(tEn, 5), { value: 'A few', unit: 'seconds' });
  assert.deepEqual(formatFocusedTime(tTr, 5), { value: 'Birkaç', unit: 'saniye' });
  assert.deepEqual(formatFocusedTime(tTr, 42 * 60), { value: '42', unit: 'dk' });
  assert.deepEqual(formatFocusedTime(tEn, 77 * 60), { value: '1h 17m', unit: '' });
  assert.equal(goalLabel(tEn, 120), '2 hours');
  assert.equal(goalLabel(tTr, 120), '2 saat');
  assert.equal(goalShort(tTr, 45), '45dk');
});

test('numbers use locale grouping (Focus Points) without touching currency strings', () => {
  assert.equal(formatNumber('en', 12345), '12,345');
  assert.equal(formatNumber('tr', 12345), '12.345');
  // RevenueCat/StoreKit priceString is passed through verbatim, never re-formatted:
  const price = '₺499,99';
  assert.match(tTr('paywall.disclosure.noTrial', { price, period: 'yıl' }), /₺499,99/);
});

test('narrow weekdays start on Monday in both locales', () => {
  assert.equal(mondayFirstNarrowWeekdays('en').length, 7);
  assert.equal(mondayFirstNarrowWeekdays('en')[0], 'M');
  assert.equal(mondayFirstNarrowWeekdays('tr')[0], 'P');
});

// ── Screens' data builders translate in both locales
test('onboarding, intents and Pro features are fully translated', () => {
  for (const tr of [tEn, tTr]) {
    for (const step of onboardingSteps(tr)) {
      assert.ok(step.title && !step.title.startsWith('onb.'), step.id);
      assert.ok(!step.cta.startsWith('onb.'), step.id);
    }
    for (const o of intentOptions(tr)) assert.ok(!o.label.startsWith('onb.'), o.id);
    for (const f of proFeatures(tr)) assert.ok(!f.title.startsWith('pro.'));
    // Only features the app really gates: unlimited sessions, Free Focus, Custom durations.
    assert.equal(proFeatures(tr).length, 3);
  }
  assert.equal(onboardingSteps(tTr)[0].cta, 'Başla');
});

test('missions, interrupted copy and summary messages localize', () => {
  const stats = { todaySessionCount: 2, currentStreak: 3, longestStreak: 3, weekActiveDays: 3 };
  assert.match(buildMissions(tEn, stats)[0].status, /2 sessions completed today/);
  assert.match(buildMissions(tTr, stats)[0].status, /Bugün 2 seans tamamlandı/);

  const session = { focusedSeconds: 20 * 60, plannedSeconds: 25 * 60, mode: 'TIMED' as const };
  assert.equal(buildInterruptedCopy(tEn, session).title, 'You were so close.');
  assert.equal(buildInterruptedCopy(tTr, session).title, 'Çok yaklaşmıştın.');
  assert.equal(buildInterruptedCopy(tTr, null).resumeLabel, 'Devam Et');

  const reward: SessionReward = {
    focusedSeconds: 42 * 60,
    points: 84,
    streak: 7,
    streakOutcome: 'increased',
    todayFocusedSeconds: 42 * 60,
    todaySessionCount: 1,
    yesterdayFocusedSeconds: null,
  };
  assert.match(buildSummaryMessages(tEn, reward).headline, /42 minutes/);
  assert.match(buildSummaryMessages(tTr, reward).headline, /42 dakika/);
});

test('history ranges use injected, localized labels', () => {
  const labels = (locale: Locale) => ({
    today: translator(locale)('history.today'),
    weekdayShort: (ms: number) => new Date(ms).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US', { weekday: 'short' }),
    dateShort: (ms: number) => new Date(ms).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US', { month: 'short', day: 'numeric' }),
  });
  assert.equal(getHistoryRange('day', labels('tr'), '2026-10-20').rangeLabel, 'Bugün');
  assert.equal(getHistoryRange('day', labels('en'), '2026-10-20').rangeLabel, 'Today');
  const week = getHistoryRange('week', labels('en'), '2026-10-20');
  assert.equal(week.buckets.length, 7);
});
