import type { SceneObject, Vec3 } from './types.ts';
import type { WeaponArchetype } from './weapons.ts';

export type BattleCameraPreset = 'wide' | 'top' | 'follow' | 'sniper';

export type ConcreteBattleZoneId =
  | 'center'
  | 'corner_nw'
  | 'corner_ne'
  | 'corner_sw'
  | 'corner_se'
  | 'edge_n'
  | 'edge_s'
  | 'edge_w'
  | 'edge_e';

export type BattleZoneId = 'random' | ConcreteBattleZoneId;

export interface BattleZoneDef {
  id: ConcreteBattleZoneId;
  label: string;
  shortLabel: string;
  /** Normalized map position (-1..1 across arenaLimit) */
  nx: number;
  nz: number;
}

export const BATTLE_ZONES: readonly BattleZoneDef[] = [
  { id: 'center', label: 'Tengah Map', shortLabel: 'Tengah', nx: 0, nz: 0 },
  { id: 'corner_nw', label: 'Pojok Barat Laut', shortLabel: 'Pojok BL', nx: -0.62, nz: -0.62 },
  { id: 'corner_ne', label: 'Pojok Timur Laut', shortLabel: 'Pojok TL', nx: 0.62, nz: -0.62 },
  { id: 'corner_sw', label: 'Pojok Barat Daya', shortLabel: 'Pojok BD', nx: -0.62, nz: 0.62 },
  { id: 'corner_se', label: 'Pojok Timur Daya', shortLabel: 'Pojok TD', nx: 0.62, nz: 0.62 },
  { id: 'edge_n', label: 'Samping Utara', shortLabel: 'Utara', nx: 0, nz: -0.66 },
  { id: 'edge_s', label: 'Samping Selatan', shortLabel: 'Selatan', nx: 0, nz: 0.66 },
  { id: 'edge_w', label: 'Samping Barat', shortLabel: 'Barat', nx: -0.66, nz: 0 },
  { id: 'edge_e', label: 'Samping Timur', shortLabel: 'Timur', nx: 0.66, nz: 0 },
];

export interface BattleSettings {
  active: boolean;
  targetRoblox: boolean;
  targetCars: boolean;
  targetMonsters: boolean;
  targetGanks: boolean;
  mutualFire: boolean; // saling tembak
  wideSpread: boolean; // menyebar di seluruh luas map
  sniperMode: boolean; // mode sniper jarak jauh
  cameraPreset: BattleCameraPreset;
  arenaZone: BattleZoneId; // pilih pojok/samping/tengah atau acak biar konten YT tidak duplikat
  activeZoneId?: ConcreteBattleZoneId;
  activeZoneLabel?: string;
  zoneVersion?: number;
  rivalCount: number;
  monsterCount: number;
  gankCount: number;
  fireRateMult: number;
}

export const DEFAULT_BATTLE_SETTINGS: BattleSettings = {
  active: false,
  targetRoblox: true,
  targetCars: true,
  targetMonsters: true,
  targetGanks: true,
  mutualFire: true,
  wideSpread: true,
  sniperMode: false,
  cameraPreset: 'wide',
  arenaZone: 'random',
  rivalCount: 4,
  monsterCount: 2,
  gankCount: 3,
  fireRateMult: 1.0,
};

export interface BattleHudState {
  active: boolean;
  heroName: string;
  heroHpPct: number;
  heroKos: number;
  monsterKos: number;
  gankKos: number;
  carKos: number;
  deaths: number;
  rivalAliveCount: number;
  monsterAliveCount: number;
  gankAliveCount: number;
  activeTargetName: string | null;
  lastEvent: string | null;
  sniperActive: boolean;
  sniperDistanceM: number | null;
  cameraPreset: BattleCameraPreset;
  zoneLabel?: string;
}

export type BattleMoveMode = 'chase' | 'roam_fire' | 'retreat_fire';

export interface BattleAgentState {
  targetId: string | null;
  patrolX: number;
  patrolZ: number;
  strafeDir: 1 | -1;
  retargetAt: number;
  lastShotAt: number;
  strafeSwitchAt: number;
  moveMode?: BattleMoveMode;
  roamSwitchAt?: number;
  hp: number; // 0..1
  respawnAt: number | null;
}

