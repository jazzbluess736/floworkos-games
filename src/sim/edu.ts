import type {
  AudioPresetId,
  AudioSettings,
  EduLanguage,
  QualityLevel,
  SceneObject,
  SpellingCinematicShot,
  Waypoint,
  WordPlaylist,
} from './types.ts';
import {
  ALPHABET_LETTERS,
  detectColorNames,
  normalizeAlphabetLetter,
  normalizeShapeKind,
  SHAPE_DEFS,
} from './pluggable.ts';

// ---------------------------------------------------------------------------
// #7 Number Blocks 1–20
// ---------------------------------------------------------------------------

export const NUMBER_VALUES: number[] = Array.from({ length: 20 }, (_, i) => i + 1);

export const NUMBER_WORDS_EN: Record<number, string> = {
  1: 'One',
  2: 'Two',
  3: 'Three',
  4: 'Four',
  5: 'Five',
  6: 'Six',
  7: 'Seven',
  8: 'Eight',
  9: 'Nine',
  10: 'Ten',
  11: 'Eleven',
  12: 'Twelve',
  13: 'Thirteen',
  14: 'Fourteen',
  15: 'Fifteen',
  16: 'Sixteen',
  17: 'Seventeen',
  18: 'Eighteen',
  19: 'Nineteen',
  20: 'Twenty',
};

export const NUMBER_WORDS_ID: Record<number, string> = {
  1: 'Satu',
  2: 'Dua',
  3: 'Tiga',
  4: 'Empat',
  5: 'Lima',
  6: 'Enam',
  7: 'Tujuh',
  8: 'Delapan',
  9: 'Sembilan',
  10: 'Sepuluh',
  11: 'Sebelas',
  12: 'Dua Belas',
  13: 'Tiga Belas',
  14: 'Empat Belas',
  15: 'Lima Belas',
  16: 'Enam Belas',
  17: 'Tujuh Belas',
  18: 'Delapan Belas',
  19: 'Sembilan Belas',
  20: 'Dua Puluh',
};

export function normalizeNumberValue(raw?: string | number | null): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(1, Math.min(20, Math.round(raw)));
  }
  const match = String(raw ?? '').match(/\d+/);
  if (!match) return 1;
  return Math.max(1, Math.min(20, Number(match[0]) || 1));
}

export function getNumberWordEn(raw?: string | number | null): string {
  return NUMBER_WORDS_EN[normalizeNumberValue(raw)] ?? 'One';
}

export function getNumberWordId(raw?: string | number | null): string {
  return NUMBER_WORDS_ID[normalizeNumberValue(raw)] ?? 'Satu';
}

const NUMBER_SCALE_HZ = [
  523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5,
];

export function getNumberNoteFreq(raw?: string | number | null): number {
  const n = normalizeNumberValue(raw);
  const idx = (n - 1) % NUMBER_SCALE_HZ.length;
  const oct = Math.floor((n - 1) / NUMBER_SCALE_HZ.length);
  return Number((NUMBER_SCALE_HZ[idx] * (oct === 1 ? 1.122 : oct >= 2 ? 1.26 : 1)).toFixed(2));
}

// ---------------------------------------------------------------------------
// #8 Educational Animal Names & Sounds
// ---------------------------------------------------------------------------

export interface AnimalEduDef {
  assetId: 'cow' | 'dog' | 'horse' | 'sheep';
  labelEn: string;
  labelId: string;
  soundEn: string;
  voiceLineEn: string;
  voiceLineId: string;
  badgeColor: string;
  emoji: string;
  pitchHz: number;
}

export const ANIMAL_EDU_DEFS: Record<string, AnimalEduDef> = {
  cow: {
    assetId: 'cow',
    labelEn: 'Cow',
    labelId: 'Sapi',
    soundEn: 'Moo!',
    voiceLineEn: 'Cow! Moo!',
    voiceLineId: 'Sapi! Moo!',
    badgeColor: '#0284c7',
    emoji: 'COW',
    pitchHz: 196,
  },
  dog: {
    assetId: 'dog',
    labelEn: 'Dog',
    labelId: 'Anjing',
    soundEn: 'Woof!',
    voiceLineEn: 'Dog! Woof! Woof!',
    voiceLineId: 'Anjing! Guk guk!',
    badgeColor: '#d97706',
    emoji: 'DOG',
    pitchHz: 392,
  },
  horse: {
    assetId: 'horse',
    labelEn: 'Horse',
    labelId: 'Kuda',
    soundEn: 'Neigh!',
    voiceLineEn: 'Horse! Neigh!',
    voiceLineId: 'Kuda! Hiii!',
    badgeColor: '#92400e',
    emoji: 'HORSE',
    pitchHz: 523,
  },
  sheep: {
    assetId: 'sheep',
    labelEn: 'Sheep',
    labelId: 'Domba',
    soundEn: 'Baa!',
    voiceLineEn: 'Sheep! Baa!',
    voiceLineId: 'Domba! Mbek!',
    badgeColor: '#64748b',
    emoji: 'SHEEP',
    pitchHz: 349,
  },
};

