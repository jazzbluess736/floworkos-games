import type { SceneObject } from './types.ts';
import { filterKidsSafeWords } from './edu.ts';

// ---------------------------------------------------------------------------
// #29 Multi-Language Support (EN / ID / ES / DE / FR / PT)
// ---------------------------------------------------------------------------

export type GlobalLangCode = 'en' | 'id' | 'es' | 'de' | 'fr' | 'pt';

export interface GlobalLangDef {
  code: GlobalLangCode;
  label: string;
  flag: string;
  bcp47: string;
  birthdayTemplate: (name: string) => string;
  garageSortTemplate: (color: string) => string;
  rescueActs: [string, string, string];
  requestPrefix: string;
  countPrefix: string;
  subscribeCta: string;
  ctaNameRequest: string;
  colorNames: Record<string, string>;
  numberWords: string[];
}

export const GLOBAL_LANGUAGES: Record<GlobalLangCode, GlobalLangDef> = {
  en: {
    code: 'en',
    label: 'English',
    flag: 'EN',
    bcp47: 'en-US',
    birthdayTemplate: (n) => `Happy Birthday ${n}!`,
    garageSortTemplate: (c) => `${c} goes to ${c} Garage!`,
    rescueActs: ['Oh no! Car is stuck!', 'Rescue Truck is on the way!', 'Yay! Saved together!'],
    requestPrefix: 'Request from',
    countPrefix: 'Count with me!',
    subscribeCta: 'Subscribe!',
    ctaNameRequest: 'Want your name spelled or a birthday wish? Subscribe, Like, and comment your name!',
    colorNames: {
      red: 'Red',
      blue: 'Blue',
      green: 'Green',
      yellow: 'Yellow',
      pink: 'Pink',
      purple: 'Purple',
      orange: 'Orange',
      cyan: 'Cyan',
    },
    numberWords: [
      'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
      'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty',
    ],
  },
  id: {
    code: 'id',
    label: 'Indonesia',
    flag: 'ID',
    bcp47: 'id-ID',
    birthdayTemplate: (n) => `Selamat Ulang Tahun ${n}!`,
    garageSortTemplate: (c) => `${c} masuk ke Garasi ${c}!`,
    rescueActs: ['Wah! Mobil terjebak!', 'Truk Penyelamat meluncur!', 'Hore! Berhasil diselamatkan!'],
    requestPrefix: 'Request dari',
    countPrefix: 'Ayo berhitung!',
    subscribeCta: 'Subscribe!',
    ctaNameRequest: 'Mau namamu dieja atau dirayakan ulang tahun? Subscribe, Like, lalu komen namamu ya!',
    colorNames: {
      red: 'Merah',
      blue: 'Biru',
      green: 'Hijau',
      yellow: 'Kuning',
      pink: 'Pink',
      purple: 'Ungu',
      orange: 'Oranye',
      cyan: 'Toska',
    },
    numberWords: [
      'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh',
      'Sebelas', 'Dua Belas', 'Tiga Belas', 'Empat Belas', 'Lima Belas', 'Enam Belas', 'Tujuh Belas', 'Delapan Belas', 'Sembilan Belas', 'Dua Puluh',
    ],
  },
  es: {
    code: 'es',
    label: 'Español',
    flag: 'ES',
    bcp47: 'es-ES',
    birthdayTemplate: (n) => `¡Feliz Cumpleaños ${n}!`,
    garageSortTemplate: (c) => `¡${c} va al garaje ${c}!`,
    rescueActs: ['¡Oh no! ¡El auto está atascado!', '¡El camión de rescate va en camino!', '¡Hurra! ¡Salvados!'],
    requestPrefix: 'Pedido de',
    countPrefix: '¡Cuenta conmigo!',
    subscribeCta: '¡Suscríbete!',
    ctaNameRequest: '¿Quieres tu nombre deletreado o saludo de cumpleaños? ¡Suscríbete, dale Like y comenta tu nombre!',
    colorNames: {
      red: 'Rojo',
      blue: 'Azul',
      green: 'Verde',
      yellow: 'Amarillo',
      pink: 'Rosa',
      purple: 'Morado',
      orange: 'Naranja',
      cyan: 'Cian',
    },
    numberWords: [
      'Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez',
      'Once', 'Doce', 'Trece', 'Catorce', 'Quince', 'Dieciséis', 'Diecisiete', 'Dieciocho', 'Diecinueve', 'Veinte',
    ],
  },
  de: {
    code: 'de',
    label: 'Deutsch',
    flag: 'DE',
    bcp47: 'de-DE',
    birthdayTemplate: (n) => `Alles Gute zum Geburtstag ${n}!`,
    garageSortTemplate: (c) => `${c} fährt in die ${c} Garage!`,
    rescueActs: ['Oh nein! Das Auto steckt fest!', 'Der Abschleppwagen kommt!', 'Hurra! Gerettet!'],
    requestPrefix: 'Wunsch von',
    countPrefix: 'Zähl mit mir!',
    subscribeCta: 'Abonnieren!',
    ctaNameRequest: 'Möchtest du deinen Namen buchstabiert oder ein Geburtstagslied? Abonnieren, Liken und Namen kommentieren!',
    colorNames: {
      red: 'Rot',
      blue: 'Blau',
      green: 'Grün',
      yellow: 'Gelb',
      pink: 'Pink',
      purple: 'Lila',
      orange: 'Orange',
      cyan: 'Cyan',
    },
    numberWords: [
      'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn',
      'Elf', 'Zwölf', 'Dreizehn', 'Vierzehn', 'Fünfzehn', 'Sechzehn', 'Siebzehn', 'Achtzehn', 'Neunzehn', 'Zwanzig',
    ],
  },
  fr: {
    code: 'fr',
    label: 'Français',
    flag: 'FR',
    bcp47: 'fr-FR',
    birthdayTemplate: (n) => `Joyeux Anniversaire ${n}!`,
    garageSortTemplate: (c) => `${c} va au garage ${c}!`,
    rescueActs: ['Oh non ! La voiture est bloquée !', 'La dépanneuse arrive !', 'Bravo ! Sauvés !'],
    requestPrefix: 'Demande de',
    countPrefix: 'Compte avec moi !',
    subscribeCta: 'Abonne-toi !',
    ctaNameRequest: 'Tu veux ton prénom épelé ou fêté ? Abonne-toi, Like et commente ton prénom !',
    colorNames: {
      red: 'Rouge',
      blue: 'Bleu',
      green: 'Vert',
      yellow: 'Jaune',
      pink: 'Rose',
      purple: 'Violet',
      orange: 'Orange',
      cyan: 'Cyan',
    },
    numberWords: [
      'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix',
      'Onze', 'Douze', 'Treize', 'Quatorze', 'Quinze', 'Seize', 'Dix-sept', 'Dix-huit', 'Dix-neuf', 'Vingt',
    ],
  },
  pt: {
    code: 'pt',
    label: 'Português',
    flag: 'PT',
    bcp47: 'pt-BR',
    birthdayTemplate: (n) => `Feliz Aniversário ${n}!`,
    garageSortTemplate: (c) => `${c} vai para a garagem ${c}!`,
    rescueActs: ['Ah não! O carro atolou!', 'O caminhão de resgate está chegando!', 'Viva! Salvos!'],
    requestPrefix: 'Pedido de',
    countPrefix: 'Conte comigo!',
    subscribeCta: 'Inscreva-se!',
    ctaNameRequest: 'Quer seu nome soletrado ou parabéns? Inscreva-se, curta e comente seu nome!',
    colorNames: {
      red: 'Vermelho',
      blue: 'Azul',
      green: 'Verde',
      yellow: 'Amarelo',
      pink: 'Rosa',
      purple: 'Roxo',
      orange: 'Laranja',
      cyan: 'Ciano',
    },
    numberWords: [
      'Um', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez',
      'Onze', 'Doze', 'Treze', 'Quatorze', 'Quinze', 'Dezesseis', 'Dezessete', 'Dezoito', 'Dezenove', 'Vinte',
    ],
  },
};