export interface BattleTargetCandidate {
  id: string;
  assetId: string;
  interaction: string;
  name: string;
  x: number;
  y: number;
  z: number;
  alive: boolean;
  isMainHero: boolean;
}

export interface BattleMoveResult {
  x: number;
  z: number;
  rotationY: number;
  aimYaw: number;
  speed: number;
  distToTarget: number;
  shouldShoot: boolean;
}

export const RIVAL_ROBLOX_WEAPONS: WeaponArchetype[] = [
  'bazoka_blok',
  'twin_plasma',
  'dual_mg',
  'laser_beam',
  'heat_missile',
  'air_rocket',
];

export const RIVAL_ROBLOX_COLORS = [
  '#ef4444',
  '#3b82f6',
  '#a855f7',
  '#f97316',
  '#10b981',
  '#ec4899',
];

export const MONSTER_COLORS = [
  '#7f1d1d',
  '#4c1d95',
  '#14532d',
  '#1f2937',
  '#831843',
];

export const GANK_MOTOR_COLORS = [
  '#f97316',
  '#dc2626',
  '#06b6d4',
  '#eab308',
  '#a855f7',
  '#22c55e',
];

export const BATTLE_HERO_MAX_HP_SCALE = 30;
export const BATTLE_HERO_DAMAGE_MULT = 30;
export const BATTLE_MONSTER_MAX_HP_SCALE = 1.9;
export const BATTLE_GANK_MAX_HP_SCALE = 1.15;
export const BATTLE_RIVAL_RESPAWN_SEC = 3.8;
export const BATTLE_HERO_RESPAWN_SEC = 1.8;

export function isRobloxCharacter(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return obj?.assetId === 'roblox_avatar';
}

export function isMonsterAsset(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return obj?.assetId === 'monster_titan';
}

export function isGankMotorAsset(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return obj?.assetId === 'gank_motor';
}

export function isBattleCombatant(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return isRobloxCharacter(obj) || isMonsterAsset(obj) || isGankMotorAsset(obj);
}

export function computeBattleArenaLimit(terrainSize: number, wideSpread = true): number {
  const halfSafe = Math.max(48, terrainSize / 2 - 14);
  return wideSpread ? halfSafe : Math.min(62, halfSafe);
}

/** Resolve a requested battle zone, avoiding repeating the previous zone when set to 'random' */
export function resolveBattleZone(
  requested: BattleZoneId,
  excludeZoneId?: ConcreteBattleZoneId | null,
  seed?: number,
): BattleZoneDef {
  if (requested !== 'random') {
    return BATTLE_ZONES.find((z) => z.id === requested) ?? BATTLE_ZONES[0];
  }
  const pool = excludeZoneId ? BATTLE_ZONES.filter((z) => z.id !== excludeZoneId) : BATTLE_ZONES;
  const r =
    seed !== undefined
      ? Math.abs(Math.sin(seed * 91.3458) * 47453.5453) % 1
      : Math.random();
  return pool[Math.floor(r * pool.length) % pool.length];
}

/** Compute world-space (x, z) anchor for a chosen battle zone with optional subtle variation */
export function computeBattleZoneAnchor(
  zoneId: ConcreteBattleZoneId,
  arenaLimit: number,
  jitterSeed?: number,
): { x: number; z: number } {
  const def = BATTLE_ZONES.find((z) => z.id === zoneId) ?? BATTLE_ZONES[0];
  const safeLim = Math.max(30, arenaLimit - 12);
  let jx = 0;
  let jz = 0;
  if (jitterSeed !== undefined) {
    const r1 = (Math.sin(jitterSeed * 12.9898) * 43758.5453) % 1;
    const r2 = (Math.sin((jitterSeed + 7.3) * 78.233) * 43758.5453) % 1;
    jx = ((r1 < 0 ? r1 + 1 : r1) - 0.5) * safeLim * 0.16;
    jz = ((r2 < 0 ? r2 + 1 : r2) - 0.5) * safeLim * 0.16;
  }
  return {
    x: Math.max(-safeLim, Math.min(safeLim, def.nx * arenaLimit + jx)),
    z: Math.max(-safeLim, Math.min(safeLim, def.nz * arenaLimit + jz)),
  };
}

