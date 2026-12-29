import type { WeaponArchetype } from './weapons.ts';

export type BattleBlipKind =
  | 'hero'
  | 'rival'
  | 'monster'
  | 'gank'
  | 'boss'
  | 'airdrop'
  | 'meteor';

export interface BattleMinimapBlip {
  id: string;
  kind: BattleBlipKind;
  /** Normalized radar offset (-1..1). +nx is right (East), +ny is down (South). */
  nx: number;
  ny: number;
  yawRad?: number;
  clamped?: boolean;
  color?: string;
}

export interface BattleKillFeedEntry {
  id: string;
  killer: string;
  victim: string;
  weaponTag: string;
  heroInvolved: 'killer' | 'victim' | 'none';
  isBoss?: boolean;
  createdAt: number;
}

export type WeaponIconShape =
  | 'bazooka'
  | 'sniper'
  | 'mg'
  | 'missile'
  | 'plasma'
  | 'laser'
  | 'pulse'
  | 'cannon'
  | 'flame'
  | 'smg';

export interface BattleWeaponHudInfo {
  weaponId: WeaponArchetype | string;
  name: string;
  category: 'BLAST' | 'RAIL' | 'RAPID' | 'MISSILE' | 'BEAM' | 'PULSE' | 'HEAVY' | 'FLAME';
  color: string;
  iconShape: WeaponIconShape;
  cooldownPct: number; // 0..100 (100 = READY)
  cooldownSec: number;
  damageRating: number; // 1..5 bars
  fireRateMult: number;
  lockedDistM: number | null;
}

export interface BattleEventBadge {
  kind: 'AIRDROP' | 'METEOR';
  label: string;
  distM: number | null;
  color: string;
}

export interface BattleStreakState {
  count: number;
  label: string | null;
  lastKoAt: number;
}

export interface CompassHeading {
  deg: number;
  cardinal: 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
}

export interface BattleGameHudLayout {
  scale: number;
  padX: number;
  topBarW: number;
  topBarH: number;
  topBarX: number;
  topBarY: number;
  compassY: number;
  radarSize: number;
  radarX: number;
  radarY: number;
  killFeedX: number;
  killFeedY: number;
  killFeedW: number;
  weaponW: number;
  weaponH: number;
  weaponX: number;
  weaponY: number;
  streakCenterY: number;
  eventBadgeY: number;
}

const COMPASS_LABELS: readonly CompassHeading['cardinal'][] = [
  'N',
  'NE',
  'E',
  'SE',
  'S',
  'SW',
  'W',
  'NW',
];

const WEAPON_ENGLISH_META: Record<
  string,
  { name: string; category: BattleWeaponHudInfo['category']; iconShape: WeaponIconShape; color: string; damageRating: number }
> = {
  bazoka_blok: { name: 'BAZOOKA', category: 'BLAST', iconShape: 'bazooka', color: '#f97316', damageRating: 5 },
  sniper_rail: { name: 'SNIPER RAIL', category: 'RAIL', iconShape: 'sniper', color: '#38bdf8', damageRating: 5 },
  dual_mg: { name: 'DUAL MG', category: 'RAPID', iconShape: 'mg', color: '#facc15', damageRating: 3 },
  heat_missile: { name: 'HEAT MISSILE', category: 'MISSILE', iconShape: 'missile', color: '#ef4444', damageRating: 5 },
  air_rocket: { name: 'AIR ROCKET', category: 'MISSILE', iconShape: 'missile', color: '#fb7185', damageRating: 4 },
  twin_plasma: { name: 'TWIN PLASMA', category: 'BEAM', iconShape: 'plasma', color: '#22d3ee', damageRating: 4 },
  laser_beam: { name: 'LASER BEAM', category: 'BEAM', iconShape: 'laser', color: '#38bdf8', damageRating: 4 },
  boulder_cannon: { name: 'BOULDER CANNON', category: 'HEAVY', iconShape: 'cannon', color: '#a8a29e', damageRating: 4 },
  crate_mortar: { name: 'MORTAR CRATE', category: 'BLAST', iconShape: 'cannon', color: '#ea580c', damageRating: 5 },
  sonic_pulse: { name: 'SONIC PULSE', category: 'PULSE', iconShape: 'pulse', color: '#38bdf8', damageRating: 3 },
  harpoon_rail: { name: 'HARPOON RAIL', category: 'RAIL', iconShape: 'sniper', color: '#cbd5e1', damageRating: 4 },
  water_cannon: { name: 'HYDRO CANNON', category: 'PULSE', iconShape: 'cannon', color: '#7dd3fc', damageRating: 2 },
  emp_burst: { name: 'EMP BURST', category: 'PULSE', iconShape: 'pulse', color: '#3b82f6', damageRating: 3 },
  heal_wave: { name: 'MED WAVE', category: 'PULSE', iconShape: 'pulse', color: '#10b981', damageRating: 2 },
  hay_launcher: { name: 'HAY LAUNCHER', category: 'HEAVY', iconShape: 'bazooka', color: '#eab308', damageRating: 3 },
  seismic_slam: { name: 'SEISMIC SLAM', category: 'PULSE', iconShape: 'pulse', color: '#f59e0b', damageRating: 4 },
  naval_cannon: { name: 'NAVAL CANNON', category: 'HEAVY', iconShape: 'cannon', color: '#64748b', damageRating: 5 },
  lava_breath: { name: 'LAVA BREATH', category: 'FLAME', iconShape: 'flame', color: '#f97316', damageRating: 5 },
  biker_smg: { name: 'BIKER SMG', category: 'RAPID', iconShape: 'smg', color: '#fbbf24', damageRating: 3 },
  energy_bolt: { name: 'ENERGY BOLT', category: 'BEAM', iconShape: 'plasma', color: '#a855f7', damageRating: 4 },
};