export function getAnimalEduInfo(assetId: string): AnimalEduDef | null {
  return ANIMAL_EDU_DEFS[assetId] ?? null;
}

// ---------------------------------------------------------------------------
// #9 Color + Vehicle Type Labels & #12 Color Tunnel Palette
// ---------------------------------------------------------------------------

export const TUNNEL_PAINT_COLORS: { hex: string; en: string; id: string }[] = [
  { hex: '#ef4444', en: 'Red', id: 'Merah' },
  { hex: '#3b82f6', en: 'Blue', id: 'Biru' },
  { hex: '#22c55e', en: 'Green', id: 'Hijau' },
  { hex: '#facc15', en: 'Yellow', id: 'Kuning' },
  { hex: '#ec4899', en: 'Pink', id: 'Pink' },
  { hex: '#a855f7', en: 'Purple', id: 'Ungu' },
  { hex: '#f97316', en: 'Orange', id: 'Oranye' },
  { hex: '#06b6d4', en: 'Cyan', id: 'Toska' },
];

export function pickRandomTunnelColor(currentHex: string, rng: () => number = Math.random): {
  hex: string;
  en: string;
  id: string;
} {
  const cur = currentHex.toLowerCase();
  const candidates = TUNNEL_PAINT_COLORS.filter((c) => c.hex.toLowerCase() !== cur);
  const pool = candidates.length > 0 ? candidates : TUNNEL_PAINT_COLORS;
  const idx = Math.floor(Math.max(0, Math.min(0.9999, rng())) * pool.length);
  return pool[idx];
}

const VEHICLE_TYPE_EN: Record<string, string> = {
  dump_truck: 'Dump Truck',
  cargo_truck: 'Cargo Truck',
  city_bus: 'Bus',
  suv_offroad: 'SUV',
  sport_car: 'Race Car',
  farm_tractor: 'Tractor',
  heavy_tractor: 'Heavy Tractor',
  prop_plane: 'Airplane',
  light_jet: 'Jet',
  helicopter: 'Helicopter',
  robot_unit: 'Robot',
  citizen: 'Friend',
};

const VEHICLE_TYPE_ID: Record<string, string> = {
  dump_truck: 'Truk Dump',
  cargo_truck: 'Truk Kargo',
  city_bus: 'Bus',
  suv_offroad: 'SUV',
  sport_car: 'Mobil Balap',
  farm_tractor: 'Traktor',
  heavy_tractor: 'Traktor Berat',
  prop_plane: 'Pesawat',
  light_jet: 'Jet',
  helicopter: 'Helikopter',
  robot_unit: 'Robot',
  citizen: 'Warga',
};

