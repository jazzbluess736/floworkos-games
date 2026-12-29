import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BATTLE_BARREL_BLAST_RADIUS,
  BATTLE_DISCOVER_MAX_SEC,
  BATTLE_DISCOVER_MIN_SEC,
  BATTLE_FOCUS_MAX_SEC,
  BATTLE_FOCUS_MIN_SEC,
  BATTLE_HERO_DAMAGE_MULT,
  BATTLE_HERO_MAX_HP_SCALE,
  BATTLE_ZONES,
  DEFAULT_BATTLE_SETTINGS,
  HERO_SKIN_PRESETS,
  applyBattleDamage,
  buildBattleBatchShortQueue,
  buildOneClickShortConfig,
  clampRecordDurationSec,
  computeAimPitch,
  computeAirDropSpawn,
  computeAirstrikeTargets,
  computeArenaCoverLayout,
  computeBattleArenaLimit,
  computeBattleMovement,
  computeBattleSpawnPositions,
  computeBattleTotalKills,
  computeBattleZoneAnchor,
  computeChaseWaypoints,
  computeShortsFocusCamera,
  computeSniperAimPoint,
  computeWaveConfig,
  findChainExplosionTargets,
  formatCountdownSec,
  isBattleCombatant,
  isGankMotorAsset,
  isMonsterAsset,
  isRobloxCharacter,
  pickAutoDirectorPreset,
  pickBattleTarget,
  pickDirectorPhaseDuration,
  pickHeroSkin,
  pickRandomPatrolPoint,
  pickRivalWeaponId,
  resolveBattleZone,
  sanitizeHeroUsername,
  stepAutoDirectorState,
  stepRagdollBody,
  type BattleTargetCandidate,
} from './battle.ts';

test('combatant predicates recognize Roblox, Monster Raksasa, and Motor Gank', () => {
  assert.equal(isRobloxCharacter({ assetId: 'roblox_avatar' }), true);
  assert.equal(isMonsterAsset({ assetId: 'monster_titan' }), true);
  assert.equal(isGankMotorAsset({ assetId: 'gank_motor' }), true);
  assert.equal(isBattleCombatant({ assetId: 'roblox_avatar' }), true);
  assert.equal(isBattleCombatant({ assetId: 'monster_titan' }), true);
  assert.equal(isBattleCombatant({ assetId: 'gank_motor' }), true);
  assert.equal(isBattleCombatant({ assetId: 'dump_truck' }), false);
  assert.equal(isBattleCombatant(null), false);
});

test('pickBattleTarget hunts rival roblox, monster, gank motor, and cars respecting toggles', () => {
  const hero: BattleTargetCandidate = {
    id: 'hero',
    assetId: 'roblox_avatar',
    interaction: 'character',
    name: 'Roblox Utama',
    x: 0,
    y: 0,
    z: 0,
    alive: true,
    isMainHero: true,
  };
  const rival: BattleTargetCandidate = {
    id: 'rival_1',
    assetId: 'roblox_avatar',
    interaction: 'character',
    name: 'Rival Roblox 1',
    x: 22,
    y: 0,
    z: 0,
    alive: true,
    isMainHero: false,
  };
  const monster: BattleTargetCandidate = {
    id: 'monster_1',
    assetId: 'monster_titan',
    interaction: 'character',
    name: 'Monster Raksasa 1',
    x: -45,
    y: 0,
    z: 30,
    alive: true,
    isMainHero: false,
  };
  const gank: BattleTargetCandidate = {
    id: 'gank_1',
    assetId: 'gank_motor',
    interaction: 'vehicle',
    name: 'Motor Gank 1',
    x: 35,
    y: 0,
    z: -42,
    alive: true,
    isMainHero: false,
  };
  const car: BattleTargetCandidate = {
    id: 'car_1',
    assetId: 'sport_car',
    interaction: 'vehicle',
    name: 'Mobil Sport',
    x: 0,
    y: 0,
    z: 20,
    alive: true,
    isMainHero: false,
  };

  const all = [hero, rival, monster, gank, car];

  const onlyMonster = pickBattleTarget(hero, all, {
    ...DEFAULT_BATTLE_SETTINGS,
    active: true,
    targetRoblox: false,
    targetCars: false,
    targetMonsters: true,
    targetGanks: false,
  }, 1);
  assert.equal(onlyMonster?.id, 'monster_1');

  const onlyGank = pickBattleTarget(hero, all, {
    ...DEFAULT_BATTLE_SETTINGS,
    active: true,
    targetRoblox: false,
    targetCars: false,
    targetMonsters: false,
    targetGanks: true,
  }, 1);
  assert.equal(onlyGank?.id, 'gank_1');

  const noMutual = pickBattleTarget(rival, all, {
    ...DEFAULT_BATTLE_SETTINGS,
    active: true,
    mutualFire: false,
  }, 1);
  assert.equal(noMutual, null);

  const monsterRetaliates = pickBattleTarget(monster, all, {
    ...DEFAULT_BATTLE_SETTINGS,
    active: true,
    mutualFire: true,
  }, 2);
  assert.ok(monsterRetaliates && monsterRetaliates.id !== 'monster_1');
});

