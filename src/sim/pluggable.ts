import type {
  AutoCamShot,
  EduLanguage,
  InteractionMode,
  PluggableManifest,
  SceneObject,
  Vec3,
  VisualSettings,
} from './types.ts';

export const AUTO_CAM_SHOTS: AutoCamShot[] = [
  'side',
  'chase_low',
  'drone_orbit',
  'wide_scenic',
  'road_pov',
];

export interface DetectedSockets {
  wheelNames: string[];
  propellerNames: string[];
  headlightNames: string[];
  taillightNames: string[];
  lampNames: string[];
}

export function classifySocketName(rawName: string): keyof DetectedSockets | null {
  const n = rawName.toLowerCase();
  if (/^(wheel|tyre|tire|roda)[_\-\d]|_(wheel|tyre|tire|roda)/.test(n)) return 'wheelNames';
  if (/^(prop|propeller|rotor|baling)[_\-\d]|_(prop|propeller|rotor)/.test(n)) return 'propellerNames';
  if (/^(headlight|hl|lampu_depan|frontlight)/.test(n)) return 'headlightNames';
  if (/^(taillight|brakelight|tl|lampu_belakang)/.test(n)) return 'taillightNames';
  if (/^(lamp|bulb|streetlamp|lampu)[_\-\d]|_(lamp|bulb)/.test(n)) return 'lampNames';
  return null;
}

export function summarizeSockets(sockets: DetectedSockets): string[] {
  const out: string[] = [];
  if (sockets.wheelNames.length > 0) out.push(`${sockets.wheelNames.length} roda`);
  if (sockets.propellerNames.length > 0) out.push(`${sockets.propellerNames.length} baling`);
  if (sockets.headlightNames.length > 0) out.push(`${sockets.headlightNames.length} lampu`);
  if (sockets.taillightNames.length > 0) out.push(`${sockets.taillightNames.length} rem`);
  if (sockets.lampNames.length > 0) out.push(`${sockets.lampNames.length} bohlam`);
  return out;
}

export function validateManifest(raw: unknown): PluggableManifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const manifestType = o.manifestType === 'map' ? 'map' : o.manifestType === 'object' ? 'object' : null;
  if (!manifestType) return null;
  if (typeof o.name !== 'string' || !o.name.trim()) return null;

  const validInteractions: InteractionMode[] = [
    'static',
    'surface',
    'dynamic',
    'destructible',
    'decor',
    'vehicle',
    'trailer',
    'aircraft',
    'character',
    'animal',
  ];

  const interaction =
    typeof o.interaction === 'string' && validInteractions.includes(o.interaction as InteractionMode)
      ? (o.interaction as InteractionMode)
      : undefined;

  return {
    manifestType,
    version: typeof o.version === 'number' ? o.version : 1,
    name: o.name.trim().slice(0, 64),
    eduLabelEn: typeof o.eduLabelEn === 'string' ? o.eduLabelEn.trim().slice(0, 48) : undefined,
    eduColorName: typeof o.eduColorName === 'string' ? o.eduColorName.trim().slice(0, 32) : undefined,
    category:
      typeof o.category === 'string' &&
      ['kendaraan', 'pesawat', 'tractor', 'karakter', 'animal', 'dekorasi'].includes(o.category)
        ? (o.category as PluggableManifest['category'])
        : undefined,
    interaction,
    forwardYawDeg:
      typeof o.forwardYawDeg === 'number' && Number.isFinite(o.forwardYawDeg)
        ? ((Math.round(o.forwardYawDeg / 90) * 90) % 360 + 360) % 360
        : undefined,
    targetSize:
      typeof o.targetSize === 'number' && Number.isFinite(o.targetSize)
        ? Math.max(0.5, Math.min(800, o.targetSize))
        : undefined,
    maxSpeed:
      typeof o.maxSpeed === 'number' && Number.isFinite(o.maxSpeed)
        ? Math.max(1, Math.min(120, o.maxSpeed))
        : undefined,
    soundClass:
      typeof o.soundClass === 'string' &&
      ['sedan', 'truck', 'tractor', 'aircraft', 'heli'].includes(o.soundClass)
        ? (o.soundClass as PluggableManifest['soundClass'])
        : undefined,
    color: typeof o.color === 'string' && /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : undefined,
    waterLevel:
      o.waterLevel === null
        ? null
        : typeof o.waterLevel === 'number' && Number.isFinite(o.waterLevel)
          ? o.waterLevel
          : undefined,
    skyHorizon:
      typeof o.skyHorizon === 'string' && /^#[0-9a-f]{6}$/i.test(o.skyHorizon)
        ? o.skyHorizon
        : undefined,
    spawn:
      o.spawn && typeof o.spawn === 'object'
        ? {
            x: Number((o.spawn as Vec3).x) || 0,
            y: Number((o.spawn as Vec3).y) || 0,
            z: Number((o.spawn as Vec3).z) || 0,
          }
        : undefined,
  };
}