export const GLOBAL_LANG_LIST: GlobalLangDef[] = Object.values(GLOBAL_LANGUAGES);

export function getGlobalNumberWord(num: number, lang: GlobalLangCode): string {
  const idx = Math.max(0, Math.min(19, Math.round(num) - 1));
  return GLOBAL_LANGUAGES[lang].numberWords[idx] ?? String(num);
}

// ---------------------------------------------------------------------------
// #25 Phonics Mode (A–Z)
// ---------------------------------------------------------------------------

export interface PhonicsDef {
  letter: string;
  word: string;
  phonetic: string;
  emoji: string;
  color: string;
}

export const PHONICS_MAP: Record<string, PhonicsDef> = {
  A: { letter: 'A', word: 'Apple', phonetic: '/æ/', emoji: '🍎', color: '#ef4444' },
  B: { letter: 'B', word: 'Bus', phonetic: '/b/', emoji: '🚌', color: '#f59e0b' },
  C: { letter: 'C', word: 'Car', phonetic: '/k/', emoji: '🚗', color: '#3b82f6' },
  D: { letter: 'D', word: 'Dog', phonetic: '/d/', emoji: '🐶', color: '#92400e' },
  E: { letter: 'E', word: 'Elephant', phonetic: '/ɛ/', emoji: '🐘', color: '#64748b' },
  F: { letter: 'F', word: 'Fire Truck', phonetic: '/f/', emoji: '🚒', color: '#dc2626' },
  G: { letter: 'G', word: 'Giraffe', phonetic: '/dʒ/', emoji: '🦒', color: '#eab308' },
  H: { letter: 'H', word: 'Helicopter', phonetic: '/h/', emoji: '🚁', color: '#0ea5e9' },
  I: { letter: 'I', word: 'Ice Cream', phonetic: '/aɪ/', emoji: '🍦', color: '#ec4899' },
  J: { letter: 'J', word: 'Jet', phonetic: '/dʒ/', emoji: '✈️', color: '#2563eb' },
  K: { letter: 'K', word: 'Kite', phonetic: '/k/', emoji: '🪁', color: '#a855f7' },
  L: { letter: 'L', word: 'Lion', phonetic: '/l/', emoji: '🦁', color: '#f97316' },
  M: { letter: 'M', word: 'Moon', phonetic: '/m/', emoji: '🌙', color: '#facc15' },
  N: { letter: 'N', word: 'Nest', phonetic: '/n/', emoji: '🪺', color: '#16a34a' },
  O: { letter: 'O', word: 'Orange', phonetic: '/ɒ/', emoji: '🍊', color: '#f97316' },
  P: { letter: 'P', word: 'Plane', phonetic: '/p/', emoji: '🛩️', color: '#06b6d4' },
  Q: { letter: 'Q', word: 'Queen', phonetic: '/kw/', emoji: '👑', color: '#a855f7' },
  R: { letter: 'R', word: 'Rainbow', phonetic: '/r/', emoji: '🌈', color: '#ec4899' },
  S: { letter: 'S', word: 'Star', phonetic: '/s/', emoji: '⭐', color: '#facc15' },
  T: { letter: 'T', word: 'Truck', phonetic: '/t/', emoji: '🚚', color: '#ef4444' },
  U: { letter: 'U', word: 'Umbrella', phonetic: '/ʌ/', emoji: '☂️', color: '#3b82f6' },
  V: { letter: 'V', word: 'Van', phonetic: '/v/', emoji: '🚐', color: '#22c55e' },
  W: { letter: 'W', word: 'Whale', phonetic: '/w/', emoji: '🐳', color: '#0284c7' },
  X: { letter: 'X', word: 'Xylophone', phonetic: '/z/', emoji: '🎵', color: '#f43f5e' },
  Y: { letter: 'Y', word: 'Yacht', phonetic: '/j/', emoji: '⛵', color: '#14b8a6' },
  Z: { letter: 'Z', word: 'Zebra', phonetic: '/z/', emoji: '🦓', color: '#334155' },
};

