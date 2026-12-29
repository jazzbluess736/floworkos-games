import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBattleGameHudLayout,
  computeCompassHeading,
  formatCallsign,
  formatWeaponCooldownPct,
  getEnglishWeaponHudInfo,
  getStreakLabel,
  projectMinimapBlip,
  pruneKillFeed,
  pushKillFeedEntry,
  updateBattleStreak,
} from './battleHud.ts';

test('getEnglishWeaponHudInfo maps known archetypes to crisp English tags without Indonesian words', () => {
  const baz = getEnglishWeaponHudInfo('bazoka_blok', { cooldownPct: 84.7, lockedDistM: 28.4 });
  assert.equal(baz.name, 'BAZOOKA');
  assert.equal(baz.category, 'BLAST');
  assert.equal(baz.cooldownPct, 85);
  assert.equal(baz.lockedDistM, 28);

  const snp = getEnglishWeaponHudInfo('sniper_rail');
  assert.equal(snp.name, 'SNIPER RAIL');
  assert.equal(snp.iconShape, 'sniper');
});

test('projectMinimapBlip normalizes within radar radius and clamps distant blips to rim', () => {
  const near = projectMinimapBlip(18, -18, 0, 0, 72);
  assert.equal(near.clamped, false);
  assert.equal(Number(near.nx.toFixed(2)), 0.25);
  assert.equal(Number(near.ny.toFixed(2)), -0.25);

  const far = projectMinimapBlip(200, 0, 0, 0, 72);
  assert.equal(far.clamped, true);
  assert.ok(Math.hypot(far.nx, far.ny) <= 0.95);
  assert.ok(far.nx > 0.9);
});

test('computeCompassHeading returns 0..359 deg and cardinal points', () => {
  assert.deepEqual(computeCompassHeading(0), { deg: 0, cardinal: 'N' });
  assert.deepEqual(computeCompassHeading(-Math.PI / 2), { deg: 90, cardinal: 'E' });
  assert.deepEqual(computeCompassHeading(Math.PI), { deg: 180, cardinal: 'S' });
  assert.deepEqual(computeCompassHeading(Math.PI / 2), { deg: 270, cardinal: 'W' });
});

test('formatWeaponCooldownPct clamps between 0 and 100', () => {
  assert.equal(formatWeaponCooldownPct(-1, 1.0), 0);
  assert.equal(formatWeaponCooldownPct(0.5, 1.0), 50);
  assert.equal(formatWeaponCooldownPct(2.4, 1.0), 100);
});

test('updateBattleStreak chains kills inside rolling window and resets after expiry', () => {
  let s = updateBattleStreak({ count: 0, label: null, lastKoAt: -99 }, 1.0);
  assert.equal(s.count, 1);
  assert.equal(s.label, null);

  s = updateBattleStreak(s, 3.0);
  assert.equal(s.count, 2);
  assert.equal(s.label, 'DOUBLE KO');

  s = updateBattleStreak(s, 5.2);
  assert.equal(s.count, 3);
  assert.equal(s.label, 'TRIPLE KO');

  assert.equal(getStreakLabel(5), 'RAMPAGE');
  assert.equal(getStreakLabel(7), 'GODLIKE');

  s = updateBattleStreak(s, 20.0);
  assert.equal(s.count, 1);
  assert.equal(s.label, null);
});

test('pushKillFeedEntry keeps latest 3 unexpired rows and prunes stale entries', () => {
  let feed = pushKillFeedEntry([], { id: '1', killer: 'HERO', victim: 'R1', weaponTag: 'BAZOOKA', heroInvolved: 'killer', createdAt: 1 }, 1);
  feed = pushKillFeedEntry(feed, { id: '2', killer: 'HERO', victim: 'R2', weaponTag: 'BAZOOKA', heroInvolved: 'killer', createdAt: 2 }, 2);
  feed = pushKillFeedEntry(feed, { id: '3', killer: 'HERO', victim: 'R3', weaponTag: 'BAZOOKA', heroInvolved: 'killer', createdAt: 3 }, 3);
  feed = pushKillFeedEntry(feed, { id: '4', killer: 'HERO', victim: 'R4', weaponTag: 'BAZOOKA', heroInvolved: 'killer', createdAt: 4 }, 4);
  assert.equal(feed.length, 3);
  assert.equal(feed[0].id, '4');

  const pruned = pruneKillFeed(feed, 10, 6.5);
  assert.equal(pruned.length, 1);
  assert.equal(pruned[0].id, '4');
});

test('formatCallsign normalizes Indonesian entity names into short English arcade tags', () => {
  assert.equal(formatCallsign('Gank Motor 2'), 'BIKER 2');
  assert.equal(formatCallsign('Mobil Sport'), 'CAR SPORT');
  assert.equal(formatCallsign('Monster Godzilla Super'), 'MONSTER GO…');
});

test('computeBattleGameHudLayout prevents overlaps across 9:16 Shorts and 16:9 widescreen', () => {
  for (const [w, h] of [
    [1080, 1920],
    [1920, 1080],
    [720, 1280],
  ]) {
    const l = computeBattleGameHudLayout(w, h);
    assert.ok(l.radarX + l.radarSize < l.killFeedX, `Radar and kill feed must not overlap at ${w}x${h}`);
    assert.ok(l.radarY > l.compassY, `Radar must sit below compass strip at ${w}x${h}`);
    assert.ok(l.weaponX >= l.padX && l.weaponX + l.weaponW <= w - l.padX + 1, `Weapon card fits X at ${w}x${h}`);
    assert.ok(l.weaponY + l.weaponH <= h * (h > w ? 0.82 : 0.96), `Weapon card stays in safe Y at ${w}x${h}`);
  }
});
