import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPELLING_ARCHETYPES,
  computeSpellingLayout,
  computeSpellingTimeline,
  isPointInSpellingCorridor,
  parseWordList,
  sampleSpellingPath,
  shortestAngleDelta,
} from './spelling.ts';

test('parseWordList splits comma-separated words cleanly and sanitizes junk', () => {
  assert.deepEqual(parseWordList('ARKA, cava, SHANON, , budi!'), ['ARKA', 'CAVA', 'SHANON', 'BUDI']);
  assert.deepEqual(parseWordList(''), []);
  assert.deepEqual(parseWordList('a;b|c\nd'), ['A', 'B', 'C', 'D']);
});

test('all 6 randomized route archetypes stay in bounds, hit exact 5s/letter, and have C1-smooth yaw', () => {
  for (const arch of SPELLING_ARCHETYPES) {
    const layout = computeSpellingLayout('ARKA', {
      mapSize: 360,
      secondsPerLetter: 5,
      leadInSec: 2,
      celebrateSec: 2.6,
      routeSeed: 12345 + arch.length * 101,
      archetype: arch,
    });
    assert.equal(layout.archetype, arch);
    assert.equal(layout.letters.length, 4);

    // Exact 5.0 seconds per letter hit
    for (let i = 1; i < layout.letters.length; i++) {
      const dt = layout.letters[i].hitTimeSec - layout.letters[i - 1].hitTimeSec;
      assert.ok(Math.abs(dt - 5) < 0.01, `${arch}: expected 5s between letter ${i - 1} and ${i}, got ${dt}`);
    }

    // Bounds safety
    for (const node of layout.letters) {
      assert.ok(Math.abs(node.x) <= 145 && Math.abs(node.z) <= 145, `${arch}: node out of bounds`);
    }

    // C1-smooth yaw continuity along dense spline (no abrupt chord snapping!)
    let prevSample = sampleSpellingPath(layout, 0);
    for (let d = 0.5; d <= layout.totalDriveDist; d += 0.5) {
      const cur = sampleSpellingPath(layout, d);
      const jump = Math.abs(shortestAngleDelta(prevSample.rotationY, cur.rotationY));
      assert.ok(jump < 0.32, `${arch}: abrupt yaw jump ${jump.toFixed(3)}rad at d=${d}`);
      prevSample = cur;
    }
  }
});

test('different seeds & excludeArchetype generate genuinely distinct non-monotonous routes', () => {
  const a = computeSpellingLayout('ARKA', { mapSize: 360, secondsPerLetter: 5, routeSeed: 111 });
  const b = computeSpellingLayout('ARKA', {
    mapSize: 360,
    secondsPerLetter: 5,
    routeSeed: 99999,
    excludeArchetype: a.archetype,
  });
  assert.notEqual(b.archetype, a.archetype);
  assert.ok(Math.hypot(b.letters[0].x - a.letters[0].x, b.letters[0].z - a.letters[0].z) > 10);
});

test('long words like SHANON keep exact 5s per letter spacing inside map bounds', () => {
  const layout = computeSpellingLayout('SHANON', { mapSize: 360, secondsPerLetter: 5, routeSeed: 4242 });
  assert.equal(layout.letters.length, 6);
  for (let i = 1; i < layout.letters.length; i++) {
    const dt = layout.letters[i].hitTimeSec - layout.letters[i - 1].hitTimeSec;
    assert.ok(Math.abs(dt - 5) < 0.01);
  }
  for (const node of layout.letters) {
    assert.ok(Math.abs(node.x) <= 145 && Math.abs(node.z) <= 145);
  }
});

test('isPointInSpellingCorridor clears objects along the trail while keeping distant scenery', () => {
  const layout = computeSpellingLayout('ARKA', { mapSize: 360, secondsPerLetter: 5, routeSeed: 777 });
  const midLetter = layout.letters[1];
  assert.equal(isPointInSpellingCorridor(midLetter.x, midLetter.z, layout, 13), true);
  assert.equal(isPointInSpellingCorridor(178, 178, layout, 13), false);
});

test('computeSpellingTimeline hits each letter at exact 5s intervals then celebrates with smooth zoom', () => {
  const layout = computeSpellingLayout('ARKA', {
    mapSize: 360,
    secondsPerLetter: 5,
    leadInSec: 2,
    celebrateSec: 2.6,
    routeSeed: 555,
  });
  const s0 = computeSpellingTimeline(layout, 0.5);
  assert.equal(s0.phase, 'approach');
  assert.equal(s0.hitCount, 0);

  const sA1 = computeSpellingTimeline(layout, 2.0);
  assert.equal(sA1.hitCount, 1);
  const posA1 = sampleSpellingPath(layout, sA1.driveDist);
  assert.ok(Math.hypot(posA1.x - layout.letters[0].x, posA1.z - layout.letters[0].z) < 0.5);

  const sR = computeSpellingTimeline(layout, 7.0);
  assert.equal(sR.hitCount, 2);
  const posR = sampleSpellingPath(layout, sR.driveDist);
  assert.ok(Math.hypot(posR.x - layout.letters[1].x, posR.z - layout.letters[1].z) < 0.5);

  const sCel = computeSpellingTimeline(layout, layout.totalDriveSec + 1.0);
  assert.equal(sCel.phase, 'celebrating');
  assert.equal(sCel.hitCount, 4);
  assert.ok(sCel.zoomFactor > 0.7);
  assert.equal(sCel.finishedWord, false);

  const sDone = computeSpellingTimeline(layout, layout.totalWordSec + 0.1);
  assert.equal(sDone.finishedWord, true);
});