export function getPhonicsInfo(rawLetter: string): {
  letter: string;
  word: string;
  phonetic: string;
  emoji: string;
  color: string;
  speechLine: string;
} {
  const ch = (rawLetter || 'A').toUpperCase().match(/[A-Z]/)?.[0] ?? 'A';
  const def = PHONICS_MAP[ch] ?? PHONICS_MAP.A;
  return {
    ...def,
    speechLine: `${def.letter} is for ${def.word}!`,
  };
}

// ---------------------------------------------------------------------------
// #23 Color Sorting Garage
// ---------------------------------------------------------------------------

export const GARAGE_COLOR_PALETTE = [
  { key: 'red', hex: '#ef4444' },
  { key: 'blue', hex: '#3b82f6' },
  { key: 'green', hex: '#22c55e' },
  { key: 'yellow', hex: '#facc15' },
  { key: 'pink', hex: '#ec4899' },
  { key: 'purple', hex: '#a855f7' },
];

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '#000000').replace('#', '').padEnd(6, '0').slice(0, 6);
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function findNearestGarageColorKey(hex: string): string {
  const [r, g, b] = parseHexRgb(hex);
  let bestKey = 'red';
  let bestDist = Infinity;
  for (const item of GARAGE_COLOR_PALETTE) {
    const [pr, pg, pb] = parseHexRgb(item.hex);
    const d = Math.hypot(r - pr, g - pg, b - pb);
    if (d < bestDist) {
      bestDist = d;
      bestKey = item.key;
    }
  }
  return bestKey;
}

