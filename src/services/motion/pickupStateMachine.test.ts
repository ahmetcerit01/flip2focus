import assert from 'node:assert/strict';
import { test } from 'node:test';

import { INITIAL_PICKUP_STATE, PICKUP_DEBOUNCE_MS, RESUME_STABLE_MS, stepPickup, type PickupEvent, type PickupState } from './pickupStateMachine';
import type { FaceOrientation } from './motionEngine';

function run(samples: [number, FaceOrientation, boolean][]): PickupEvent[] {
  let state: PickupState = INITIAL_PICKUP_STATE;
  const events: PickupEvent[] = [];
  for (const [timestamp, orientation, isStable] of samples) {
    const out = stepPickup(state, { timestamp, orientation, isStable });
    state = out.state;
    if (out.event) events.push(out.event);
  }
  return events;
}

test('a brief wobble shorter than the debounce is not an interruption', () => {
  const ev = run([
    [0, 'faceDown', true],
    [60, 'other', false],
    [60 + PICKUP_DEBOUNCE_MS - 60, 'other', false],
    [400, 'faceDown', true],
  ]);
  assert.deepEqual(ev, []);
});

test('leaving face-down past the debounce fires one pickup, not repeated pickups', () => {
  const ev = run([
    [0, 'faceDown', true],
    [100, 'faceUp', true],
    [100 + PICKUP_DEBOUNCE_MS, 'faceUp', true],
    [1000, 'faceUp', true],
    [2000, 'other', false],
  ]);
  assert.deepEqual(ev, ['pickup']);
});

test('putting the phone back needs a stable face-down hold (hysteresis) before resume', () => {
  const ev = run([
    [0, 'faceDown', true],
    [100, 'faceUp', true],
    [500, 'faceUp', true], // pickup
    [600, 'faceDown', false], // still moving: no resume
    [700, 'faceDown', true],
    [700 + RESUME_STABLE_MS - 50, 'faceDown', true],
    [700 + RESUME_STABLE_MS, 'faceDown', true], // resume
    [2000, 'faceDown', true],
  ]);
  assert.deepEqual(ev, ['pickup', 'resume']);
});

test('a second interruption after resume fires again', () => {
  const ev = run([
    [0, 'faceDown', true],
    [100, 'faceUp', true],
    [500, 'faceUp', true],
    [600, 'faceDown', true],
    [1100, 'faceDown', true],
    [1200, 'faceUp', true],
    [1600, 'faceUp', true],
  ]);
  assert.deepEqual(ev, ['pickup', 'resume', 'pickup']);
});
