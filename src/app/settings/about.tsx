import { Image } from 'expo-image';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { SymbolViewProps } from 'expo-symbols';
import { PRIVACY_POLICY_URL, SUPPORT_MAILTO, SUPPORT_URL, TERMS_OF_USE_URL } from '@/config/legal';
import { openLink } from '@/lib/openLink';
import { useI18n } from '@/i18n';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { SettingsRow } from '@/components/ui/SettingsRow';

const logo = require('@/assets/branding/logo-mark-transparent.png');

export default function AboutScreen() {
  const { t: tr } = useI18n();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const buildNumber = Constants.expoConfig?.ios?.buildNumber ?? '1';
  const links = [
    { key: 'privacy', icon: 'hand.raised.fill', label: tr('settings.privacy'), url: PRIVACY_POLICY_URL },
    { key: 'terms', icon: 'doc.text.fill', label: tr('settings.terms'), url: TERMS_OF_USE_URL },
    { key: 'support', icon: 'lifepreserver.fill', label: tr('support.website'), url: SUPPORT_URL },
    { key: 'email', icon: 'envelope.fill', label: tr('support.email'), url: SUPPORT_MAILTO },
  ].filter((l) => l.url) as { key: string; icon: SymbolViewProps['name']; label: string; url: string }[];

  return (
    <Screen scroll>
      <View style={styles.center}>
        <Image source={logo} style={styles.logo} contentFit="contain" />
        <AppText variant="title" weight="bold" style={{ marginTop: 12 }}>
          Flip2Focus
        </AppText>
        <AppText variant="small" muted style={{ marginTop: 4 }}>
          {tr('about.version', { version, build: buildNumber })}
        </AppText>
      </View>

      <Card style={styles.card}>
        <AppText secondary style={styles.body}>
          {tr('about.body')}
        </AppText>
      </Card>

      <AppText variant="title" weight="semibold" style={styles.sectionTitle}>
        {tr('settings.privacy')}
      </AppText>
      <Card style={styles.card}>
        <AppText secondary style={styles.body}>
          {tr('about.privacy.body')}
        </AppText>
      </Card>

      {links.length > 0 ? (
        <Card style={styles.card}>
          {links.map((link) => (
            <SettingsRow
              key={link.key}
              icon={link.icon}
              label={link.label}
              onPress={() => openLink(link.url, tr('paywall.linkUnavailable'))}
              showChevron
            />
          ))}
        </Card>
      ) : null}

      {__DEV__ ? (
        <Card style={styles.card}>
          <SettingsRow
            icon="waveform.path.ecg"
            label="Motion Diagnostics"
            subtitle="Dev only — calibrate flip detection"
            onPress={() => router.push('/settings/motion-debug')}
            showChevron
          />
          <SettingsRow
            icon="wrench.and.screwdriver"
            label="Developer Tools"
            subtitle="Dev only — Pro override (Real / Force Free / Force Pro)"
            onPress={() => router.push('/settings/dev-tools')}
            showChevron
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  logo: {
    width: 64,
    height: 64,
  },
  card: {
    marginTop: 12,
  },
  body: {
    lineHeight: 21,
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 4,
  },
});
