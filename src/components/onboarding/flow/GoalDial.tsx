import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { goalParts } from '@/i18n/durations';
import { useI18n } from '@/i18n';
import { haptics } from '@/services/haptics';
import { ob } from '@/theme/onboardingTokens';
import { Palette } from '@/theme/tokens';

import { springs } from './motion';
import { RollingNumber } from './RollingNumber';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface GoalDialProps {
  size: number;
  minutes: number;
  minMinutes: number;
  maxMinutes: number;
  step: number;
  /** Ring and number stay at zero until the scene is on stage, then fill. */
  live: boolean;
  /** Called with each new snapped value while the knob is dragged around the ring. */
  onChange: (minutes: number) => void;
}

const TICKS = 60;
/** Quick, firm spring for detents while dragging — feels like a ratchet, not a lag. */
const DETENT = { damping: 22, stiffness: 520, mass: 0.6 };

function tick() {
  haptics.selection();
}

/**
 * Watch-face dial you can turn: drag anywhere on the ring and the knob follows
 * your finger around the circumference, snapping to 5-minute detents with a
 * haptic tick each step. It never wraps from 2h back to 0 (or vice versa) —
 * it stops at the ends like a real control.
 */
export function GoalDial({ size, minutes, minMinutes, maxMinutes, step, live, onChange }: GoalDialProps) {
  const stroke = 14;
  const r = (size - stroke) / 2 - 14;
  const c = 2 * Math.PI * r;
  const center = size / 2;

  const fill = useSharedValue(0);
  const dragging = useSharedValue(0);
  const tracking = useSharedValue(false);
  const lastFrac = useSharedValue(minutes / maxMinutes);
  const lastMinutes = useSharedValue(minutes);

  useEffect(() => {
    if (!live) return;
    lastMinutes.set(minutes);
    const active = dragging.get() > 0;
    fill.set(withDelay(active ? 0 : 120, withSpring(minutes / maxMinutes, active ? DETENT : springs.soft)));
  }, [live, minutes, maxMinutes, fill, dragging, lastMinutes]);

  const handleTouch = (x: number, y: number, begin: boolean) => {
    'worklet';
    const dx = x - center;
    const dy = y - center;
    if (begin) {
      // Only grab when the touch lands near the ring, not on the number.
      tracking.set(Math.hypot(dx, dy) > r * 0.5);
      lastFrac.set(lastMinutes.get() / maxMinutes);
    }
    if (!tracking.get()) return;

    let angle = Math.atan2(dx, -dy); // 0 at 12 o'clock, clockwise positive
    if (angle < 0) angle += Math.PI * 2;
    let frac = angle / (Math.PI * 2);
    // Don't let the knob jump across 12 o'clock between the two ends.
    const prev = lastFrac.get();
    if (prev > 0.75 && frac < 0.25) frac = 1;
    else if (prev < 0.25 && frac > 0.75) frac = 0;
    lastFrac.set(frac);

    const snapped = Math.min(maxMinutes, Math.max(minMinutes, Math.round((frac * maxMinutes) / step) * step));
    if (snapped !== lastMinutes.get()) {
      lastMinutes.set(snapped);
      fill.set(withSpring(snapped / maxMinutes, DETENT));
      scheduleOnRN(onChange, snapped);
      scheduleOnRN(tick);
    }
  };

  const pan = Gesture.Pan()
    .enabled(live)
    .minDistance(0)
    .onBegin((e) => {
      handleTouch(e.x, e.y, true);
      if (tracking.get()) dragging.set(withSpring(1, springs.pop));
    })
    .onUpdate((e) => handleTouch(e.x, e.y, false))
    .onFinalize(() => {
      tracking.set(false);
      dragging.set(withSpring(0, springs.soft));
    });

  const arcProps = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - fill.value) }));
  const knobStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${fill.value * 360}deg` }] }));
  const knobDotStyle = useAnimatedStyle(() => ({
    shadowRadius: 10 + dragging.value * 10,
    transform: [{ scale: 1 + dragging.value * 0.4 }],
  }));
  const haloStyle = useAnimatedStyle(() => ({ opacity: dragging.value * 0.35, transform: [{ scale: 0.6 + dragging.value * 0.6 }] }));

  const ticks = useMemo(
    () =>
      Array.from({ length: TICKS }).map((_, i) => {
        const angle = (i / TICKS) * Math.PI * 2 - Math.PI / 2;
        const major = i % 15 === 0;
        const outer = size / 2 - 1;
        const inner = outer - (major ? 9 : 5);
        return {
          key: i,
          x1: center + Math.cos(angle) * inner,
          y1: center + Math.sin(angle) * inner,
          x2: center + Math.cos(angle) * outer,
          y2: center + Math.sin(angle) * outer,
          major,
        };
      }),
    [size, center],
  );

  const { t: tr } = useI18n();
  const parts = goalParts(tr, live ? minutes : 0);

  return (
    <GestureDetector gesture={pan}>
      <View
        style={{ width: size, height: size }}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={tr('onb.goal.a11y')}
        accessibilityValue={{ text: `${parts.value} ${parts.unit}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          const delta = e.nativeEvent.actionName === 'increment' ? step : -step;
          onChange(Math.min(maxMinutes, Math.max(minMinutes, minutes + delta)));
        }}
      >
        <Svg width={size} height={size}>
          <Defs>
            <LinearGradient id="goalArc" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={ob.accentBright} />
              <Stop offset="100%" stopColor={Palette.mint} />
            </LinearGradient>
          </Defs>
          {ticks.map((tk) => (
            <Line
              key={tk.key}
              x1={tk.x1}
              y1={tk.y1}
              x2={tk.x2}
              y2={tk.y2}
              stroke={tk.major ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.13)'}
              strokeWidth={tk.major ? 2 : 1}
              strokeLinecap="round"
            />
          ))}
          <Circle cx={center} cy={center} r={r} stroke={ob.track} strokeWidth={stroke} fill="none" />
          <AnimatedCircle
            cx={center}
            cy={center}
            r={r}
            stroke="url(#goalArc)"
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${c} ${c}`}
            animatedProps={arcProps}
            rotation={-90}
            origin={`${center}, ${center}`}
          />
        </Svg>

        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, knobStyle]}>
          <Animated.View style={[styles.knobHalo, { top: center - r - 22, left: center - 22 }, haloStyle]} />
          <Animated.View style={[styles.knob, { top: center - r - 11, left: center - 11 }, knobDotStyle]} />
        </Animated.View>

        <View pointerEvents="none" style={styles.center}>
          <RollingNumber text={parts.value} style={styles.number} />
          <Animated.Text key={parts.unit} entering={FadeIn.duration(260)} exiting={FadeOut.duration(140)} style={styles.unit}>
            {tr('onb.goal.perDay', { unit: parts.unit })}
          </Animated.Text>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  knob: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: Palette.mint,
    shadowColor: Palette.mint,
    shadowOpacity: 0.9,
    shadowOffset: { width: 0, height: 0 },
  },
  knobHalo: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.mint,
  },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {
    fontSize: 64,
    fontWeight: '700',
    letterSpacing: -2,
    color: ob.text,
  },
  unit: {
    marginTop: -2,
    fontSize: 15,
    fontWeight: '500',
    color: ob.textSecondary,
  },
});
