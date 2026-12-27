import { Stack, router, usePathname, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { AppState, Linking, Pressable, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Screen } from '@/components/ui/Screen';
import { useI18n } from '@/i18n';
import { sessionLockTarget } from '@/features/focus/sessionGuard';
import { useAppBootstrap } from '@/hooks/useAppBootstrap';
import { useFocusStore } from '@/stores/focusStore';
import { usePurchasesStore } from '@/stores/purchasesStore';
import { AppThemeProvider } from '@/theme/ThemeProvider';
import { Palette } from '@/theme/tokens';
import { getUpdateRequirement } from '@/services/appUpdate';

SplashScreen.preventAutoHideAsync().catch(() => {});

function BootErrorScreen({ error }: { error: Error }) {
  const { t: tr } = useI18n();
  return (
    <Screen forceDark>
      <AppText variant="title" weight="semibold" style={{ marginBottom: 12 }}>
        {tr('boot.error.title')}
      </AppText>
      <AppText secondary>
        {tr('boot.error.body')}
      </AppText>
      <AppText variant="small" muted style={{ marginTop: 16 }}>
        {error.message}
      </AppText>
    </Screen>
  );
}

function ForceUpdateScreen({ storeUrl }: { storeUrl: string | null }) {
  const { t: tr } = useI18n();
  return (
    <Screen forceDark>
      <AppText variant="title" weight="semibold" style={{ marginBottom: 12 }}>{tr('update.title')}</AppText>
      <AppText secondary>{tr('update.body')}</AppText>
      {storeUrl ? (
        <Pressable style={styles.updateButton} onPress={() => Linking.openURL(storeUrl)} accessibilityRole="button">
          <AppText style={{ color: '#FFFFFF' }} weight="semibold">{tr('update.cta')}</AppText>
        </Pressable>
      ) : null}
    </Screen>
  );
}

function RootNavigator() {
  const { ready, dbError } = useAppBootstrap();
  const pathname = usePathname();
  const hasSession = useFocusStore((s) => s.activeSession != null);
  const phase = useFocusStore((s) => s.phase);
  const [update, setUpdate] = useState<{ required: boolean; storeUrl: string | null }>({ required: false, storeUrl: null });

  useEffect(() => {
    getUpdateRequirement().then(setUpdate);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        useFocusStore.getState().reconcileOnForeground();
        // Pick up renewals/expiries/refunds that happened while backgrounded.
        usePurchasesStore.getState().refreshEntitlement();
      }
    });
    return () => sub.remove();
  }, [ready]);

  // Session lock: while a focus session exists nothing but its screen is reachable.
  useEffect(() => {
    if (!ready || dbError) return;
    const target = sessionLockTarget(hasSession, phase, pathname);
    if (target) router.replace(target as Href);
  }, [ready, dbError, hasSession, phase, pathname]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  if (dbError) return <BootErrorScreen error={dbError} />;
  if (update.required) return <ForceUpdateScreen storeUrl={update.storeUrl} />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Palette.darkBg } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="focus/active" options={{ gestureEnabled: false }} />
      <Stack.Screen name="focus/paused" options={{ gestureEnabled: false }} />
      <Stack.Screen name="focus/complete" options={{ gestureEnabled: false }} />
      <Stack.Screen name="focus/interrupted" options={{ gestureEnabled: false }} />
      <Stack.Screen name="focus/break" options={{ gestureEnabled: false }} />
      <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
      <Stack.Screen name="duration-sheet" options={{ presentation: 'formSheet', sheetAllowedDetents: [0.55] }} />
      <Stack.Screen name="settings/appearance" options={{ presentation: 'card' }} />
      <Stack.Screen name="settings/language" options={{ presentation: 'card' }} />
      <Stack.Screen name="settings/blocked-apps" options={{ presentation: 'card' }} />
      <Stack.Screen name="settings/help" options={{ presentation: 'card' }} />
      <Stack.Screen name="settings/about" options={{ presentation: 'card' }} />
      {__DEV__ ? <Stack.Screen name="settings/motion-debug" options={{ presentation: 'card' }} /> : null}
      {__DEV__ ? <Stack.Screen name="settings/dev-tools" options={{ presentation: 'card' }} /> : null}
    </Stack>
  );
}

const styles = StyleSheet.create({
  updateButton: { marginTop: 24, alignSelf: 'flex-start', backgroundColor: '#3478F6', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12 },
});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppThemeProvider>
          <RootNavigator />
        </AppThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