test('computeBattleArenaLimit and computeBattleSpawnPositions spread widely across full map', () => {
  const limit240 = computeBattleArenaLimit(240, true);
  assert.equal(limit240, 106);

  const limit360 = computeBattleArenaLimit(360, true);
  assert.equal(limit360, 166);

  const compactLimit = computeBattleArenaLimit(240, false);
  assert.ok(compactLimit < limit240);

  const spawns = computeBattleSpawnPositions({ x: 0, y: 0, z: 0 }, 8, limit240);
  assert.equal(spawns.length, 8);

  const dists = spawns.map((s) => Math.hypot(s.x, s.z));
  const avgDist = dists.reduce((a, b) => a + b, 0) / dists.length;
  assert.ok(avgDist > 42, `Expected wide spread average > 42m, got ${avgDist}`);

  // Confirm multiple quadrants are used (both positive and negative X and Z)
  assert.ok(spawns.some((s) => s.x > 15) && spawns.some((s) => s.x < -15));
  assert.ok(spawns.some((s) => s.z > 15) && spawns.some((s) => s.z < -15));

  // Patrol points roam across wide bounds
  const p = pickRandomPatrolPoint(42, limit240);
  assert.ok(Math.hypot(p.x, p.z) >= limit240 * 0.18 && Math.hypot(p.x, p.z) <= limit240 * 0.95);
});

test('computeBattleMovement sprints, circle-strafes, and backpedals cleanly in bounds', () => {
  const far = computeBattleMovement(
    { x: 0, y: 0, z: 0 },
    0,
    { x: 0, y: 0, z: -80 },
    { x: 0, z: 0 },
    1,
    11,
    0.05,
    106,
  );
  assert.ok(far.z < 0, 'Should move forward toward distant target');
  assert.equal(far.shouldShoot, false, 'Should not fire beyond shoot range');

  const mid = computeBattleMovement(
    { x: 0, y: 0, z: 0 },
    0,
    { x: 0, y: 0, z: -18 },
    { x: 0, z: 0 },
    1,
    11,
    0.05,
    106,
  );
  assert.equal(mid.shouldShoot, true, 'Should fire when aligned inside combat range');
  assert.ok(Math.abs(mid.x) > 0.1, 'Should strafe laterally in combat range');

  const close = computeBattleMovement(
    { x: 0, y: 0, z: 0 },
    0,
    { x: 0, y: 0, z: -4 },
    { x: 0, z: 0 },
    1,
    11,
    0.05,
    106,
  );
  assert.ok(close.z > 0, 'Should backpedal when too close');
});

test('applyBattleDamage triggers KO, respects durability scales, and sets respawn timer', () => {
  assert.equal(BATTLE_HERO_MAX_HP_SCALE, 30);
  assert.equal(BATTLE_HERO_DAMAGE_MULT, 30);
  assert.equal(DEFAULT_BATTLE_SETTINGS.cameraPreset, 'wide');
  assert.equal(DEFAULT_BATTLE_SETTINGS.sniperMode, false);

  const rivalKo = applyBattleDamage(0.4, false, 0.5, 10, 3.8, false);
  assert.equal(rivalKo.justKo, true);
  assert.equal(rivalKo.nextHp, 0);
  assert.equal(rivalKo.respawnAt, 13.8);

  const heroHit = applyBattleDamage(1.0, false, 0.72, 10, 1.8, true);
  assert.equal(heroHit.justKo, false);
  assert.ok(heroHit.nextHp > 0.97, `Hero with 30x HP should barely take damage, got ${heroHit.nextHp}`);

  const heroSniperKill = applyBattleDamage(1.0, false, 0.65 * BATTLE_HERO_DAMAGE_MULT, 10, 3.8, false, 1.9);
  assert.equal(heroSniperKill.justKo, true, 'Hero 30x weapon should one-shot even a Monster');

  const monsterHit = applyBattleDamage(1.0, false, 0.72, 10, 3.8, false, 1.9);
  assert.equal(monsterHit.justKo, false);
  assert.ok(monsterHit.nextHp > 0.55);
});

