import type { Dictionary, Locale } from '../core';
import { BLOCKED_APPS_ENABLED } from '@/config/features';

import { en } from './en';
import { noBlockingEn, noBlockingTr } from './noBlocking';
import { tr } from './tr';

type StripPlural<K> = K extends `${infer Base}_${'one' | 'other'}` ? Base : K;

/** Translation key. Plural families (`x_one`/`x_other`) are addressed by their base key `x`. */
export type TKey = StripPlural<keyof typeof en>;

export const dictionaries: Record<Locale, Dictionary> = BLOCKED_APPS_ENABLED
  ? { en, tr: tr as Dictionary }
  : { en: { ...en, ...noBlockingEn }, tr: { ...(tr as Dictionary), ...noBlockingTr } };
