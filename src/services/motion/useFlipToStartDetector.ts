import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { INITIAL_FLIP_STATE, stepFlip, type FlipState } from './flipStateMachine';
import { motionEngine } from './motionEngine';

/**
 * Flip-to-start detector (foreground only — iOS suspends motion updates for
 * suspended apps, so this can never start a session from the background).
 * See flipStateMachine for the transition rules. Only active while `enabled`
 * is true (Home focused, no active session, app ready) and re-arms whenever
 * the app returns to the foreground.
 */
export function useFlipToStartDetector(onFlip: () => void, enabled: boolean) {
  const stateRef = useRef<FlipState>(INITIAL_FLIP_STATE);
  const onFlipRef = useRef(onFlip);
  useEffect(() => {
    onFlipRef.current = onFlip;
  });

  useEffect(() => {
    stateRef.current = INITIAL_FLIP_STATE;
    if (!enabled) return;

    const unsubscribe = motionEngine.subscribe((sample) => {
      if (AppState.currentState !== 'active') return;
      const { state, fire } = stepFlip(stateRef.current, sample);
      stateRef.current = state;
      if (fire) onFlipRef.current();
    });
    const appStateSub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') stateRef.current = INITIAL_FLIP_STATE;
    });

    return () => {
      unsubscribe();
      appStateSub.remove();
      stateRef.current = INITIAL_FLIP_STATE;
    };
  }, [enabled]);
}