test('rival weapons and aim pitch stay valid', () => {
  const w1 = pickRivalWeaponId('rival_a');
  const w2 = pickRivalWeaponId('rival_a');
  assert.equal(w1, w2);
  const pitch = computeAimPitch({ x: 0, y: 2, z: 0 }, { x: 0, y: 2, z: -25 }, 6, 48);
  assert.ok(pitch > 0 && pitch < 0.65);
});

test('battle zones cover center, corners, and edges and avoid repeating in random mode', () => {
  assert.equal(BATTLE_ZONES.length, 9);
  assert.equal(DEFAULT_BATTLE_SETTINGS.arenaZone, 'random');

  const nw = resolveBattleZone('corner_nw');
  assert.equal(nw.id, 'corner_nw');
  const anchorNw = computeBattleZoneAnchor('corner_nw', 106, 1.5);
  assert.ok(anchorNw.x < -40 && anchorNw.z < -40, `Expected NW corner anchor, got ${JSON.stringify(anchorNw)}`);

  const edgeE = computeBattleZoneAnchor('edge_e', 106);
  assert.ok(edgeE.x > 55 && Math.abs(edgeE.z) < 2, `Expected East edge anchor, got ${JSON.stringify(edgeE)}`);

  // Random zone must never repeat excludeZoneId
  for (let s = 0; s < 25; s++) {
    const picked = resolveBattleZone('random', 'corner_nw', s * 3.7);
    assert.notEqual(picked.id, 'corner_nw');
  }

  // centerOverride anchors spawned fighters around the chosen corner instead of always (0,0)
  const cornerSpawns = computeBattleSpawnPositions({ x: anchorNw.x, y: 0, z: anchorNw.z }, 5, 106, {
    centerOverride: anchorNw,
  });
  const avgX = cornerSpawns.reduce((sum, p) => sum + p.x, 0) / cornerSpawns.length;
  const avgZ = cornerSpawns.reduce((sum, p) => sum + p.z, 0) / cornerSpawns.length;
  assert.ok(avgX < -20 && avgZ < -20, `Expected squad spawned near NW corner, got (${avgX}, ${avgZ})`);
});

test('roam_fire and retreat_fire sprint across the map instead of standing in one spot', () => {
  const roam = computeBattleMovement(
    { x: 0, y: 0, z: 0 },
    0,
    { x: 0, y: 0, z: -20 },
    { x: 85, z: 0 },
    1,
    18,
    0.05,
    106,
    52,
    'roam_fire',
  );
  assert.ok(roam.x > 0.7, `Expected roam_fire to sprint toward +X patrol point, got x=${roam.x}`);

  const retreat = computeBattleMovement(
    { x: 0, y: 0, z: 0 },
    0,
    { x: 0, y: 0, z: -15 },
    { x: 0, z: 80 },
    1,
    18,
    0.05,
    106,
    52,
    'retreat_fire',
  );
  assert.ok(retreat.z > 0.7, `Expected retreat_fire to sprint away (+Z), got z=${retreat.z}`);
});

test('sniper target lock prefers nearest live enemy and keeps lock until KO', () => {
  const hero = { id: 'hero', assetId: 'roblox_avatar', interaction: 'character', name: 'Hero', x: 0, y: 0, z: 0, alive: true, isMainHero: true };
  const near = { id: 'near', assetId: 'roblox_avatar', interaction: 'character', name: 'Near', x: 25, y: 0, z: 0, alive: true, isMainHero: false };
  const far = { id: 'far', assetId: 'monster_titan', interaction: 'character', name: 'Far', x: 95, y: 0, z: 0, alive: true, isMainHero: false };
  const picked = pickBattleTarget(hero, [hero, far, near], DEFAULT_BATTLE_SETTINGS, 12.3, null, 106, true);
  assert.equal(picked?.id, 'near');

  // Keep lock on 'far' while alive even if 'near' is closer
  const kept = pickBattleTarget(hero, [hero, far, near], DEFAULT_BATTLE_SETTINGS, 99.9, 'far', 106, true);
  assert.equal(kept?.id, 'far');

  // Shared aim point matches target height
  assert.equal(computeSniperAimPoint({ x: 10, y: 0, z: -20 }, false).y, 1.35);
  assert.equal(computeSniperAimPoint({ x: 10, y: 0, z: -20 }, true).y, 2.5);
});