function titleCase(str: string): string {
  return str
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function formatColoredVehicleName(
  assetId: string,
  fallbackName: string,
  colorHex: string,
  lang: 'en' | 'id' | 'bilingual' = 'en',
): string {
  const col = detectColorNames(colorHex);
  const typeEn = VEHICLE_TYPE_EN[assetId] ?? titleCase(fallbackName);
  const typeId = VEHICLE_TYPE_ID[assetId] ?? fallbackName;
  const colEn = titleCase(col.en);
  const colId = titleCase(col.id);
  if (lang === 'id') return `${typeId} ${colId}!`;
  if (lang === 'bilingual') return `${colEn} ${typeEn} / ${typeId} ${colId}`;
  return `${colEn} ${typeEn}!`;
}

export function formatEduCardCombined(
  obj: Pick<SceneObject, 'name' | 'assetId' | 'color' | 'eduColorName' | 'eduLabelEn'>,
  lang: EduLanguage,
): { title: string; subtitle: string; colorDot: string } | null {
  if (lang === 'off') return null;
  const col = detectColorNames(obj.color);
  const typeEn = VEHICLE_TYPE_EN[obj.assetId] ?? obj.eduLabelEn ?? obj.name;
  const typeId = VEHICLE_TYPE_ID[obj.assetId] ?? obj.name;
  const colEn = titleCase(col.en);
  const colId = titleCase(obj.eduColorName || col.id);
  if (lang === 'id') {
    return { title: `${typeId} ${colId}`.toUpperCase(), subtitle: `WARNA ${colId}`.toUpperCase(), colorDot: obj.color };
  }
  if (lang === 'en') {
    return { title: `${colEn} ${typeEn}`.toUpperCase(), subtitle: `${colEn} COLOR`.toUpperCase(), colorDot: obj.color };
  }
  return {
    title: `${colEn} ${typeEn}`.toUpperCase(),
    subtitle: `${typeId} ${colId}`.toUpperCase(),
    colorDot: obj.color,
  };
}

// ---------------------------------------------------------------------------
// #10 & #11 Auto Route A→Z and Auto Shape Tour
// ---------------------------------------------------------------------------

/**
 * Generates an ordered, smooth looping waypoint list visiting every A–Z letter block
 * or every one of the 10 3D shapes found on the map (picking the closest next match
 * to avoid wild backtracking across duplicate sets).
 */
export function buildAutoTourWaypoints(
  objects: SceneObject[],
  kind: 'az' | 'shapes',
  startPos?: { x: number; z: number },
): { waypoints: Waypoint[]; visitedLabels: string[] } {
  const waypoints: Waypoint[] = [];
  const visitedLabels: string[] = [];
  let curX = startPos?.x ?? 0;
  let curZ = startPos?.z ?? 0;

  if (kind === 'az') {
    const blocks = objects.filter((o) => o.visible && o.assetId === 'letter_block');
    for (const targetCh of ALPHABET_LETTERS) {
      const matches = blocks.filter(
        (b) => normalizeAlphabetLetter(b.decalText ?? b.name) === targetCh,
      );
      if (matches.length === 0) continue;
      matches.sort(
        (a, b) =>
          Math.hypot(a.position.x - curX, a.position.z - curZ) -
          Math.hypot(b.position.x - curX, b.position.z - curZ),
      );
      const chosen = matches[0];
      waypoints.push({ x: chosen.position.x, y: chosen.position.y, z: chosen.position.z });
      visitedLabels.push(targetCh);
      curX = chosen.position.x;
      curZ = chosen.position.z;
    }
  } else {
    const blocks = objects.filter((o) => o.visible && o.assetId === 'shape_block');
    for (const def of SHAPE_DEFS) {
      const matches = blocks.filter(
        (b) => normalizeShapeKind(b.decalText ?? b.name) === def.id,
      );
      if (matches.length === 0) continue;
      matches.sort(
        (a, b) =>
          Math.hypot(a.position.x - curX, a.position.z - curZ) -
          Math.hypot(b.position.x - curX, b.position.z - curZ),
      );
      const chosen = matches[0];
      waypoints.push({ x: chosen.position.x, y: chosen.position.y, z: chosen.position.z });
      visitedLabels.push(def.labelEn);
      curX = chosen.position.x;
      curZ = chosen.position.z;
    }
  }

  return { waypoints, visitedLabels };
}

// ---------------------------------------------------------------------------
// #13 "Find It!" Mini-Game Quiz
// ---------------------------------------------------------------------------

export interface QuizCandidate {
  objectId: string;
  kind: 'letter' | 'number' | 'shape' | 'animal';
  promptEn: string;
  promptId: string;
  label: string;
  color: string;
}

export function buildQuizCandidates(objects: SceneObject[]): QuizCandidate[] {
  const out: QuizCandidate[] = [];
  for (const o of objects) {
    if (!o.visible) continue;
    if (o.assetId === 'letter_block') {
      const ch = normalizeAlphabetLetter(o.decalText ?? o.name);
      out.push({
        objectId: o.id,
        kind: 'letter',
        promptEn: `Find Letter ${ch}!`,
        promptId: `Cari Huruf ${ch}!`,
        label: ch,
        color: o.color,
      });
    } else if (o.assetId === 'number_block') {
      const n = normalizeNumberValue(o.decalText ?? o.name);
      out.push({
        objectId: o.id,
        kind: 'number',
        promptEn: `Find Number ${n}!`,
        promptId: `Cari Angka ${n}!`,
        label: `${n}`,
        color: o.color,
      });
    } else if (o.assetId === 'shape_block') {
      const kind = normalizeShapeKind(o.decalText ?? o.name);
      const def = SHAPE_DEFS.find((d) => d.id === kind) ?? SHAPE_DEFS[0];
      out.push({
        objectId: o.id,
        kind: 'shape',
        promptEn: `Where is the ${def.labelEn}?`,
        promptId: `Mana ${def.labelId}?`,
        label: def.labelEn,
        color: o.color,
      });
    } else if (o.interaction === 'animal') {
      const ani = getAnimalEduInfo(o.assetId);
      if (ani) {
        out.push({
          objectId: o.id,
          kind: 'animal',
          promptEn: `Find the ${ani.labelEn}!`,
          promptId: `Cari ${ani.labelId}!`,
          label: ani.labelEn,
          color: ani.badgeColor,
        });
      }
    }
  }
  return out;
}

export function pickQuizTarget(
  objects: SceneObject[],
  excludeObjectId?: string | null,
  anchorPos?: { x: number; z: number },
  rng: () => number = Math.random,
): QuizCandidate | null {
  const all = buildQuizCandidates(objects);
  if (all.length === 0) return null;
  let pool = all.filter((c) => c.objectId !== excludeObjectId);
  if (pool.length === 0) pool = all;

  // Prefer reachable nearby objects within ~75m so the player/viewer can find it quickly
  if (anchorPos) {
    const objMap = new Map(objects.map((o) => [o.id, o]));
    const nearby = pool.filter((c) => {
      const obj = objMap.get(c.objectId);
      if (!obj) return false;
      return Math.hypot(obj.position.x - anchorPos.x, obj.position.z - anchorPos.z) < 85;
    });
    if (nearby.length >= 4) {
      pool = nearby;
    }
  }

  const idx = Math.floor(Math.max(0, Math.min(0.9999, rng())) * pool.length);
  return pool[idx];
}

// ---------------------------------------------------------------------------
// #15 Cinematic Camera Shot Cycle per Word
// ---------------------------------------------------------------------------

export const SPELLING_CAMERA_SHOTS: SpellingCinematicShot[] = [
  'follow',
  'side_sweep',
  'low_hero',
  'high_arc',
];

export function pickSpellingCameraShot(wordIndex: number): SpellingCinematicShot {
  const safe = Math.abs(Math.floor(wordIndex));
  return SPELLING_CAMERA_SHOTS[safe % SPELLING_CAMERA_SHOTS.length];
}

// ---------------------------------------------------------------------------
// #17 Content Audio Presets
// ---------------------------------------------------------------------------

export interface AudioPresetDef {
  id: AudioPresetId;
  label: string;
  description: string;
  patch: Partial<AudioSettings>;
}

export const AUDIO_PRESETS: AudioPresetDef[] = [
  {
    id: 'fokus_ejaan',
    label: 'Fokus Ejaan',
    description: 'Suara ejaan & huruf paling jernih, musik lembut',
    patch: {
      masterVolume: 0.9,
      musicVolume: 0.35,
      engineVolume: 0.14,
      sfxVolume: 0.9,
      ambientVolume: 0.06,
      autoDucking: true,
    },
  },
  {
    id: 'musik_ceria',
    label: 'Musik Ceria',
    description: 'Musik latar dominan ramah anak (85% / 15%)',
    patch: {
      masterVolume: 0.85,
      musicVolume: 0.85,
      engineVolume: 0.15,
      sfxVolume: 0.55,
      ambientVolume: 0.08,
      autoDucking: true,
      loopMusic: true,
    },
  },
  {
    id: 'balap_realistis',
    label: 'Balap Realistis',
    description: 'Deru mesin & efek tabrakan maksimal',
    patch: {
      masterVolume: 0.85,
      musicVolume: 0.28,
      engineVolume: 0.72,
      sfxVolume: 0.88,
      ambientVolume: 0.24,
      autoDucking: true,
    },
  },
];

// ---------------------------------------------------------------------------
// #18 Saved Word Playlists & #19 Kids-Safe Word Filter
// ---------------------------------------------------------------------------

export const WORD_PLAYLISTS_STORAGE_KEY = 'terradrive_word_playlists_v1';

export const DEFAULT_WORD_PLAYLISTS: WordPlaylist[] = [
  { id: 'nama_anak', name: 'Nama Anak', rawInput: 'ARKA,CAVA,SHANON,BUDI', builtIn: true },
  { id: 'hewan', name: 'Hewan', rawInput: 'CAT,DOG,COW,LION,DUCK,FROG', builtIn: true },
  { id: 'buah', name: 'Buah', rawInput: 'APPLE,MANGO,GRAPE,MELON,BANANA', builtIn: true },
  { id: 'warna', name: 'Warna', rawInput: 'RED,BLUE,GREEN,YELLOW,PINK,ORANGE', builtIn: true },
  { id: 'benda', name: 'Benda', rawInput: 'CAR,BUS,TRUCK,BALL,STAR,BOOK', builtIn: true },
];

// Basic multilingual profanity/unsafe token blocklist for public kids livestreams
const UNSAFE_WORD_PATTERNS = [
  'FUCK',
  'SHIT',
  'BITCH',
  'ASSHOLE',
  'DAMN',
  'DICK',
  'PUSSY',
  'PORN',
  'SEX',
  'NUDE',
  'KILL',
  'MURDER',
  'DEAD',
  'DRUG',
  'WEED',
  'NAZI',
  'HITLER',
  'ANJING',
  'BABI',
  'BANGSAT',
  'KONTOL',
  'MEMEK',
  'NGENTOT',
  'PEPEK',
  'TOLOL',
  'GOBLOK',
  'BODOH',
  'JEMBUT',
  'LONTE',
  'BAJINGAN',
  'KAMPRET',
  'TAI',
  'ASU',
];

export function filterKidsSafeWords(raw: string): {
  safeRaw: string;
  words: string[];
  blocked: string[];
} {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((t) => t.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 12))
    .filter(Boolean);

  const words: string[] = [];
  const blocked: string[] = [];

  for (const w of tokens) {
    const isUnsafe = UNSAFE_WORD_PATTERNS.some((bad) => w === bad || (bad.length >= 4 && w.includes(bad)));
    if (isUnsafe) {
      blocked.push(w);
    } else {
      words.push(w);
    }
  }

  return {
    safeRaw: words.join(','),
    words,
    blocked,
  };
}

