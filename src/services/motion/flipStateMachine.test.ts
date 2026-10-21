import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FLIP_REQUIRED_STABLE_MS, INITIAL_FLIP_STATE, stepFlip, type FlipInput, type FlipState } from './flipStateMachine';

function run(samples: FlipInput[]) {
  let state: FlipState = INITIAL_FLIP_STATE;
  let fires = 0;
  for (const s of samples) {
    const r = stepFlip(state, s);
    state = r.state;
    if (r.fire) fires += 1;
  }
  return { state, fires };
}

const sample = (orientation: FlipInput['orientation'], t: number, isStable = true): FlipInput => ({
  orientation,
  isStable,
  timestamp: t,
});

test('fires once after face-up -> face-down held for the required time', () => {
  const { fires } = run([
    sample('faceUp', 0),
    sample('faceDown', 100),
    sample('faceDown', 100 + FLIP_REQUIRED_STABLE_MS / 2),
    sample('faceDown', 100 + FLIP_REQUIRED_STABLE_MS),
    sample('faceDown', 100 + FLIP_REQUIRED_STABLE_MS + 500),
  ]);
  assert.equal(fires, 1);
});

test('does not fire if the phone was already face down when armed', () => {
  const { fires } = run([sample('faceDown', 0), sample('faceDown', 600), sample('faceDown', 2000), sample('faceDown', 5000)]);
  assert.equal(fires, 0);
});

test('a bump (unstable) or early lift resets the candidate', () => {
  const { fires } = run([
    sample('other', 0),
    sample('faceDown', 100),
    sample('faceDown', 600, false),
    sample('faceDown', 900),
    sample('faceDown', 1500),
  ]);
  assert.equal(fires, 0);
});

test('can fire again only after the phone leaves face-down', () => {
  const { fires } = run([
    sample('faceUp', 0),
    sample('faceDown', 100),
    sample('faceDown', 1200),
    sample('faceDown', 3000),
    sample('faceUp', 3100),
    sample('faceDown', 3200),
    sample('faceDown', 4300),
  ]);
  assert.equal(fires, 2);
});
