import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { useI18n, type LanguagePreference } from '@/i18n';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAppTheme } from '@/theme/ThemeProvider';

const OPTIONS: { value: LanguagePreference; icon: 'sparkles' | 'character.bubble.fill' | 'globe' }[] = [
  { value: 'auto', icon: 'sparkles' },
  { value: 'en', icon: 'character.bubble.fill' },
  { value: 'tr', icon: 'character.bubble.fill' },
];

export default function LanguageScreen() {
  const { colors } = useAppTheme();
  const { t: tr } = useI18n();
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  return (
    <Screen>
      <AppText variant="headline" weight="bold" style={styles.title}>
        {tr('settings.language')}
      </AppText>
      <Card style={styles.card}>
        {OPTIONS.map((opt, i) => {
          const active = opt.value === language;
          return (
            <View key={opt.value}>
              <Pressable
                onPress={() => setLanguage(opt.value)}
                style={styles.row}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <View style={[styles.iconWrap, { backgroundColor: colors.surfaceRaised }]}>
                  <Icon name={opt.icon} size={18} color={colors.accentBlue} />
                </View>
                <View style={styles.labels}>
                  <AppText weight="medium">{tr(`settings.language.${opt.value}`)}</AppText>
                  {opt.value === 'auto' ? (
                    <AppText variant="small" muted style={styles.detail}>
                      {tr('settings.language.autoDetail')}
                    </AppText>
                  ) : null}
                </View>
                {active ? <Icon name="checkmark" size={18} color={colors.accentBlue} /> : null}
              </Pressable>
              {i < OPTIONS.length - 1 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 8,
    marginBottom: 16,
  },
  card: {
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labels: {
    flex: 1,
  },
  detail: {
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