export function hashBattleId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Deterministic varied weapon choice for rival Roblox NPCs so mutual firefights feel lively */
export function pickRivalWeaponId(agentId: string): WeaponArchetype {
  return RIVAL_ROBLOX_WEAPONS[hashBattleId(agentId) % RIVAL_ROBLOX_WEAPONS.length];
}

export function pickRandomPatrolPoint(seed: number, arenaLimit: number): { x: number; z: number } {
  const safeLim = Math.max(24, arenaLimit);
  const angle = Math.sin(seed * 12.9898) * 43758.5453;
  const fracA = angle - Math.floor(angle);
  const radHash = Math.sin((seed + 17.3) * 78.233) * 43758.5453;
  const fracR = radHash - Math.floor(radHash);
  const theta = fracA * Math.PI * 2;
  const r = safeLim * (0.2 + fracR * 0.72);
  return {
    x: Math.cos(theta) * r,
    z: Math.sin(theta) * r,
  };
}

/**
 * Spread spawned fighters (Rival Roblox, Monster, Gank Motor) widely across the entire map!
 * Avoids clustering near the hero or spawning on top of existing positions.
 */
export function computeBattleSpawnPositions(
  heroPos: Vec3,
  count: number,
  arenaLimit: number,
  opts?: {
    palette?: readonly string[];
    angleOffset?: number;
    minRadiusRatio?: number;
    maxRadiusRatio?: number;
    minSeparation?: number;
    existingPoints?: ReadonlyArray<{ x: number; z: number }>;
    centerOverride?: { x: number; z: number };
  },
): Array<{ x: number; z: number; color: string }> {
  const safeCount = Math.max(0, Math.min(16, count));
  const safeLim = Math.max(30, arenaLimit - 6);
  const palette = opts?.palette ?? RIVAL_ROBLOX_COLORS;
  const angleOffset = opts?.angleOffset ?? 0.55;
  const minR = safeLim * (opts?.minRadiusRatio ?? (opts?.centerOverride ? 0.18 : 0.34));
  const maxR = safeLim * (opts?.maxRadiusRatio ?? (opts?.centerOverride ? 0.58 : 0.86));
  const minSep = opts?.minSeparation ?? Math.max(18, safeLim * 0.19);
  const taken: Array<{ x: number; z: number }> = [
    { x: heroPos.x, z: heroPos.z },
    ...(opts?.existingPoints ?? []),
  ];

  const anchorX = opts?.centerOverride ? opts.centerOverride.x : safeLim >= 70 ? 0 : heroPos.x;
  const anchorZ = opts?.centerOverride ? opts.centerOverride.z : safeLim >= 70 ? 0 : heroPos.z;

  const out: Array<{ x: number; z: number; color: string }> = [];
  const goldenAngle = 2.399963229728653;

  for (let i = 0; i < safeCount; i++) {
    let chosenX = 0;
    let chosenZ = 0;
    let placed = false;

    for (let attempt = 0; attempt < 18; attempt++) {
      const idx = i + attempt * 0.37;
      const theta = angleOffset + idx * goldenAngle + (i / Math.max(1, safeCount)) * Math.PI * 1.1;
      const ringFrac = ((i * 0.6180339 + attempt * 0.29) % 1 + 1) % 1;
      const r = minR + ringFrac * Math.max(12, maxR - minR);
      const cx = anchorX + Math.cos(theta) * r;
      const cz = anchorZ + Math.sin(theta) * r;
      const rx = Math.max(-safeLim, Math.min(safeLim, cx));
      const rz = Math.max(-safeLim, Math.min(safeLim, cz));

      const requiredSep = attempt < 8 ? minSep : minSep * 0.55;
      const farEnough = taken.every((p) => Math.hypot(p.x - rx, p.z - rz) >= requiredSep);
      if (farEnough || attempt === 17) {
        chosenX = rx;
        chosenZ = rz;
        placed = true;
        break;
      }
    }

    if (placed) {
      taken.push({ x: chosenX, z: chosenZ });
      out.push({
        x: chosenX,
        z: chosenZ,
        color: palette[i % palette.length],
      });
    }
  }
  return out;
}

