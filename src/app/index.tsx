import { Redirect } from 'expo-router';

import { sessionRouteFor } from '@/features/focus/sessionGuard';
import { useFocusStore } from '@/stores/focusStore';
import { useSettingsStore } from '@/stores/settingsStore';

export default function Index() {
  const onboardingComplete = useSettingsStore((s) => s.onboardingComplete);
  const hasSession = useFocusStore((s) => s.activeSession != null);
  const phase = useFocusStore((s) => s.phase);
  // A restored session always wins: onboarding or Home must never cover a running session.
  if (hasSession) return <Redirect href={sessionRouteFor(phase)} />;
  return <Redirect href={onboardingComplete ? '/(tabs)/home' : '/onboarding/splash'} />;
}
