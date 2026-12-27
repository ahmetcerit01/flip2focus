import { useEffect, useRef } from 'react';

import { INITIAL_FLIP_STATE, stepFlip, type FlipState } from './flipStateMachine';
import { motionEngine } from './motionEngine';

/**
 * Paused-session detector: fires once when the phone has been face down and
 * still for FLIP_REQUIRED_STABLE_MS. Starts "idle" (not "unarmed") because a
 * paused session is waiting for exactly this placement.
 */
export function useFaceDownResume(onResume: () => void, enabled: boolean) {
  const stateRef = useRef<FlipState>({ phase: 'idle', candidateSince: null });
  const onResumeRef = useRef(onResume);
  useEffect(() => {
    onResumeRef.current = onResume;
  });

  useEffect(() => {
    stateRef.current = { ...INITIAL_FLIP_STATE, phase: 'idle' };
    if (!enabled) return;
    const unsubscribe = motionEngine.subscribe((sample) => {
      const { state, fire } = stepFlip(stateRef.current, sample);
      stateRef.current = state;
      if (fire) onResumeRef.current();
    });
    return unsubscribe;
  }, [enabled]);
}
