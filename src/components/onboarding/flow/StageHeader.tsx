import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useI18n } from '@/i18n';
import { Icon } from '@/components/ui/Icon';
import { ob, obLayout } from '@/theme/onboardingTokens';

import { band, useStage } from './motion';

function Segment({ index }: { index: number }) {
  const { progress } = useStage();
  const style = useAnimatedStyle(() => {
    const d = progress.value - index;
    const distance = Math.abs(d);
    return {
      width: band(distance, [0, 1], [22, 6]),
      opacity: d < 0 ? band(d, [-1, 0], [0.2, 1]) : band(d, [0, 1], [1, 0.5]),
    };
  });
  return <Animated.View style={[styles.segment, style]} />;
}

interface StageHeaderProps {
  total: number;
  canGoBack: boolean;
  onBack: () => void;
  trailingLabel: string | null;
  onTrailing: () => void;
}

/**
 * Back · elegant capsule progress · Skip. The capsule track stretches toward
 * the active step continuously with the stage spring, so it never "jumps".
 */
export function StageHeader({ total, canGoBack, onBack, trailingLabel, onTrailing }: StageHeaderProps) {
  const { t: tr } = useI18n();
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {canGoBack ? (
          <Pressable onPress={onBack} hitSlop={12} style={styles.backButton} accessibilityRole="button" accessibilityLabel={tr('common.back')}>
            <Icon name="chevron.left" size={15} color={ob.textSecondary} weight="semibold" />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.track} accessibilityRole="progressbar">
        {Array.from({ length: total }).map((_, i) => (
          <Segment key={i} index={i} />
        ))}
      </View>

      <View style={[styles.side, styles.sideEnd]}>
        {trailingLabel ? (
          <Pressable onPress={onTrailing} hitSlop={12} accessibilityRole="button">
            <Text style={styles.trailing} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{trailingLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: obLayout.headerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: obLayout.gutter - 6,
  },
  side: {
    width: 84,
  },
  sideEnd: {
    alignItems: 'flex-end',
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ob.glass,
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
  },
  segment: {
    height: 4,
    borderRadius: 2,
    backgroundColor: ob.text,
  },
  trailing: {
    color: ob.textTertiary,
    fontSize: 15,
    fontWeight: '500',
  },
});
