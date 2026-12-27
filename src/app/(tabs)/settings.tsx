import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Banner } from '@/components/ui/Banner';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { SettingsRow } from '@/components/ui/SettingsRow';
import { ThemedSwitch } from '@/components/ui/ThemedSwitch';
import { BLOCKED_APPS_ENABLED } from '@/config/features';
import { useI18n } from '@/i18n';
import { getNotificationPermissionStatus, requestNotificationPermission } from '@/services/notifications/notificationsService';
import { useEffectiveIsPro } from '@/features/entitlement/effectiveEntitlement';
import { isPurchasesConfigured } from '@/services/purchases/purchasesService';
import { usePurchasesStore } from '@/stores/purchasesStore';
import { useScreenTimeStore } from '@/stores/screenTimeStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAppTheme } from '@/theme/ThemeProvider';

const GRACE_OPTIONS = [3, 5, 8, 10];

function SectionLabel({ label }: { label: string }) {
  const { locale } = useI18n();
  return (
    <AppText variant="small" weight="semibold" muted style={styles.sectionLabel}>
      {label.toLocaleUpperCase(locale === 'tr' ? 'tr-TR' : 'en-US').replace('FLİP2FOCUS', 'FLIP2FOCUS')}
    </AppText>
  );
}

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const { t: tr, locale } = useI18n();
  const settings = useSettingsStore();
  const screenTime = useScreenTimeStore();
  // Purchase entry points only exist when RevenueCat is configured (re-evaluated once init has finished).
  const entitlementLoaded = usePurchasesStore((s) => s.entitlementLoaded);
  const isPro = useEffectiveIsPro();
  const purchasesReady = __DEV__ || (entitlementLoaded && isPurchasesConfigured());

  useFocusEffect(
    useCallback(() => {
      screenTime.refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const revoked = screenTime.loaded && screenTime.authorizationStatus === 'denied';

  const toggleNotifications = async (value: boolean) => {
    if (!value) {
      settings.setNotificationsEnabled(false);
      return;
    }
    const status = await getNotificationPermissionStatus();
    if (status === 'granted') {
      settings.setNotificationsEnabled(true);
      return;
    }
    if (status === 'denied') {
      Alert.alert(
        tr('settings.notifications.off.title'),
        tr('settings.notifications.off.body'),
        [
          { text: tr('common.cancel'), style: 'cancel' },
          { text: tr('common.openSettings'), onPress: () => Linking.openSettings() },
        ],
      );
      return;
    }
    Alert.alert(
      tr('settings.notifications.ask.title'),
      tr('settings.notifications.ask.body'),
      [
        { text: tr('common.notNow'), style: 'cancel' },
        {
          text: tr('common.enable'),
          onPress: async () => {
            const result = await requestNotificationPermission();
            settings.setNotificationsEnabled(result === 'granted');
          },
        },
      ],
    );
  };

  const cycleGracePeriod = () => {
    const idx = GRACE_OPTIONS.indexOf(settings.gracePeriodSeconds);
    const next = GRACE_OPTIONS[(idx + 1) % GRACE_OPTIONS.length];
    settings.setGracePeriodSeconds(next);
  };

  const languageSubtitle =
    settings.language === 'auto'
      ? `${tr('settings.language.auto')} · ${tr(`settings.language.${locale}`)}`
      : tr(`settings.language.${settings.language}`);

  const version = Constants.expoConfig?.version ?? '1.0.0';
  const buildNumber = Constants.expoConfig?.ios?.buildNumber ?? '1';

  return (
    <Screen scroll>
      <AppText variant="headline" weight="bold" style={styles.title}>
        {tr('settings.title')}
      </AppText>

      {BLOCKED_APPS_ENABLED && revoked ? (
        <Banner
          style={styles.banner}
          title={tr('settings.screenTime.title')}
          message={tr('settings.screenTime.message')}
          actionLabel={tr('settings.screenTime.action')}
          onPress={() => router.push('/settings/blocked-apps')}
        />
      ) : null}

      <SectionLabel label={tr('settings.section.focus')} />
      <Card style={styles.card}>
        {BLOCKED_APPS_ENABLED ? (
          <>
        <SettingsRow
          icon="apps.iphone"
          label={tr('settings.blockedApps')}
          subtitle={tr('apps.selected', { count: screenTime.blockedAppCount })}
          onPress={() => router.push('/settings/blocked-apps')}
          showChevron
        />
            <Divider />
          </>
        ) : null}
        <SettingsRow
          icon="clock.fill"
          label={tr('settings.defaultDuration')}
          subtitle={tr('dur.min', { n: settings.defaultDurationMinutes })}
          onPress={() => settings.setDefaultDuration(settings.defaultDurationMinutes === 25 ? 50 : 25)}
          showChevron
        />
        <Divider />
        <SettingsRow
          icon="hourglass"
          label={tr('settings.gracePeriod')}
          subtitle={tr('settings.gracePeriod.subtitle', { seconds: settings.gracePeriodSeconds })}
          onPress={cycleGracePeriod}
          showChevron
        />
      </Card>

      <SectionLabel label={tr('settings.section.experience')} />
      <Card style={styles.card}>
        <SettingsRow
          icon="globe"
          label={tr('settings.language')}
          subtitle={languageSubtitle}
          onPress={() => router.push('/settings/language')}
          showChevron
        />
        <Divider />
        <SettingsRow
          icon="paintbrush.fill"
          label={tr('settings.appearance')}
          subtitle={tr(`settings.appearance.${settings.appearance}`)}
          onPress={() => router.push('/settings/appearance')}
          showChevron
        />
        <Divider />
        <SettingsRow
          icon="hand.tap.fill"
          label={tr('settings.haptics')}
          right={<ThemedSwitch value={settings.hapticsEnabled} onValueChange={settings.setHapticsEnabled} />}
        />
        <Divider />
        <SettingsRow
          icon="speaker.wave.2.fill"
          label={tr('settings.sounds')}
          right={<ThemedSwitch value={settings.soundsEnabled} onValueChange={settings.setSoundsEnabled} />}
        />
        <Divider />
        <SettingsRow
          icon="bell.fill"
          label={tr('settings.notifications')}
          right={<ThemedSwitch value={settings.notificationsEnabled} onValueChange={toggleNotifications} />}
        />
      </Card>

      {purchasesReady ? (
        <>
          <SectionLabel label={tr('settings.section.pro')} />
          <Card style={styles.card}>
            {isPro ? null : (
              <>
                <SettingsRow icon="crown.fill" label={tr('settings.upgrade')} onPress={() => router.push('/paywall')} showChevron />
                <Divider />
              </>
            )}
            <SettingsRow
              icon="arrow.clockwise"
              label={tr('settings.restore')}
              onPress={() => router.push({ pathname: '/paywall', params: { restore: '1' } })}
              showChevron
            />
          </Card>
        </>
      ) : null}

      <SectionLabel label={tr('settings.section.general')} />
      <Card style={styles.card}>
        {__DEV__ ? (
          <>
            <SettingsRow
              icon="play.circle.fill"
              label={tr('settings.replayOnboarding')}
              subtitle={tr('settings.replayOnboarding.subtitle')}
              onPress={() => router.push('/onboarding/flow')}
              showChevron
            />
            <Divider />
          </>
        ) : null}
        <SettingsRow icon="questionmark.circle.fill" label={tr('settings.howItWorks')} onPress={() => router.push('/settings/help')} showChevron />
        <Divider />
        <SettingsRow icon="hand.raised.fill" label={tr('settings.privacy')} onPress={() => router.push('/settings/about')} showChevron />
        <Divider />
        <SettingsRow icon="doc.text.fill" label={tr('settings.terms')} onPress={() => router.push('/settings/about')} showChevron />
        <Divider />
        <SettingsRow icon="lifepreserver.fill" label={tr('settings.support')} onPress={() => router.push('/settings/help')} showChevron />
        <Divider />
        <SettingsRow icon="info.circle.fill" label={tr('settings.about')} onPress={() => router.push('/settings/about')} showChevron />
      </Card>

      <AppText variant="small" muted center style={styles.version}>
        {tr('settings.version', { version, build: buildNumber })}
      </AppText>
    </Screen>
  );

  function Divider() {
    return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
  }
}

const styles = StyleSheet.create({
  title: {
    marginTop: 8,
    marginBottom: 16,
  },
  banner: {
    marginBottom: 16,
  },
  sectionLabel: {
    marginTop: 20,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    paddingVertical: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  version: {
    marginTop: 28,
    marginBottom: 12,
  },
});
