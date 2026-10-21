import type { Translator } from './core';
import type { TKey } from './locales';

/** The translator passed into pure (non-React) modules so they stay unit-testable. */
export type T = Translator<TKey>;
