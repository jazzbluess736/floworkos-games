import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALPHABET_LETTERS,
  classifySocketName,
  computeBounceSpeed,
  computeCoverCrop,
  computeDayNightPhase,
  computeHotSwapPatch,
  computeTreeToppleState,
  computeVehicleDent,
  detectColorNames,
  formatEduCardLabel,
  generateMapWideScatterPoints,
  getLetterNoteFreq,
  getRecordDimensions,
  getShapeLabel,
  getShapeNoteFreq,
  isObjectStuckOrOutOfBounds,
  isSolidObstacle,
  isTreeAsset,
  normalizeAlphabetLetter,
  normalizeShapeKind,
  pickAutoCameraShot,
  SHAPE_DEFS,
  summarizeSockets,
  validateManifest,
} from './pluggable.ts';
import { buildPresetObjects, MAP_PRESETS } from './catalog.ts';
import { buildKidsLivePreset, KIDS_LIVE_PRESETS } from './kidsPresets.ts';
import type { SceneObject } from './types.ts';

test('socket classifier detects standard vehicle, aircraft, and lamp names', () => {
  assert.equal(classifySocketName('wheel_fl'), 'wheelNames');
  assert.equal(classifySocketName('front_tire'), 'wheelNames');
  assert.equal(classifySocketName('roda_1'), 'wheelNames');
  assert.equal(classifySocketName('propeller_main'), 'propellerNames');
  assert.equal(classifySocketName('headlight_L'), 'headlightNames');
  assert.equal(classifySocketName('taillight_R'), 'taillightNames');
  assert.equal(classifySocketName('lamp_top'), 'lampNames');
  assert.equal(classifySocketName('chassis_body'), null);

  const summary = summarizeSockets({
    wheelNames: ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'],
    propellerNames: [],
    headlightNames: ['headlight_l'],
    taillightNames: [],
    lampNames: [],
  });
  assert.deepEqual(summary, ['4 roda', '1 lampu']);
});

test('validateManifest accepts valid object & map manifests and rejects junk', () => {
  assert.equal(validateManifest(null), null);
  assert.equal(validateManifest({ manifestType: 'object', name: '' }), null);

  const obj = validateManifest({
    manifestType: 'object',
    version: 1,
    name: 'Stickman Biru',
    category: 'karakter',
    interaction: 'character',
    forwardYawDeg: 182,
    targetSize: 2.2,
    eduColorName: 'Biru',
    eduLabelEn: 'Blue Stickman',
  });
  assert.ok(obj);
  assert.equal(obj.forwardYawDeg, 180);
  assert.equal(obj.interaction, 'character');

  const map = validateManifest({
    manifestType: 'map',
    name: 'Desa Mini',
    waterLevel: -0.5,
    skyHorizon: '#99ccff',
    spawn: { x: 2, y: 1, z: -4 },
  });
  assert.ok(map);
  assert.equal(map.manifestType, 'map');
  assert.equal(map.waterLevel, -0.5);
  assert.deepEqual(map.spawn, { x: 2, y: 1, z: -4 });
});

test('edu color detection and bilingual label formatting work cleanly', () => {
  assert.equal(detectColorNames('#ef4444').id, 'MERAH');
  assert.equal(detectColorNames('#ef4444').en, 'RED');
  assert.equal(detectColorNames('#facc15').id, 'KUNING');
  assert.equal(detectColorNames('#22c55e').en, 'GREEN');

  const sample = { name: 'Truk Kuning', assetId: 'dump_truck', color: '#facc15', eduColorName: 'KUNING', eduLabelEn: 'Yellow Truck' };
  assert.equal(formatEduCardLabel(sample, 'off'), null);
  assert.equal(formatEduCardLabel(sample, 'id')?.subtitle, 'KUNING');
  assert.equal(formatEduCardLabel(sample, 'en')?.title, 'YELLOW TRUCK');
  assert.equal(formatEduCardLabel(sample, 'bilingual')?.subtitle, 'KUNING · YELLOW');
});

test('auto camera director cycles through distinct shots', () => {
  assert.equal(pickAutoCameraShot(0, 10), 'side');
  assert.equal(pickAutoCameraShot(10, 10), 'chase_low');
  assert.equal(pickAutoCameraShot(20, 10), 'drone_orbit');
  assert.equal(pickAutoCameraShot(30, 10), 'wide_scenic');
  assert.equal(pickAutoCameraShot(40, 10), 'road_pov');
  assert.equal(pickAutoCameraShot(50, 10), 'side');
});

