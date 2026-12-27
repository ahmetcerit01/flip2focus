import { useEffect, useRef } from 'react';

import { motionEngine } from './motionEngine';
import { INITIAL_PICKUP_STATE, stepPickup, type PickupState } from './pickupStateMachine';

/**
 * Foreground-only pickup detection for the Active Focus screen (iOS suspends
 * motion updates when the app is suspended or the screen is locked; the
 * session keeps its keep-awake flag so the screen stays on while it runs).
 * See pickupStateMachine for the debounce/hysteresis rules.
 */
export function usePickupDetector(onPickup: () => void, onResume: () => void, enabled: boolean) {
  const stateRef = useRef<PickupState>(INITIAL_PICKUP_STATE);
  const onPickupRef = useRef(onPickup);
  const onResumeRef = useRef(onResume);
  useEffect(() => {
    onPickupRef.current = onPickup;
    onResumeRef.current = onResume;
  });

  useEffect(() => {
    stateRef.current = INITIAL_PICKUP_STATE;
    if (!enabled) return;
    const unsubscribe = motionEngine.subscribe((sample) => {
      const { state, event } = stepPickup(stateRef.current, sample);
      stateRef.current = state;
      if (event === 'pickup') onPickupRef.current();
      else if (event === 'resume') onResumeRef.current();
    });
    return unsubscribe;
  }, [enabled]);
}