export function checkColorSortMatch(garageHex: string, actorHex: string): {
  matched: boolean;
  colorKey: string;
} {
  const gKey = findNearestGarageColorKey(garageHex);
  const aKey = findNearestGarageColorKey(actorHex);
  return { matched: gKey === aKey, colorKey: gKey };
}

// ---------------------------------------------------------------------------
// #24 Counting Physics Drop (1 → 20)
// ---------------------------------------------------------------------------

export interface CountingDropState {
  active: boolean;
  count: number;
  spawnTimer: number;
  holdTimer: number;
  burstTriggered: boolean;
}

export function createCountingDropState(active = false): CountingDropState {
  return { active, count: 0, spawnTimer: 0, holdTimer: 0, burstTriggered: false };
}

export function stepCountingDrop(
  state: CountingDropState,
  dt: number,
): { next: CountingDropState; spawnedNumber: number | null; burstNow: boolean; resetNow: boolean } {
  if (!state.active) {
    return { next: state, spawnedNumber: null, burstNow: false, resetNow: false };
  }
  const next = { ...state };
  if (next.count < 20) {
    next.spawnTimer -= dt;
    if (next.spawnTimer <= 0) {
      next.count += 1;
      next.spawnTimer = 0.78;
      return { next, spawnedNumber: next.count, burstNow: false, resetNow: false };
    }
    return { next, spawnedNumber: null, burstNow: false, resetNow: false };
  }

  // Reached 20! Trigger celebration burst then hold 3.2s and reset cleanly.
  if (!next.burstTriggered) {
    next.burstTriggered = true;
    next.holdTimer = 3.2;
    return { next, spawnedNumber: null, burstNow: true, resetNow: false };
  }
  next.holdTimer -= dt;
  if (next.holdTimer <= 0) {
    return {
      next: createCountingDropState(true),
      spawnedNumber: null,
      burstNow: false,
      resetNow: true,
    };
  }
  return { next, spawnedNumber: null, burstNow: false, resetNow: false };
}

// ---------------------------------------------------------------------------
// #26 Mini-Story 3 Babak Otomatis (Rescue Mode)
// ---------------------------------------------------------------------------

export type RescueActId = 'act1_stuck' | 'act2_dispatch' | 'act3_celebrate';

export interface RescueFrameState {
  act: RescueActId;
  actIndex: 0 | 1 | 2;
  progress: number; // 0..1 within act
  strandedPos: { x: number; z: number };
  rescuerPos: { x: number; z: number };
  rescuerYaw: number;
  cableActive: boolean;
  celebrating: boolean;
}

export const RESCUE_STORY_DURATION_SEC = 18;

