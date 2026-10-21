/**
 * Pure i18n core (no React Native imports) so it can be unit-tested in Node.
 * Keys are flat dotted strings; English is the source of truth and the
 * fallback for any key a locale does not translate.
 */
export type Locale = 'en' | 'tr';
export type LanguagePreference = 'auto' | Locale;

export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'tr'];
export const DEFAULT_LOCALE: Locale = 'en';

export type Params = Record<string, string | number>;
export type Dictionary = Record<string, string>;

/** Maps a BCP-47 tag / iOS language code ("tr-TR", "tr_TR", "TR") to a supported locale, else null. */
export function matchLocale(tag: string | null | undefined): Locale | null {
  if (!tag) return null;
  const lang = tag.toLowerCase().split(/[-_]/)[0];
  return (SUPPORTED_LOCALES as readonly string[]).includes(lang) ? (lang as Locale) : null;
}

/**
 * Explicit choice wins. "Automatic" walks the device's preferred languages in
 * order and uses the first supported one — Turkish phones get Turkish, every
 * other language gets English.
 */
export function resolveLocale(preference: LanguagePreference, deviceLanguages: readonly string[]): Locale {
  if (preference !== 'auto') return preference;
  for (const tag of deviceLanguages) {
    const match = matchLocale(tag);
    if (match) return match;
  }
  return DEFAULT_LOCALE;
}

export function intlTag(locale: Locale): string {
  return locale === 'tr' ? 'tr-TR' : 'en-US';
}

function interpolate(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

const pluralRules = new Map<Locale, Intl.PluralRules | null>();
function pluralCategory(locale: Locale, count: number): string {
  let rules = pluralRules.get(locale);
  if (rules === undefined) {
    // Some Hermes builds ship without Intl.PluralRules; fall back to the English/Turkish "one vs other" rule.
    rules = typeof Intl !== 'undefined' && typeof Intl.PluralRules === 'function' ? new Intl.PluralRules(intlTag(locale)) : null;
    pluralRules.set(locale, rules);
  }
  return rules ? rules.select(count) : count === 1 ? 'one' : 'other';
}

export interface Translator<K extends string> {
  (key: K, params?: Params): string;
}

/**
 * Builds a translator. If `params.count` is a number, `key_one` / `key_other`
 * (per Intl.PluralRules) is preferred over the bare key. Missing keys fall
 * back English → the key itself (never throws, never renders blank).
 */
export function createTranslator<K extends string>(
  locale: Locale,
  dictionaries: Record<Locale, Partial<Record<string, string>>>,
): Translator<K> {
  const lookup = (key: string, count: number | null): string | undefined => {
    const order: Locale[] = locale === 'en' ? ['en'] : [locale, 'en'];
    for (const l of order) {
      const dict = dictionaries[l];
      if (count !== null) {
        const plural = dict[`${key}_${pluralCategory(l, count)}`] ?? dict[`${key}_other`];
        if (plural !== undefined) return plural;
      }
      if (dict[key] !== undefined) return dict[key];
    }
    return undefined;
  };
  return (key, params) => {
    const count = typeof params?.count === 'number' ? params.count : null;
    return interpolate(lookup(key, count) ?? key, params);
  };
}
