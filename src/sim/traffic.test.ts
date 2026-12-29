import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDamageTick,
  applyVehicleRole,
  computeTrafficSectorTarget,
  computeTrafficSeparation,
  evaluateVehicleDamageStage,
  getBiomeVisualConfig,
  getVehicleRole,
  isAutonomousTrafficEligible,
  isFireRespawnReady,
  pickTrafficTarget,
  shouldTriggerCameraShake,
  shouldTriggerEduTts,
  stepAutonomousTrafficPose,
  VEHICLE_WRECK_RESPAWN_SEC,
} from './traffic.ts';

test('vehicle role assignment switches primary and secondary exclusively', () => {
  const vehicles = [
    { id: 'v1', isMainVehicle: true, isSecondaryVehicle: false },
    { id: 'v2', isMainVehicle: false, isSecondaryVehicle: false },
    { id: 'v3', isMainVehicle: false, isSecondaryVehicle: true },
  ];

  // Set v2 as primary -> clears v1 primary, keeps v3 secondary
  const step1 = applyVehicleRole(vehicles, 'v2', 'primary');
  assert.equal(getVehicleRole(step1[0]), 'none');
  assert.equal(getVehicleRole(step1[1]), 'primary');
  assert.equal(getVehicleRole(step1[2]), 'secondary');

  // Set v2 as secondary -> clears v3 secondary, v2 loses primary
  const step2 = applyVehicleRole(step1, 'v2', 'secondary');
  assert.equal(getVehicleRole(step2[0]), 'none');
  assert.equal(getVehicleRole(step2[1]), 'secondary');
  assert.equal(getVehicleRole(step2[2]), 'none');

  // Set v1 as primary -> v1 primary, v2 remains secondary
  const step3 = applyVehicleRole(step2, 'v1', 'primary');
  assert.equal(getVehicleRole(step3[0]), 'primary');
  assert.equal(getVehicleRole(step3[1]), 'secondary');
});

test('vehicle damage transitions intact -> smoking -> burning -> exploded -> respawn', () => {
  assert.equal(evaluateVehicleDamageStage(0), 'intact');
  assert.equal(evaluateVehicleDamageStage(0.35), 'smoking');
  assert.equal(evaluateVehicleDamageStage(0.65), 'burning');
  assert.equal(evaluateVehicleDamageStage(1.0), 'exploded');

  const hit1 = applyDamageTick(undefined, 0.35, 1.0);
  assert.equal(hit1.next.stage, 'smoking');
  assert.equal(hit1.justCaughtFire, false);
  assert.equal(hit1.justExploded, false);

  const hit2 = applyDamageTick(hit1.next, 0.3, 2.0);
  assert.equal(hit2.next.stage, 'burning');
  assert.equal(hit2.justCaughtFire, true);
  assert.equal(hit2.next.burnStartedAt, 2.0);

  const hit3 = applyDamageTick(hit2.next, 0.5, 4.0);
  assert.equal(hit3.next.stage, 'exploded');
  assert.equal(hit3.justExploded, true);
  assert.equal(hit3.next.damage, 1);
  assert.equal(isFireRespawnReady(hit3.next, 4.0 + VEHICLE_WRECK_RESPAWN_SEC - 0.1), false);
  assert.equal(isFireRespawnReady(hit3.next, 4.0 + VEHICLE_WRECK_RESPAWN_SEC + 0.1), true);
});

test('autonomous traffic spreads targets apart and applies separation steering', () => {
  const start = { x: 0, y: 0, z: 0 };
  const occupied = [
    { id: 'car_b', x: 18, z: -12 },
    { id: 'car_c', x: -16, z: -18 },
    { id: 'car_d', x: 20, z: 22 },
  ];
  const target = pickTrafficTarget('car_a', start, 46, 2, 'secondary', occupied, undefined, 0, 4);
  assert.ok(Number.isFinite(target.targetX) && Number.isFinite(target.targetZ));
  assert.ok(target.cruiseSpeed >= 10);

  // Target should stay reasonably clear of occupied neighbors
  for (const occ of occupied) {
    const dist = Math.hypot(target.targetX - occ.x, target.targetZ - occ.z);
    assert.ok(dist > 14, `expected target far from ${occ.id}, got ${dist.toFixed(1)}`);
  }

  // Distinct sector targets should fan out around the arena
  const s0 = computeTrafficSectorTarget(0, 4, 48);
  const s2 = computeTrafficSectorTarget(2, 4, 48);
  assert.ok(Math.hypot(s0.x - s2.x, s0.z - s2.z) > 40);

  // Separation vector pushes away from close neighbor on +X
  const sep = computeTrafficSeparation('a', { x: 0, y: 0, z: 0 }, [{ id: 'b', x: 4, z: 0 }], 12);
  assert.ok(sep.sx < -0.5);

  const step = stepAutonomousTrafficPose(start, 0, 8, 25, -20, 14, 0.05, 60, 2.1, sep);
  assert.ok(step.speed > 8);
  assert.ok(Math.abs(step.x) <= 60 && Math.abs(step.z) <= 60);
  assert.ok(Math.hypot(step.x - start.x, step.z - start.z) > 0.2);

  assert.equal(isAutonomousTrafficEligible({ interaction: 'vehicle', assetId: 'sport_car', visible: true }), true);
  assert.equal(isAutonomousTrafficEligible({ interaction: 'aircraft', assetId: 'helicopter', visible: true }), true);
  assert.equal(isAutonomousTrafficEligible({ interaction: 'static', assetId: 'house', visible: true }), false);
  assert.equal(isAutonomousTrafficEligible({ interaction: 'vehicle', assetId: 'sport_car', visible: false }), false);
});

test('camera shake triggers only when main vehicle is involved in collision or explosion', () => {
  assert.equal(shouldTriggerCameraShake(['main_v', 'other_v'], 'main_v'), true);
  assert.equal(shouldTriggerCameraShake(['other_v', 'main_v'], 'main_v'), true);
  assert.equal(shouldTriggerCameraShake(['main_v'], 'main_v'), true);
  assert.equal(shouldTriggerCameraShake(['other_v', 'third_v'], 'main_v'), false);
  assert.equal(shouldTriggerCameraShake(['secondary_v'], 'main_v'), false);
  assert.equal(shouldTriggerCameraShake(['main_v'], null), false);
});

test('educational TTS triggers only when main vehicle hits a letter, number, shape, or animal', () => {
  assert.equal(shouldTriggerEduTts('main_v', 'main_v'), true);
  assert.equal(shouldTriggerEduTts('secondary_v', 'main_v'), false);
  assert.equal(shouldTriggerEduTts('other_traffic_v', 'main_v'), false);
  assert.equal(shouldTriggerEduTts(null, 'main_v'), false);
  assert.equal(shouldTriggerEduTts('main_v', null), false);
});

test('biome visual configs provide distinct styles for laut, udara, darat, gunung, and salju', () => {
  assert.equal(getBiomeVisualConfig('laut').hideBorderTrees, true);
  assert.ok(getBiomeVisualConfig('laut').waterWaveAmp > 0.15);
  assert.equal(getBiomeVisualConfig('udara').hasFloatingClouds, true);
  assert.equal(getBiomeVisualConfig('salju').autoSnow, true);
  assert.equal(getBiomeVisualConfig('gunung').hideBorderTrees, false);
  assert.equal(getBiomeVisualConfig('darat').autoSnow, false);
});