test('day-night cycle transitions smoothly through siang -> sore -> senja -> malam', () => {
  const day = computeDayNightPhase(0, 10);
  const eve = computeDayNightPhase(300, 10);
  const dusk = computeDayNightPhase(420, 10);
  const night = computeDayNightPhase(540, 10);
  assert.equal(day.timeOfDay, 'siang');
  assert.equal(eve.timeOfDay, 'sore');
  assert.equal(dusk.timeOfDay, 'senja');
  assert.equal(night.timeOfDay, 'malam');
  assert.ok(night.nightFactor > day.nightFactor);
});

test('anti-stuck detects out-of-bounds, NaN, and prolonged stall', () => {
  assert.equal(isObjectStuckOrOutOfBounds({ x: 0, y: 0, z: 0 }, 5, 0, 180), false);
  assert.equal(isObjectStuckOrOutOfBounds({ x: 220, y: 0, z: 0 }, 5, 0, 180), true);
  assert.equal(isObjectStuckOrOutOfBounds({ x: 0, y: -30, z: 0 }, 0, 0, 180), true);
  assert.equal(isObjectStuckOrOutOfBounds({ x: Number.NaN, y: 0, z: 0 }, 0, 0, 180), true);
  assert.equal(isObjectStuckOrOutOfBounds({ x: 0, y: 0, z: 0 }, 0.05, 6.2, 180), true);
});

test('hot-swap preserves position, waypoints, scale, and main vehicle flag', () => {
  const orig: SceneObject = {
    id: 'v1',
    name: 'Truk Lama',
    assetId: 'dump_truck',
    category: 'kendaraan',
    interaction: 'vehicle',
    position: { x: 10, y: 1, z: -5 },
    rotationY: 1.2,
    scale: 1.4,
    color: '#f59e0b',
    visible: true,
    isMainVehicle: true,
    waypoints: [{ x: 0, y: 0, z: 0 }, { x: 12, y: 0, z: 8 }],
    halfExtents: { x: 1.2, y: 1.4, z: 3.1 },
    mass: 3000,
    maxSpeed: 18,
  };
  const patch = computeHotSwapPatch(orig, {
    name: 'Stickman Baru',
    customModelKey: 'lib_stickman',
    halfExtents: { x: 0.6, y: 1.1, z: 0.4 },
    forwardYawDeg: 90,
  });
  const merged = { ...orig, ...patch };
  assert.equal(merged.name, 'Stickman Baru');
  assert.equal(merged.customModelKey, 'lib_stickman');
  assert.deepEqual(merged.waypoints, orig.waypoints);
  assert.deepEqual(merged.position, orig.position);
  assert.equal(merged.scale, 1.4);
  assert.equal(merged.isMainVehicle, true);
});

test('all 4 kids live presets scatter lots of balls, boxes, trees, animals, and people across all 4 quadrants', () => {
  assert.equal(KIDS_LIVE_PRESETS.length, 4);
  for (const meta of KIDS_LIVE_PRESETS) {
    const built = buildKidsLivePreset(meta.id);
    assert.ok(built.objects.length >= 120, `preset ${meta.id} objects=${built.objects.length}`);
    assert.ok(built.terrain.size >= 360);
    const movers = built.objects.filter((o) => o.waypoints.length >= 4);
    assert.ok(movers.length >= 2, `preset ${meta.id} should have autonomous moving objects`);
    const gates = built.objects.filter((o) => o.assetId === 'ring_gate');
    assert.ok(gates.length >= 1, `preset ${meta.id} should have at least 1 counting gate`);
    const balls = built.objects.filter((o) => o.assetId === 'physics_ball');
    const crates = built.objects.filter((o) => o.assetId === 'crate');
    const trees = built.objects.filter((o) => isTreeAsset(o.assetId));
    const animals = built.objects.filter((o) => o.interaction === 'animal');
    const people = built.objects.filter((o) => o.interaction === 'character');
    assert.ok(balls.length >= 40, `preset ${meta.id} balls=${balls.length}`);
    assert.ok(crates.length >= 56, `preset ${meta.id} crates=${crates.length}`);
    assert.ok(trees.length >= 18, `preset ${meta.id} trees=${trees.length}`);
    assert.ok(animals.length >= 12, `preset ${meta.id} animals=${animals.length}`);
    assert.ok(people.length >= 10, `preset ${meta.id} people=${people.length}`);
    // Verify balls span ALL 4 quadrants & wide distances (not clumped)
    const quadrants = new Set(balls.map((b) => `${b.position.x >= 0 ? '+' : '-'}${b.position.z >= 0 ? '+' : '-'}`));
    assert.equal(quadrants.size, 4, `preset ${meta.id} balls should cover all 4 quadrants`);
    assert.ok(balls.some((b) => Math.hypot(b.position.x, b.position.z) > 95), `preset ${meta.id} balls should reach far edges`);
  }
});

