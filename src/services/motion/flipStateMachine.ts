import type { FaceOrientation } from './motionEngine';

export const FLIP_REQUIRED_STABLE_MS = 1000;

export type FlipPhase = 'unarmed' | 'idle' | 'candidate' | 'fired';

export interface FlipState {
  phase: FlipPhase;
  candidateSince: number | null;
}

export interface FlipInput {
  orientation: FaceOrientation;
  isStable: boolean;
  timestamp: number;
}

export const INITIAL_FLIP_STATE: FlipState = { phase: 'unarmed', candidateSince: null };

/**
 * Pure flip-to-start state machine.
 *   unarmed -> (any non-face-down sample) -> idle
 *   idle -> (face-down & still) -> candidate -> (held 1s) -> fired
 * `unarmed` is the false-positive guard: a phone that is already lying face
 * down when the detector turns on (screen opened, app resumed, session just
 * ended) must be lifted first, so only a real flip can start a session.
 * `fired` is terminal until the detector is disabled/re-armed or the phone
 * leaves face-down, so one flip can never fire twice.
 */
export function stepFlip(state: FlipState, input: FlipInput): { state: FlipState; fire: boolean } {
  const faceDownStill = input.orientation === 'faceDown' && input.isStable;

  switch (state.phase) {
    case 'unarmed':
      return {
        state: input.orientation === 'faceDown' ? state : { phase: 'idle', candidateSince: null },
        fire: false,
      };
    case 'idle':
      return faceDownStill
        ? { state: { phase: 'candidate', candidateSince: input.timestamp }, fire: false }
        : { state, fire: false };
    case 'candidate':
      if (!faceDownStill) return { state: { phase: 'idle', candidateSince: null }, fire: false };
      if (state.candidateSince != null && input.timestamp - state.candidateSince >= FLIP_REQUIRED_STABLE_MS) {
        return { state: { phase: 'fired', candidateSince: null }, fire: true };
      }
      return { state, fire: false };
    case 'fired':
      return input.orientation === 'faceDown'
        ? { state, fire: false }
        : { state: { phase: 'idle', candidateSince: null }, fire: false };
  }
}