test('computeShortsFocusCamera keeps main hero strictly centered at map corners in 9:16', () => {
  const cornerHero = { x: -104, y: 2, z: 98 };
  for (const preset of ['wide', 'top', 'follow'] as const) {
    const res = computeShortsFocusCamera(cornerHero, Math.PI * 0.4, preset, 240, 0.7);
    assert.equal(res.lookAt.x, cornerHero.x, `${preset} lookAt.x must match hero exactly`);
    assert.equal(res.lookAt.z, cornerHero.z, `${preset} lookAt.z must match hero exactly`);
  }
});

test('team war prevents friendly fire and boss duel prioritizes the giant boss', () => {
  const hero: BattleTargetCandidate = {
    id: 'hero', assetId: 'roblox_avatar', interaction: 'character', name: 'Hero',
    x: 0, y: 0, z: 0, alive: true, isMainHero: true, battleTeam: 'hero',
  };
  const ally: BattleTargetCandidate = {
    id: 'ally_1', assetId: 'roblox_avatar', interaction: 'character', name: 'Ally',
    x: 10, y: 0, z: 0, alive: true, isMainHero: false, battleTeam: 'hero',
  };
  const gank: BattleTargetCandidate = {
    id: 'gank_1', assetId: 'gank_motor', interaction: 'vehicle', name: 'Gank',
    x: 40, y: 0, z: 0, alive: true, isMainHero: false, battleTeam: 'enemy',
  };
  const boss: BattleTargetCandidate = {
    id: 'boss_1', assetId: 'monster_titan', interaction: 'character', name: 'Boss',
    x: 80, y: 0, z: 0, alive: true, isMainHero: false, battleTeam: 'enemy', isBoss: true,
  };

  const teamSettings = { ...DEFAULT_BATTLE_SETTINGS, active: true, battleMode: 'team' as const, targetCars: false };
  const heroPick = pickBattleTarget(hero, [hero, ally, gank], teamSettings, 1, null, 106, true);
  assert.equal(heroPick?.id, 'gank_1', 'Hero must never target ally in Team War');
  const allyPick = pickBattleTarget(ally, [hero, ally, gank], teamSettings, 1, null, 106, true);
  assert.equal(allyPick?.id, 'gank_1', 'Ally must never target hero in Team War');
  const noEnemyLeft = pickBattleTarget(hero, [hero, ally], teamSettings, 1);
  assert.equal(noEnemyLeft, null);

  const bossSettings = { ...DEFAULT_BATTLE_SETTINGS, active: true, battleMode: 'boss' as const, targetCars: false };
  const heroBossPick = pickBattleTarget(hero, [hero, gank, boss], bossSettings, 1, null, 106, true);
  assert.equal(heroBossPick?.id, 'boss_1', 'Hero must prioritize Boss in 1 vs Boss mode');
});

