import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';

import { AppText } from '@/components/ui/AppText';
import { GradientButton } from '@/components/ui/GradientButton';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { PRIVACY_POLICY_URL, TERMS_OF_USE_URL } from '@/config/legal';
import { openLink } from '@/lib/openLink';
import { selectPlanPackages } from '@/services/purchases/planPackages';
import { renewalDisclosure, trialLengthText } from '@/features/entitlement/paywallCopy';
import { proFeatures } from '@/features/entitlement/proFeatures';
import { useI18n } from '@/i18n';
import { isPurchasesConfigured, purchasePackage, restorePurchases } from '@/services/purchases/purchasesService';
import { usePurchasesStore } from '@/stores/purchasesStore';
import { useAppTheme } from '@/theme/ThemeProvider';

const crown = require('@/assets/branding/pro-crown.png');

/** Always leaves the paywall, even when it was opened without a back stack. */
function closePaywall() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function PaywallScreen() {
  const { colors, radius } = useAppTheme();
  const params = useLocalSearchParams<{ restore?: string }>();
  const { offering, offeringLoaded, flowState, setFlowState, refreshEntitlement } = usePurchasesStore();
  const [selectedIdentifier, setSelectedIdentifier] = useState<string | null>(null);

  const { t: tr } = useI18n();
  const features = proFeatures(tr).map((f) => f.title);
  // Only the monthly and yearly plans are sold; prices come straight from StoreKit via RevenueCat.
  const packages = selectPlanPackages(offering?.availablePackages);
  const defaultPackage = packages.find((p) => p.packageType === 'ANNUAL') ?? packages[0] ?? null;
  const selectedPackage: PurchasesPackage | null =
    packages.find((p) => p.identifier === selectedIdentifier) ?? defaultPackage;

  const trial = trialLengthText(tr, selectedPackage?.product.introPrice);

  const handlePurchase = async () => {
    if (!selectedPackage) return;
    setFlowState('purchasing');
    const outcome = await purchasePackage(selectedPackage).finally(() => setFlowState('idle'));
    if (outcome.kind === 'success') {
      await refreshEntitlement();
      closePaywall();
    } else if (outcome.kind === 'pending') {
      Alert.alert(tr('paywall.pendingTitle'), tr('paywall.pendingBody'));
    } else if (outcome.kind === 'notActive') {
      await refreshEntitlement();
      Alert.alert(tr('paywall.notActiveTitle'), tr('paywall.notActiveBody'));
    } else if (outcome.kind === 'error') {
      Alert.alert(tr('paywall.purchaseFailed'), outcome.message);
    }
    // 'cancelled': the user backed out of the Apple sheet — stay on the paywall silently.
  };

  const handleRestore = async () => {
    setFlowState('restoring');
    const outcome = await restorePurchases().finally(() => setFlowState('idle'));
    if (outcome.kind === 'success') {
      await refreshEntitlement();
      Alert.alert(tr('paywall.welcomeBackTitle'), tr('paywall.welcomeBackBody'), [
        { text: tr('common.ok'), onPress: () => closePaywall() },
      ]);
    } else if (outcome.kind === 'nothingToRestore') {
      Alert.alert(tr('paywall.nothingTitle'), tr('paywall.nothingBody'));
    } else {
      Alert.alert(tr('paywall.restoreFailed'), outcome.message);
    }
  };

  useEffect(() => {
    usePurchasesStore.getState().loadOffering();
  }, []);

  useEffect(() => {
    if (params.restore === '1') handleRestore().catch(() => setFlowState('idle'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.restore]);

  const busy = flowState !== 'idle';
  const purchasesAvailable = isPurchasesConfigured();
  const setDevProOverride = usePurchasesStore((s) => s.setDevProOverride);

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <Pressable onPress={() => closePaywall()} style={styles.closeButton} hitSlop={10}>
        <Icon name="xmark" size={16} color={colors.textMuted} />
      </Pressable>

      <View style={styles.hero}>
        <Image source={crown} style={styles.crown} contentFit="contain" />
        <AppText variant="headline" weight="bold" center color={colors.text} style={{ marginTop: 12 }}>
          Flip2Focus <AppText variant="headline" weight="bold" color={colors.accentBlue}>Pro</AppText>
        </AppText>
        <AppText color={colors.textSecondary} center style={styles.subtitle}>
          {tr('paywall.tagline')}
        </AppText>
      </View>

      <View style={styles.features}>
        {features.map((f) => (
          <View key={f} style={styles.featureRow}>
            <Icon name="checkmark.circle.fill" size={16} color={colors.accentMint} />
            <AppText color={colors.text}>{f}</AppText>
          </View>
        ))}
      </View>

      {!isPurchasesConfigured() ? (
        <View style={[styles.notConfigured, { borderRadius: radius.md, borderColor: colors.border }]}>
          <AppText variant="small" muted center>
            {tr('paywall.notConfigured')}
          </AppText>
        </View>
      ) : !offeringLoaded ? (
        <ActivityIndicator style={styles.loader} color={colors.accentBlue} />
      ) : packages.length === 0 ? (
        <View style={[styles.notConfigured, { borderRadius: radius.md, borderColor: colors.border }]}>
          <AppText variant="small" muted center>
            {tr('paywall.noPlans')}
          </AppText>
          <Pressable onPress={() => usePurchasesStore.getState().loadOffering()} style={styles.retry} hitSlop={8}>
            <AppText variant="small" weight="semibold" color={colors.accentBlue}>
              {tr('paywall.retry')}
            </AppText>
          </Pressable>
        </View>
      ) : (
        <View style={styles.plans}>
          {packages.map((pkg) => {
            const active = selectedPackage?.identifier === pkg.identifier;
            const isAnnual = pkg.packageType === 'ANNUAL';
            return (
              <Pressable
                key={pkg.identifier}
                onPress={() => setSelectedIdentifier(pkg.identifier)}
                style={[
                  styles.planCard,
                  {
                    borderRadius: radius.card,
                    borderColor: active ? colors.accentBlue : colors.border,
                    backgroundColor: colors.surface,
                  },
                ]}
              >
                {isAnnual ? (
                  <View style={[styles.badge, { backgroundColor: colors.accentLime }]}>
                    <AppText variant="caption" weight="semibold" color="#06090B" numberOfLines={1}>
                      {tr('paywall.bestValue')}
                    </AppText>
                  </View>
                ) : null}
                <AppText color={colors.text} weight="semibold" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{isAnnual ? tr('paywall.yearly') : tr('paywall.monthly')}</AppText>
                <AppText color={colors.text} variant="title" weight="bold" style={{ marginTop: 4 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                  {pkg.product.priceString}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {isAnnual ? tr('paywall.perYear') : tr('paywall.perMonth')}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      )}

      {selectedPackage ? (
        <>
          <GradientButton
            label={trial ? tr('paywall.ctaTrial') : tr('paywall.ctaSubscribe')}
            onPress={handlePurchase}
            disabled={busy}
            loading={flowState === 'purchasing'}
            style={styles.cta}
          />
          <AppText variant="small" color={colors.textSecondary} center style={styles.trialNote}>
            {renewalDisclosure(tr, {
              priceString: selectedPackage.product.priceString,
              annual: selectedPackage.packageType === 'ANNUAL',
              trial,
            })}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} center style={styles.manageNote}>
            {tr('paywall.manageHint')}
          </AppText>
        </>
      ) : (
        <>
          {/* No dead CTA for users: only a loading placeholder, or (dev builds) the disabled state. */}
          {(purchasesAvailable && !offeringLoaded) || __DEV__ ? (
            <GradientButton
              label={purchasesAvailable && !offeringLoaded ? tr('paywall.loading') : tr('paywall.unavailable')}
              onPress={() => {}}
              disabled
              style={styles.cta}
            />
          ) : null}
          {__DEV__ ? (
            <GradientButton
              label="DEV — Unlock Pro"
              onPress={() => {
                setDevProOverride('pro');
                closePaywall();
              }}
              style={styles.devButton}
            />
          ) : null}
        </>
      )}

      {__DEV__ || !selectedPackage ? (
        <Pressable onPress={closePaywall} style={styles.restoreButton}>
          <AppText variant="small" color={colors.textSecondary}>
            {tr('paywall.continueFree')}
          </AppText>
        </Pressable>
      ) : null}

      {purchasesAvailable ? (
        <Pressable onPress={handleRestore} disabled={busy} style={styles.restoreButton}>
          {flowState === 'restoring' ? (
            <ActivityIndicator color={colors.textMuted} />
          ) : (
            <AppText variant="small" color={colors.textSecondary}>
              {tr('paywall.restore')}
            </AppText>
          )}
        </Pressable>
      ) : null}

      <View style={styles.legalRow}>
        <Pressable
          accessibilityRole="link"
          hitSlop={8}
          onPress={() => openLink(TERMS_OF_USE_URL, tr('paywall.linkUnavailable'))}
        >
          <AppText variant="caption" color={colors.textSecondary} style={styles.link}>
            {tr('paywall.terms')}
          </AppText>
        </Pressable>
        <AppText variant="caption" color={colors.textSecondary}>
          ·
        </AppText>
        <Pressable
          accessibilityRole="link"
          hitSlop={8}
          onPress={() => openLink(PRIVACY_POLICY_URL, tr('paywall.linkUnavailable'))}
        >
          <AppText variant="caption" color={colors.textSecondary} style={styles.link}>
            {tr('paywall.privacy')}
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingTop: 8,
  },
  closeButton: {
    alignSelf: 'flex-end',
    padding: 8,
  },
  hero: {
    alignItems: 'center',
    marginTop: 4,
  },
  crown: {
    width: 84,
    height: 84,
  },
  subtitle: {
    marginTop: 6,
  },
  features: {
    marginTop: 28,
    gap: 12,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  plans: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 28,
  },
  planCard: {
    flex: 1,
    borderWidth: 1.5,
    padding: 16,
  },
  badge: {
    position: 'absolute',
    top: -10,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  notConfigured: {
    marginTop: 28,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  loader: {
    marginTop: 40,
  },
  cta: {
    marginTop: 28,
  },
  devButton: {
    marginTop: 12,
  },
  trialNote: {
    marginTop: 10,
  },
  retry: {
    alignItems: 'center',
    marginTop: 10,
  },
  manageNote: {
    marginTop: 8,
  },
  link: {
    textDecorationLine: 'underline',
  },
  restoreButton: {
    marginTop: 20,
    alignItems: 'center',
  },
  legalRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    marginBottom: 8,
  },
});
