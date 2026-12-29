export type WeaponArchetype =
  | 'boulder_cannon'
  | 'crate_mortar'
  | 'sonic_pulse'
  | 'harpoon_rail'
  | 'twin_plasma'
  | 'water_cannon'
  | 'emp_burst'
  | 'heal_wave'
  | 'hay_launcher'
  | 'seismic_slam'
  | 'dual_mg'
  | 'heat_missile'
  | 'air_rocket'
  | 'laser_beam'
  | 'naval_cannon'
  | 'bazoka_blok'
  | 'lava_breath'
  | 'biker_smg'
  | 'sniper_rail'
  | 'energy_bolt';

export interface WeaponSpec {
  assetId: string;
  vehicleName: string;
  weaponId: WeaponArchetype;
  weaponName: string;
  shortDesc: string;
  hotkey: string;
  cooldownSec: number;
  speed: number;
  gravity: number;
  damage: number;
  knockback: number;
  blastRadius: number;
  ttlSec: number;
  color: string;
  muzzleOffsetY: number;
  muzzleOffsetForward: number;
  mode: 'projectile' | 'dual_projectile' | 'homing' | 'radial_wave' | 'beam' | 'water_stream';
  effectKind: 'fire' | 'electric' | 'water' | 'heal' | 'kinetic' | 'sonic' | 'laser';
}

export const WEAPON_HOTKEY = 'E';

