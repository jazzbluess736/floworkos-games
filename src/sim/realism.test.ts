import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAutoVehicleLights,
  computeSirenState,
  computeTireSurfaceEffect,
  findNearestBurningTarget,
  findNearestDamagedTarget,
  getEmergencyRole,
  stepFireExtinguish,
  stepLightningState,
  stepSlowMoState,
  triggerSlowMo,
} from './realism.ts';

test('emergency vehicle roles and alternating red/blue siren pattern', () => {
  assert.equal(getEmergencyRole('fire_truck'), 'fire_truck');
  assert.equal(getEmergencyRole('police_car'), 'police_car');
  assert.equal(getEmergencyRole('ambulance'), 'ambulance');
  assert.equal(getEmergencyRole('sport_car'), null);

  const idle = computeSirenState(0.5, false);
  assert.equal(idle.redIntensity, idle.blueIntensity);

  const sRed = computeSirenState(0.05, true);
  const sBlue = computeSirenState(0.25, true);
  assert.ok(sRed.redIntensity > sRed.blueIntensity || sBlue.blueIntensity > sBlue.redIntensity);
});

test('auto brake lights, reverse lamps, and crash hazard blinkers behave accurately', () => {
  const braking = computeAutoVehicleLights({ speed: 12, throttle: 0, brake: true, damage: 0, clockSec: 0 });
  assert.ok(braking.brakeIntensity > 2.0);
  assert.equal(braking.reverseIntensity, 0);
  assert.equal(braking.hazardLeftOn, false);

  const reversing = computeAutoVehicleLights({ speed: -3, throttle: -1, brake: false, damage: 0, clockSec: 0 });
  assert.ok(reversing.reverseIntensity > 1.5);

  const damaged = computeAutoVehicleLights({ speed: 0, throttle: 0, brake: false, damage: 0.6, clockSec: 0 });
  assert.equal(damaged.hazardLeftOn, true);
  assert.equal(damaged.hazardRightOn, true);
});

test('tire spray & skidmark effects adapt cleanly per biome', () => {
  assert.equal(computeTireSurfaceEffect('darat', 1, false).kind, 'none');
  assert.equal(computeTireSurfaceEffect('salju', 12, false).kind, 'snow');
  assert.equal(computeTireSurfaceEffect('laut', 12, false).kind, 'splash');
  assert.equal(computeTireSurfaceEffect('darat', 14, true).leaveSkid, true);
  assert.equal(computeTireSurfaceEffect('darat', 14, true).kind, 'skid');
  assert.equal(computeTireSurfaceEffect('gunung', 10, false).kind, 'dust');
});

test('crash slow-motion eases cleanly from 0.34x back to 1.0x', () => {
  let state = triggerSlowMo({ x: 10, y: 0, z: -5 }, 1.2);
  assert.ok(state.timeScale < 0.4);
  for (let i = 0; i < 30; i++) {
    state = stepSlowMoState(state, 0.05);
  }
  assert.equal(state.remainingSec, 0);
  assert.equal(state.timeScale, 1);
  assert.equal(state.targetPos, null);
});

test('fire truck and ambulance target nearest burning/damaged vehicles and extinguish smoothly', () => {
  const candidates = [
    { id: 'v1', position: { x: 25, y: 0, z: 0 }, damage: 0.7, stage: 'burning' as const },
    { id: 'v2', position: { x: 8, y: 0, z: 0 }, damage: 0.85, stage: 'burning' as const },
    { id: 'v3', position: { x: 3, y: 0, z: 0 }, damage: 0.4, stage: 'smoking' as const },
  ];
  assert.equal(findNearestBurningTarget({ x: 0, y: 0, z: 0 }, candidates)?.id, 'v2');
  assert.equal(findNearestDamagedTarget({ x: 0, y: 0, z: 0 }, candidates)?.id, 'v3');

  const cooled = stepFireExtinguish(0.03, 0.1, 0.5);
  assert.equal(cooled.nextDamage, 0);
  assert.equal(cooled.extinguished, true);
});

test('storm lightning strikes on schedule and decays smoothly', () => {
  const quiet = stepLightningState({ flashIntensity: 0.8, nextBoltAt: 1, justStruck: false }, 2, 0.05, false);
  assert.equal(quiet.flashIntensity, 0);

  const strike = stepLightningState({ flashIntensity: 0, nextBoltAt: 4, justStruck: false }, 4.1, 0.05, true);
  assert.equal(strike.justStruck, true);
  assert.equal(strike.flashIntensity, 1);

  const decayed = stepLightningState(strike, 4.2, 0.1, true);
  assert.equal(decayed.justStruck, false);
  assert.ok(decayed.flashIntensity < 1);
});