export function computeRescueStoryFrame(
  elapsedSec: number,
  center: { x: number; z: number } = { x: 0, z: 0 },
): RescueFrameState {
  const t = ((elapsedSec % RESCUE_STORY_DURATION_SEC) + RESCUE_STORY_DURATION_SEC) % RESCUE_STORY_DURATION_SEC;
  const strandedStart = { x: center.x + 14, z: center.z - 8 };
  const rescuerStart = { x: center.x - 18, z: center.z - 8 };
  const hitchPoint = { x: center.x + 7.5, z: center.z - 8 };
  const safePoint = { x: center.x - 10, z: center.z - 8 };

  if (t < 4.5) {
    return {
      act: 'act1_stuck',
      actIndex: 0,
      progress: t / 4.5,
      strandedPos: strandedStart,
      rescuerPos: rescuerStart,
      rescuerYaw: -Math.PI / 2,
      cableActive: false,
      celebrating: false,
    };
  }
  if (t < 11.5) {
    const u = (t - 4.5) / 7;
    const ease = u * u * (3 - 2 * u);
    const rx = rescuerStart.x + (hitchPoint.x - rescuerStart.x) * ease;
    return {
      act: 'act2_dispatch',
      actIndex: 1,
      progress: u,
      strandedPos: strandedStart,
      rescuerPos: { x: rx, z: center.z - 8 },
      rescuerYaw: -Math.PI / 2,
      cableActive: u > 0.72,
      celebrating: false,
    };
  }
  const u = (t - 11.5) / 6.5;
  const pull = Math.min(1, u * 1.45);
  const ease = pull * pull * (3 - 2 * pull);
  const rx = hitchPoint.x + (safePoint.x - hitchPoint.x) * ease;
  const sx = strandedStart.x + (safePoint.x + 6.5 - strandedStart.x) * ease;
  return {
    act: 'act3_celebrate',
    actIndex: 2,
    progress: u,
    strandedPos: { x: sx, z: center.z - 8 },
    rescuerPos: { x: rx, z: center.z - 8 },
    rescuerYaw: Math.PI / 2,
    cableActive: true,
    celebrating: u > 0.35,
  };
}

// ---------------------------------------------------------------------------
// #27 Batch Shorts Factory (9:16 Auto Queue)
// ---------------------------------------------------------------------------

export interface BatchShortItem {
  word: string;
  durationSec: number;
  filename: string;
}

export function buildBatchShortsQueue(
  rawWords: string,
  secondsPerLetter = 4.5,
  celebrateSec = 2.6,
): BatchShortItem[] {
  const { words } = filterKidsSafeWords(rawWords);
  return words.slice(0, 12).map((word) => {
    const durationSec = Math.max(8, Math.min(35, Number((word.length * secondsPerLetter + celebrateSec).toFixed(1))));
    const slug = word.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return {
      word,
      durationSec,
      filename: `flow-shorts-${slug}-9x16.webm`,
    };
  });
}

// ---------------------------------------------------------------------------
// #28 Director Script Replay (.json)
// ---------------------------------------------------------------------------

export interface DirectorKeyframe {
  t: number; // seconds from start
  event: 'camera' | 'letter' | 'word' | 'theme' | 'quiz' | 'birthday' | 'rescue';
  value: string;
}

export interface DirectorScript {
  version: 1;
  title: string;
  createdAt: string;
  lang: GlobalLangCode;
  durationSec: number;
  keyframes: DirectorKeyframe[];
}

export function serializeDirectorScript(script: DirectorScript): string {
  return JSON.stringify(script, null, 2);
}

export function validateDirectorScript(raw: unknown): DirectorScript | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<DirectorScript>;
  if (s.version !== 1 || typeof s.title !== 'string' || !Array.isArray(s.keyframes)) return null;
  const validLangs: GlobalLangCode[] = ['en', 'id', 'es', 'de', 'fr', 'pt'];
  const lang: GlobalLangCode = validLangs.includes(s.lang as GlobalLangCode) ? (s.lang as GlobalLangCode) : 'en';
  const keyframes = s.keyframes.filter(
    (k): k is DirectorKeyframe =>
      Boolean(k) &&
      typeof k.t === 'number' &&
      Number.isFinite(k.t) &&
      typeof k.event === 'string' &&
      typeof k.value === 'string',
  );
  return {
    version: 1,
    title: s.title.slice(0, 64),
    createdAt: typeof s.createdAt === 'string' ? s.createdAt : new Date().toISOString(),
    lang,
    durationSec: typeof s.durationSec === 'number' ? Math.max(0, s.durationSec) : 0,
    keyframes: keyframes.sort((a, b) => a.t - b.t),
  };
}

// ---------------------------------------------------------------------------
// #30 Weather & Theme Trigger (Neon Night Party, Snow, Rainbow Rain)
// ---------------------------------------------------------------------------

