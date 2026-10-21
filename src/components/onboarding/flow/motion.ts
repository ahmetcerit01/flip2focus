import { createContext, useContext, useEffect } from 'react';
import {
  Easing,
  Extrapolation,
  interpolate,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
  type WithSpringConfig,
} from 'react-native-reanimated';

/**
 * Motion vocabulary for the onboarding flow.
 *
 * Everything is driven by one continuous `progress` value (0 → 6, one unit per
 * step). A scene reads `t = progress - index`: t < 0 while it is upcoming,
 * 0 when on stage, t > 0 once passed. Because transitions are pure functions
 * of t, they run in both directions, can be interrupted mid-flight, and two
 * neighbouring scenes can choreograph against each other (04 → 05, 06 → 07).
 */
export const springs = {
  /** Stage progress: critically damped-ish so scenes land without wobble. */
  stage: { damping: 24, stiffness: 140, mass: 1 } satisfies WithSpringConfig,
  /** Selections, badges — a touch of overshoot. */
  pop: { damping: 13, stiffness: 240, mass: 0.7 } satisfies WithSpringConfig,
  /** Large hero settles. */
  soft: { damping: 18, stiffness: 90, mass: 1 } satisfies WithSpringConfig,
  /** Rolling digits. */
  roll: { damping: 17, stiffness: 150, mass: 0.9 } satisfies WithSpringConfig,
  /** Press feedback. */
  press: { damping: 18, stiffness: 420, mass: 0.6 } satisfies WithSpringConfig,
};

export const easings = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
};

/** Clamped interpolate — the default for every motion mapping here. */
export function band(value: number, input: readonly number[], output: readonly number[]): number {
  'worklet';
  return interpolate(value, input as number[], output as number[], Extrapolation.CLAMP);
}

/**
 * Staggered reveal: element `i` animates over its own slice of a 0 → 1
 * `reveal` timeline. Returns 0 → 1 for that element.
 */
export function stagger(reveal: number, i: number, step = 0.08, span = 0.45): number {
  'worklet';
  const start = i * step;
  return band(reveal, [start, start + span], [0, 1]);
}

interface StageContextValue {
  progress: SharedValue<number>;
  /** Same as progress but always travels continuously (no cut on Skip), so the lighting never pops. */
  backdrop: SharedValue<number>;
  /** 0 → 1 once the user flips the phone in The Magic; tints the backdrop calm. */
  calm: SharedValue<number>;
}

export const StageContext = createContext<StageContextValue | null>(null);

export function useStage(): StageContextValue {
  const ctx = useContext(StageContext);
  if (!ctx) throw new Error('useStage must be used inside the onboarding stage');
  return ctx;
}

/**
 * Plays 0 → 1 over `duration` each time `active` turns true. Scenes use it for
 * entrance choreography (stagger, count-ups) that should start only once the
 * scene owns the stage, not while it is pre-mounted next door.
 */
export function useReveal(active: boolean, duration = 1400, delay = 120): SharedValue<number> {
  const reveal = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!active) return;
    reveal.value = reduced ? 1 : withDelay(delay, withTiming(1, { duration, easing: Easing.linear }));
  }, [active, reduced, duration, delay, reveal]);
  return reveal;
}

/**
 * Endless 0 → 1 → 0 oscillator for floats, glows and shimmer. Holds at 0.5
 * under Reduce Motion so ambient movement simply stops.
 */
export function useLoop(duration: number, { delay = 0, reverse = true }: { delay?: number; reverse?: boolean } = {}) {
  const loop = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      loop.value = 0.5;
      return;
    }
    loop.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration, easing: reverse ? Easing.inOut(Easing.sin) : Easing.linear }), -1, reverse),
    );
  }, [duration, delay, reverse, reduced, loop]);
  return loop;
}
