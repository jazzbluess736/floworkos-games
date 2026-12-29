import type { SceneObject, TimeOfDay, Vec3 } from './types.ts';
import type { WeaponArchetype } from './weapons.ts';
import type { SceneThemeEffect } from './studioPro.ts';
import type {
  BattleEventBadge,
  BattleKillFeedEntry,
  BattleMinimapBlip,
  BattleWeaponHudInfo,
} from './battleHud.ts';

export type BattleCameraPreset = 'wide' | 'top' | 'follow' | 'sniper';
export type BattleDirectorAngle = 'wide' | 'follow' | 'sniper' | 'closeup';
export type BattleDirectorPhase = 'focus' | 'discover';
export type BattleMode = 'ffa' | 'team' | 'boss' | 'chase';
export type HeroSkinId = 'neon' | 'gold' | 'fire' | 'shadow' | 'cyber';

export interface HeroSkinPreset {
  id: HeroSkinId;
  color: string;
  auraColor: string;
  trailColor: string;
}

export const HERO_SKIN_PRESETS: readonly HeroSkinPreset[] = [
  { id: 'neon', color: '#22d3ee', auraColor: '#06b6d4', trailColor: '#67e8f9' },
  { id: 'gold', color: '#facc15', auraColor: '#f59e0b', trailColor: '#fde047' },
  { id: 'fire', color: '#f97316', auraColor: '#ef4444', trailColor: '#fb923c' },
  { id: 'shadow', color: '#6366f1', auraColor: '#a855f7', trailColor: '#c084fc' },
  { id: 'cyber', color: '#10b981', auraColor: '#34d399', trailColor: '#6ee7b7' },
];

export const BATTLE_FOCUS_MIN_SEC = 5;
export const BATTLE_FOCUS_MAX_SEC = 12;
export const BATTLE_DISCOVER_MIN_SEC = 2;
export const BATTLE_DISCOVER_MAX_SEC = 4;

export interface BattleDirectorState {
  phase: BattleDirectorPhase;
  angle: BattleDirectorAngle;
  phaseEndsAt: number;
  lastCutAt: number;
  durationSec: number;
  orbitDir: 1 | -1;
}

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
  battleMode?: BattleMode;
  autoDirector?: boolean;
  waveMode?: boolean;
  waveNumber?: number;
  killCamSlowMo?: boolean;
  spawnCoverProps?: boolean;
  airDrops?: boolean;
  airstrikeMode?: boolean;
  ragdollKo?: boolean;
  openingHook?: boolean;
  heroSkin?: HeroSkinId;
  heroUsername?: string;
  showBattleHud?: boolean;
  recordDurationSec?: number;
  recordLoop?: boolean;
  recordFormat?: 'mp4' | 'webm';
  autoDownload?: boolean;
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
  battleMode: 'ffa',
  autoDirector: false,
  waveMode: false,
  waveNumber: 1,
  killCamSlowMo: true,
  spawnCoverProps: true,
  airDrops: true,
  airstrikeMode: true,
  ragdollKo: true,
  openingHook: true,
  heroUsername: '',
  showBattleHud: true,
  recordDurationSec: 59,
  recordLoop: false,
  recordFormat: 'mp4',
  autoDownload: true,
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
  battleMode?: BattleMode;
  waveNumber?: number;
  autoDirector?: boolean;
  heroUsername?: string;
  totalKills?: number;
  showBattleHud?: boolean;
  /** Rich tactical game HUD telemetry (zero Indonesian text) */
  heroGhostHpPct?: number;
  compassDeg?: number;
  compassLabel?: 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
  weaponHud?: BattleWeaponHudInfo | null;
  minimapBlips?: BattleMinimapBlip[];
  killFeed?: BattleKillFeedEntry[];
  streakCount?: number;
  streakLabel?: string | null;
  activeEventBadge?: BattleEventBadge | null;
  zoneCode?: string;
  radarSweepDeg?: number;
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
  battleTeam?: 'hero' | 'enemy';
  isBoss?: boolean;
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
export const BATTLE_BOSS_MAX_HP_SCALE = 7.2;
export const BATTLE_BOSS_SCALE = 1.6;
export const BATTLE_GANK_MAX_HP_SCALE = 1.15;
export const BATTLE_RIVAL_RESPAWN_SEC = 3.8;
export const BATTLE_HERO_RESPAWN_SEC = 1.8;
export const BATTLE_BARREL_BLAST_RADIUS = 13.5;