export const VEHICLE_WEAPONS: Record<string, WeaponSpec> = {
  dump_truck: {
    assetId: 'dump_truck',
    vehicleName: 'Truk Dump',
    weaponId: 'boulder_cannon',
    weaponName: 'Meriam Batu',
    shortDesc: 'Melontarkan batu besar yang menghancurkan & mendorong target.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 1.2,
    speed: 38,
    gravity: 22,
    damage: 0.36,
    knockback: 18,
    blastRadius: 4.5,
    ttlSec: 3.0,
    color: '#a8a29e',
    muzzleOffsetY: 2.3,
    muzzleOffsetForward: 2.6,
    mode: 'projectile',
    effectKind: 'kinetic',
  },
  cargo_truck: {
    assetId: 'cargo_truck',
    vehicleName: 'Truk Kargo',
    weaponId: 'crate_mortar',
    weaponName: 'Pelontar Kontainer',
    shortDesc: 'Mortir peti peledak berat dengan ledakan api & gelombang kejut.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 1.4,
    speed: 34,
    gravity: 24,
    damage: 0.44,
    knockback: 22,
    blastRadius: 6.5,
    ttlSec: 3.2,
    color: '#ea580c',
    muzzleOffsetY: 2.8,
    muzzleOffsetForward: 2.2,
    mode: 'projectile',
    effectKind: 'fire',
  },
  city_bus: {
    assetId: 'city_bus',
    vehicleName: 'Bus Kota',
    weaponId: 'sonic_pulse',
    weaponName: 'Gelombang Sonik',
    shortDesc: 'Denyut gelombang suara radius lebar yang mementalkan semua objek sekitar.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 2.0,
    speed: 0,
    gravity: 0,
    damage: 0.24,
    knockback: 26,
    blastRadius: 15,
    ttlSec: 0.65,
    color: '#38bdf8',
    muzzleOffsetY: 1.4,
    muzzleOffsetForward: 0,
    mode: 'radial_wave',
    effectKind: 'sonic',
  },
  suv_offroad: {
    assetId: 'suv_offroad',
    vehicleName: 'Mobil Off-Road',
    weaponId: 'harpoon_rail',
    weaponName: 'Harpun Baja',
    shortDesc: 'Tembakan proyektil baja kecepatan tinggi dengan percikan tajam.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 0.9,
    speed: 74,
    gravity: 3.5,
    damage: 0.34,
    knockback: 16,
    blastRadius: 3.2,
    ttlSec: 1.8,
    color: '#cbd5e1',
    muzzleOffsetY: 1.8,
    muzzleOffsetForward: 2.4,
    mode: 'projectile',
    effectKind: 'kinetic',
  },
  sport_car: {
    assetId: 'sport_car',
    vehicleName: 'Mobil Sport',
    weaponId: 'twin_plasma',
    weaponName: 'Twin Plasma',
    shortDesc: 'Tembakan cepat ganda energi plasma cyan dari kap depan.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 0.32,
    speed: 78,
    gravity: 0,
    damage: 0.22,
    knockback: 9,
    blastRadius: 2.8,
    ttlSec: 1.5,
    color: '#22d3ee',
    muzzleOffsetY: 1.0,
    muzzleOffsetForward: 2.2,
    mode: 'dual_projectile',
    effectKind: 'laser',
  },
  fire_truck: {
    assetId: 'fire_truck',
    vehicleName: 'Truk Pemadam',
    weaponId: 'water_cannon',
    weaponName: 'Meriam Air',
    shortDesc: 'Semprotan air tekanan tinggi untuk memadamkan api & mendorong target.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 0.25,
    speed: 44,
    gravity: 0,
    damage: -0.35,
    knockback: 14,
    blastRadius: 5.0,
    ttlSec: 0.45,
    color: '#7dd3fc',
    muzzleOffsetY: 3.05,
    muzzleOffsetForward: 1.1,
    mode: 'water_stream',
    effectKind: 'water',
  },
  police_car: {
    assetId: 'police_car',
    vehicleName: 'Mobil Polisi',
    weaponId: 'emp_burst',
    weaponName: 'Pulsa EMP Taktis',
    shortDesc: 'Ledakan elektromagnetik biru yang melumpuhkan kendaraan di dekatnya.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 1.3,
    speed: 0,
    gravity: 0,
    damage: 0.22,
    knockback: 15,
    blastRadius: 13.5,
    ttlSec: 0.6,
    color: '#3b82f6',
    muzzleOffsetY: 1.5,
    muzzleOffsetForward: 0,
    mode: 'radial_wave',
    effectKind: 'electric',
  },
  ambulance: {
    assetId: 'ambulance',
    vehicleName: 'Ambulans',
    weaponId: 'heal_wave',
    weaponName: 'Gelombang Pemulih',
    shortDesc: 'Pancaran energi hijau yang memperbaiki & memadamkan kendaraan sekitar.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 1.6,
    speed: 0,
    gravity: 0,
    damage: -0.65,
    knockback: 0,
    blastRadius: 14.5,
    ttlSec: 0.75,
    color: '#34d399',
    muzzleOffsetY: 1.6,
    muzzleOffsetForward: 0,
    mode: 'radial_wave',
    effectKind: 'heal',
  },
  farm_tractor: {
    assetId: 'farm_tractor',
    vehicleName: 'Traktor Pertanian',
    weaponId: 'hay_launcher',
    weaponName: 'Pelontar Jerami Api',
    shortDesc: 'Bola jerami menyala yang memantul & membakar rintangan.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 1.0,
    speed: 32,
    gravity: 19,
    damage: 0.34,
    knockback: 12,
    blastRadius: 4.2,
    ttlSec: 3.0,
    color: '#f59e0b',
    muzzleOffsetY: 2.1,
    muzzleOffsetForward: 2.1,
    mode: 'projectile',
    effectKind: 'fire',
  },
  heavy_tractor: {
    assetId: 'heavy_tractor',
    vehicleName: 'Traktor Berat',
    weaponId: 'seismic_slam',
    weaponName: 'Hantaman Seismik',
    shortDesc: 'Guncangan tanah dahsyat yang melempar semua mobil & balok di sekitar.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 1.9,
    speed: 0,
    gravity: 0,
    damage: 0.38,
    knockback: 28,
    blastRadius: 14.5,
    ttlSec: 0.7,
    color: '#fb923c',
    muzzleOffsetY: 0.8,
    muzzleOffsetForward: 0,
    mode: 'radial_wave',
    effectKind: 'fire',
  },
  prop_plane: {
    assetId: 'prop_plane',
    vehicleName: 'Pesawat Propeller',
    weaponId: 'dual_mg',
    weaponName: 'Senapan Mesin Ganda',
    shortDesc: 'Rentetan peluru tajam cepat dari kedua sayap pesawat.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 0.18,
    speed: 96,
    gravity: 1.5,
    damage: 0.18,
    knockback: 6,
    blastRadius: 2.5,
    ttlSec: 1.6,
    color: '#fde047',
    muzzleOffsetY: 0.9,
    muzzleOffsetForward: 2.8,
    mode: 'dual_projectile',
    effectKind: 'kinetic',
  },
  light_jet: {
    assetId: 'light_jet',
    vehicleName: 'Jet Ringan',
    weaponId: 'heat_missile',
    weaponName: 'Rudal Pencari Panas',
    shortDesc: 'Rudal berjejak asap yang mengejar target & meledak hebat.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 1.1,
    speed: 58,
    gravity: 0,
    damage: 0.56,
    knockback: 24,
    blastRadius: 7.2,
    ttlSec: 3.4,
    color: '#f97316',
    muzzleOffsetY: 0.9,
    muzzleOffsetForward: 3.2,
    mode: 'homing',
    effectKind: 'fire',
  },
  helicopter: {
    assetId: 'helicopter',
    vehicleName: 'Helikopter',
    weaponId: 'air_rocket',
    weaponName: 'Roket Udara Ganda',
    shortDesc: 'Tembakan roket udara-ke-darat dengan jejak asap & ledakan api.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 0.75,
    speed: 56,
    gravity: 4.5,
    damage: 0.42,
    knockback: 18,
    blastRadius: 6.0,
    ttlSec: 2.6,
    color: '#ef4444',
    muzzleOffsetY: 0.7,
    muzzleOffsetForward: 2.4,
    mode: 'dual_projectile',
    effectKind: 'fire',
  },
  robot_unit: {
    assetId: 'robot_unit',
    vehicleName: 'Robot Studio',
    weaponId: 'laser_beam',
    weaponName: 'Sinar Laser Energi',
    shortDesc: 'Tembakan laser lurus instan yang membakar & mendorong target.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 0.55,
    speed: 0,
    gravity: 0,
    damage: 0.35,
    knockback: 14,
    blastRadius: 3.0,
    ttlSec: 0.25,
    color: '#f43f5e',
    muzzleOffsetY: 1.8,
    muzzleOffsetForward: 0.9,
    mode: 'beam',
    effectKind: 'laser',
  },
  kapal_laut: {
    assetId: 'kapal_laut',
    vehicleName: 'Kapal Laut',
    weaponId: 'naval_cannon',
    weaponName: 'Meriam Kapal',
    shortDesc: 'Tembakan meriam laut berat berdaya ledak tinggi dari haluan kapal.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 0.95,
    speed: 56,
    gravity: 11,
    damage: 0.48,
    knockback: 22,
    blastRadius: 5.8,
    ttlSec: 3.0,
    color: '#fb923c',
    muzzleOffsetY: 1.85,
    muzzleOffsetForward: 3.9,
    mode: 'projectile',
    effectKind: 'fire',
  },
  roblox_avatar: {
    assetId: 'roblox_avatar',
    vehicleName: 'Karakter Roblox',
    weaponId: 'bazoka_blok',
    weaponName: 'Bazoka Blok',
    shortDesc: 'Tembakan roket bazoka berat berjejak asap tebal dengan ledakan besar & dorongan dahsyat.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 0.72,
    speed: 52,
    gravity: 3.2,
    damage: 0.72,
    knockback: 32,
    blastRadius: 8.8,
    ttlSec: 3.0,
    color: '#ef4444',
    muzzleOffsetY: 2.18,
    muzzleOffsetForward: 2.25,
    mode: 'projectile',
    effectKind: 'fire',
  },
  monster_titan: {
    assetId: 'monster_titan',
    vehicleName: 'Monster Raksasa',
    weaponId: 'lava_breath',
    weaponName: 'Semburan Lava',
    shortDesc: 'Bola magma membara berledakan dahsyat yang menghempaskan musuh & kendaraan.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 0.9,
    speed: 48,
    gravity: 6.5,
    damage: 0.65,
    knockback: 36,
    blastRadius: 9.2,
    ttlSec: 3.1,
    color: '#f97316',
    muzzleOffsetY: 3.65,
    muzzleOffsetForward: 2.1,
    mode: 'projectile',
    effectKind: 'fire',
  },
  gank_motor: {
    assetId: 'gank_motor',
    vehicleName: 'Motor Gank',
    weaponId: 'biker_smg',
    weaponName: 'SMG Gank Motor',
    shortDesc: 'Rentetan peluru kembar cepat khas gank motor sambil bermanuver kencang.',
    hotkey: WEAPON_HOTKEY,
    cooldownSec: 0.34,
    speed: 78,
    gravity: 1.8,
    damage: 0.28,
    knockback: 14,
    blastRadius: 3.4,
    ttlSec: 2.2,
    color: '#fb923c',
    muzzleOffsetY: 1.45,
    muzzleOffsetForward: 2.0,
    mode: 'dual_projectile',
    effectKind: 'fire',
  },
};