test('auto-director alternates random Focus (5-12s) and Discover (2-4s) and cuts to closeup on KO', () => {
  for (let i = 0; i < 40; i++) {
    const fDur = pickDirectorPhaseDuration('focus', i * 3.17);
    assert.ok(
      fDur >= BATTLE_FOCUS_MIN_SEC && fDur <= BATTLE_FOCUS_MAX_SEC,
      `Focus duration must be 5-12s, got ${fDur}`,
    );
    const dDur = pickDirectorPhaseDuration('discover', i * 5.23);
    assert.ok(
      dDur >= BATTLE_DISCOVER_MIN_SEC && dDur <= BATTLE_DISCOVER_MAX_SEC,
      `Discover duration must be 2-4s, got ${dDur}`,
    );
  }

  let st = stepAutoDirectorState(null, 0, 999, true, 1.2);
  assert.equal(st.phase, 'focus');
  assert.ok(st.durationSec >= 5 && st.durationSec <= 12);

  // Mid-phase stays locked in focus (no boring rapid flip)
  const mid = stepAutoDirectorState(st, st.phaseEndsAt - 0.5, 999, true, 2.3);
  assert.equal(mid.phase, 'focus');

  // KO triggers brief closeup override
  const koCut = stepAutoDirectorState(st, 2.0, 0.4, true, 3.1);
  assert.equal(koCut.angle, 'closeup');

  // Expiring focus flips cleanly into discover (2-4s)
  const disc = stepAutoDirectorState(st, st.phaseEndsAt + 0.05, 999, true, 8.7);
  assert.equal(disc.phase, 'discover');
  assert.equal(disc.angle, 'wide');
  assert.ok(disc.durationSec >= 2 && disc.durationSec <= 4);

  // Expiring discover flips back into focus (5-12s)
  const backFocus = stepAutoDirectorState(disc, disc.phaseEndsAt + 0.05, 999, true, 14.2);
  assert.equal(backFocus.phase, 'focus');
  assert.ok(backFocus.durationSec >= 5 && backFocus.durationSec <= 12);

  // Wrapper still respects KO closeup and never picks sniper without target
  assert.equal(pickAutoDirectorPreset(10, 4, 0.4, true), 'closeup');
  assert.notEqual(pickAutoDirectorPreset(0.5, 4, 999, false), 'sniper');
});

test('wave escalation progresses from Rivals to Ganks/Monsters to Boss and loops stronger', () => {
  const w1 = computeWaveConfig(1);
  const w2 = computeWaveConfig(2);
  const w3 = computeWaveConfig(3);
  const w6 = computeWaveConfig(6);

  assert.equal(w1.spawnBoss, false);
  assert.ok(w1.rivals >= 4 && w1.monsters === 0);
  assert.ok(w2.ganks >= 4 && w2.monsters >= 1);
  assert.equal(w3.spawnBoss, true);
  assert.ok(w3.bossHpScale > 5);
  assert.equal(w6.spawnBoss, true);
  assert.ok(w6.bossHpScale > w3.bossHpScale);
});

test('arena cover layout stays in bounds and chain detonation finds nearby targets only', () => {
  const anchor = computeBattleZoneAnchor('corner_ne', 106);
  const props = computeArenaCoverLayout(anchor, 106, 2.7);
  const barriers = props.filter((p) => p.kind === 'barrier');
  const barrels = props.filter((p) => p.kind === 'barrel');
  assert.equal(barriers.length, 4);
  assert.equal(barrels.length, 6);
  for (const p of props) {
    assert.ok(Math.abs(p.x) <= 99 && Math.abs(p.z) <= 99);
    assert.ok(Math.hypot(p.x - anchor.x, p.z - anchor.z) >= 8 || Math.abs(anchor.x) > 80);
  }

  const hits = findChainExplosionTargets(
    { x: 0, y: 0, z: 0 },
    [
      { id: 'self', x: 0, y: 0, z: 0 },
      { id: 'near', x: 8, y: 0, z: 4 },
      { id: 'far', x: 30, y: 0, z: 0 },
    ],
    BATTLE_BARREL_BLAST_RADIUS,
    'self',
  );
  assert.deepEqual(hits.map((h) => h.id), ['near']);
});

test('buildOneClickShortConfig avoids repeating last zone and picks valid settings', () => {
  for (let i = 0; i < 20; i++) {
    const cfg = buildOneClickShortConfig(i * 11.3, 'corner_nw');
    assert.notEqual(cfg.zone.id, 'corner_nw');
    assert.ok(['siang', 'sore', 'senja', 'malam'].includes(cfg.timeOfDay));
    assert.ok(['none', 'storm', 'neon_party', 'rainbow_rain', 'snow'].includes(cfg.weatherEffect));
    assert.ok(['ffa', 'team', 'boss', 'chase'].includes(cfg.battleMode));
    assert.ok(HERO_SKIN_PRESETS.some((s) => s.id === cfg.heroSkin.id));
    assert.ok(cfg.heroWeaponId.length > 0);
  }
});

