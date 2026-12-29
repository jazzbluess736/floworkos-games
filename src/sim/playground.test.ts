import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DOMINO_CHAIN_TRIGGER_SEC,
  DOMINO_FALL_DURATION_SEC,
  PLAYGROUND_ASSET_IDS,
  computeDominoFallAngle,
  computeTrampolineBounce,
  computeWobbleBridgeState,
  findNextChainDomino,
  isPlaygroundAsset,
  stepSwingGateSpring,
} from './playground.ts';

test('isPlaygroundAsset recognizes all 5 playground objects and rejects others', () => {
  for (const id of PLAYGROUND_ASSET_IDS) {
    assert.equal(isPlaygroundAsset(id), true);
  }
  assert.equal(isPlaygroundAsset('dump_truck'), false);
  assert.equal(isPlaygroundAsset('ramp'), false);
});

test('wobble bridge oscillates and damps smoothly back to flat', () => {
  const start = computeWobbleBridgeState(0.15, 1);
  assert.equal(start.active, true);
  assert.ok(Math.abs(start.rollRad) > 0.01);
  assert.ok(start.dipY <= 0);

  const later = computeWobbleBridgeState(1.2, 1);
  assert.ok(Math.abs(later.rollRad) < Math.abs(start.rollRad) + 0.05);

  const done = computeWobbleBridgeState(3.5, 1);
  assert.equal(done.active, false);
  assert.equal(done.rollRad, 0);
  assert.equal(done.dipY, 0);
});

test('swing gate spring settles smoothly from pushed angle back to closed', () => {
  let angle = 0;
  let vel = 8.5;
  let maxSeen = 0;
  for (let i = 0; i < 200; i++) {
    const next = stepSwingGateSpring(angle, vel, 0.02);
    angle = next.angle;
    vel = next.angularVel;
    if (angle > maxSeen) maxSeen = angle;
  }
  assert.ok(maxSeen > 0.4, 'gate should swing open visibly');
  assert.ok(Math.abs(angle) < 0.05, 'gate should settle back near closed');
});

test('trampoline bounce squashes on impact and returns to scale 1', () => {
  const impact = computeTrampolineBounce(0.06);
  assert.equal(impact.active, true);
  assert.notEqual(impact.scaleY, 1);

  const rest = computeTrampolineBounce(1.5);
  assert.equal(rest.active, false);
  assert.equal(rest.scaleX, 1);
  assert.equal(rest.scaleY, 1);
  assert.equal(rest.scaleZ, 1);
});

test('domino fall angle accelerates smoothly and triggers next domino in chain', () => {
  const early = computeDominoFallAngle(0.08, 1);
  assert.equal(early.fallen, false);
  assert.equal(early.shouldTriggerNext, false);
  assert.ok(early.tiltRad > 0);

  const trigger = computeDominoFallAngle(DOMINO_CHAIN_TRIGGER_SEC + 0.02, 1);
  assert.equal(trigger.shouldTriggerNext, true);
  assert.equal(trigger.fallen, false);

  const done = computeDominoFallAngle(DOMINO_FALL_DURATION_SEC + 0.5, -1);
  assert.equal(done.fallen, true);
  assert.ok(done.tiltRad < -1.3);
});

test('findNextChainDomino picks the closest standing domino ahead in fall direction', () => {
  const nextId = findNextChainDomino(
    { id: 'd1', x: 0, z: 0, rotY: 0 },
    [
      { id: 'd1', x: 0, z: 0, fallen: true },
      { id: 'd_behind', x: 0, z: 2.5, fallen: false },
      { id: 'd_far', x: 0, z: -5.5, fallen: false },
      { id: 'd2', x: 0, z: -2.6, fallen: false },
    ],
    1,
  );
  assert.equal(nextId, 'd2');
});