export const FALLBACK_WEAPON: WeaponSpec = {
  assetId: 'default',
  vehicleName: 'Kendaraan',
  weaponId: 'energy_bolt',
  weaponName: 'Meriam Energi',
  shortDesc: 'Proyektil energi standar berkecepatan tinggi.',
  hotkey: WEAPON_HOTKEY,
  cooldownSec: 0.65,
  speed: 62,
  gravity: 4,
  damage: 0.25,
  knockback: 12,
  blastRadius: 3.0,
  ttlSec: 1.8,
  color: '#fbbf24',
  muzzleOffsetY: 1.5,
  muzzleOffsetForward: 2.2,
  mode: 'projectile',
  effectKind: 'kinetic',
};

export const SNIPER_WEAPON: WeaponSpec = {
  assetId: 'default',
  vehicleName: 'Sniper',
  weaponId: 'sniper_rail',
  weaponName: 'Sniper Taktis',
  shortDesc: 'Tembakan sniper jarak jauh super cepat tanpa jatuh dengan akurasi laser mematikan.',
  hotkey: WEAPON_HOTKEY,
  cooldownSec: 0.65,
  speed: 220,
  gravity: 0,
  damage: 1.0,
  knockback: 28,
  blastRadius: 4.8,
  ttlSec: 0.34,
  color: '#38bdf8',
  muzzleOffsetY: 2.15,
  muzzleOffsetForward: 2.1,
  mode: 'beam',
  effectKind: 'laser',
};

