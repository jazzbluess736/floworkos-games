import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WEAPON_HOTKEY,
  VEHICLE_WEAPONS,
  canFireWeapon,
  computeWeaponSpawn,
  findWeaponTargetInCone,
  getAllWeaponChoices,
  getAllWeaponGuideEntries,
  getWeaponById,
  getWeaponCooldownRatio,
  getWeaponForAsset,
  getWeaponForObject,
  stepProjectileMotion,
} from './weapons.ts';

test('every vehicle, tractor, aircraft, ship, roblox avatar, and robot has a distinct unique weapon', () => {
  const entries = getAllWeaponGuideEntries();
  assert.equal(entries.length, 18);
  const ids = new Set(entries.map((e) => e.weaponId));
  const names = new Set(entries.map((e) => e.weaponName));
  assert.equal(ids.size, entries.length, 'Every weaponId must be unique per vehicle');
  assert.equal(names.size, entries.length, 'Every weaponName must be unique per vehicle');
  for (const e of entries) {
    assert.equal(e.hotkey, WEAPON_HOTKEY);
    assert.ok(e.cooldownSec > 0);
  }
  assert.equal(getWeaponForAsset('fire_truck').effectKind, 'water');
  assert.equal(getWeaponForAsset('ambulance').effectKind, 'heal');
  assert.equal(getWeaponForAsset('police_car').effectKind, 'electric');
  assert.equal(getWeaponForAsset('kapal_laut').weaponId, 'naval_cannon');
  assert.equal(getWeaponForAsset('roblox_avatar').weaponId, 'bazoka_blok');
  assert.equal(getWeaponForAsset('monster_titan').weaponId, 'lava_breath');
  assert.equal(getWeaponForAsset('gank_motor').weaponId, 'biker_smg');
  assert.equal(getWeaponForAsset('unknown_custom_car').weaponId, 'energy_bolt');
});

test('cooldown gating and ratio progress accurately', () => {
  const spec = VEHICLE_WEAPONS.sport_car;
  assert.equal(canFireWeapon(-10, 0, spec), true);
  assert.equal(canFireWeapon(1.0, 1.1, spec), false);
  assert.equal(canFireWeapon(1.0, 1.35, spec), true);
  assert.equal(getWeaponCooldownRatio(1.0, 1.0, spec), 0);
  assert.ok(getWeaponCooldownRatio(1.0, 1.16, spec) > 0.45 && getWeaponCooldownRatio(1.0, 1.16, spec) < 0.55);
  assert.equal(getWeaponCooldownRatio(1.0, 5.0, spec), 1);
});

test('weapon spawn follows vehicle forward heading and side offsets', () => {
  const spec = VEHICLE_WEAPONS.sport_car;
  const center = computeWeaponSpawn({ x: 0, y: 0, z: 0 }, 0, 0, spec, 0);
  assert.ok(center.pos.z < -1.5, 'At yaw 0 forward is -Z');
  assert.ok(center.vel.z < -50);

  const left = computeWeaponSpawn({ x: 0, y: 0, z: 0 }, 0, 0, spec, -0.7);
  const right = computeWeaponSpawn({ x: 0, y: 0, z: 0 }, 0, 0, spec, 0.7);
  assert.ok(left.pos.x < 0 && right.pos.x > 0);
});

test('homing missile and cone targeting lock onto the nearest target ahead', () => {
  const target = findWeaponTargetInCone(
    { x: 0, y: 2, z: 0 },
    { x: 0, y: 0, z: -1 },
    [
      { id: 'behind', pos: { x: 0, y: 2, z: 10 } },
      { id: 'far', pos: { x: 1, y: 2, z: -40 } },
      { id: 'near', pos: { x: 2, y: 2, z: -14 } },
    ],
    60,
  );
  assert.ok(target);
  assert.equal(target.id, 'near');

  const steered = stepProjectileMotion(
    { x: 0, y: 2, z: 0 },
    { x: 0, y: 0, z: -40 },
    0,
    0.1,
    { x: 10, y: 2, z: -15 },
    8,
  );
  assert.ok(steered.vel.x > 1, 'Homing missile should curve toward +X target');
});

test('universal weapon override works on any host while preserving host muzzle offsets', () => {
  const choices = getAllWeaponChoices();
  assert.equal(choices.length, 20);
  assert.equal(getWeaponById('default'), null);
  assert.equal(getWeaponById('laser_beam')?.weaponId, 'laser_beam');
  assert.equal(getWeaponById('sniper_rail')?.weaponId, 'sniper_rail');

  const planeWithBazoka = getWeaponForObject({
    assetId: 'prop_plane',
    weaponOverride: 'bazoka_blok',
  });
  assert.equal(planeWithBazoka.weaponId, 'bazoka_blok');
  assert.equal(planeWithBazoka.muzzleOffsetY, VEHICLE_WEAPONS.prop_plane.muzzleOffsetY);
  assert.equal(planeWithBazoka.muzzleOffsetForward, VEHICLE_WEAPONS.prop_plane.muzzleOffsetForward);

  const robloxWithLaser = getWeaponForObject({
    assetId: 'roblox_avatar',
    weaponOverride: 'laser_beam',
  });
  assert.equal(robloxWithLaser.weaponId, 'laser_beam');
  assert.equal(robloxWithLaser.muzzleOffsetY, VEHICLE_WEAPONS.roblox_avatar.muzzleOffsetY);

  const defaultCar = getWeaponForObject({
    assetId: 'sport_car',
    weaponOverride: 'default',
  });
  assert.equal(defaultCar.weaponId, 'twin_plasma');
});