/**
 * Returns crisp international (zero-Indonesian) weapon HUD metadata for any archetype.
 */
export function getEnglishWeaponHudInfo(
  weaponId: string,
  opts?: {
    fallbackColor?: string;
    cooldownPct?: number;
    cooldownSec?: number;
    fireRateMult?: number;
    lockedDistM?: number | null;
  },
): BattleWeaponHudInfo {
  const m = WEAPON_ENGLISH_META[weaponId] ?? {
    name: weaponId.replace(/_/g, ' ').toUpperCase() || 'BLASTER',
    category: 'BLAST' as const,
    iconShape: 'bazooka' as const,
    color: opts?.fallbackColor ?? '#38bdf8',
    damageRating: 3,
  };
  return {
    weaponId,
    name: m.name,
    category: m.category,
    color: m.color,
    iconShape: m.iconShape,
    cooldownPct: Math.max(0, Math.min(100, Math.round(opts?.cooldownPct ?? 100))),
    cooldownSec: Number(Math.max(0.1, opts?.cooldownSec ?? 1).toFixed(1)),
    damageRating: m.damageRating,
    fireRateMult: Number(Math.max(0.4, opts?.fireRateMult ?? 1).toFixed(1)),
    lockedDistM:
      opts?.lockedDistM !== undefined && opts?.lockedDistM !== null && Number.isFinite(opts.lockedDistM)
        ? Math.max(0, Math.round(opts.lockedDistM))
        : null,
  };
}

/**
 * Projects a world XZ position onto the hero-centered radar disk (-1..1).
 * Clamps edge blips to radius 0.94 so distant bosses/airdrops still show direction.
 */
export function projectMinimapBlip(
  worldX: number,
  worldZ: number,
  heroX: number,
  heroZ: number,
  radarRangeM = 72,
): { nx: number; ny: number; clamped: boolean } {
  const range = Math.max(12, radarRangeM);
  const dx = (worldX - heroX) / range;
  const dy = (worldZ - heroZ) / range;
  const dist = Math.hypot(dx, dy);
  const maxR = 0.94;
  if (dist > maxR) {
    const scale = maxR / dist;
    return { nx: dx * scale, ny: dy * scale, clamped: true };
  }
  return { nx: dx, ny: dy, clamped: false };
}

/**
 * Converts a Three.js Y-axis rotation (radians, 0 facing -Z North) into compass heading.
 */
export function computeCompassHeading(yawRad: number): CompassHeading {
  const rawDeg = ((-yawRad * 180) / Math.PI) % 360;
  const deg = Math.round((rawDeg + 360) % 360) % 360;
  const idx = Math.round(deg / 45) % 8;
  return {
    deg,
    cardinal: COMPASS_LABELS[idx] ?? 'N',
  };
}

/**
 * Computes reload/charge progress percentage (0..100, 100 = READY).
 */
export function formatWeaponCooldownPct(elapsedSinceShotSec: number, cooldownSec: number): number {
  const cd = Math.max(0.05, cooldownSec);
  const raw = Math.max(0, Math.min(1, elapsedSinceShotSec / cd));
  return Math.round(raw * 100);
}

/**
 * Maps a short English kill-streak banner label from consecutive hero KOs.
 */
