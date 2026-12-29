import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPresetObjects } from './catalog.ts';
import {
  AUDIO_PRESETS,
  buildAutoTourWaypoints,
  DEFAULT_WORD_PLAYLISTS,
  filterKidsSafeWords,
  formatColoredVehicleName,
  formatEduCardCombined,
  getAnimalEduInfo,
  getEcoConfig,
  getNumberNoteFreq,
  getNumberWordEn,
  getNumberWordId,
  normalizeNumberValue,
  pickQuizTarget,
  pickRandomTunnelColor,
  pickSpellingCameraShot,
  SPELLING_CAMERA_SHOTS,
} from './edu.ts';

test('number block helpers normalize 1–20 and return English/Indonesian words & frequencies', () => {
  assert.equal(normalizeNumberValue(0), 1);
  assert.equal(normalizeNumberValue(25), 20);
  assert.equal(normalizeNumberValue('12'), 12);
  assert.equal(normalizeNumberValue('Block #7'), 7);
  assert.equal(normalizeNumberValue(undefined), 1);

  assert.equal(getNumberWordEn(1), 'One');
  assert.equal(getNumberWordEn(13), 'Thirteen');
  assert.equal(getNumberWordEn(20), 'Twenty');
  assert.equal(getNumberWordEn(99), 'Twenty');
  assert.equal(getNumberWordId(20), 'Dua Puluh');

  const f1 = getNumberNoteFreq(1);
  const f10 = getNumberNoteFreq(10);
  assert.ok(f1 > 400 && f1 < 1200);
  assert.ok(f10 > 400 && f10 < 1500);
});

test('animal edu definitions cover cow, dog, horse, sheep and return null for unknown', () => {
  assert.equal(getAnimalEduInfo('cow')?.voiceLineEn, 'Cow! Moo!');
  assert.equal(getAnimalEduInfo('dog')?.voiceLineEn, 'Dog! Woof! Woof!');
  assert.equal(getAnimalEduInfo('horse')?.voiceLineEn, 'Horse! Neigh!');
  assert.equal(getAnimalEduInfo('sheep')?.voiceLineEn, 'Sheep! Baa!');
  assert.equal(getAnimalEduInfo('oak_tree'), null);
});

test('color tunnel picker never repeats current hex and formats color + vehicle labels', () => {
  const red = '#ef4444';
  for (let i = 0; i < 10; i++) {
    const picked = pickRandomTunnelColor(red, () => i / 10);
    assert.notEqual(picked.hex.toLowerCase(), red);
  }

  assert.equal(formatColoredVehicleName('dump_truck', 'Truk Dump', '#ef4444', 'en'), 'Red Dump Truck!');
  assert.equal(formatColoredVehicleName('farm_tractor', 'Traktor', '#3b82f6', 'id'), 'Traktor Biru!');

  const card = formatEduCardCombined(
    { name: 'Truk Dump', assetId: 'dump_truck', color: '#ef4444', eduColorName: 'Merah', eduLabelEn: 'Dump Truck' },
    'bilingual',
  );
  assert.ok(card);
  assert.match(card.title, /RED/i);
  assert.match(card.title, /DUMP TRUCK/i);
  assert.equal(formatEduCardCombined({ name: 'X', assetId: 'dump_truck', color: '#ef4444' }, 'off'), null);
});

test('buildAutoTourWaypoints returns 26 ordered letters for A→Z and 10 shapes on padang', () => {
  const objects = buildPresetObjects('padang');
  const az = buildAutoTourWaypoints(objects, 'az', { x: 0, z: 0 });
  assert.equal(az.waypoints.length, 26);
  assert.equal(az.visitedLabels[0], 'A');
  assert.equal(az.visitedLabels[25], 'Z');

  const shapes = buildAutoTourWaypoints(objects, 'shapes', { x: 0, z: 0 });
  assert.equal(shapes.waypoints.length, 10);
  assert.equal(shapes.visitedLabels[0], 'Triangle');
  assert.equal(shapes.visitedLabels[9], 'Heart');
});

test('pickQuizTarget selects a valid visible candidate and respects excludeObjectId', () => {
  const objects = buildPresetObjects('padang');
  const first = pickQuizTarget(objects, null, { x: 0, z: 0 }, () => 0.1);
  assert.ok(first);
  const second = pickQuizTarget(objects, first.objectId, { x: 0, z: 0 }, () => 0.1);
  assert.ok(second);
  assert.notEqual(second.objectId, first.objectId);
});

test('pickSpellingCameraShot cycles across all 4 cinematic angles', () => {
  const shots = [0, 1, 2, 3].map((i) => pickSpellingCameraShot(i));
  assert.deepEqual(shots, SPELLING_CAMERA_SHOTS);
  assert.equal(pickSpellingCameraShot(4), SPELLING_CAMERA_SHOTS[0]);
});

test('filterKidsSafeWords removes unsafe EN/ID words while preserving safe words', () => {
  const res = filterKidsSafeWords('ARKA, fuck, CAVA, bangsat, star123, budi!');
  assert.deepEqual(res.words, ['ARKA', 'CAVA', 'STAR', 'BUDI']);
  assert.deepEqual(res.blocked, ['FUCK', 'BANGSAT']);
  assert.equal(res.safeRaw, 'ARKA,CAVA,STAR,BUDI');
});

test('word playlists, audio presets, and eco GPU config are properly defined', () => {
  assert.equal(DEFAULT_WORD_PLAYLISTS.length, 5);
  assert.equal(AUDIO_PRESETS.length, 3);
  assert.deepEqual(
    AUDIO_PRESETS.map((p) => p.id),
    ['fokus_ejaan', 'musik_ceria', 'balap_realistis'],
  );

  const high = getEcoConfig(false, 'high');
  const eco = getEcoConfig(true, 'high');
  assert.equal(high.shadowsEnabled, true);
  assert.equal(eco.shadowsEnabled, false);
  assert.ok(eco.maxPixelRatio <= high.maxPixelRatio);
  assert.ok(eco.maxParticles < high.maxParticles);
  assert.ok(eco.bubbleCount < high.bubbleCount);
});