export function getWeaponForAsset(assetId: string): WeaponSpec {
  return VEHICLE_WEAPONS[assetId] ?? FALLBACK_WEAPON;
}

export function getAllWeaponGuideEntries(): WeaponSpec[] {
  return Object.values(VEHICLE_WEAPONS);
}

export function getAllWeaponChoices(): WeaponSpec[] {
  return [...Object.values(VEHICLE_WEAPONS), SNIPER_WEAPON, FALLBACK_WEAPON];
}

export function getWeaponById(weaponId: string | undefined | null): WeaponSpec | null {
  if (!weaponId || weaponId === 'default') return null;
  if (SNIPER_WEAPON.weaponId === weaponId) return SNIPER_WEAPON;
  if (FALLBACK_WEAPON.weaponId === weaponId) return FALLBACK_WEAPON;
  return Object.values(VEHICLE_WEAPONS).find((w) => w.weaponId === weaponId) ?? null;
}

/**
 * Resolve effective weapon for any scene object (car, plane, ship, robot, roblox, etc.).
 * When an override weapon is chosen, preserve the host object's muzzle offsets so
 * projectiles always spawn cleanly in front of the carrier's nose/hand/barrel.
 */
export function getWeaponForObject(obj: {
  assetId: string;
  weaponOverride?: string | null;
}): WeaponSpec {
  const base = getWeaponForAsset(obj.assetId);
  const override = getWeaponById(obj.weaponOverride);
  if (!override) return base;
  if (override.weaponId === base.weaponId) return base;
  return {
    ...override,
    assetId: base.assetId,
    vehicleName: base.vehicleName,
    muzzleOffsetY: base.muzzleOffsetY,
    muzzleOffsetForward: base.muzzleOffsetForward,
  };
}

