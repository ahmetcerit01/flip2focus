import { BLOCKED_APPS_ENABLED } from '@/config/features';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { useI18n } from '@/i18n';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { GradientButton } from '@/components/ui/GradientButton';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { requestScreenTimeAuthorization } from '@/services/screenTime/screenTimeService';
import { useSettingsStore } from '@/stores/settingsStore';
import { useDarkTheme } from '@/theme/ThemeProvider';

/**
 * Last onboarding step: mark complete and return to Home. dismissTo pops back
 * to an existing Home (onboarding replayed from Settings) or replaces this
 * screen with it on first run.
 */
function finishOnboarding() {
  useSettingsStore.getState().completeOnboarding();
  router.dismissTo('/(tabs)/home');
}

function ScreenTimeDeniedScreen() {
  const { t: tr } = useI18n();
  const { colors } = useDarkTheme();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const status = await requestScreenTimeAuthorization();
      if (status === 'approved') router.replace('/onboarding/screentime');
    } finally {
      setRetrying(false);
    }
  };

  return (
    <Screen forceDark contentContainerStyle={styles.container}>
      <View style={styles.center}>
        <View style={[styles.iconWrap, { backgroundColor: colors.surfaceRaised }]}>
          <Icon name="exclamationmark.shield.fill" size={30} color={colors.warning} />
        </View>
        <AppText variant="title" weight="bold" center style={{ marginTop: 20 }}>
          {tr('onb.denied.title')}
        </AppText>
        <AppText secondary center style={styles.subtitle}>
          {tr('onb.denied.body')}
        </AppText>
      </View>

      <View style={styles.footer}>
        <GradientButton label={tr('common.tryAgain')} onPress={handleRetry} loading={retrying} />
        <Button label={tr('common.openSettings')} variant="secondary" onPress={() => Linking.openSettings()} />
        <Button label={tr('onb.denied.continueWithout')} variant="ghost" onPress={finishOnboarding} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: 60,
  },
  center: {
    alignItems: 'center',
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    marginTop: 12,
    lineHeight: 21,
    paddingHorizontal: 8,
  },
  footer: {
    gap: 12,
    marginTop: 24,
  },
});

/** Blocked Apps is off in Release 1.0: deep links to this route go home instead. */
export default function GatedScreenTimeDeniedScreen() {
  if (!BLOCKED_APPS_ENABLED) return <Redirect href='/(tabs)/home' />;
  return <ScreenTimeDeniedScreen />;
}
