import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n';
import { BLOCKED_APPS_ENABLED } from '@/config/features';
import { BlockedAppsCard, type BlockedAppsDisplay } from '@/components/focus/BlockedAppsCard';
import { FocusScene } from '@/components/focus/FocusScene';
import { Icon } from '@/components/ui/Icon';
import {
  focusColors,
  focusRadius,
  focusScene,
  focusSizes,
  focusSpacing,
  focusTypography,
} from '@/theme/focusTokens';

const TIMER_LINE_HEIGHT = 100;
const SUBTITLE_LINE_HEIGHT = 20;
const CARD_HEIGHT = 92;

interface ActiveFocusViewProps {
  timeLabel: string;
  subtitle: string;
  blockedApps: BlockedAppsDisplay;
  onEndSession: () => void;
  /** False freezes the scene animation for deterministic screenshots. */
  animated?: boolean;
  /** Rendered above everything (e.g. the pickup grace overlay). */
  overlay?: ReactNode;
}

/**
 * Presentation-only layout of Active Focus (Screen 5). The route owns all
 * session logic and passes plain display values in, so the dev visual-test
 * state can render this exact view with deterministic inputs.
 */
export function ActiveFocusView({
  timeLabel,
  subtitle,
  blockedApps,
  onEndSession,
  animated = true,
  overlay,
}: ActiveFocusViewProps) {
  const { t: tr } = useI18n();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // The reference mockup is drawn on a squat phone; on a real 932pt screen the
  // top cluster stays anchored under the status bar, the footer sits on the
  // bottom safe area, and the ring is placed in the space between, with the
  // terrain filling the remainder down behind the card.
  const sceneScale = width / focusScene.width;
  const subtitleBottom =
    insets.top + focusSizes.pillHeight + focusSpacing.pillToTimer + TIMER_LINE_HEIGHT + focusSpacing.timerToSubtitle + SUBTITLE_LINE_HEIGHT;
  const footerTop =
    height - insets.bottom - focusSpacing.bottomGap - focusSizes.endButtonHeight - focusSpacing.footerGap - CARD_HEIGHT;
  const minRingY = subtitleBottom + (focusScene.haloRadius + 10) * sceneScale;
  const maxRingY = footerTop - 70 * sceneScale;
  const ringCenterY = Math.min(maxRingY, Math.max(minRingY, subtitleBottom + (footerTop - subtitleBottom) * 0.4));

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <LinearGradient
        colors={[focusColors.backgroundTop, focusColors.backgroundMid, focusColors.backgroundBottom]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <FocusScene width={width} ringCenterY={ringCenterY} animated={animated} />

      <View style={[styles.top, { paddingTop: insets.top }]}>
        <View style={styles.pill}>
          <View style={styles.pillDot} />
          <Text style={styles.pillText} numberOfLines={1}>{tr('focus.mode')}</Text>
        </View>
        <Text style={styles.timer} numberOfLines={1} adjustsFontSizeToFit>
          {timeLabel}
        </Text>
        <Text style={styles.subtitle} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>{subtitle}</Text>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + focusSpacing.bottomGap }]}>
        {BLOCKED_APPS_ENABLED ? <BlockedAppsCard display={blockedApps} /> : null}
        <Pressable
          onPress={onEndSession}
          accessibilityRole="button"
          style={({ pressed }) => [styles.endButton, pressed && styles.endButtonPressed]}
        >
          <Text style={styles.endText} numberOfLines={1}>{tr('focus.end')}</Text>
          <Icon name="chevron.right" size={14} weight="semibold" color={focusColors.muted} style={styles.chevron} />
        </Pressable>
      </View>

      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: focusColors.backgroundTop,
  },
  top: {
    alignItems: 'center',
  },
  pill: {
    height: focusSizes.pillHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingLeft: 21,
    paddingRight: 26,
    borderRadius: focusRadius.pill,
    backgroundColor: focusColors.pillSurface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: focusColors.surfaceBorder,
  },
  pillDot: {
    width: focusSizes.pillDot,
    height: focusSizes.pillDot,
    borderRadius: focusSizes.pillDot / 2,
    backgroundColor: focusColors.lime,
    shadowColor: focusColors.lime,
    shadowOpacity: 0.8,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 0 },
  },
  pillText: {
    ...focusTypography.pill,
    color: focusColors.text,
  },
  timer: {
    ...focusTypography.timer,
    lineHeight: TIMER_LINE_HEIGHT,
    marginTop: focusSpacing.pillToTimer,
    color: focusColors.timer,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    alignSelf: 'stretch',
    paddingHorizontal: 24,
  },
  subtitle: {
    ...focusTypography.subtitle,
    lineHeight: SUBTITLE_LINE_HEIGHT,
    marginTop: focusSpacing.timerToSubtitle,
    color: focusColors.subtitle,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    left: focusSpacing.footerInset,
    right: focusSpacing.footerInset,
    bottom: 0,
    gap: focusSpacing.footerGap,
  },
  endButton: {
    height: focusSizes.endButtonHeight,
    borderRadius: focusRadius.endButton,
    backgroundColor: focusColors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: focusColors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endButtonPressed: {
    backgroundColor: focusColors.pressed,
  },
  endText: {
    ...focusTypography.endButton,
    color: focusColors.text,
  },
  chevron: {
    position: 'absolute',
    right: 22,
  },
});
