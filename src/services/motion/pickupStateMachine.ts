import type { FaceOrientation } from './motionEngine';

/** The phone must stay off its face for this long before a pickup is reported (debounce). */
export const PICKUP_DEBOUNCE_MS = 300;
/** …and settle face down this long before a lifted phone counts as put back (hysteresis). */
export const RESUME_STABLE_MS = 400;

export interface PickupState {
  notFaceDownSince: number | null;
  faceDownSince: number | null;
  pickupFired: boolean;
  /** True once the phone is (still) considered put back. Starts true: nothing to resume. */
  resumeFired: boolean;
}

export interface PickupInput {
  orientation: FaceOrientation;
  isStable: boolean;
  timestamp: number;
}

export const INITIAL_PICKUP_STATE: PickupState = {
  notFaceDownSince: null,
  faceDownSince: null,
  pickupFired: false,
  resumeFired: true,
};

export type PickupEvent = 'pickup' | 'resume' | null;

/**
 * Pure pickup/put-back detector for a running session.
 * – "pickup" only after the phone has been off face-down for PICKUP_DEBOUNCE_MS
 *   (desk bumps and vibrations shorter than that are ignored).
 * – "resume" only after it has been face-down AND still for RESUME_STABLE_MS
 *   following a pickup (wobbling back into place does not count).
 * Each event fires once per transition.
 */
export function stepPickup(state: PickupState, input: PickupInput): { state: PickupState; event: PickupEvent } {
  if (input.orientation === 'faceDown' && input.isStable) {
    const faceDownSince = state.faceDownSince ?? input.timestamp;
    const next: PickupState = { ...state, notFaceDownSince: null, pickupFired: false, faceDownSince };
    if (!state.resumeFired && input.timestamp - faceDownSince >= RESUME_STABLE_MS) {
      return { state: { ...next, resumeFired: true }, event: 'resume' };
    }
    return { state: next, event: null };
  }

  const base: PickupState = { ...state, faceDownSince: null, resumeFired: false };
  if (state.notFaceDownSince == null) {
    return { state: { ...base, notFaceDownSince: input.timestamp }, event: null };
  }
  if (!state.pickupFired && input.timestamp - state.notFaceDownSince >= PICKUP_DEBOUNCE_MS) {
    return { state: { ...base, pickupFired: true }, event: 'pickup' };
  }
  return { state: base, event: null };
}
