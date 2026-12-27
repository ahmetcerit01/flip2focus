import type { FocusPhase } from '@/stores/focusStore';

export const ACTIVE_ROUTE = '/focus/active';
export const PAUSED_ROUTE = '/focus/paused';

/** The one screen the user may be on while a session exists. */
export function sessionRouteFor(phase: FocusPhase): typeof ACTIVE_ROUTE | typeof PAUSED_ROUTE {
  return phase === 'paused' ? PAUSED_ROUTE : ACTIVE_ROUTE;
}

/**
 * While a focus session is running or paused, every other in-app route
 * (tabs, settings, paywall, onboarding, deep links…) is redirected back to the
 * session screen. Returns the route to go to, or null when no redirect is needed.
 * The OS Home gesture / app switcher are intentionally NOT handled — iOS owns them.
 */
export function sessionLockTarget(hasSession: boolean, phase: FocusPhase, pathname: string): string | null {
  if (!hasSession || phase === 'idle') return null;
  const target = sessionRouteFor(phase);
  return pathname === target ? null : target;
}