test('all 9 standard map presets scatter lots of colorful balls, boxes, trees, animals, and people everywhere', () => {
  assert.equal(MAP_PRESETS.length, 9);
  for (const preset of MAP_PRESETS) {
    const objs = buildPresetObjects(preset.id);
    const balls = objs.filter((o) => o.assetId === 'physics_ball');
    const crates = objs.filter((o) => o.assetId === 'crate');
    const trees = objs.filter((o) => isTreeAsset(o.assetId));
    const animals = objs.filter((o) => o.interaction === 'animal');
    const people = objs.filter((o) => o.interaction === 'character');
    assert.ok(balls.length >= 44, `map ${preset.id} balls=${balls.length}`);
    assert.ok(crates.length >= 60, `map ${preset.id} crates=${crates.length}`);
    assert.ok(trees.length >= 20, `map ${preset.id} trees=${trees.length}`);
    assert.ok(animals.length >= 14, `map ${preset.id} animals=${animals.length}`);
    assert.ok(people.length >= 12, `map ${preset.id} people=${people.length}`);
    const qBalls = new Set(balls.map((b) => `${b.position.x >= 0 ? '+' : '-'}${b.position.z >= 0 ? '+' : '-'}`));
    const qCrates = new Set(crates.map((c) => `${c.position.x >= 0 ? '+' : '-'}${c.position.z >= 0 ? '+' : '-'}`));
    assert.equal(qBalls.size, 4, `map ${preset.id} balls should span all 4 quadrants`);
    assert.equal(qCrates.size, 4, `map ${preset.id} crates should span all 4 quadrants`);
    assert.ok(crates.some((c) => Math.hypot(c.position.x, c.position.z) > 95), `map ${preset.id} crates should reach far edges`);
  }
});

test('wide-map scatter spreads points uniformly across all 4 quadrants without clumping', () => {
  const pts = generateMapWideScatterPoints(48, 360, 42, 0);
  assert.equal(pts.length, 48);
  const quads = new Set(pts.map((p) => `${p.x >= 0 ? '+' : '-'}${p.z >= 0 ? '+' : '-'}`));
  assert.equal(quads.size, 4);
  const maxDist = Math.max(...pts.map((p) => Math.hypot(p.x, p.z)));
  assert.ok(maxDist > 120, `expected wide spread maxDist=${maxDist}`);
  assert.ok(pts.filter((p) => p.x < -40).length >= 8);
  assert.ok(pts.filter((p) => p.x > 40).length >= 8);
  assert.ok(pts.filter((p) => p.z < -40).length >= 8);
  assert.ok(pts.filter((p) => p.z > 40).length >= 8);
});

test('tree topple and regrow state machine smoothly falls, rests, regrows, and stands back up', () => {
  assert.equal(isTreeAsset('oak_tree'), true);
  assert.equal(isTreeAsset('pine_tree'), true);
  assert.equal(isTreeAsset('house'), false);

  const falling = computeTreeToppleState(0.4, 0.75, 7.0, 1.4);
  assert.equal(falling.phase, 'falling');
  assert.ok(falling.tiltRad > 0.2 && falling.tiltRad < Math.PI * 0.47);

  const fallen = computeTreeToppleState(2.0, 0.75, 7.0, 1.4);
  assert.equal(fallen.phase, 'fallen');
  assert.ok(fallen.tiltRad > 1.3);

  const regrowing = computeTreeToppleState(8.2, 0.75, 7.0, 1.4);
  assert.equal(regrowing.phase, 'regrowing');
  assert.equal(regrowing.tiltRad, 0);
  assert.ok(regrowing.scale > 0.1 && regrowing.scale <= 1.15);

  const standing = computeTreeToppleState(10.0, 0.75, 7.0, 1.4);
  assert.equal(standing.phase, 'standing');
  assert.equal(standing.tiltRad, 0);
  assert.equal(standing.scale, 1);
});