export function canFireWeapon(lastFiredAt: number, nowSec: number, spec: WeaponSpec): boolean {
  return nowSec - lastFiredAt >= spec.cooldownSec - 0.001;
}

export function getWeaponCooldownRatio(lastFiredAt: number, nowSec: number, spec: WeaponSpec): number {
  if (spec.cooldownSec <= 0) return 1;
  const elapsed = nowSec - lastFiredAt;
  return Math.max(0, Math.min(1, elapsed / spec.cooldownSec));
}

export interface SimpleVec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Forward direction in FLOW-ANIMATION matches Three.js vehicle convention:
 * heading forward = (-sin(yaw), 0, -cos(yaw)).
 */
export function computeWeaponSpawn(
  origin: SimpleVec3,
  yaw: number,
  pitch: number,
  spec: WeaponSpec,
  sideOffset = 0,
): { pos: SimpleVec3; vel: SimpleVec3; dir: SimpleVec3 } {
  const cp = Math.cos(pitch);
  const dirX = -Math.sin(yaw) * cp;
  const dirY = Math.sin(pitch) + (spec.gravity > 12 ? 0.24 : 0);
  const dirZ = -Math.cos(yaw) * cp;
  const len = Math.hypot(dirX, dirY, dirZ) || 1;
  const nx = dirX / len;
  const ny = dirY / len;
  const nz = dirZ / len;

  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  const pos: SimpleVec3 = {
    x: origin.x + -Math.sin(yaw) * spec.muzzleOffsetForward + rightX * sideOffset,
    y: origin.y + spec.muzzleOffsetY,
    z: origin.z + -Math.cos(yaw) * spec.muzzleOffsetForward + rightZ * sideOffset,
  };
  const vel: SimpleVec3 = {
    x: nx * spec.speed,
    y: ny * spec.speed,
    z: nz * spec.speed,
  };
  return { pos, vel, dir: { x: nx, y: ny, z: nz } };
}

export function findWeaponTargetInCone(
  origin: SimpleVec3,
  dir: SimpleVec3,
  candidates: { id: string; pos: SimpleVec3 }[],
  maxRange: number,
  minDot = 0.55,
): { id: string; pos: SimpleVec3; dist: number } | null {
  let best: { id: string; pos: SimpleVec3; dist: number } | null = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const dx = c.pos.x - origin.x;
    const dy = c.pos.y - origin.y;
    const dz = c.pos.z - origin.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.8 || dist > maxRange) continue;
    const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / dist;
    if (dot < minDot) continue;
    const score = dist * (1.25 - dot * 0.5);
    if (score < bestScore) {
      bestScore = score;
      best = { id: c.id, pos: c.pos, dist };
    }
  }
  return best;
}

export function stepProjectileMotion(
  pos: SimpleVec3,
  vel: SimpleVec3,
  gravity: number,
  dt: number,
  homingTarget: SimpleVec3 | null = null,
  turnRate = 5.5,
): { pos: SimpleVec3; vel: SimpleVec3 } {
  let vx = vel.x;
  let vy = vel.y - gravity * dt;
  let vz = vel.z;

  if (homingTarget) {
    const spd = Math.hypot(vx, vy, vz) || 1;
    const dx = homingTarget.x - pos.x;
    const dy = homingTarget.y + 1.0 - pos.y;
    const dz = homingTarget.z - pos.z;
    const dLen = Math.hypot(dx, dy, dz) || 1;
    const blend = Math.min(1, turnRate * dt);
    const nx = (vx / spd) * (1 - blend) + (dx / dLen) * blend;
    const ny = (vy / spd) * (1 - blend) + (dy / dLen) * blend;
    const nz = (vz / spd) * (1 - blend) + (dz / dLen) * blend;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    vx = (nx / nLen) * spd;
    vy = (ny / nLen) * spd;
    vz = (nz / nLen) * spd;
  }

  return {
    pos: { x: pos.x + vx * dt, y: pos.y + vy * dt, z: pos.z + vz * dt },
    vel: { x: vx, y: vy, z: vz },
  };
}
