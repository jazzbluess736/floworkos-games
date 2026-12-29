import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MUD_COLOR_HEX,
  RINSE_DURATION_SEC,
  SOAP_DURATION_SEC,
  applyDirtToColorHex,
  createIdleCarWashState,
  stepCarWashCycle,
  stepVehicleDirt,
} from './carwash.ts';

test('driving through muddy road accumulates dirt smoothly and clamps to 1.0', () => {
  assert.equal(stepVehicleDirt(0, false, 10, 0.1), 0);
  assert.equal(stepVehicleDirt(0, true, 0.1, 0.1), 0);
  const d1 = stepVehicleDirt(0, true, 14, 0.1);
  assert.ok(d1 > 0.04 && d1 < 0.1);
  const full = stepVehicleDirt(0.98, true, 20, 0.1);
  assert.equal(full, 1);
});

test('dirt tints clean vehicle paint realistically toward wet mud brown', () => {
  assert.equal(applyDirtToColorHex('#ef4444', 0), '#ef4444');
  const muddy = applyDirtToColorHex('#ef4444', 1);
  assert.notEqual(muddy, '#ef4444');
  assert.notEqual(muddy, MUD_COLOR_HEX);
  assert.ok(muddy.startsWith('#') && muddy.length === 7);
});

test('automatic car wash runs soap -> rinse -> clean and extinguishes smoking/burning cars', () => {
  let state = createIdleCarWashState();
  let dirt = 0.85;
  let damage = 0.72;

  const enter = stepCarWashCycle({
    prev: state,
    insideWash: true,
    washId: 'wash_1',
    currentDirt: dirt,
    currentDamage: damage,
    isBurningOrSmoking: true,
    clockSec: 10,
    dt: 0.05,
  });
  assert.equal(enter.next.phase, 'soap');
  assert.equal(enter.emitFoam, true);
  assert.equal(enter.extinguishFire, true);
  assert.equal(enter.justStartedSoap, true);
  state = enter.next;

  // Step through soap duration to reach rinse
  let reachedRinse = false;
  for (let i = 0; i < Math.ceil(SOAP_DURATION_SEC / 0.1) + 2; i++) {
    const r = stepCarWashCycle({
      prev: state,
      insideWash: true,
      washId: 'wash_1',
      currentDirt: dirt,
      currentDamage: damage,
      isBurningOrSmoking: false,
      clockSec: 10 + i * 0.1,
      dt: 0.1,
    });
    state = r.next;
    dirt = r.nextDirt;
    damage = r.nextDamage;
    if (r.justStartedRinse) {
      reachedRinse = true;
      break;
    }
  }
  assert.equal(reachedRinse, true);
  assert.equal(state.phase, 'rinse');

  // Step through rinse duration until clean & fire extinguished
  let cleaned = false;
  for (let i = 0; i < Math.ceil(RINSE_DURATION_SEC / 0.1) + 4; i++) {
    const r = stepCarWashCycle({
      prev: state,
      insideWash: true,
      washId: 'wash_1',
      currentDirt: dirt,
      currentDamage: damage,
      isBurningOrSmoking: false,
      clockSec: 12 + i * 0.1,
      dt: 0.1,
    });
    state = r.next;
    dirt = r.nextDirt;
    damage = r.nextDamage;
    if (r.justFinishedClean) {
      cleaned = true;
      assert.equal(r.emitWaterSpray, true);
      assert.equal(r.justExtinguished, true);
      break;
    }
  }
  assert.equal(cleaned, true);
  assert.equal(dirt, 0);
  assert.equal(damage, 0);
  assert.equal(state.phase, 'idle');
});