export function loadWordPlaylists(): WordPlaylist[] {
  try {
    const raw = localStorage.getItem(WORD_PLAYLISTS_STORAGE_KEY);
    if (!raw) return DEFAULT_WORD_PLAYLISTS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_WORD_PLAYLISTS;
    const customs = parsed.filter(
      (p): p is WordPlaylist =>
        Boolean(p) &&
        typeof (p as WordPlaylist).id === 'string' &&
        typeof (p as WordPlaylist).name === 'string' &&
        typeof (p as WordPlaylist).rawInput === 'string' &&
        !(p as WordPlaylist).builtIn,
    );
    return [...DEFAULT_WORD_PLAYLISTS, ...customs];
  } catch {
    return DEFAULT_WORD_PLAYLISTS;
  }
}

export function saveWordPlaylists(playlists: WordPlaylist[]): void {
  try {
    const customs = playlists.filter((p) => !p.builtIn);
    localStorage.setItem(WORD_PLAYLISTS_STORAGE_KEY, JSON.stringify(customs));
  } catch {
    // Ignore storage quota errors
  }
}

// ---------------------------------------------------------------------------
// #20 Eco GPU / Performance Mode Config
// ---------------------------------------------------------------------------

export const ECO_MODE_STORAGE_KEY = 'terradrive_eco_mode_v1';

export interface EcoRenderConfig {
  maxPixelRatio: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  maxParticles: number;
  confettiScale: number;
  bubbleCount: number;
}

export function getEcoConfig(ecoEnabled: boolean, quality: QualityLevel): EcoRenderConfig {
  if (ecoEnabled) {
    return {
      maxPixelRatio: 1,
      shadowsEnabled: false,
      shadowMapSize: 512,
      maxParticles: 24,
      confettiScale: 0.45,
      bubbleCount: 10,
    };
  }
  if (quality === 'high') {
    return {
      maxPixelRatio: 2,
      shadowsEnabled: true,
      shadowMapSize: 1024,
      maxParticles: 90,
      confettiScale: 1.15,
      bubbleCount: 28,
    };
  }
  if (quality === 'low') {
    return {
      maxPixelRatio: 1,
      shadowsEnabled: false,
      shadowMapSize: 512,
      maxParticles: 36,
      confettiScale: 0.65,
      bubbleCount: 14,
    };
  }
  return {
    maxPixelRatio: 1.5,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    maxParticles: 64,
    confettiScale: 1.0,
    bubbleCount: 22,
  };
}