export const HERO_SHORT_WEAPONS: readonly WeaponArchetype[] = [
  'sniper_rail',
  'bazoka_blok',
  'heat_missile',
  'laser_beam',
  'twin_plasma',
  'dual_mg',
  'air_rocket',
];

export const ALLY_ROBLOX_COLORS = ['#0ea5e9', '#10b981', '#22d3ee', '#34d399'];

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
  const mode: BattleMode = settings.battleMode ?? 'ffa';
  const selfTeam = self.isMainHero ? 'hero' : (self.battleTeam ?? (mode === 'team' ? 'enemy' : undefined));

  const pool = candidates.filter((c) => {
    if (c.id === self.id || !c.alive) return false;
    const isRoblox = c.assetId === 'roblox_avatar';
    const isMonster = c.assetId === 'monster_titan';
    const isGank = c.assetId === 'gank_motor';
    const isVeh = (c.interaction === 'vehicle' || c.interaction === 'aircraft') && !isGank;

    if (mode === 'team') {
      const cTeam = c.isMainHero ? 'hero' : c.battleTeam;
      // Zero friendly fire in Team War
      if (selfTeam && cTeam && selfTeam === cTeam) return false;
      if (selfTeam === 'hero') {
        if (isMonster) return true;
        if (isGank) return true;
        if (isRoblox && cTeam !== 'hero') return true;
        if (isVeh && settings.targetCars) return true;
        return false;
      }
      if (!settings.mutualFire) return false;
      if (cTeam === 'hero') return true;
      if (isVeh && settings.targetCars) return true;
      return false;
    }

    if (mode === 'chase') {
      if (self.isMainHero) {
        return isMonster || isGank || isRoblox;
      }
      if (!settings.mutualFire) return false;
      return c.isMainHero;
    }

    if (mode === 'boss') {
      if (self.isMainHero) {
        if (c.isBoss) return true;
        if (isMonster && settings.targetMonsters) return true;
        if (isGank && settings.targetGanks) return true;
        if (isRoblox && settings.targetRoblox) return true;
        if (isVeh && settings.targetCars) return true;
        return false;
      }
      if (!settings.mutualFire) return false;
      if (self.isBoss) return c.isMainHero || (isVeh && settings.targetCars);
      return c.isMainHero || (isVeh && settings.targetCars);
    }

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

  // In Boss duel, hero prioritizes live boss immediately
  if (mode === 'boss' && self.isMainHero) {
    const boss = pool.find((c) => c.isBoss);
    if (boss) return boss;
  }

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
    if (c.isBoss) {
      priorityBonus = 28;
    } else if (!self.isMainHero && c.isMainHero) {
      // Keep mild attraction so squads don't all dogpile onto the hero in one single spot
      priorityBonus = mode === 'team' ? 18 : 6;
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
      camPos: { x: heroPos.x - fwdX * 11.5, y: heroPos.y + 4.4, z: heroPos.z - fwdZ * 11.5 },
      lookAt,
      fov: 48,
    };
  }
  // 'wide' (Auto Discover) in 9:16 Shorts: sweeping mid-range drone shot keeping hero dead-center & large enough to read
  const wideDist = Math.max(24, safeMap * 0.12);
  const wideH = Math.max(15, safeMap * 0.075);
  return {
    camPos: {
      x: heroPos.x + Math.sin(azimuthRad) * wideDist,
      y: Math.max(wideH, heroPos.y + wideH * 0.8),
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

function seededUnit(seed: number): number {
  const v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * Pick a randomized duration for Auto-Director phases:
 * - 'focus': random 5–12 seconds (min 5s on hero / sniper / closeup action)
 * - 'discover': random 2–4 seconds (snappy sweeping arena reveal)
 */
export function pickDirectorPhaseDuration(phase: BattleDirectorPhase, seed: number): number {
  const r = seededUnit(seed);
  if (phase === 'focus') {
    return BATTLE_FOCUS_MIN_SEC + r * (BATTLE_FOCUS_MAX_SEC - BATTLE_FOCUS_MIN_SEC);
  }
  return BATTLE_DISCOVER_MIN_SEC + r * (BATTLE_DISCOVER_MAX_SEC - BATTLE_DISCOVER_MIN_SEC);
}

/**
 * Advance the dynamic randomized Auto-Director state machine:
 * - Alternates between Focus (5–12s random: sniper / follow / closeup) and Auto Discover (2–4s random: sweeping wide)
 * - Cuts briefly to dramatic closeup right after a hero KO
 */
export function stepAutoDirectorState(
  prev: BattleDirectorState | null,
  nowSec: number,
  lastKoAgoSec = 999,
  hasTarget = true,
  seed = nowSec,
): BattleDirectorState {
  if (!prev) {
    const startDur = pickDirectorPhaseDuration('focus', seed + 1.7);
    const startAngle: BattleDirectorAngle =
      hasTarget && seededUnit(seed + 4.3) > 0.45 ? 'sniper' : 'follow';
    return {
      phase: 'focus',
      angle: startAngle,
      phaseEndsAt: nowSec + startDur,
      lastCutAt: nowSec,
      durationSec: startDur,
      orbitDir: seededUnit(seed + 9.1) > 0.5 ? 1 : -1,
    };
  }

  // Dramatic brief closeup cut right after a KO
  if (lastKoAgoSec >= 0 && lastKoAgoSec < 1.35) {
    return {
      ...prev,
      angle: 'closeup',
    };
  }

  // Stay in current phase until randomized timer expires
  if (nowSec < prev.phaseEndsAt) {
    // Restore active phase angle once KO closeup expires
    if (prev.angle === 'closeup') {
      const restored: BattleDirectorAngle =
        prev.phase === 'discover'
          ? 'wide'
          : hasTarget && seededUnit(seed + 2.9) > 0.5
            ? 'sniper'
            : 'follow';
      return { ...prev, angle: restored };
    }
    return prev;
  }

  // Flip Focus (5–12s) <-> Auto Discover (2–4s)
  const nextPhase: BattleDirectorPhase = prev.phase === 'focus' ? 'discover' : 'focus';
  const nextDur = pickDirectorPhaseDuration(nextPhase, seed + 13.7);
  let nextAngle: BattleDirectorAngle;
  if (nextPhase === 'discover') {
    nextAngle = 'wide';
  } else {
    const roll = seededUnit(seed + 21.3);
    nextAngle = hasTarget && roll > 0.48 ? 'sniper' : 'follow';
  }
  return {
    phase: nextPhase,
    angle: nextAngle,
    phaseEndsAt: nowSec + nextDur,
    lastCutAt: nowSec,
    durationSec: nextDur,
    orbitDir: seededUnit(seed + 31.7) > 0.5 ? 1 : -1,
  };
}

/** Convenience wrapper returning the active angle for a given timestamp */
export function pickAutoDirectorPreset(
  elapsedSec: number,
  _cycleSec = 4.2,
  lastKoAgoSec = 999,
  hasTarget = true,
): BattleDirectorAngle {
  if (lastKoAgoSec >= 0 && lastKoAgoSec < 1.35) {
    return 'closeup';
  }
  // Simulate deterministic alternating focus(5-12s) / discover(2-4s) timeline
  let t = 0;
  let stepIdx = 0;
  let state: BattleDirectorState | null = null;
  while (stepIdx < 64) {
    state = stepAutoDirectorState(state, t, 999, hasTarget, stepIdx * 7.31 + 1.9);
    if (elapsedSec < state.phaseEndsAt) return state.angle;
    t = state.phaseEndsAt;
    stepIdx += 1;
  }
  return state?.angle ?? 'follow';
}

export interface WaveConfig {
  wave: number;
  rivals: number;
  ganks: number;
  monsters: number;
  spawnBoss: boolean;
  bossScale: number;
  bossHpScale: number;
}

/** Escalating Wave config: Wave 1 (Rivals) -> Wave 2 (+ Gank & Monster) -> Wave 3 (Boss Monster) */
export function computeWaveConfig(waveNum: number): WaveConfig {
  const safeWave = Math.max(1, Math.floor(waveNum));
  const tier = ((safeWave - 1) % 3) + 1;
  const loopBonus = Math.floor((safeWave - 1) / 3);
  if (tier === 1) {
    return {
      wave: safeWave,
      rivals: Math.min(8, 4 + loopBonus),
      ganks: loopBonus > 0 ? Math.min(4, loopBonus) : 0,
      monsters: 0,
      spawnBoss: false,
      bossScale: BATTLE_BOSS_SCALE,
      bossHpScale: BATTLE_BOSS_MAX_HP_SCALE,
    };
  }
  if (tier === 2) {
    return {
      wave: safeWave,
      rivals: Math.min(6, 2 + loopBonus),
      ganks: Math.min(6, 4 + loopBonus),
      monsters: Math.min(3, 1 + loopBonus),
      spawnBoss: false,
      bossScale: BATTLE_BOSS_SCALE,
      bossHpScale: BATTLE_BOSS_MAX_HP_SCALE,
    };
  }
  return {
    wave: safeWave,
    rivals: Math.min(4, 1 + loopBonus),
    ganks: Math.min(4, 2 + loopBonus),
    monsters: 0,
    spawnBoss: true,
    bossScale: BATTLE_BOSS_SCALE + Math.min(0.4, loopBonus * 0.12),
    bossHpScale: BATTLE_BOSS_MAX_HP_SCALE + loopBonus * 1.4,
  };
}

export interface ArenaCoverPropSpec {
  kind: 'barrier' | 'barrel';
  x: number;
  z: number;
  rotationY: number;
}

/** Deterministic tactical cover barricades & explosive red barrels around the active battle zone */
export function computeArenaCoverLayout(
  anchor: { x: number; z: number },
  arenaLimit: number,
  seed = 1,
): ArenaCoverPropSpec[] {
  const safeLim = Math.max(28, arenaLimit - 8);
  const clamp = (v: number) => Math.max(-safeLim, Math.min(safeLim, v));
  const out: ArenaCoverPropSpec[] = [];
  const baseAngle = ((Math.sin(seed * 19.73) * 43758.5453) % 1) * Math.PI * 2;

  // 4 concrete cover barricades spaced clearly outside hero spawn
  for (let i = 0; i < 4; i++) {
    const a = baseAngle + (i / 4) * Math.PI * 2;
    const r = 16 + (i % 2) * 8;
    const x = clamp(anchor.x + Math.cos(a) * r);
    const z = clamp(anchor.z + Math.sin(a) * r);
    out.push({ kind: 'barrier', x, z, rotationY: -a + Math.PI / 2 });
  }

  // 6 explosive red barrels arranged in juicy pairs/arcs for chain detonations
  for (let i = 0; i < 6; i++) {
    const a = baseAngle + 0.42 + (i / 6) * Math.PI * 2;
    const r = i % 2 === 0 ? 19 : 29;
    const x = clamp(anchor.x + Math.cos(a) * r);
    const z = clamp(anchor.z + Math.sin(a) * r);
    out.push({ kind: 'barrel', x, z, rotationY: 0 });
  }
  return out;
}

/** Find nearby barrels/targets caught in an explosive barrel's chain-detonation radius */
export function findChainExplosionTargets<T extends { id: string; x: number; y: number; z: number }>(
  origin: Vec3,
  candidates: readonly T[],
  radius = BATTLE_BARREL_BLAST_RADIUS,
  excludeId?: string,
): T[] {
  const r2 = radius * radius;
  return candidates.filter((c) => {
    if (excludeId && c.id === excludeId) return false;
    const dx = c.x - origin.x;
    const dy = c.y - origin.y;
    const dz = c.z - origin.z;
    return dx * dx + dy * dy + dz * dz <= r2;
  });
}

export interface OneClickShortConfig {
  zone: BattleZoneDef;
  timeOfDay: TimeOfDay;
  weatherEffect: SceneThemeEffect;
  heroWeaponId: WeaponArchetype;
  battleMode: BattleMode;
  heroSkin: HeroSkinPreset;
}

/** Pick a hero skin & glowing aura preset avoiding repeating previous skin */
export function pickHeroSkin(seed: number, excludeSkinId?: HeroSkinId | null): HeroSkinPreset {
  const pool = excludeSkinId ? HERO_SKIN_PRESETS.filter((s) => s.id !== excludeSkinId) : HERO_SKIN_PRESETS;
  const idx = Math.floor(seededUnit(seed + 41.9) * pool.length) % pool.length;
  return pool[idx];
}

/** One-click Shorts preset generator: non-repeating zone, mood lighting, weather, skin, mode, and hero weapon */
export function buildOneClickShortConfig(
  seed: number,
  excludeZoneId?: ConcreteBattleZoneId | null,
  excludeSkinId?: HeroSkinId | null,
): OneClickShortConfig {
  const pick = (offset: number, len: number) => {
    const v = Math.abs(Math.sin((seed + offset) * 53.719) * 43758.5453) % 1;
    return Math.floor(v * len) % len;
  };
  const zone = resolveBattleZone('random', excludeZoneId, seed);
  const tods: TimeOfDay[] = ['siang', 'sore', 'senja', 'malam'];
  const effects: SceneThemeEffect[] = ['none', 'storm', 'neon_party', 'rainbow_rain', 'snow'];
  const modes: BattleMode[] = ['ffa', 'team', 'boss', 'chase'];
  return {
    zone,
    timeOfDay: tods[pick(3.1, tods.length)],
    weatherEffect: effects[pick(7.9, effects.length)],
    heroWeaponId: HERO_SHORT_WEAPONS[pick(11.4, HERO_SHORT_WEAPONS.length)],
    battleMode: modes[pick(17.2, modes.length)],
    heroSkin: pickHeroSkin(seed + 23.5, excludeSkinId),
  };
}

/** 4 distant corner-to-corner sprint checkpoints for Boss Chase mode */
export function computeChaseWaypoints(arenaLimit: number, seed = 1): Array<{ x: number; z: number }> {
  const lim = Math.max(40, arenaLimit * 0.78);
  const corners = [
    { x: -lim, z: -lim },
    { x: lim, z: -lim },
    { x: lim, z: lim },
    { x: -lim, z: lim },
  ];
  const shift = Math.floor(seededUnit(seed + 5.7) * corners.length) % corners.length;
  return [...corners.slice(shift), ...corners.slice(0, shift)];
}

/** Spawn point for a falling parachute Air Drop supply crate near the hero */
export function computeAirDropSpawn(
  heroPos: Vec3,
  arenaLimit: number,
  seed: number,
): { x: number; startY: number; z: number; color: string } {
  const safeLim = Math.max(24, arenaLimit - 12);
  const ang = seededUnit(seed + 3.7) * Math.PI * 2;
  const dist = 12 + seededUnit(seed + 9.2) * 16;
  const x = Math.max(-safeLim, Math.min(safeLim, heroPos.x + Math.cos(ang) * dist));
  const z = Math.max(-safeLim, Math.min(safeLim, heroPos.z + Math.sin(ang) * dist));
  const colors = ['#38bdf8', '#facc15', '#34d399', '#f472b6'];
  return {
    x,
    startY: heroPos.y + 34,
    z,
    color: colors[Math.floor(seededUnit(seed + 15.1) * colors.length) % colors.length],
  };
}

/** Choose dramatic meteor/airstrike ground target rings near enemy clusters */
export function computeAirstrikeTargets(
  enemyPositions: readonly Vec3[],
  heroPos: Vec3,
  arenaLimit: number,
  count = 3,
  seed = 1,
): Array<{ x: number; z: number; radius: number }> {
  const safeLim = Math.max(24, arenaLimit - 10);
  const out: Array<{ x: number; z: number; radius: number }> = [];
  const farEnemies = enemyPositions.filter((e) => Math.hypot(e.x - heroPos.x, e.z - heroPos.z) >= 12);
  for (let i = 0; i < count; i++) {
    if (farEnemies.length > 0) {
      const idx = Math.floor(seededUnit(seed + i * 7.3) * farEnemies.length) % farEnemies.length;
      const e = farEnemies[idx];
      const jx = (seededUnit(seed + i * 11.1) - 0.5) * 6;
      const jz = (seededUnit(seed + i * 13.7) - 0.5) * 6;
      out.push({
        x: Math.max(-safeLim, Math.min(safeLim, e.x + jx)),
        z: Math.max(-safeLim, Math.min(safeLim, e.z + jz)),
        radius: 6.5,
      });
    } else {
      const a = seededUnit(seed + i * 5.9) * Math.PI * 2;
      const r = 18 + seededUnit(seed + i * 8.4) * 18;
      out.push({
        x: Math.max(-safeLim, Math.min(safeLim, heroPos.x + Math.cos(a) * r)),
        z: Math.max(-safeLim, Math.min(safeLim, heroPos.z + Math.sin(a) * r)),
        radius: 6.5,
      });
    }
  }
  return out;
}

/** One physics step for a flying/tumbling KO ragdoll body with bounce damping */
export function stepRagdollBody(
  pos: Vec3,
  vel: Vec3,
  rot: Vec3,
  angVel: Vec3,
  groundY: number,
  dt: number,
): { pos: Vec3; vel: Vec3; rot: Vec3 } {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const nextVel: Vec3 = {
    x: vel.x * Math.max(0, 1 - safeDt * 0.65),
    y: vel.y - 26 * safeDt,
    z: vel.z * Math.max(0, 1 - safeDt * 0.65),
  };
  let ny = pos.y + nextVel.y * safeDt;
  if (ny < groundY) {
    ny = groundY;
    if (nextVel.y < -2.2) {
      nextVel.y = -nextVel.y * 0.36;
      nextVel.x *= 0.68;
      nextVel.z *= 0.68;
    } else {
      nextVel.y = 0;
    }
  }
  return {
    pos: {
      x: pos.x + nextVel.x * safeDt,
      y: ny,
      z: pos.z + nextVel.z * safeDt,
    },
    vel: nextVel,
    rot: {
      x: rot.x + angVel.x * safeDt,
      y: rot.y + angVel.y * safeDt,
      z: rot.z + angVel.z * safeDt,
    },
  };
}

export interface BattleBatchShortItem {
  index: number;
  filename: string;
  durationSec: number;
  config: OneClickShortConfig;
}

/** Build sequential batch queue (default 5 clips) of varied non-repeating 9:16 battle Shorts */
export function buildBattleBatchShortQueue(
  count = 5,
  seed = 1,
  initialZoneId?: ConcreteBattleZoneId | null,
  durationSec = 18,
): BattleBatchShortItem[] {
  const safeCount = Math.max(1, Math.min(10, Math.floor(count)));
  const items: BattleBatchShortItem[] = [];
  let prevZone: ConcreteBattleZoneId | null = initialZoneId ?? null;
  let prevSkin: HeroSkinId | null = null;
  for (let i = 0; i < safeCount; i++) {
    const cfg = buildOneClickShortConfig(seed + i * 29.7, prevZone, prevSkin);
    prevZone = cfg.zone.id;
    prevSkin = cfg.heroSkin.id;
    items.push({
      index: i + 1,
      filename: `short-battle-${i + 1}-${cfg.battleMode}-${cfg.zone.id}`,
      durationSec: clampRecordDurationSec(durationSec),
      config: cfg,
    });
  }
  return items;
}

/** Sanitize customizable gamer username shown in the top battle HUD & recorded Shorts */
export function sanitizeHeroUsername(raw: string | undefined | null): string {
  const cleaned = String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.slice(0, 16);
}

/** Compute total kills across all enemy types for the top battle HUD */
export function computeBattleTotalKills(
  hud: Pick<BattleHudState, 'heroKos' | 'monsterKos' | 'gankKos' | 'carKos'>,
): number {
  return (
    Math.max(0, hud.heroKos || 0) +
    Math.max(0, hud.monsterKos || 0) +
    Math.max(0, hud.gankKos || 0) +
    Math.max(0, hud.carKos || 0)
  );
}

/** Clamp custom Short recording duration between 5s and 180s (default 59s YT Shorts safe limit) */
export function clampRecordDurationSec(raw: number | undefined | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 59;
  return Math.max(5, Math.min(180, Math.round(n)));
}

/** Format remaining seconds as MM:SS for the discreet recording timer outside the 9:16 crop */
export function formatCountdownSec(sec: number): string {
  const s = Math.max(0, Math.ceil(Number.isFinite(sec) ? sec : 0));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