test('record dimensions support 1080p, 2K, 4K in 16:9 and 9:16 with GPU clamping', () => {
  const fhd = getRecordDimensions('16:9', '1080p');
  assert.equal(fhd.width, 1920);
  assert.equal(fhd.height, 1080);
  assert.equal(fhd.clamped, false);

  const qhd = getRecordDimensions('16:9', '2k');
  assert.equal(qhd.width, 2560);
  assert.equal(qhd.height, 1440);
  assert.ok(qhd.bitrate > fhd.bitrate);

  const uhd = getRecordDimensions('16:9', '4k');
  assert.equal(uhd.width, 3840);
  assert.equal(uhd.height, 2160);
  assert.ok(uhd.bitrate > qhd.bitrate);

  const vert4k = getRecordDimensions('9:16', '4k');
  assert.equal(vert4k.width, 2160);
  assert.equal(vert4k.height, 3840);

  const clamped = getRecordDimensions('16:9', '4k', 2048);
  assert.equal(clamped.clamped, true);
  assert.ok(clamped.width <= 2048);
  assert.ok(clamped.height <= 2048);
});

test('computeCoverCrop preserves exact 1:1 square pixel aspect for 9:16 and 16:9 recording', () => {
  // Recording 9:16 Shorts from a 1440x900 desktop viewport must crop sides, never squish!
  const vCrop = computeCoverCrop(1440, 900, 1080, 1920);
  assert.equal(vCrop.sy, 0);
  assert.equal(vCrop.sh, 900);
  assert.ok(Math.abs(vCrop.sw / vCrop.sh - 9 / 16) < 0.0001);
  assert.ok(Math.abs(vCrop.sx - (1440 - vCrop.sw) * 0.5) < 0.0001);

  // Recording 16:9 from a taller portrait window crops top/bottom cleanly
  const hCrop = computeCoverCrop(720, 1280, 1920, 1080);
  assert.equal(hCrop.sx, 0);
  assert.equal(hCrop.sw, 720);
  assert.ok(Math.abs(hCrop.sh / hCrop.sw - 9 / 16) < 0.0001);
});

test('solid obstacle filter, car dent deformation, and bounce physics behave realistically', () => {
  assert.equal(isSolidObstacle({ assetId: 'house', interaction: 'static' }), true);
  assert.equal(isSolidObstacle({ assetId: 'oak_tree', interaction: 'decor' }), true);
  assert.equal(isSolidObstacle({ assetId: 'pine_tree', interaction: 'decor' }), true);
  assert.equal(isSolidObstacle({ assetId: 'barn', interaction: 'static' }), true);
  assert.equal(isSolidObstacle({ assetId: 'rock_cluster', interaction: 'static' }), true);
  assert.equal(isSolidObstacle({ assetId: 'barrier', interaction: 'static' }), true);
  assert.equal(isSolidObstacle({ assetId: 'street_lamp', interaction: 'static' }), true);
  assert.equal(isSolidObstacle({ assetId: 'crate', interaction: 'destructible' }), false);
  assert.equal(isSolidObstacle({ assetId: 'physics_ball', interaction: 'dynamic' }), false);
  assert.equal(isSolidObstacle({ assetId: 'citizen', interaction: 'character' }), false);
  assert.equal(isSolidObstacle({ assetId: 'road_strip', interaction: 'surface' }), false);
  assert.equal(isSolidObstacle({ assetId: 'road_strip', interaction: 'static' }), false);
  assert.equal(isSolidObstacle({ assetId: 'ramp', interaction: 'surface' }), false);
  assert.equal(isSolidObstacle({ assetId: 'ring_gate', interaction: 'decor' }), false);

  const fresh = computeVehicleDent(0);
  const dented = computeVehicleDent(1.0);
  const over = computeVehicleDent(5.0);
  assert.equal(fresh.scaleZ, 1);
  assert.ok(dented.scaleZ < 1 && dented.scaleZ >= 0.9);
  assert.ok(dented.scaleX > 1 && dented.scaleX <= 1.06);
  assert.ok(Math.abs(dented.pitchOffset) <= 0.05);
  assert.ok(Math.abs(dented.rollOffset) <= 0.05);
  assert.equal(dented.scaleZ, over.scaleZ);

  assert.equal(computeBounceSpeed(20, 0.5) < 0, true);
  assert.equal(computeBounceSpeed(-20, 0.5) > 0, true);
  assert.equal(computeBounceSpeed(0.2, 0.5), 0);
});

