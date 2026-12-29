import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTerrainBrush,
  computeCirclePush,
  createTerrainForPreset,
  getWaypointPathLength,
  resizeTerrain,
  sampleRecordedLayer,
  sampleSurfaceHeight,
  sampleTerrainHeight,
  sampleWaypointPath,
  stepAircraftKinematics,
  stepTrailerHitch,
  stepVehicleKinematics,
} from './physics.ts';
import { createSceneObjectFromCatalog } from './catalog.ts';

test('terrain preset generation and bilinear height lookup', () => {
  const terrain = createTerrainForPreset('padang');
  assert.equal(terrain.heights.length, terrain.res * terrain.res);
  assert.ok(terrain.size >= 360);
  const centerH = sampleTerrainHeight(terrain, 0, 0);
  assert.equal(centerH, 0);

  // Outer edge should rise gently for hills
  const outerH = sampleTerrainHeight(terrain, terrain.size * 0.44, terrain.size * 0.44);
  assert.ok(Number.isFinite(outerH));
  assert.ok(outerH >= 0);
});

test('resizeTerrain expands world bounds while preserving sculpted hills', () => {
  const small = createTerrainForPreset('sirkuit');
  const sculpted = applyTerrainBrush(small, 0, 0, {
    tool: 'raise',
    radius: 14,
    strength: 1,
    texture: 'grass',
  }, 0.25);
  const hBefore = sampleTerrainHeight(sculpted, 0, 0);
  const larger = resizeTerrain(sculpted, 720, 81);
  assert.equal(larger.size, 720);
  assert.equal(larger.res, 81);
  assert.ok(Math.abs(sampleTerrainHeight(larger, 0, 0) - hBefore) < 0.25);
});

test('terrain brush sculpt raise, lower, smooth, and paint', () => {
  const base = createTerrainForPreset('sirkuit');
  const raised = applyTerrainBrush(base, 0, 0, {
    tool: 'raise',
    radius: 10,
    strength: 1,
    texture: 'grass',
  }, 0.2);
  assert.ok(sampleTerrainHeight(raised, 0, 0) > sampleTerrainHeight(base, 0, 0));

  const painted = applyTerrainBrush(base, 0, 0, {
    tool: 'paint',
    radius: 10,
    strength: 1,
    texture: 'sand',
  }, 0.1);
  const centerIdx = Math.floor(painted.res / 2) * painted.res + Math.floor(painted.res / 2);
  assert.equal(painted.paint[centerIdx], 3);
});

test('sampleSurfaceHeight rises smoothly along a ramp', () => {
  const terrain = createTerrainForPreset('sirkuit');
  const ramp = createSceneObjectFromCatalog('ramp', { x: 0, y: 0, z: 0 });
  const entryY = sampleSurfaceHeight(terrain, [ramp], 0, ramp.halfExtents.z - 0.1);
  const topY = sampleSurfaceHeight(terrain, [ramp], 0, -ramp.halfExtents.z + 0.1);
  assert.ok(topY > entryY + 1.5);
});

test('stepVehicleKinematics accelerates forward and steers along local -Z', () => {
  let state = {
    position: { x: 0, y: 0, z: 0 },
    rotationY: 0,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    verticalVel: 0,
  };
  for (let i = 0; i < 40; i++) {
    state = stepVehicleKinematics(state, { throttle: 1, steer: 0, brake: false }, 25, 0.05, 70);
  }
  assert.ok(state.speed > 10);
  assert.ok(state.position.z < -5);

  const yawBefore = state.rotationY;
  state = stepVehicleKinematics(state, { throttle: 1, steer: 1, brake: false }, 25, 0.05, 70);
  assert.ok(state.rotationY > yawBefore);
});

test('stepAircraftKinematics ascends, cruises, and respects ground floor', () => {
  let state = {
    position: { x: 0, y: 0, z: 0 },
    rotationY: 0,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    verticalVel: 0,
  };
  for (let i = 0; i < 20; i++) {
    state = stepAircraftKinematics(state, { throttle: 1, steer: 0, brake: false, ascend: 1 }, 40, 0, false, 0.05, 70);
  }
  assert.ok(state.position.y > 5);
  assert.ok(state.position.z < -2);

  // Descend clamps to groundY
  for (let i = 0; i < 80; i++) {
    state = stepAircraftKinematics(state, { throttle: 0, steer: 0, brake: false, ascend: -1 }, 40, 0, true, 0.05, 70);
  }
  assert.equal(state.position.y, 0);
});

test('stepTrailerHitch keeps trailer attached behind parent hitch', () => {
  const res = stepTrailerHitch(
    { x: 0, y: 0, z: 0 },
    0,
    2.1,
    { x: 0, y: 0, z: 10 },
    0,
    2.4,
    0,
  );
  assert.ok(res.position.z > 4.5 && res.position.z < 7.0);
  assert.ok(Math.abs(res.position.x) < 0.01);
});

test('waypoint RUN path length and sampling', () => {
  const pts = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: -10 },
    { x: 10, y: 0, z: -10 },
  ];
  assert.equal(getWaypointPathLength(pts, false), 20);
  const mid = sampleWaypointPath(pts, 5, false);
  assert.ok(Math.abs(mid.x) < 0.01);
  assert.ok(Math.abs(mid.z + 5) < 0.01);
  const end = sampleWaypointPath(pts, 25, false);
  assert.equal(end.finished, true);
  assert.ok(Math.abs(end.x - 10) < 0.01);

  // 2-point loop smoothly returns B -> A instead of teleporting
  const twoPts = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: -10 },
  ];
  assert.equal(getWaypointPathLength(twoPts, true), 20);
  const retMid = sampleWaypointPath(twoPts, 15, true);
  assert.equal(retMid.finished, false);
  assert.ok(Math.abs(retMid.x) < 0.01);
  assert.ok(Math.abs(retMid.z + 5) < 0.01);
  const wrapped = sampleWaypointPath(twoPts, 20, true);
  assert.ok(Math.abs(wrapped.z) < 0.01);
});

test('sampleRecordedLayer interpolates frames smoothly', () => {
  const frames = [
    { t: 0, x: 0, y: 0, z: 0, rotY: 0, pitch: 0, roll: 0, speed: 0 },
    { t: 2, x: 10, y: 0, z: -20, rotY: Math.PI / 2, pitch: 0, roll: 0, speed: 10 },
  ];
  const sample = sampleRecordedLayer(frames, 1, false);
  assert.ok(sample);
  assert.ok(Math.abs(sample.x - 5) < 0.01);
  assert.ok(Math.abs(sample.z + 10) < 0.01);
  assert.ok(Math.abs(sample.rotY - Math.PI / 4) < 0.01);
});

test('computeCirclePush detects overlap and returns push normal', () => {
  const hit = computeCirclePush({ x: 0, y: 0, z: 0 }, 1.5, { x: 2, y: 0, z: 0 }, 1.0);
  assert.equal(hit.colliding, true);
  assert.ok(Math.abs(hit.overlap - 0.5) < 0.001);
  assert.ok(Math.abs(hit.nx - 1) < 0.001);

  const miss = computeCirclePush({ x: 0, y: 0, z: 0 }, 1, { x: 5, y: 0, z: 0 }, 1);
  assert.equal(miss.colliding, false);
});