export type SceneThemeEffect = 'none' | 'neon_party' | 'snow' | 'rainbow_rain' | 'storm';

export interface ThemeEffectConfig {
  id: SceneThemeEffect;
  label: string;
  skyTint: string | null;
  fogTint: string | null;
  ambientBoost: number;
  emissiveBoost: number;
  particleCount: number;
}

export const THEME_EFFECT_OPTIONS: ThemeEffectConfig[] = [
  { id: 'none', label: 'Normal', skyTint: null, fogTint: null, ambientBoost: 0, emissiveBoost: 0, particleCount: 0 },
  { id: 'neon_party', label: 'Neon Night', skyTint: '#0b1026', fogTint: '#1e1b4b', ambientBoost: -0.35, emissiveBoost: 0.72, particleCount: 160 },
  { id: 'snow', label: 'Snow', skyTint: '#cbd5e1', fogTint: '#e2e8f0', ambientBoost: 0.15, emissiveBoost: 0, particleCount: 220 },
  { id: 'rainbow_rain', label: 'Rainbow Rain', skyTint: '#a5b4fc', fogTint: '#dbeafe', ambientBoost: 0.08, emissiveBoost: 0.18, particleCount: 220 },
  { id: 'storm', label: 'Badai Petir', skyTint: '#334155', fogTint: '#475569', ambientBoost: -0.22, emissiveBoost: 0.35, particleCount: 260 },
];

export function getThemeEffectConfig(id: SceneThemeEffect): ThemeEffectConfig {
  return THEME_EFFECT_OPTIONS.find((t) => t.id === id) ?? THEME_EFFECT_OPTIONS[0];
}

// ---------------------------------------------------------------------------
// #31 Auto Branding Intro / Outro Settings
// ---------------------------------------------------------------------------

export const BRANDING_STORAGE_KEY = 'terradrive_branding_v1';

export interface BrandingSettings {
  enabled: boolean;
  channelName: string;
  logoDataUrl?: string;
  accentColor: string;
  showCta: boolean;
  ctaText: string;
}

export const DEFAULT_BRANDING_SETTINGS: BrandingSettings = {
  enabled: false,
  channelName: 'FLOW KIDS TV',
  accentColor: '#f59e0b',
  showCta: true,
  ctaText: 'Subscribe!',
};

export function loadBrandingSettings(): BrandingSettings {
  try {
    const raw = localStorage.getItem(BRANDING_STORAGE_KEY);
    if (!raw) return DEFAULT_BRANDING_SETTINGS;
    return { ...DEFAULT_BRANDING_SETTINGS, ...(JSON.parse(raw) as Partial<BrandingSettings>) };
  } catch {
    return DEFAULT_BRANDING_SETTINGS;
  }
}

