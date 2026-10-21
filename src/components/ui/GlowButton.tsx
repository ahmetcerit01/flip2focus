import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useWorldTheme } from '@/theme/worldTheme';

interface GlowButtonProps {
  label: string;
  onPress: () => void;
  /** 'lime' = the one primary action on a focus-world screen; 'glass' = quiet secondary. */
  variant?: 'lime' | 'glass';
  /** Small trailing detail, e.g. "13 min". */
  detail?: string;
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const HEIGHT = 56;
const PRESS = { damping: 18, stiffness: 420, mass: 0.6 };

/** Focus-world button: lime with a soft glow, or frosted glass. Springs down on press. */
export function GlowButton({ label, onPress, variant = 'lime', detail, icon, loading, disabled, style }: GlowButtonProps) {
  const t = useWorldTheme();
  const pressed = useSharedValue(0);
  const lime = variant === 'lime';
  const ink = lime ? t.onLime : t.text;

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: 1 - pressed.value * 0.03 }] }));

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      onPressIn={() => (pressed.value = withSpring(1, PRESS))}
      onPressOut={() => (pressed.value = withSpring(0, PRESS))}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      style={style}
    >
      <Animated.View
        style={[
          styles.button,
          lime
            ? [styles.limeShadow, { shadowColor: t.lime, shadowOpacity: t.scheme === 'dark' ? 0.45 : 0.35 }]
            : [styles.glass, { backgroundColor: t.card, borderColor: t.cardBorder }],
          disabled && styles.disabled,
          animated,
        ]}
      >
        {lime ? (
          <LinearGradient
            colors={t.scheme === 'dark' ? ['#D3F77A', t.lime, '#9FD936'] : ['#C6EE6A', t.lime, '#93CC34']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, styles.radius]}
          />
        ) : null}
        {loading ? (
          <ActivityIndicator color={ink} />
        ) : (
          <View style={styles.row}>
            {icon}
            <Text style={[styles.label, { color: ink }, styles.shrink]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{label}</Text>
            {detail ? <Text style={[styles.detail, { color: ink }]} numberOfLines={1}>· {detail}</Text> : null}
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shrink: {
    flexShrink: 1,
  },
  button: {
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radius: {
    borderRadius: HEIGHT / 2,
  },
  limeShadow: {
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  glass: {
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  disabled: {
    opacity: 0.45,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  detail: {
    fontSize: 15,
    fontWeight: '500',
    opacity: 0.65,
  },
});
