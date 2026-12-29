import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBatchShortsQueue,
  buildBirthdayBanner,
  checkColorSortMatch,
  computeRescueStoryFrame,
  createCountingDropState,
  getGlobalNumberWord,
  getPhonicsInfo,
  getThemeEffectConfig,
  GLOBAL_LANG_LIST,
  parseLiveChatCommands,
  PHONICS_MAP,
  serializeDirectorScript,
  stepCountingDrop,
  THEME_PACK_DEFS,
  validateDirectorScript,
} from './studioPro.ts';

test('multi-language pack supports 6 global markets and localized numbers', () => {
  assert.equal(GLOBAL_LANG_LIST.length, 6);
  assert.equal(getGlobalNumberWord(1, 'en'), 'One');
  assert.equal(getGlobalNumberWord(1, 'es'), 'Uno');
  assert.equal(getGlobalNumberWord(20, 'de'), 'Zwanzig');
  assert.equal(getGlobalNumberWord(5, 'fr'), 'Cinq');
  assert.equal(getGlobalNumberWord(3, 'pt'), 'Três');
  assert.equal(getGlobalNumberWord(10, 'id'), 'Sepuluh');
});

test('phonics dictionary covers all 26 letters A-Z', () => {
  assert.equal(Object.keys(PHONICS_MAP).length, 26);
  const a = getPhonicsInfo('a');
  assert.equal(a.word, 'Apple');
  assert.equal(a.speechLine, 'A is for Apple!');
  assert.equal(getPhonicsInfo('Z').word, 'Zebra');
});

test('color sorting garage matches matching palette colors and rejects mismatches', () => {
  assert.equal(checkColorSortMatch('#ef4444', '#dc2626').matched, true);
  assert.equal(checkColorSortMatch('#3b82f6', '#ef4444').matched, false);
  assert.equal(checkColorSortMatch('#22c55e', '#16a34a').colorKey, 'green');
});

test('counting physics drop counts 1 to 20, bursts once, and resets cleanly', () => {
  let state = createCountingDropState(true);
  const spawned: number[] = [];
  let bursts = 0;
  let resets = 0;
  for (let i = 0; i < 60; i++) {
    const res = stepCountingDrop(state, 0.5);
    state = res.next;
    if (res.spawnedNumber !== null) spawned.push(res.spawnedNumber);
    if (res.burstNow) bursts += 1;
    if (res.resetNow) resets += 1;
  }
  assert.equal(spawned[0], 1);
  assert.equal(spawned[19], 20);
  assert.ok(bursts >= 1);
  assert.ok(resets >= 1);
});

test('rescue story 3-act timeline progresses act1 -> act2 -> act3 with cable & celebrate', () => {
  const act1 = computeRescueStoryFrame(1.0);
  const act2 = computeRescueStoryFrame(9.0);
  const act3 = computeRescueStoryFrame(15.0);
  assert.equal(act1.act, 'act1_stuck');
  assert.equal(act1.cableActive, false);
  assert.equal(act2.act, 'act2_dispatch');
  assert.equal(act3.act, 'act3_celebrate');
  assert.equal(act3.celebrating, true);
});

test('batch shorts queue, director script replay, and theme effect configs are valid', () => {
  const q = buildBatchShortsQueue('ARKA, fuck, CAVA', 4, 2.5);
  assert.equal(q.length, 2);
  assert.equal(q[0].filename, 'flow-shorts-arka-9x16.webm');
  assert.ok(q[0].durationSec >= 8);

  const raw = serializeDirectorScript({
    version: 1,
    title: 'Test Episode',
    createdAt: '2026-12-28T00:00:00Z',
    lang: 'es',
    durationSec: 12,
    keyframes: [{ t: 1.5, event: 'word', value: 'ARKA' }],
  });
  const parsed = validateDirectorScript(JSON.parse(raw));
  assert.ok(parsed);
  assert.equal(parsed.lang, 'es');
  assert.equal(validateDirectorScript({ bogus: true }), null);

  assert.equal(getThemeEffectConfig('neon_party').particleCount, 160);
  assert.equal(THEME_PACK_DEFS.length, 4);
});

test('live chat queue parses viewer commands with kids-safe filtering and birthday banner works', () => {
  const items = parseLiveChatCommands('@budi: !nama ARKA\nsiti: !eja bangsat\n@dina: !name SHANON');
  assert.equal(items.length, 2);
  assert.equal(items[0].viewer, 'budi');
  assert.equal(items[0].word, 'ARKA');
  assert.equal(items[1].viewer, 'dina');
  assert.equal(items[1].word, 'SHANON');

  assert.equal(buildBirthdayBanner({ active: true, childName: 'arka', vehicleColor: '#ef4444' }, 'en'), 'Happy Birthday ARKA!');
  assert.equal(buildBirthdayBanner({ active: true, childName: 'cava', vehicleColor: '#3b82f6' }, 'es'), '¡Feliz Cumpleaños CAVA!');
});
