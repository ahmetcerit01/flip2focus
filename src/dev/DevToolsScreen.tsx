import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { resolveEffectiveIsPro } from '@/features/entitlement/effectiveEntitlement';
import { isPurchasesConfigured } from '@/services/purchases/purchasesService';
import {
  getScreenTimeAuthorizationStatus,
  getShieldState,
  isScreenTimeModuleAvailable,
  resetAllShields,
} from '@/services/screenTime/screenTimeService';
import { useFocusStore } from '@/stores/focusStore';
import { useScreenTimeStore } from '@/stores/screenTimeStore';
import { usePurchasesStore, type DevProOverride } from '@/stores/purchasesStore';
import { useAppTheme } from '@/theme/ThemeProvider';

const OPTIONS: { value: DevProOverride; label: string; hint: string }[] = [
  { value: 'real', label: 'Real', hint: 'Use the actual RevenueCat entitlement' },
  { value: 'free', label: 'Force Free', hint: 'Pro gates lock; paywall is dismissible' },
  { value: 'pro', label: 'Force Pro', hint: 'Unlocks every Pro gate. No purchase is made' },
];

/**
 * Dev only. The route is registered under __DEV__ in _layout, and this guard
 * keeps a deep link from reaching it in a production build.
 */
export default function DevToolsRoute() {
  if (!__DEV__) return <Redirect href="/" />;
  return <DevToolsScreen />;
}

function DevToolsScreen() {
  const { colors } = useAppTheme();
  const { isPro, devProOverride, setDevProOverride } = usePurchasesStore();
  const effective = resolveEffectiveIsPro(isPro, devProOverride);
  const [stateDump, setStateDump] = useState('');
  const [message, setMessage] = useState('');

  const showState = useCallback(async () => {
    const focus = useFocusStore.getState();
    const [shield, auth] = await Promise.all([getShieldState(), getScreenTimeAuthorizationStatus()]);
    const session = focus.activeSession;
    setStateDump(
      JSON.stringify(
        {
          phase: focus.phase,
          session: session && {
            id: session.id,
            mode: session.mode,
            status: session.status,
            remainingSec:
              session.targetEndAt != null ? Math.round((session.targetEndAt - Date.now()) / 1000) : null,
            blockedAppCount: session.blockedAppCount,
          },
          lastFinished: focus.lastFinishedSession && {
            id: focus.lastFinishedSession.id,
            status: focus.lastFinishedSession.status,
            focusedSeconds: focus.lastFinishedSession.focusedSeconds,
          },
          screenTime: {
            nativeModule: isScreenTimeModuleAvailable(),
            auth,
            selectedCount: useScreenTimeStore.getState().blockedAppCount,
            shield,
          },
        },
        null,
        2,
      ),
    );
  }, []);

  useFocusEffect(
    useCallback(() => {
      showState();
    }, [showState]),
  );

  const run = (label: string, fn: () => Promise<unknown>) => async () => {
    try {
      await fn();
      setMessage(`${label}: done`);
    } catch (e) {
      setMessage(`${label}: ${e instanceof Error ? e.message : String(e)}`);
    }
    await showState();
  };

  const focusActions: { label: string; hint: string; onPress: () => void }[] = [
    {
      label: 'Complete Current Session',
      hint: 'Finishes the running session as COMPLETED and opens the result',
      onPress: run('Complete', async () => {
        if (!(await useFocusStore.getState().devCompleteCurrentSession())) throw new Error('no active session');
        router.replace('/focus/complete');
      }),
    },
    {
      label: 'Simulate Session Interruption',
      hint: 'Ends the running session as INTERRUPTED and opens the result',
      onPress: run('Interrupt', async () => {
        if (!(await useFocusStore.getState().devInterruptCurrentSession())) throw new Error('no active session');
        router.replace('/focus/interrupted');
      }),
    },
    {
      label: 'Simulate Focus Completion',
      hint: 'Writes a 25-minute completed session to history/stats (no timer)',
      onPress: run('Simulate completion', async () => {
        await useFocusStore.getState().devSimulateCompletion(25);
        router.push('/focus/complete');
      }),
    },
    {
      label: 'Reset Screen Time Shields',
      hint: 'Clears every shield and stops the DeviceActivity monitor',
      onPress: run('Reset shields', resetAllShields),
    },
    { label: 'Show Current Focus State', hint: 'Refreshes the state dump below', onPress: run('Refresh', async () => {}) },
  ];

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} hitSlop={10} style={styles.back}>
        <Icon name="chevron.left" size={18} color={colors.text} />
      </Pressable>
      <AppText variant="headline" weight="bold">
        Developer Tools
      </AppText>
      <AppText variant="small" muted style={styles.status}>
        Purchases configured: {isPurchasesConfigured() ? 'yes' : 'no'} · Real Pro: {isPro ? 'yes' : 'no'} · Effective Pro:{' '}
        {effective ? 'yes' : 'no'}
      </AppText>

      <AppText weight="semibold" style={styles.section}>
        Pro Override
      </AppText>
      <Card>
        {OPTIONS.map((o) => (
          <Pressable key={o.value} onPress={() => setDevProOverride(o.value)} style={styles.row}>
            <View style={{ flex: 1 }}>
              <AppText weight="medium">{o.label}</AppText>
              <AppText variant="caption" muted>
                {o.hint}
              </AppText>
            </View>
            {devProOverride === o.value ? <Icon name="checkmark" size={16} color={colors.accentBlue} /> : null}
          </Pressable>
        ))}
      </Card>

      <AppText weight="semibold" style={styles.section}>
        Focus &amp; Screen Time
      </AppText>
      <Card>
        {focusActions.map((a) => (
          <Pressable key={a.label} onPress={a.onPress} style={styles.row}>
            <View style={{ flex: 1 }}>
              <AppText weight="medium">{a.label}</AppText>
              <AppText variant="caption" muted>
                {a.hint}
              </AppText>
            </View>
            <Icon name="chevron.right" size={14} color={colors.text} />
          </Pressable>
        ))}
      </Card>
      {message ? (
        <AppText variant="small" muted style={styles.status}>
          {message}
        </AppText>
      ) : null}
      <AppText variant="caption" muted style={styles.dump}>
        {stateDump}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { paddingVertical: 8, alignSelf: 'flex-start' },
  status: { marginTop: 8 },
  dump: { marginTop: 12, fontFamily: 'Menlo' },
  section: { marginTop: 24, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
});