interface ColorEntry {
  hex: string;
  id: string;
  en: string;
}

const KNOWN_COLORS: ColorEntry[] = [
  { hex: '#ef4444', id: 'MERAH', en: 'RED' },
  { hex: '#dc2626', id: 'MERAH', en: 'RED' },
  { hex: '#f97316', id: 'ORANYE', en: 'ORANGE' },
  { hex: '#f59e0b', id: 'KUNING', en: 'YELLOW' },
  { hex: '#eab308', id: 'KUNING', en: 'YELLOW' },
  { hex: '#facc15', id: 'KUNING', en: 'YELLOW' },
  { hex: '#22c55e', id: 'HIJAU', en: 'GREEN' },
  { hex: '#16a34a', id: 'HIJAU', en: 'GREEN' },
  { hex: '#10b981', id: 'HIJAU', en: 'GREEN' },
  { hex: '#3b82f6', id: 'BIRU', en: 'BLUE' },
  { hex: '#2563eb', id: 'BIRU', en: 'BLUE' },
  { hex: '#0ea5e9', id: 'BIRU MUDA', en: 'LIGHT BLUE' },
  { hex: '#06b6d4', id: 'TOSKA', en: 'CYAN' },
  { hex: '#a855f7', id: 'UNGU', en: 'PURPLE' },
  { hex: '#8b5cf6', id: 'UNGU', en: 'PURPLE' },
  { hex: '#ec4899', id: 'PINK', en: 'PINK' },
  { hex: '#f472b6', id: 'PINK', en: 'PINK' },
  { hex: '#ffffff', id: 'PUTIH', en: 'WHITE' },
  { hex: '#f8fafc', id: 'PUTIH', en: 'WHITE' },
  { hex: '#e2e8f0', id: 'PUTIH', en: 'WHITE' },
  { hex: '#1e293b', id: 'HITAM', en: 'BLACK' },
  { hex: '#92400e', id: 'COKELAT', en: 'BROWN' },
  { hex: '#8b5a2b', id: 'COKELAT', en: 'BROWN' },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [200, 200, 200];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

export function detectColorNames(hex: string): { id: string; en: string } {
  const [r, g, b] = hexToRgb(hex);
  let best = KNOWN_COLORS[0];
  let bestDist = Infinity;
  for (const c of KNOWN_COLORS) {
    const [cr, cg, cb] = hexToRgb(c.hex);
    const d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return { id: best.id, en: best.en };
}

const ASSET_ENGLISH_MAP: Record<string, string> = {
  dump_truck: 'DUMP TRUCK',
  cargo_truck: 'CARGO TRUCK',
  city_bus: 'CITY BUS',
  suv_offroad: 'OFF-ROAD SUV',
  sport_car: 'SPORTS CAR',
  cargo_trailer: 'CONTAINER TRAILER',
  prop_plane: 'PROPELLER PLANE',
  light_jet: 'LIGHT JET',
  helicopter: 'HELICOPTER',
  farm_tractor: 'FARM TRACTOR',
  heavy_tractor: 'HEAVY TRACTOR',
  farm_trailer: 'HAY TRAILER',
  robot_unit: 'ROBOT',
  citizen: 'PERSON',
  dog: 'DOG',
  cow: 'COW',
  horse: 'HORSE',
  sheep: 'SHEEP',
  hot_air_balloon: 'HOT AIR BALLOON',
};

export function formatEduCardLabel(
  obj: Pick<SceneObject, 'name' | 'assetId' | 'color' | 'eduColorName' | 'eduLabelEn'>,
  lang: EduLanguage,
): { title: string; subtitle: string; colorDot: string } | null {
  if (lang === 'off') return null;
  const col = detectColorNames(obj.color);
  const idTitle = obj.name.toUpperCase();
  const enTitle = (obj.eduLabelEn || ASSET_ENGLISH_MAP[obj.assetId] || obj.name).toUpperCase();
  const idCol = (obj.eduColorName || col.id).toUpperCase();
  const enCol = col.en.toUpperCase();

  if (lang === 'id') {
    return { title: idTitle, subtitle: idCol, colorDot: obj.color };
  }
  if (lang === 'en') {
    return { title: enTitle, subtitle: enCol, colorDot: obj.color };
  }
  return {
    title: idTitle === enTitle ? idTitle : `${idTitle} / ${enTitle}`,
    subtitle: `${idCol} · ${enCol}`,
    colorDot: obj.color,
  };
}

export function pickAutoCameraShot(elapsedSec: number, intervalSec: number): AutoCamShot {
  const safeInt = Math.max(4, intervalSec);
  const idx = Math.floor(elapsedSec / safeInt) % AUTO_CAM_SHOTS.length;
  return AUTO_CAM_SHOTS[idx];
}

export function computeDayNightPhase(
  elapsedSec: number,
  cycleMinutes: number,
): {
  phase: number; // 0..1
  timeOfDay: VisualSettings['timeOfDay'];
  sunElevation: number;
  sunAzimuth: number;
  sunIntensity: number;
  skyMixHex: string;
  nightFactor: number; // 0 = bright day, 1 = night
} {
  const cycleSec = Math.max(30, cycleMinutes * 60);
  const phase = (elapsedSec % cycleSec) / cycleSec;
  // 0.00-0.45 siang, 0.45-0.65 sore, 0.65-0.80 senja, 0.80-1.00 malam ceria
  const sinWave = Math.sin(phase * Math.PI * 2);
  const sunElevation = Math.max(12, Math.min(78, 42 + sinWave * 34));
  const sunAzimuth = (phase * 360 + 40) % 360;

  let timeOfDay: VisualSettings['timeOfDay'] = 'siang';
  let skyMixHex = '#8bc4ee';
  let nightFactor = 0;
  let sunIntensity = 2.05;

  if (phase < 0.42) {
    timeOfDay = 'siang';
    skyMixHex = '#8bc4ee';
    nightFactor = 0;
    sunIntensity = 2.05;
  } else if (phase < 0.62) {
    timeOfDay = 'sore';
    skyMixHex = '#f2bf89';
    nightFactor = 0.25;
    sunIntensity = 1.65;
  } else if (phase < 0.78) {
    timeOfDay = 'senja';
    skyMixHex = '#b36b84';
    nightFactor = 0.68;
    sunIntensity = 1.1;
  } else {
    timeOfDay = 'malam';
    skyMixHex = '#1a2748';
    nightFactor = 1.0;
    sunIntensity = 0.78;
  }

  return { phase, timeOfDay, sunElevation, sunAzimuth, sunIntensity, skyMixHex, nightFactor };
}

export function isObjectStuckOrOutOfBounds(
  pos: Vec3,
  speed: number,
  stuckTimerSec: number,
  boundsHalf: number,
): boolean {
  if (!Number.isFinite(pos.x) || !Number.isFinite(pos.y) || !Number.isFinite(pos.z)) {
    return true;
  }
  if (Math.abs(pos.x) > boundsHalf + 8 || Math.abs(pos.z) > boundsHalf + 8 || pos.y < -25) {
    return true;
  }
  return Math.abs(speed) < 0.15 && stuckTimerSec > 5.0;
}

export function computeHotSwapPatch(
  current: SceneObject,
  replacement: {
    assetId?: string;
    customModelKey?: string;
    name: string;
    halfExtents: Vec3;
    forwardYawDeg?: number;
    eduColorName?: string;
    eduLabelEn?: string;
    color?: string;
    soundClass?: SceneObject['soundClass'];
  },
): Partial<SceneObject> {
  // Preserve position, rotationY, scale, waypoints, interaction, isMainVehicle, hitchedToId
  return {
    name: replacement.name,
    assetId: replacement.assetId ?? current.assetId,
    customModelKey: replacement.customModelKey,
    halfExtents: { ...replacement.halfExtents },
    forwardYawDeg: replacement.forwardYawDeg ?? 0,
    eduColorName: replacement.eduColorName,
    eduLabelEn: replacement.eduLabelEn,
    color: replacement.color ?? current.color,
    soundClass: replacement.soundClass ?? current.soundClass,
  };
}

export function getKidsThemePatch(
  theme: 'default' | 'sunny' | 'pastel' | 'golden',
): Partial<VisualSettings> {
  if (theme === 'sunny') {
    return { exposure: 1.16, contrast: 1.08, saturation: 1.28, sunIntensity: 2.35, fogDistance: 460 };
  }
  if (theme === 'pastel') {
    return { exposure: 1.2, contrast: 0.96, saturation: 1.08, sunIntensity: 1.85, fogDistance: 420 };
  }
  if (theme === 'golden') {
    return { exposure: 1.12, contrast: 1.1, saturation: 1.24, sunElevation: 26, sunIntensity: 2.1, fogDistance: 380 };
  }
  return { exposure: 1.05, contrast: 1.02, saturation: 1.08, sunIntensity: 2.05, fogDistance: 360 };
}

export const RECORD_RESOLUTION_PRESETS: Record<
  '1080p' | '2k' | '4k',
  { label: string; longSide: number; shortSide: number; bitrate: number }
> = {
  '1080p': { label: '1080p', longSide: 1920, shortSide: 1080, bitrate: 10_000_000 },
  '2k': { label: '2K', longSide: 2560, shortSide: 1440, bitrate: 18_000_000 },
  '4k': { label: '4K', longSide: 3840, shortSide: 2160, bitrate: 32_000_000 },
};

export function getRecordDimensions(
  aspect: '16:9' | '9:16',
  resolution: '1080p' | '2k' | '4k',
  maxDim = 8192,
): { width: number; height: number; bitrate: number; clamped: boolean } {
  const spec = RECORD_RESOLUTION_PRESETS[resolution];
  let width = aspect === '16:9' ? spec.longSide : spec.shortSide;
  let height = aspect === '16:9' ? spec.shortSide : spec.longSide;
  let clamped = false;
  if (width > maxDim || height > maxDim) {
    const scale = Math.min(maxDim / width, maxDim / height);
    width = Math.max(2, Math.floor((width * scale) / 2) * 2);
    height = Math.max(2, Math.floor((height * scale) / 2) * 2);
    clamped = true;
  }
  return { width, height, bitrate: spec.bitrate, clamped };
}

/**
 * Computes exact center-crop (object-fit: cover) source rectangle so recording
 * a 9:16 (or 16:9) video from any viewport aspect NEVER stretches or squishes objects.
 */
export function computeCoverCrop(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const sW = Math.max(1, srcW);
  const sH = Math.max(1, srcH);
  const dW = Math.max(1, dstW);
  const dH = Math.max(1, dstH);
  const srcRatio = sW / sH;
  const dstRatio = dW / dH;
  if (srcRatio > dstRatio) {
    // Source is wider than target (e.g. 16:9 viewport -> 9:16 Shorts): crop left/right cleanly
    const sw = sH * dstRatio;
    const sx = (sW - sw) * 0.5;
    return { sx, sy: 0, sw, sh: sH };
  }
  // Source is taller than target: crop top/bottom cleanly
  const sh = sW / dstRatio;
  const sy = (sH - sh) * 0.5;
  return { sx: 0, sy, sw: sW, sh };
}

export function isSolidObstacle(
  obj: Pick<SceneObject, 'assetId' | 'interaction'>,
): boolean {
  if (
    obj.assetId === 'road_strip' ||
    obj.assetId === 'ramp' ||
    obj.assetId === 'bridge' ||
    obj.assetId === 'wobble_bridge' ||
    obj.assetId === 'swing_gate' ||
    obj.assetId === 'trampoline' ||
    obj.assetId === 'foam_car_wash' ||
    obj.assetId === 'mud_puddle' ||
    obj.assetId === 'domino_block' ||
    obj.assetId === 'ring_gate' ||
    obj.assetId === 'color_tunnel' ||
    obj.assetId === 'color_garage' ||
    obj.assetId === 'hot_air_balloon'
  ) {
    return false;
  }
  if (obj.interaction === 'static') return true;
  return (
    obj.assetId === 'house' ||
    obj.assetId === 'barn' ||
    obj.assetId === 'oak_tree' ||
    obj.assetId === 'pine_tree' ||
    obj.assetId === 'rock_cluster' ||
    obj.assetId === 'barrier' ||
    obj.assetId === 'street_lamp'
  );
}

export function computeVehicleDent(damage: number): {
  damageClamped: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  pitchOffset: number;
  rollOffset: number;
  tintMix: number;
} {
  const d = Math.max(0, Math.min(1, damage));
  return {
    damageClamped: d,
    scaleX: 1 + d * 0.035,
    scaleY: 1 - d * 0.04,
    scaleZ: 1 - d * 0.08,
    pitchOffset: d * 0.025,
    rollOffset: Math.sin(d * 5.2) * d * 0.03,
    tintMix: d * 0.24,
  };
}

export function computeBounceSpeed(currentSpeed: number, restitution = 0.45): number {
  const abs = Math.abs(currentSpeed);
  if (abs < 1.2) return 0;
  return -Math.sign(currentSpeed) * Math.max(2.6, abs * restitution);
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Generates evenly distributed (non-clumped) XZ coordinates across the entire map
 * using a deterministic jittered stratified grid covering ~82% of mapSize.
 */
export function generateMapWideScatterPoints(
  count: number,
  mapSize: number,
  seed: number,
  minDistFromOrigin = 0,
): { x: number; z: number }[] {
  if (count <= 0) return [];
  const span = Math.max(40, mapSize * 0.41);
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const cellW = (span * 2) / cols;
  const cellH = (span * 2) / rows;

  const pts: { x: number; z: number }[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const jx = (seededUnit(seed + i * 17.3) - 0.5) * cellW * 0.74;
    const jz = (seededUnit(seed + i * 31.7 + 9.1) - 0.5) * cellH * 0.74;
    let x = -span + (col + 0.5) * cellW + jx;
    let z = -span + (row + 0.5) * cellH + jz;
    const d = Math.hypot(x, z);
    if (minDistFromOrigin > 0 && d < minDistFromOrigin) {
      const ang = seededUnit(seed + i * 11.9) * Math.PI * 2;
      x = Math.cos(ang) * (minDistFromOrigin + 4 + seededUnit(seed + i * 7.1) * 14);
      z = Math.sin(ang) * (minDistFromOrigin + 4 + seededUnit(seed + i * 5.3) * 14);
    }
    pts.push({
      x: Number(x.toFixed(1)),
      z: Number(z.toFixed(1)),
    });
  }
  return pts;
}

export function isTreeAsset(assetId: string): boolean {
  return assetId === 'oak_tree' || assetId === 'pine_tree';
}

export function computeTreeToppleState(
  elapsedSinceHit: number,
  fallDuration = 0.75,
  restDuration = 7.0,
  regrowDuration = 1.4,
): {
  phase: 'falling' | 'fallen' | 'regrowing' | 'standing';
  tiltRad: number;
  scale: number;
} {
  if (elapsedSinceHit < 0) {
    return { phase: 'standing', tiltRad: 0, scale: 1 };
  }
  const maxTilt = Math.PI * 0.47; // ~85 deg flat on the ground
  if (elapsedSinceHit < fallDuration) {
    const t = elapsedSinceHit / fallDuration;
    const eased = t * t * (3 - 2 * t);
    return { phase: 'falling', tiltRad: maxTilt * eased, scale: 1 };
  }
  const fallenEnd = fallDuration + restDuration;
  if (elapsedSinceHit < fallenEnd) {
    const t = (elapsedSinceHit - fallDuration) / restDuration;
    const scale = t > 0.8 ? 1 - ((t - 0.8) / 0.2) * 0.92 : 1;
    return { phase: 'fallen', tiltRad: maxTilt, scale };
  }
  const regrowEnd = fallenEnd + regrowDuration;
  if (elapsedSinceHit < regrowEnd) {
    const t = (elapsedSinceHit - fallenEnd) / regrowDuration;
    const overshoot = 1 + Math.sin(t * Math.PI) * 0.14;
    const base = 0.08 + t * 0.92;
    return { phase: 'regrowing', tiltRad: 0, scale: Math.min(1.12, base * overshoot) };
  }
  return { phase: 'standing', tiltRad: 0, scale: 1 };
}

export const ALPHABET_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const PENTATONIC_RATIOS = [1, 1.122, 1.26, 1.498, 1.682];

export function normalizeAlphabetLetter(raw?: string | null): string {
  if (!raw) return 'A';
  const cleaned = raw.trim().toUpperCase().replace(/^(?:BALOK\s+)?(?:HURUF\s+|LETTER\s+)/, '');
  const match = cleaned.match(/[A-Z]/);
  return match ? match[0] : 'A';
}

/** Cheerful xylophone/marimba frequency mapped deterministically across A–Z. */
export function getLetterNoteFreq(letter: string): number {
  const ch = normalizeAlphabetLetter(letter);
  const idx = Math.max(0, Math.min(25, ch.charCodeAt(0) - 65));
  const octave = Math.floor(idx / 5);
  const ratio = PENTATONIC_RATIOS[idx % 5];
  const baseC4 = 261.63;
  // Fold gently across 2.5 octaves so every letter sounds bright & kid-friendly (never piercing)
  const clampedOct = octave % 3;
  return Number((baseC4 * ratio * Math.pow(2, clampedOct * 0.5 + 0.5)).toFixed(2));
}

export type ShapeKind =
  | 'triangle'
  | 'pyramid'
  | 'cube'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'diamond'
  | 'star'
  | 'donut'
  | 'heart';

export interface ShapeDef {
  id: ShapeKind;
  labelEn: string;
  labelId: string;
  freq: number;
  defaultColor: string;
}

export const SHAPE_DEFS: ShapeDef[] = [
  { id: 'triangle', labelEn: 'Triangle', labelId: 'Segitiga', freq: 523.25, defaultColor: '#22c55e' },
  { id: 'pyramid', labelEn: 'Pyramid', labelId: 'Piramida', freq: 587.33, defaultColor: '#f59e0b' },
  { id: 'cube', labelEn: 'Cube', labelId: 'Kubus', freq: 659.25, defaultColor: '#ef4444' },
  { id: 'sphere', labelEn: 'Sphere', labelId: 'Bola', freq: 440.0, defaultColor: '#3b82f6' },
  { id: 'cylinder', labelEn: 'Cylinder', labelId: 'Tabung', freq: 698.46, defaultColor: '#06b6d4' },
  { id: 'cone', labelEn: 'Cone', labelId: 'Kerucut', freq: 783.99, defaultColor: '#f97316' },
  { id: 'diamond', labelEn: 'Diamond', labelId: 'Berlian', freq: 880.0, defaultColor: '#a855f7' },
  { id: 'star', labelEn: 'Star', labelId: 'Bintang', freq: 987.77, defaultColor: '#facc15' },
  { id: 'donut', labelEn: 'Donut', labelId: 'Donat', freq: 1046.5, defaultColor: '#ec4899' },
  { id: 'heart', labelEn: 'Heart', labelId: 'Hati', freq: 1174.66, defaultColor: '#f43f5e' },
];

export const SHAPE_KEYS: ShapeKind[] = SHAPE_DEFS.map((d) => d.id);

export function normalizeShapeKind(raw?: string | null): ShapeKind {
  if (!raw) return 'triangle';
  const s = raw.trim().toLowerCase();
  const byId = SHAPE_DEFS.find((d) => d.id === s || d.labelEn.toLowerCase() === s || d.labelId.toLowerCase() === s);
  if (byId) return byId.id;
  for (const d of SHAPE_DEFS) {
    if (s.includes(d.id) || s.includes(d.labelEn.toLowerCase()) || s.includes(d.labelId.toLowerCase())) {
      return d.id;
    }
  }
  return 'triangle';
}

export function getShapeDef(raw?: string | null): ShapeDef {
  const kind = normalizeShapeKind(raw);
  return SHAPE_DEFS.find((d) => d.id === kind) ?? SHAPE_DEFS[0];
}

export function getShapeLabel(raw?: string | null): string {
  return getShapeDef(raw).labelEn;
}

export function getShapeNoteFreq(raw?: string | null): number {
  return getShapeDef(raw).freq;
}