export function saveBrandingSettings(settings: BrandingSettings): void {
  try {
    localStorage.setItem(BRANDING_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

// ---------------------------------------------------------------------------
// #32 Live Chat Queue (!nama ARKA)
// ---------------------------------------------------------------------------

export interface ChatQueueItem {
  id: string;
  viewer: string;
  word: string;
  addedAt: number;
}

export function parseLiveChatCommands(rawText: string): ChatQueueItem[] {
  const lines = rawText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: ChatQueueItem[] = [];
  const now = Date.now();

  lines.forEach((line, idx) => {
    let viewer = 'Viewer';
    let candidate = line;

    // Pattern: "@budi: !nama ARKA" or "budi: !eja CAVA"
    const viewerMatch = line.match(/^@?([a-zA-Z0-9_.-]{2,24})\s*[:\-]\s*(.+)$/);
    if (viewerMatch) {
      viewer = viewerMatch[1];
      candidate = viewerMatch[2];
    }

    // Strip optional !nama / !name / !eja / !spell prefix
    candidate = candidate.replace(/^!(nama|name|eja|spell)\s+/i, '').trim();
    const safe = filterKidsSafeWords(candidate);
    if (safe.words.length > 0) {
      out.push({
        id: `chat_${now}_${idx}`,
        viewer,
        word: safe.words[0],
        addedAt: now + idx,
      });
    }
  });

  return out;
}

// ---------------------------------------------------------------------------
// #33 Birthday Mode (Personalized Gift Generator)
// ---------------------------------------------------------------------------

export interface BirthdaySettings {
  active: boolean;
  childName: string;
  vehicleColor: string;
  cakeMessage?: string;
  autoSpell?: boolean;
}

export function getBirthdaySafeName(rawName: string): string {
  return filterKidsSafeWords(rawName || 'FRIEND').words[0] ?? 'FRIEND';
}

export function buildBirthdayBanner(settings: BirthdaySettings, lang: GlobalLangCode): string {
  const safe = getBirthdaySafeName(settings.childName);
  const custom = settings.cakeMessage?.trim();
  if (custom) {
    return `${custom.toUpperCase()} ${safe}!`;
  }
  return GLOBAL_LANGUAGES[lang].birthdayTemplate(safe);
}

// ---------------------------------------------------------------------------
// #34 Theme Pack Definitions (.zip pluggable)
// ---------------------------------------------------------------------------

export type ThemePackId = 'dinosaur' | 'space' | 'emergency' | 'construction';

export interface ThemePackDef {
  id: ThemePackId;
  name: string;
  subtitle: string;
  accent: string;
  skyTop: string;
  skyHorizon: string;
  weatherEffect: SceneThemeEffect;
  words: string;
  vehicleColor: string;
  props: { assetId: string; count: number; color: string }[];
}

export const THEME_PACK_DEFS: ThemePackDef[] = [
  {
    id: 'dinosaur',
    name: 'Dinosaur Park',
    subtitle: 'Dunia hutan hijau purba, batu raksasa & kata dino',
    accent: '#22c55e',
    skyTop: '#166534',
    skyHorizon: '#bbf7d0',
    weatherEffect: 'none',
    words: 'DINO,TREX,ROAR,EGG,JUNGLE',
    vehicleColor: '#16a34a',
    props: [
      { assetId: 'oak_tree', count: 8, color: '#15803d' },
      { assetId: 'rock_cluster', count: 6, color: '#57534e' },
      { assetId: 'physics_ball', count: 6, color: '#facc15' },
    ],
  },
  {
    id: 'space',
    name: 'Space Galaxy',
    subtitle: 'Tema neon malam antariksa, bintang & roket jet',
    accent: '#a855f7',
    skyTop: '#090b1d',
    skyHorizon: '#312e81',
    weatherEffect: 'neon_party',
    words: 'STAR,MOON,MARS,ROCKET,SUN',
    vehicleColor: '#a855f7',
    props: [
      { assetId: 'ring_gate', count: 4, color: '#38bdf8' },
      { assetId: 'shape_block', count: 6, color: '#facc15' },
      { assetId: 'hot_air_balloon', count: 4, color: '#8b5cf6' },
    ],
  },
  {
    id: 'emergency',
    name: 'Emergency Rescue',
    subtitle: 'Tim truk pemadam, polisi & misi penyelamatan kota',
    accent: '#ef4444',
    skyTop: '#1d4ed8',
    skyHorizon: '#dbeafe',
    weatherEffect: 'none',
    words: 'FIRE,HELP,HERO,TRUCK,SAVE',
    vehicleColor: '#ef4444',
    props: [
      { assetId: 'traffic_cone', count: 8, color: '#f97316' },
      { assetId: 'barrier', count: 6, color: '#f8fafc' },
      { assetId: 'color_garage', count: 2, color: '#ef4444' },
    ],
  },
  {
    id: 'construction',
    name: 'Construction Zone',
    subtitle: 'Truk dump kuning, traktor berat, peti & kerucut proyek',
    accent: '#f59e0b',
    skyTop: '#0369a1',
    skyHorizon: '#fef3c7',
    weatherEffect: 'none',
    words: 'DUMP,DIG,LOAD,BUILD,CRANE',
    vehicleColor: '#f59e0b',
    props: [
      { assetId: 'crate', count: 10, color: '#d97706' },
      { assetId: 'traffic_cone', count: 8, color: '#f97316' },
      { assetId: 'barrier', count: 6, color: '#facc15' },
    ],
  },
];

export function filterValidSceneObjects(raw: unknown): SceneObject[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((o): o is SceneObject => Boolean(o && typeof (o as SceneObject).id === 'string' && typeof (o as SceneObject).assetId === 'string'));
}