export function getStreakLabel(count: number): string | null {
  if (count >= 6) return 'GODLIKE';
  if (count === 5) return 'RAMPAGE';
  if (count === 4) return 'QUADRA KO';
  if (count === 3) return 'TRIPLE KO';
  if (count === 2) return 'DOUBLE KO';
  return null;
}

/**
 * Advances hero kill-streak state cleanly inside a rolling combo window.
 */
export function updateBattleStreak(
  prev: BattleStreakState,
  nowSec: number,
  windowSec = 6.0,
): BattleStreakState {
  const withinWindow = prev.count > 0 && nowSec - prev.lastKoAt <= windowSec;
  const nextCount = withinWindow ? prev.count + 1 : 1;
  return {
    count: nextCount,
    label: getStreakLabel(nextCount),
    lastKoAt: nowSec,
  };
}

/**
 * Appends a kill feed row at the front, prunes expired rows, and keeps at most maxItems.
 */
export function pushKillFeedEntry(
  feed: readonly BattleKillFeedEntry[],
  next: BattleKillFeedEntry,
  nowSec: number,
  maxItems = 3,
  ttlSec = 6.5,
): BattleKillFeedEntry[] {
  const alive = feed.filter((item) => nowSec - item.createdAt <= ttlSec);
  return [next, ...alive].slice(0, Math.max(1, maxItems));
}

export function pruneKillFeed(
  feed: readonly BattleKillFeedEntry[],
  nowSec: number,
  ttlSec = 6.5,
): BattleKillFeedEntry[] {
  return feed.filter((item) => nowSec - item.createdAt <= ttlSec);
}

/**
 * Sanitizes kill-feed actor names to short English/safe uppercase callsigns (zero Indonesian UI words).
 */
export function formatCallsign(raw: string, maxLen = 11): string {
  const cleaned = raw
    .replace(/Monster\s*/gi, 'MONSTER ')
    .replace(/Rival\s*/gi, 'RIVAL ')
    .replace(/Gank Motor\s*/gi, 'BIKER ')
    .replace(/Mobil\s*/gi, 'CAR ')
    .replace(/Truk\s*/gi, 'TRUCK ')
    .replace(/[^a-zA-Z0-9 #_-]/g, '')
    .trim()
    .toUpperCase();
  if (!cleaned) return 'HOSTILE';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

/**
 * Computes non-overlapping, YT-Shorts-safe coordinates for the full Battle Game HUD
 * drawn directly on the recording canvas (both 9:16 portrait and 16:9 landscape).
 */
export function computeBattleGameHudLayout(w: number, h: number): BattleGameHudLayout {
  const isPortrait = h > w;
  const scale = isPortrait
    ? Math.max(0.42, Math.min(2.0, w / 1080))
    : Math.max(0.42, Math.min(2.0, h / 1080));
  const padX = Math.round(w * (isPortrait ? 0.048 : 0.032));

  const topBarW = Math.min(w - padX * 2, Math.round((isPortrait ? 960 : 760) * scale));
  const topBarH = Math.round((isPortrait ? 102 : 84) * scale);
  const topBarX = Math.round((w - topBarW) / 2);
  const topBarY = Math.round(h * (isPortrait ? 0.036 : 0.026));
  const compassY = topBarY + topBarH + Math.round(8 * scale);

  const subRowY = compassY + Math.round(34 * scale);
  const radarSize = Math.round((isPortrait ? 204 : 182) * scale);
  const radarX = padX;
  const radarY = subRowY;

  const killFeedW = Math.min(
    Math.round((isPortrait ? 430 : 390) * scale),
    Math.max(120, w - padX * 2 - radarSize - Math.round(24 * scale)),
  );
  const killFeedX = w - padX - killFeedW;
  const killFeedY = subRowY;

  // Stay cleanly above YouTube Shorts bottom title/audio bar in 9:16
  const weaponW = Math.round((isPortrait ? 390 : 340) * scale);
  const weaponH = Math.round((isPortrait ? 124 : 108) * scale);
  const weaponX = w - padX - weaponW;
  const weaponY = Math.round(h * (isPortrait ? 0.805 : 0.945)) - weaponH;

  const eventBadgeY = weaponY - Math.round(46 * scale);
  const streakCenterY = Math.round(h * (isPortrait ? 0.255 : 0.24));

  return {
    scale,
    padX,
    topBarW,
    topBarH,
    topBarX,
    topBarY,
    compassY,
    radarSize,
    radarX,
    radarY,
    killFeedX,
    killFeedY,
    killFeedW,
    weaponW,
    weaponH,
    weaponX,
    weaponY,
    streakCenterY,
    eventBadgeY,
  };
}
