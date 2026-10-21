import { StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/i18n';
import { AppGlyph, type AppGlyphId } from '@/components/focus/AppGlyphs';
import { Icon } from '@/components/ui/Icon';
import { focusColors, focusRadius, focusSizes, focusSpacing, focusTypography } from '@/theme/focusTokens';

export type BlockedAppsDisplay =
  /** Dev visual-test only: deterministic brand glyphs. */
  | { kind: 'glyphs'; apps: AppGlyphId[]; overflow: number }
  /** Production: only the shielded-app count is known to JS. */
  | { kind: 'count'; count: number };

export function BlockedAppsCard({ display }: { display: BlockedAppsDisplay }) {
  const { t: tr } = useI18n();
  return (
    <View style={styles.card}>
      <Text style={styles.title} numberOfLines={1}>{tr('focus.blocked.title')}</Text>
      <View style={styles.row}>{display.kind === 'glyphs' ? <GlyphRow {...display} /> : <CountRow count={display.count} />}</View>
    </View>
  );
}

function GlyphRow({ apps, overflow }: { apps: AppGlyphId[]; overflow: number }) {
  return (
    <>
      {apps.map((id) => (
        <AppGlyph key={id} id={id} size={focusSizes.appIcon} radius={focusRadius.appIcon} />
      ))}
      {overflow > 0 ? <Text style={styles.overflow}>+{overflow}</Text> : null}
    </>
  );
}

function CountRow({ count }: { count: number }) {
  const { t: tr } = useI18n();
  if (count <= 0) {
    return <Text style={styles.empty} numberOfLines={1}>{tr('focus.blocked.none')}</Text>;
  }
  const visible = Math.min(count, focusSizes.maxVisibleApps);
  const overflow = count - visible;
  return (
    <>
      {Array.from({ length: visible }, (_, i) => (
        <View key={i} style={styles.neutralTile}>
          <Icon name="lock.shield.fill" size={17} color={focusColors.lime} />
        </View>
      ))}
      {overflow > 0 ? <Text style={styles.overflow}>+{overflow}</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: focusRadius.card,
    backgroundColor: focusColors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: focusColors.surfaceBorder,
    paddingHorizontal: focusSpacing.cardPaddingH,
    paddingTop: focusSpacing.cardPaddingTop,
    paddingBottom: focusSpacing.cardPaddingBottom,
  },
  title: {
    ...focusTypography.cardTitle,
    color: focusColors.text,
  },
  row: {
    marginTop: focusSpacing.cardTitleGap,
    height: focusSizes.appIcon,
    flexDirection: 'row',
    alignItems: 'center',
    gap: focusSpacing.iconGap,
  },
  overflow: {
    ...focusTypography.overflow,
    color: focusColors.subtitle,
    flex: 1,
    textAlign: 'center',
  },
  neutralTile: {
    width: focusSizes.appIcon,
    height: focusSizes.appIcon,
    borderRadius: focusRadius.appIcon,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    ...focusTypography.subtitle,
    color: focusColors.muted,
  },
});