test('alphabet helpers cover A-Z with distinct positive xylophone frequencies', () => {
  assert.equal(ALPHABET_LETTERS.length, 26);
  assert.equal(ALPHABET_LETTERS[0], 'A');
  assert.equal(ALPHABET_LETTERS[25], 'Z');
  assert.equal(normalizeAlphabetLetter('b'), 'B');
  assert.equal(normalizeAlphabetLetter('Huruf M'), 'M');
  assert.equal(normalizeAlphabetLetter('Balok Huruf Z'), 'Z');
  assert.equal(normalizeAlphabetLetter('Letter Q'), 'Q');
  assert.equal(normalizeAlphabetLetter(''), 'A');
  assert.equal(normalizeAlphabetLetter('123'), 'A');
  const freqs = ALPHABET_LETTERS.map((ch) => getLetterNoteFreq(ch));
  assert.ok(freqs.every((f) => Number.isFinite(f) && f >= 200 && f <= 2000));
  assert.ok(new Set(freqs).size >= 10, 'expected varied note frequencies across A-Z');
});

test('all 4 map presets and all 4 kids live presets scatter 52+ A-Z letter blocks across all 4 quadrants', () => {
  for (const preset of MAP_PRESETS) {
    const letters = buildPresetObjects(preset.id).filter((o) => o.assetId === 'letter_block');
    assert.ok(letters.length >= 52, `map ${preset.id} letters=${letters.length}`);
    const unique = new Set(letters.map((o) => normalizeAlphabetLetter(o.decalText ?? o.name)));
    assert.equal(unique.size, 26, `map ${preset.id} should include all 26 letters A-Z`);
    const quads = new Set(letters.map((o) => `${o.position.x >= 0 ? '+' : '-'}${o.position.z >= 0 ? '+' : '-'}`));
    assert.equal(quads.size, 4, `map ${preset.id} letter blocks should span all 4 quadrants`);
  }

  for (const meta of KIDS_LIVE_PRESETS) {
    const letters = buildKidsLivePreset(meta.id).objects.filter((o) => o.assetId === 'letter_block');
    assert.ok(letters.length >= 52, `kids preset ${meta.id} letters=${letters.length}`);
    const unique = new Set(letters.map((o) => normalizeAlphabetLetter(o.decalText ?? o.name)));
    assert.equal(unique.size, 26, `kids preset ${meta.id} should include all 26 letters A-Z`);
    const quads = new Set(letters.map((o) => `${o.position.x >= 0 ? '+' : '-'}${o.position.z >= 0 ? '+' : '-'}`));
    assert.equal(quads.size, 4, `kids preset ${meta.id} letter blocks should span all 4 quadrants`);
  }
});

test('educational 3D shapes support 10 distinct English names & frequencies and scatter across all maps & quadrants', () => {
  assert.equal(SHAPE_DEFS.length, 10);
  assert.equal(normalizeShapeKind('Segitiga'), 'triangle');
  assert.equal(normalizeShapeKind('star'), 'star');
  assert.equal(getShapeLabel('heart'), 'Heart');
  assert.equal(getShapeLabel('cone'), 'Cone');
  assert.equal(getShapeLabel('cylinder'), 'Cylinder');
  assert.equal(new Set(SHAPE_DEFS.map((d) => getShapeNoteFreq(d.id))).size, 10);

  for (const preset of MAP_PRESETS) {
    const shapes = buildPresetObjects(preset.id).filter((o) => o.assetId === 'shape_block');
    assert.ok(shapes.length >= 30, `map ${preset.id} shapes=${shapes.length}`);
    const unique = new Set(shapes.map((o) => normalizeShapeKind(o.decalText ?? o.name)));
    assert.equal(unique.size, 10, `map ${preset.id} should include all 10 geometric shapes`);
    const quads = new Set(shapes.map((o) => `${o.position.x >= 0 ? '+' : '-'}${o.position.z >= 0 ? '+' : '-'}`));
    assert.equal(quads.size, 4, `map ${preset.id} shapes should span all 4 quadrants`);
  }

  for (const meta of KIDS_LIVE_PRESETS) {
    const shapes = buildKidsLivePreset(meta.id).objects.filter((o) => o.assetId === 'shape_block');
    assert.ok(shapes.length >= 30, `kids preset ${meta.id} shapes=${shapes.length}`);
    const unique = new Set(shapes.map((o) => normalizeShapeKind(o.decalText ?? o.name)));
    assert.equal(unique.size, 10, `kids preset ${meta.id} should include all 10 geometric shapes`);
    const quads = new Set(shapes.map((o) => `${o.position.x >= 0 ? '+' : '-'}${o.position.z >= 0 ? '+' : '-'}`));
    assert.equal(quads.size, 4, `kids preset ${meta.id} shapes should span all 4 quadrants`);
  }
});
