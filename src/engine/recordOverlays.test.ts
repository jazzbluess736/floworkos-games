import test from 'node:test';
import assert from 'node:assert/strict';
import { computeOverlayLayout, wrapTextLines } from './recordOverlays.ts';

test('computeOverlayLayout centers precisely and stacks Birthday Banner below WordBuilderHUD in 9:16 Shorts', () => {
  const m = computeOverlayLayout(1080, 1920, true, 6);
  assert.equal(m.centerX, 540);
  assert.ok(m.wordTileW * 6 + m.wordTileGap * 5 <= m.contentMaxW, '6 letter tiles must fit inside 9:16 safe width');
  assert.ok(m.birthdayBannerY > m.wordHudTopY + m.wordTileH + 40, 'Birthday Banner must sit cleanly below WordBuilderHUD');
  assert.ok(m.finaleCardW <= m.contentMaxW, 'Birthday finale card must fit inside 9:16 safe margins');
  assert.ok(m.ctaBottomY < 1920 * 0.85, 'Driver CTA bubble must stay above YouTube Shorts bottom bar');
});

test('computeOverlayLayout handles long 10-letter names cleanly without overflow in 9:16 and 16:9', () => {
  const p = computeOverlayLayout(1080, 1920, true, 10);
  assert.ok(p.wordTileW >= 24);
  assert.ok(p.wordTileW * 10 + p.wordTileGap * 9 <= p.contentMaxW);

  const l = computeOverlayLayout(1920, 1080, true, 10);
  assert.equal(l.centerX, 960);
  assert.ok(l.wordTileW * 10 + l.wordTileGap * 9 <= l.contentMaxW);
});

test('wrapTextLines wraps Indonesian CTA line cleanly within narrow portrait width', () => {
  const text = 'Mau namamu dieja atau dirayakan ulang tahun? Subscribe, Like, lalu komen namamu ya!';
  const lines = wrapTextLines(text, 320, (s) => s.length * 10, 3);
  assert.ok(lines.length >= 2 && lines.length <= 3);
  assert.ok(lines[0].includes('Mau'));
});
