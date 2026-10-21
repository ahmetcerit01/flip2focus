import type { Dictionary, Locale } from '../core';
import { en } from './en';
import { tr } from './tr';

type StripPlural<K> = K extends `${infer Base}_${'one' | 'other'}` ? Base : K;

/** Translation key. Plural families (`x_one`/`x_other`) are addressed by their base key `x`. */
export type TKey = StripPlural<keyof typeof en>;

export const dictionaries: Record<Locale, Dictionary> = { en, tr: tr as Dictionary };
