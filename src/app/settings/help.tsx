import { StyleSheet, View } from 'react-native';

import { SUPPORT_MAILTO, SUPPORT_URL } from '@/config/legal';
import { openLink } from '@/lib/openLink';
import { SettingsRow } from '@/components/ui/SettingsRow';
import { useI18n } from '@/i18n';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { useAppTheme } from '@/theme/ThemeProvider';

const STEPS = [
  { icon: 'iphone.gen3', id: 'step1' },
  { icon: 'shield.fill', id: 'step2' },
  { icon: 'timer', id: 'step3' },
  { icon: 'checkmark.seal.fill', id: 'step4' },
] as const;

const FAQ = ['faq1', 'faq2', 'faq3'] as const;

export default function HelpScreen() {
  const { colors } = useAppTheme();
  const { t: tr } = useI18n();
  const supportLinks: { key: string; icon: 'lifepreserver.fill' | 'envelope.fill'; label: string; url: string }[] = [
    { key: 'support', icon: 'lifepreserver.fill' as const, label: tr('support.website'), url: SUPPORT_URL },
    { key: 'email', icon: 'envelope.fill' as const, label: tr('support.email'), url: SUPPORT_MAILTO },
  ].filter((l) => l.url);
  return (
    <Screen scroll>
      <AppText variant="headline" weight="bold" style={styles.title}>
        {tr('help.title')}
      </AppText>

      <View style={styles.steps}>
        {STEPS.map((step) => (
          <Card key={step.id} style={styles.stepCard}>
            <View style={[styles.iconWrap, { backgroundColor: colors.surfaceRaised }]}>
              <Icon name={step.icon} size={18} color={colors.accentBlue} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText weight="semibold">{tr(`help.${step.id}.title`)}</AppText>
              <AppText variant="small" secondary style={{ marginTop: 4, lineHeight: 19 }}>
                {tr(`help.${step.id}.body`)}
              </AppText>
            </View>
          </Card>
        ))}
      </View>

      <AppText variant="title" weight="semibold" style={styles.faqTitle}>
        {tr('help.faq')}
      </AppText>
      <Card>
        {FAQ.map((id, i) => (
          <View key={id} style={i > 0 ? styles.faqItem : undefined}>
            <AppText weight="medium">{tr(`help.${id}.q`)}</AppText>
            <AppText variant="small" secondary style={{ marginTop: 4, lineHeight: 19 }}>
              {tr(`help.${id}.a`)}
            </AppText>
          </View>
        ))}
      </Card>

      {supportLinks.length > 0 ? (
        <>
          <AppText variant="title" weight="semibold" style={styles.faqTitle}>
            {tr('support.title')}
          </AppText>
          <Card>
            {supportLinks.map((link) => (
              <SettingsRow
                key={link.key}
                icon={link.icon}
                label={link.label}
                onPress={() => openLink(link.url, tr('paywall.linkUnavailable'))}
                showChevron
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 8,
    marginBottom: 16,
  },
  steps: {
    gap: 12,
  },
  stepCard: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faqTitle: {
    marginTop: 24,
    marginBottom: 12,
  },
  faqItem: {
    marginTop: 16,
  },
});