/**
 * Pick a combat target for a Roblox fighter, Monster Titan, or Motor Gank rider.
 * Supports wide-map hunting across long distances!
 */
export function pickBattleTarget(
  self: BattleTargetCandidate,
  candidates: readonly BattleTargetCandidate[],
  settings: BattleSettings,
  seed: number,
  currentTargetId: string | null = null,
  arenaLimit = 106,
  preferNearest = false,
): BattleTargetCandidate | null {
  const pool = candidates.filter((c) => {
    if (c.id === self.id || !c.alive) return false;
    const isRoblox = c.assetId === 'roblox_avatar';
    const isMonster = c.assetId === 'monster_titan';
    const isGank = c.assetId === 'gank_motor';
    const isVeh = (c.interaction === 'vehicle' || c.interaction === 'aircraft') && !isGank;

    if (!self.isMainHero) {
      if (!settings.mutualFire) return false;
      // Same faction avoids only focusing on self, but rivals/monsters/ganks love fighting hero + rival factions + cars!
      if (isRoblox) return true;
      if (isMonster) return settings.targetMonsters;
      if (isGank) return settings.targetGanks;
      if (isVeh && settings.targetCars) return true;
      return false;
    }

    if (isRoblox && settings.targetRoblox) return true;
    if (isMonster && settings.targetMonsters) return true;
    if (isGank && settings.targetGanks) return true;
    if (isVeh && settings.targetCars) return true;
    return false;
  });

  if (pool.length === 0) return null;

  const lockRange = preferNearest ? Math.max(180, arenaLimit * 1.9) : Math.max(58, arenaLimit * 0.92);
  if (currentTargetId) {
    const existing = pool.find((c) => c.id === currentTargetId);
    if (existing) {
      const d = Math.hypot(existing.x - self.x, existing.z - self.z);
      if (d < lockRange) return existing;
    }
  }

  if (preferNearest) {
    let closest = pool[0];
    let closestDist = Infinity;
    for (let i = 0; i < pool.length; i++) {
      const c = pool[i];
      const d = Math.hypot(c.x - self.x, c.z - self.z);
      if (d < closestDist) {
        closestDist = d;
        closest = c;
      }
    }
    return closest;
  }

  let best: BattleTargetCandidate = pool[0];
  let bestScore = -Infinity;
  const maxDistScale = Math.max(70, arenaLimit * 1.45);
  for (let i = 0; i < pool.length; i++) {
    const c = pool[i];
    const dist = Math.hypot(c.x - self.x, c.z - self.z);
    const pseudoRand = Math.sin((seed + i * 7.13 + hashBattleId(c.id)) * 1.618) * 0.5 + 0.5;
    let priorityBonus = 0;
    if (!self.isMainHero && c.isMainHero) {
      // Keep mild attraction so squads don't all dogpile onto the hero in one single spot
      priorityBonus = 6;
    } else if (c.assetId === 'monster_titan' && self.assetId !== 'monster_titan') {
      priorityBonus = 13;
    } else if (c.assetId === 'gank_motor' && self.assetId !== 'gank_motor') {
      priorityBonus = 12;
    } else if (c.assetId === 'roblox_avatar') {
      priorityBonus = 11;
    } else {
      priorityBonus = 7;
    }
    const distScore = Math.max(0, maxDistScale - dist) * 0.34;
    const randBoost = pseudoRand * 64;
    const score = distScore + priorityBonus + randBoost;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

/** Single shared aim height so sniper camera, laser sight, and shot ray always converge dead-center */
export function computeSniperAimPoint(targetPos: Vec3, isMonster: boolean): Vec3 {
  return {
    x: targetPos.x,
    y: targetPos.y + (isMonster ? 2.5 : 1.35),
    z: targetPos.z,
  };
}

/**
 * Exact 9:16 Shorts camera focus solver: keeps the main hero strictly dead-center inside
 * the narrow vertical crop across wide/top/follow presets without clamping behind at map corners.
 */
export function computeShortsFocusCamera(
  heroPos: Vec3,
  heroYaw: number,
  preset: BattleCameraPreset,
  mapSize: number,
  azimuthRad: number,
): { camPos: Vec3; lookAt: Vec3; fov: number } {
  const safeMap = Math.max(180, mapSize);
  const lookAt: Vec3 = { x: heroPos.x, y: heroPos.y + (preset === 'top' ? 0.5 : 1.9), z: heroPos.z };
  if (preset === 'top') {
    return {
      camPos: { x: heroPos.x, y: Math.max(92, safeMap * 0.42), z: heroPos.z + Math.max(14, safeMap * 0.06) },
      lookAt,
      fov: 54,
    };
  }
  if (preset === 'follow') {
    const fwdX = -Math.sin(heroYaw);
    const fwdZ = -Math.cos(heroYaw);
    return {
      camPos: { x: heroPos.x - fwdX * 16.5, y: heroPos.y + 6.2, z: heroPos.z - fwdZ * 16.5 },
      lookAt,
      fov: 52,
    };
  }
  // 'wide' in 9:16 Shorts: centered right on hero with elevated panoramic perspective
  const wideDist = Math.max(42, safeMap * 0.21);
  const wideH = Math.max(30, safeMap * 0.145);
  return {
    camPos: {
      x: heroPos.x + Math.sin(azimuthRad) * wideDist,
      y: Math.max(wideH, heroPos.y + wideH * 0.85),
      z: heroPos.z + Math.cos(azimuthRad) * wideDist,
    },
    lookAt,
    fov: 54,
  };
}

function wrapAngleRad(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

/**
 * Dynamic full-map run-and-gun combat steering:
 * - 'chase': sprints across the map toward target, flanks widely at mid range, breaks away if too close
 * - 'roam_fire': sprints toward a far distant patrol point across another corner/edge while firing at target
 * - 'retreat_fire': breaks contact and sprints AWAY across open ground while firing back over the shoulder
 * - Forward convention matches FLOW-ANIMATION: (-sin(yaw), 0, -cos(yaw))
 */
export function computeBattleMovement(
  selfPos: Vec3,
  selfYaw: number,
  targetPos: Vec3 | null,
  patrolPos: { x: number; z: number },
  strafeDir: 1 | -1,
  cruiseSpeed: number,
  dt: number,
  arenaLimit: number,
  shootRange = 46,
  moveMode: BattleMoveMode = 'chase',
): BattleMoveResult {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const lim = Math.max(20, arenaLimit);

  if (!targetPos) {
    const dx = patrolPos.x - selfPos.x;
    const dz = patrolPos.z - selfPos.z;
    const dist = Math.hypot(dx, dz);
    const desiredYaw = dist > 0.5 ? Math.atan2(-dx, -dz) : selfYaw;
    const dYaw = wrapAngleRad(desiredYaw - selfYaw);
    const nextYaw = selfYaw + Math.max(-4.5 * safeDt, Math.min(4.5 * safeDt, dYaw));
    const speed = dist > 1.5 ? cruiseSpeed * 1.05 : 0;
    const nx = Math.max(-lim, Math.min(lim, selfPos.x - Math.sin(nextYaw) * speed * safeDt));
    const nz = Math.max(-lim, Math.min(lim, selfPos.z - Math.cos(nextYaw) * speed * safeDt));
    return {
      x: nx,
      z: nz,
      rotationY: nextYaw,
      aimYaw: desiredYaw,
      speed,
      distToTarget: Infinity,
      shouldShoot: false,
    };
  }

  const dx = targetPos.x - selfPos.x;
  const dz = targetPos.z - selfPos.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const toX = dx / dist;
  const toZ = dz / dist;
  const rightX = -toZ * strafeDir;
  const rightZ = toX * strafeDir;

  const px = patrolPos.x - selfPos.x;
  const pz = patrolPos.z - selfPos.z;
  const pDist = Math.hypot(px, pz) || 1;
  const toPatrolX = px / pDist;
  const toPatrolZ = pz / pDist;

  let moveX = 0;
  let moveZ = 0;
  let desiredSpeed = cruiseSpeed;

  if (moveMode === 'roam_fire') {
    // Run fast to a distant map zone while keeping sideways action
    moveX = toPatrolX * 0.88 + rightX * 0.25;
    moveZ = toPatrolZ * 0.88 + rightZ * 0.25;
    desiredSpeed = cruiseSpeed * 1.28;
  } else if (moveMode === 'retreat_fire') {
    // Sprint AWAY from target toward open ground while firing back
    moveX = -toX * 0.72 + toPatrolX * 0.35 + rightX * 0.35;
    moveZ = -toZ * 0.72 + toPatrolZ * 0.35 + rightZ * 0.35;
    desiredSpeed = cruiseSpeed * 1.32;
  } else if (dist > 28) {
    moveX = toX + rightX * 0.28;
    moveZ = toZ + rightZ * 0.28;
    desiredSpeed = cruiseSpeed * 1.24;
  } else if (dist > 14) {
    moveX = rightX * 0.88 + toPatrolX * 0.32;
    moveZ = rightZ * 0.88 + toPatrolZ * 0.32;
    desiredSpeed = cruiseSpeed * 1.06;
  } else {
    // Break contact aggressively when too close so nobody stacks in one spot
    moveX = -toX * 0.85 + rightX * 0.55;
    moveZ = -toZ * 0.85 + rightZ * 0.55;
    desiredSpeed = cruiseSpeed * 1.18;
  }

  const moveLen = Math.hypot(moveX, moveZ) || 1;
  moveX /= moveLen;
  moveZ /= moveLen;

  const nx = Math.max(-lim, Math.min(lim, selfPos.x + moveX * desiredSpeed * safeDt));
  const nz = Math.max(-lim, Math.min(lim, selfPos.z + moveZ * desiredSpeed * safeDt));

  const aimYaw = Math.atan2(-toX, -toZ);
  const dYaw = wrapAngleRad(aimYaw - selfYaw);
  const nextYaw = selfYaw + Math.max(-6.8 * safeDt, Math.min(6.8 * safeDt, dYaw));
  const facingAligned = Math.abs(wrapAngleRad(aimYaw - nextYaw)) < 0.75;

  return {
    x: nx,
    z: nz,
    rotationY: nextYaw,
    aimYaw,
    speed: desiredSpeed,
    distToTarget: dist,
    shouldShoot: dist <= shootRange && dist >= 2.2 && facingAligned,
  };
}

/** Apply HP damage to a battle combatant with KO detection and auto-respawn timer */
export function applyBattleDamage(
  prevHp: number,
  alreadyRespawning: boolean,
  rawDamage: number,
  nowSec: number,
  respawnDelaySec: number,
  isHero = false,
  hpScaleOverride?: number,
): { nextHp: number; justKo: boolean; respawnAt: number | null } {
  if (alreadyRespawning) {
    return { nextHp: 0, justKo: false, respawnAt: nowSec + respawnDelaySec };
  }
  const scale = hpScaleOverride ?? (isHero ? BATTLE_HERO_MAX_HP_SCALE : 1);
  const scaledDmg = rawDamage / Math.max(0.5, scale);
  const nextHp = Math.max(0, Math.min(1, prevHp - Math.max(0, scaledDmg)));
  if (nextHp <= 0.001) {
    return { nextHp: 0, justKo: true, respawnAt: nowSec + respawnDelaySec };
  }
  return { nextHp, justKo: false, respawnAt: null };
}

/** Compute slight upward pitch compensation for gravity-affected projectiles */
export function computeAimPitch(
  fromPos: Vec3,
  toPos: Vec3,
  gravity: number,
  speed: number,
): number {
  const dx = toPos.x - fromPos.x;
  const dz = toPos.z - fromPos.z;
  const horizDist = Math.hypot(dx, dz) || 1;
  const dy = toPos.y - fromPos.y;
  const flightT = speed > 1 ? Math.min(1.6, horizDist / speed) : 0;
  const leadY = dy + 0.5 * gravity * flightT * flightT * 0.65;
  const pitch = Math.atan2(leadY, horizDist);
  return Math.max(-0.55, Math.min(0.65, pitch));
}
