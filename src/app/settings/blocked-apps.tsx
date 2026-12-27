import { BLOCKED_APPS_ENABLED } from '@/config/features';
import { Redirect, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { useI18n } from '@/i18n';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { GradientButton } from '@/components/ui/GradientButton';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import {
  presentBlockedAppsPicker,
  requestScreenTimeAuthorization,
} from '@/services/screenTime/screenTimeService';
import { useScreenTimeStore } from '@/stores/screenTimeStore';
import { useAppTheme } from '@/theme/ThemeProvider';

function BlockedAppsScreen() {
  const { colors, radius } = useAppTheme();
  const { t: tr } = useI18n();
  const screenTime = useScreenTimeStore();
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      screenTime.refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const status = screenTime.authorizationStatus;

  const handleAllow = async () => {
    setBusy(true);
    try {
      await requestScreenTimeAuthorization();
      await screenTime.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleChooseApps = async () => {
    setBusy(true);
    try {
      await presentBlockedAppsPicker();
      await screenTime.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <View style={[styles.headerIcon, { backgroundColor: colors.accentMint + '1A' }]}>
          <Icon name="shield.lefthalf.filled" size={24} color={colors.accentMint} weight="semibold" />
        </View>
        <AppText variant="headline" weight="bold" style={styles.title}>
          {tr('blocked.title')}
        </AppText>
      </View>

      {status === 'denied' ? (
        <Card style={[styles.statusCard, { borderColor: colors.warning + '55' }]} raised>
          <View style={[styles.statusIcon, { backgroundColor: colors.warning + '18' }]}>
            <Icon name="exclamationmark.shield.fill" size={22} color={colors.warning} weight="semibold" />
          </View>
          <AppText weight="medium" style={{ marginTop: 10 }}>
            {tr('blocked.denied.title')}
          </AppText>
          <AppText secondary center style={styles.statusSubtitle}>
            {tr('blocked.denied.body')}
          </AppText>
          <View style={styles.statusActions}>
            <GradientButton label={tr('common.tryAgain')} onPress={handleAllow} loading={busy} />
            <Button label={tr('common.openSettings')} variant="secondary" onPress={() => Linking.openSettings()} />
          </View>
        </Card>
      ) : status === 'notDetermined' ? (
        <Card style={styles.statusCard} raised>
          <View style={[styles.statusIcon, { backgroundColor: colors.accentBlue + '18' }]}>
            <Icon name="shield.fill" size={22} color={colors.accentBlue} weight="semibold" />
          </View>
          <AppText weight="medium" style={{ marginTop: 10 }}>
            {tr('blocked.needed.title')}
          </AppText>
          <AppText secondary center style={styles.statusSubtitle}>
            {tr('blocked.needed.body')}
          </AppText>
          <GradientButton label={tr('blocked.allow')} onPress={handleAllow} loading={busy} style={styles.singleAction} />
        </Card>
      ) : (
        <Card style={[styles.pickerCard, { borderRadius: radius.card }]} raised>
          <View style={[styles.iconWrap, { backgroundColor: colors.accentMint + '18' }]}>
            <Icon name="square.grid.2x2.fill" size={19} color={colors.accentMint} weight="semibold" />
          </View>
          <View style={{ flex: 1 }}>
            <AppText weight="medium">
              {tr('apps.selected', { count: screenTime.blockedAppCount })}
            </AppText>
            <AppText variant="small" muted style={{ marginTop: 2 }}>
              {tr('blocked.pickerHint')}
            </AppText>
          </View>
        </Card>
      )}

      {status === 'approved' ? (
        <GradientButton label={tr('blocked.choose')} onPress={handleChooseApps} loading={busy} style={styles.chooseCta} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 0,
    marginBottom: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    marginBottom: 22,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCard: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 26,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  statusSubtitle: {
    marginTop: 8,
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  statusActions: {
    marginTop: 20,
    gap: 10,
    alignSelf: 'stretch',
  },
  singleAction: {
    marginTop: 20,
    alignSelf: 'stretch',
  },
  pickerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chooseCta: {
    marginTop: 16,
  },
});

/** Blocked Apps is off in Release 1.0: deep links to this route go home instead. */
export default function GatedBlockedAppsScreen() {
  if (!BLOCKED_APPS_ENABLED) return <Redirect href='/(tabs)/home' />;
  return <BlockedAppsScreen />;
}