test('v3 helpers: Boss Chase, Air Drop, Airstrike, Ragdoll physics, Skins, and Batch 5x Shorts', () => {
  const chasePts = computeChaseWaypoints(106, 3.3);
  assert.equal(chasePts.length, 4);
  for (const p of chasePts) {
    assert.ok(Math.abs(p.x) > 50 && Math.abs(p.z) > 50);
  }

  const drop = computeAirDropSpawn({ x: 10, y: 0, z: -15 }, 106, 7.1);
  assert.ok(drop.startY > 25);
  assert.ok(Math.abs(drop.x) <= 95 && Math.abs(drop.z) <= 95);

  const strikes = computeAirstrikeTargets([{ x: 40, y: 0, z: 30 }], { x: 0, y: 0, z: 0 }, 106, 3, 2.2);
  assert.equal(strikes.length, 3);
  for (const s of strikes) {
    assert.ok(Math.hypot(s.x, s.z) >= 12);
  }

  const rag1 = stepRagdollBody({ x: 0, y: 0.2, z: 0 }, { x: 12, y: 14, z: -8 }, { x: 0, y: 0, z: 0 }, { x: 7, y: 5, z: 6 }, 0, 0.05);
  assert.ok(rag1.pos.y > 0.2 && rag1.pos.x > 0);
  assert.ok(rag1.rot.x > 0);
  const bounce = stepRagdollBody({ x: 0, y: 0.05, z: 0 }, { x: 5, y: -12, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 2, y: 2, z: 2 }, 0, 0.05);
  assert.equal(bounce.pos.y, 0);
  assert.ok(bounce.vel.y > 0, 'Ragdoll should bounce upward off ground');

  const s1 = pickHeroSkin(1.1, 'neon');
  assert.notEqual(s1.id, 'neon');

  const queue = buildBattleBatchShortQueue(5, 42.5, 'center', 18);
  assert.equal(queue.length, 5);
  for (let i = 1; i < queue.length; i++) {
    assert.notEqual(queue[i].config.zone.id, queue[i - 1].config.zone.id, 'Consecutive batch clips must use different zones');
    assert.notEqual(queue[i].config.heroSkin.id, queue[i - 1].config.heroSkin.id, 'Consecutive batch clips must use different skins');
  }

  // In Chase mode, enemies exclusively hunt hero
  const hero: BattleTargetCandidate = { id: 'h', assetId: 'roblox_avatar', interaction: 'character', name: 'H', x: 0, y: 0, z: 0, alive: true, isMainHero: true };
  const rival: BattleTargetCandidate = { id: 'r', assetId: 'roblox_avatar', interaction: 'character', name: 'R', x: 5, y: 0, z: 0, alive: true, isMainHero: false };
  const gank: BattleTargetCandidate = { id: 'g', assetId: 'gank_motor', interaction: 'vehicle', name: 'G', x: 30, y: 0, z: 0, alive: true, isMainHero: false };
  const chasePick = pickBattleTarget(gank, [hero, rival, gank], { ...DEFAULT_BATTLE_SETTINGS, active: true, battleMode: 'chase' }, 1);
  assert.equal(chasePick?.id, 'h');
});

test('sanitizeHeroUsername and computeBattleTotalKills handle custom names and counts cleanly', () => {
  assert.equal(sanitizeHeroUsername('  Arka   Pro\n '), 'Arka Pro');
  assert.equal(sanitizeHeroUsername('VeryLongUsernameHere12345').length, 16);
  assert.equal(sanitizeHeroUsername('   '), '');
  assert.equal(
    computeBattleTotalKills({ heroKos: 4, monsterKos: 2, gankKos: 3, carKos: 1 }),
    10,
  );
  assert.equal(
    computeBattleTotalKills({ heroKos: 0, monsterKos: 0, gankKos: 0, carKos: 0 }),
    0,
  );
});

test('clampRecordDurationSec and formatCountdownSec handle YT Shorts 59s defaults and bounds', () => {
  assert.equal(clampRecordDurationSec(undefined), 59);
  assert.equal(clampRecordDurationSec(NaN), 59);
  assert.equal(clampRecordDurationSec(2), 5);
  assert.equal(clampRecordDurationSec(59), 59);
  assert.equal(clampRecordDurationSec(300), 180);
  assert.equal(formatCountdownSec(59), '00:59');
  assert.equal(formatCountdownSec(5.1), '00:06');
  assert.equal(formatCountdownSec(0), '00:00');
  assert.equal(formatCountdownSec(125), '02:05');
});

