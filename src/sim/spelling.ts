export const SPELLING_COLORS = [
  '#ef4444', // red
  '#3b82f6', // blue
  '#22c55e', // green
  '#f59e0b', // amber
  '#ec4899', // pink
  '#a855f7', // purple
  '#06b6d4', // cyan
  '#f97316', // orange
];

export type SpellingRouteArchetype =
  | 'slalom'
  | 'grand_arc'
  | 'spiral'
  | 'cross_quadrant'
  | 'figure_eight'
  | 'wild_rally';

export const SPELLING_ARCHETYPES: SpellingRouteArchetype[] = [
  'slalom',
  'grand_arc',
  'spiral',
  'cross_quadrant',
  'figure_eight',
  'wild_rally',
];

export const SPELLING_ARCHETYPE_LABELS: Record<SpellingRouteArchetype, string> = {
  slalom: 'Slalom Acak',
  grand_arc: 'Lintas Panorama',
  spiral: 'Spiral Dunia',
  cross_quadrant: 'Jelajah 4 Zona',
  figure_eight: 'Tikungan 8',
  wild_rally: 'Reli Bukit',
};

export interface SpellingLetterNode {
  index: number;
  letter: string;
  color: string;
  x: number;
  z: number;
  /** Smooth unwrapped road heading (rotationY where local -Z is forward) at this letter */
  headingRotY: number;
  /** Exact arc-length distance along the curved path from approachPoint to this letter */
  distAlongPath: number;
  /** Exact time (sec) from word start when vehicle reaches this letter */
  hitTimeSec: number;
}

export interface SpellingPathPoint {
  x: number;
  z: number;
  dist: number;
  /** Precomputed C1-smooth heading (rotationY where local -Z is forward) for jitter-free steering */
  headingRotY: number;
}

export interface SpellingLayout {
  word: string;
  archetype: SpellingRouteArchetype;
  archetypeLabel: string;
  letters: SpellingLetterNode[];
  /** Very dense C1-smooth curved points along the entire cross-country adventure route */
  pathPoints: SpellingPathPoint[];
  approachPoint: { x: number; z: number };
  exitPoint: { x: number; z: number };
  /** Average curved arc distance (m) between consecutive letters */
  letterSpacingM: number;
  /** Exact seconds between consecutive letter hits (always matches secondsPerLetter) */
  secondsPerLetter: number;
  leadInSec: number;
  celebrateSec: number;
  /** Vehicle cruising speed (m/s) along the winding route */
  speedMs: number;
  totalDriveDist: number;
  totalDriveSec: number;
  totalWordSec: number;
  /** Seed used to generate this unique wild cross-country route */
  routeSeed: number;
}

export interface SpellingTimelineState {
  phase: 'approach' | 'driving' | 'celebrating';
  hitCount: number;
  nextLetterIndex: number;
  secToNextLetter: number;
  driveDist: number;
  zoomFactor: number;
  finishedWord: boolean;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * True 2D Centripetal Catmull-Rom spline (Barry & Goldman formulation, alpha=0.5).
 * Mathematically eliminates cusps & overshoots even when a short 22m approach meets a 180m cross-map leg!
 */
function centripetalCatmullRom2D(
  p0: { x: number; z: number },
  p1: { x: number; z: number },
  p2: { x: number; z: number },
  p3: { x: number; z: number },
  u: number,
): { x: number; z: number } {
  const stepT = (ti: number, a: { x: number; z: number }, b: { x: number; z: number }) =>
    ti + Math.pow(Math.max(1e-4, Math.hypot(b.x - a.x, b.z - a.z)), 0.5);
  const t0 = 0;
  const t1 = stepT(t0, p0, p1);
  const t2 = stepT(t1, p1, p2);
  const t3 = stepT(t2, p2, p3);
  const t = t1 + (t2 - t1) * u;

  const lerpPt = (
    a: { x: number; z: number },
    b: { x: number; z: number },
    ta: number,
    tb: number,
  ) => {
    const denom = tb - ta || 1e-4;
    return {
      x: ((tb - t) / denom) * a.x + ((t - ta) / denom) * b.x,
      z: ((tb - t) / denom) * a.z + ((t - ta) / denom) * b.z,
    };
  };
  const a1 = lerpPt(p0, p1, t0, t1);
  const a2 = lerpPt(p1, p2, t1, t2);
  const a3 = lerpPt(p2, p3, t2, t3);
  const b1 = lerpPt(a1, a2, t0, t2);
  const b2 = lerpPt(a2, a3, t1, t3);
  return lerpPt(b1, b2, t1, t2);
}

/** Shortest signed angle delta (-PI, PI] for seamless continuous yaw interpolation */
export function shortestAngleDelta(fromRad: number, toRad: number): number {
  let d = (toRad - fromRad) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-6) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  const cx = ax + abx * t;
  const cz = az + abz * t;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}

/**
 * Parses comma/newline-separated words into clean uppercase A–Z tokens.
 * Example: "ARKA, cava, SHANON, , budi!" -> ["ARKA", "CAVA", "SHANON", "BUDI"]
 */
export function parseWordList(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,\n;|]+/)
    .map((part) => part.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 12))
    .filter((w) => w.length > 0)
    .slice(0, 24);
}

/**
 * Picks a distinct random route archetype, avoiding immediate repetition.
 */
function pickArchetype(
  rng: () => number,
  forced?: SpellingRouteArchetype,
  exclude?: SpellingRouteArchetype,
): SpellingRouteArchetype {
  if (forced) return forced;
  const pool = exclude ? SPELLING_ARCHETYPES.filter((a) => a !== exclude) : SPELLING_ARCHETYPES;
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

/**
 * Generates raw letter waypoints according to 6 wildly varied cross-country route archetypes!
 * All waypoints stay comfortably inside map bounds while exploring ALL 4 quadrants, hills & valleys.
 */
function generateArchetypePoints(
  archetype: SpellingRouteArchetype,
  n: number,
  safeHalf: number,
  stepLen: number,
  leadLen: number,
  rng: () => number,
): { approachPoint: { x: number; z: number }; rawLetterPts: { x: number; z: number }[] } {
  const dir = rng() > 0.5 ? 1 : -1;
  const baseAngle = rng() * Math.PI * 2;
  const maxR = safeHalf * 0.92;
  const minR = safeHalf * 0.24;

  if (archetype === 'grand_arc') {
    const rBase = safeHalf * (0.62 + rng() * 0.22);
    const totalSweep = Math.min(Math.PI * 1.9, Math.max(Math.PI * 0.85, (n * stepLen) / Math.max(30, rBase)));
    const aStart = baseAngle - dir * 0.28;
    const approachPoint = {
      x: clamp(Math.cos(aStart) * (rBase * (0.9 + rng() * 0.14)), -maxR, maxR),
      z: clamp(Math.sin(aStart) * (rBase * (0.9 + rng() * 0.14)), -maxR, maxR),
    };
    const rawLetterPts: { x: number; z: number }[] = [];
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0;
      const a = baseAngle + dir * totalSweep * u;
      const wobble = Math.sin(u * Math.PI * 3 + rng() * 0.4) * (safeHalf * 0.16);
      const r = clamp(rBase + wobble, minR, maxR);
      rawLetterPts.push({ x: clamp(Math.cos(a) * r, -maxR, maxR), z: clamp(Math.sin(a) * r, -maxR, maxR) });
    }
    return { approachPoint, rawLetterPts };
  }

  if (archetype === 'spiral') {
    const startOuter = rng() > 0.5;
    const r0 = startOuter ? maxR * 0.84 : safeHalf * 0.36;
    const r1 = startOuter ? safeHalf * 0.36 : maxR * 0.84;
    // Keep consecutive letters ~75-100 deg apart so Catmull-Rom forms a silky golden spiral with zero cusps!
    const totalTurns = Math.min(1.15, Math.max(0.65, (n - 1) * 0.24));
    const aApproach = baseAngle - dir * 0.48;
    const rApp = clamp(r0 + (startOuter ? 4 : -4), safeHalf * 0.28, maxR * 0.9);
    const approachPoint = {
      x: clamp(Math.cos(aApproach) * rApp, -maxR, maxR),
      z: clamp(Math.sin(aApproach) * rApp, -maxR, maxR),
    };
    const rawLetterPts: { x: number; z: number }[] = [];
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0;
      const a = baseAngle + dir * Math.PI * 2 * totalTurns * u;
      const r = r0 + (r1 - r0) * u;
      rawLetterPts.push({
        x: clamp(Math.cos(a) * r, -maxR, maxR),
        z: clamp(Math.sin(a) * r, -maxR, maxR),
      });
    }
    return { approachPoint, rawLetterPts };
  }

  if (archetype === 'cross_quadrant') {
    // Leap boldly across ALL 4 map quadrants (NW, NE, SE, SW) with big organic offsets!
    const quadOrder = [0, 1, 2, 3];
    for (let i = quadOrder.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [quadOrder[i], quadOrder[j]] = [quadOrder[j], quadOrder[i]];
    }
    const rawLetterPts: { x: number; z: number }[] = [];
    for (let i = 0; i < n; i++) {
      const q = quadOrder[i % 4];
      const sx = q === 1 || q === 2 ? 1 : -1;
      const sz = q === 2 || q === 3 ? 1 : -1;
      const r = safeHalf * (0.42 + rng() * 0.44);
      const qJitter = (rng() - 0.5) * 0.45;
      const ang = Math.atan2(sz, sx) + qJitter;
      let px = clamp(Math.cos(ang) * r, -maxR, maxR);
      let pz = clamp(Math.sin(ang) * r, -maxR, maxR);
      // Push away from immediate predecessor so every leg is a wide dramatic journey
      if (i > 0) {
        const prev = rawLetterPts[i - 1];
        const d = Math.hypot(px - prev.x, pz - prev.z);
        if (d < 46) {
          const pushAng = Math.atan2(pz - prev.z || sz, px - prev.x || sx);
          px = clamp(prev.x + Math.cos(pushAng) * 52, -maxR, maxR);
          pz = clamp(prev.z + Math.sin(pushAng) * 52, -maxR, maxR);
        }
      }
      rawLetterPts.push({ x: px, z: pz });
    }
    const p0 = rawLetterPts[0];
    const p1 = rawLetterPts[1] ?? { x: 0, z: 0 };
    const initAng = Math.atan2(p0.z - p1.z, p0.x - p1.x) + dir * 0.25;
    let appX = p0.x + Math.cos(initAng) * leadLen;
    let appZ = p0.z + Math.sin(initAng) * leadLen;
    if (Math.abs(appX) > maxR || Math.abs(appZ) > maxR) {
      // Approach smoothly perpendicular-inward toward map center so we never fold back onto p0!
      const perp = Math.atan2(-p0.z, -p0.x) + dir * 0.35;
      appX = p0.x + Math.cos(perp) * leadLen;
      appZ = p0.z + Math.sin(perp) * leadLen;
    }
    const approachPoint = { x: appX, z: appZ };
    return { approachPoint, rawLetterPts };
  }

  if (archetype === 'figure_eight') {
    const rx = safeHalf * (0.58 + rng() * 0.14);
    const rz = safeHalf * (0.42 + rng() * 0.16);
    const cosR = Math.cos(baseAngle);
    const sinR = Math.sin(baseAngle);
    const rotPt = (lx: number, lz: number) => ({
      x: clamp(lx * cosR - lz * sinR, -maxR, maxR),
      z: clamp(lx * sinR + lz * cosR, -maxR, maxR),
    });
    const tApp = -0.45 * dir;
    const approachPoint = rotPt(Math.sin(tApp) * rx, Math.sin(tApp * 2) * rz);
    const rawLetterPts: { x: number; z: number }[] = [];
    const spanPi = Math.min(1.75, 0.65 + (n - 1) * 0.2);
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0;
      const t = (0.15 + u * spanPi) * Math.PI * dir;
      const lx = Math.sin(t) * rx;
      const lz = Math.sin(t * 2) * rz;
      rawLetterPts.push(rotPt(lx, lz));
    }
    return { approachPoint, rawLetterPts };
  }

  // 'slalom' or 'wild_rally' — bold randomized free-roam rally bends across the whole terrain
  const isSlalom = archetype === 'slalom';
  const startR = Math.min(maxR * 0.85, Math.max(58, stepLen * Math.min(2.1, n * 0.48)));
  const approachPoint = {
    x: clamp(Math.cos(baseAngle) * startR, -maxR, maxR),
    z: clamp(Math.sin(baseAngle) * startR, -maxR, maxR),
  };
  let heading = Math.atan2(-approachPoint.z, -approachPoint.x) + (rng() - 0.5) * 0.9;
  let turnSide = dir;
  const controlPts: { x: number; z: number }[] = [approachPoint];
  const rawLetterPts: { x: number; z: number }[] = [];

  let curX = clamp(approachPoint.x + Math.cos(heading) * leadLen, -maxR, maxR);
  let curZ = clamp(approachPoint.z + Math.sin(heading) * leadLen, -maxR, maxR);
  rawLetterPts.push({ x: curX, z: curZ });
  controlPts.push({ x: curX, z: curZ });

  for (let i = 1; i < n; i++) {
    turnSide = isSlalom ? -turnSide : rng() > 0.35 ? -turnSide : turnSide;
    let bestPt = { x: curX, z: curZ };
    let bestScore = -1e9;
    const minSweep = isSlalom ? 58 : 38;
    const maxSweep = isSlalom ? 108 : 118;

    for (let attempt = 0; attempt < 24; attempt++) {
      const side = attempt < 10 ? turnSide : attempt % 2 === 0 ? turnSide : -turnSide;
      const sweepDeg = minSweep + rng() * (maxSweep - minSweep);
      const candAng = heading + side * ((sweepDeg * Math.PI) / 180);
      const lenJitter = stepLen * (isSlalom ? 0.88 + rng() * 0.28 : 0.9 + rng() * 0.42);
      const cx = curX + Math.cos(candAng) * lenJitter;
      const cz = curZ + Math.sin(candAng) * lenJitter;

      const distFromOrigin = Math.hypot(cx, cz);
      const inBounds = Math.abs(cx) <= maxR && Math.abs(cz) <= maxR;
      let minClear = 1e9;
      for (const prev of controlPts) {
        minClear = Math.min(minClear, Math.hypot(cx - prev.x, cz - prev.z));
      }
      const score =
        (inBounds ? 1000 : -1500 - distFromOrigin * 6) +
        Math.min(minClear, 68) * 4.5 +
        (rng() - 0.5) * 45;
      if (score > bestScore) {
        bestScore = score;
        bestPt = { x: cx, z: cz };
      }
    }

    curX = clamp(bestPt.x, -maxR, maxR);
    curZ = clamp(bestPt.z, -maxR, maxR);
    heading = Math.atan2(curZ - controlPts[controlPts.length - 1].z, curX - controlPts[controlPts.length - 1].x);
    rawLetterPts.push({ x: curX, z: curZ });
    controlPts.push({ x: curX, z: curZ });
  }

  return { approachPoint, rawLetterPts };
}

/**
 * Generates an ultra-smooth, wildly randomized cross-country adventure route
 * across the entire 3D world following the exact spelling order (e.g. A -> R -> K -> A).
 *
 * Guarantees:
 * - C1-smooth dense spline (`40 samples/segment`) with unwrapped `headingRotY` -> ZERO stutter/jitter!
 * - 6 genuinely distinct route archetypes (no boring monotonous road!)
 * - Exact `secondsPerLetter` (default 5.0s) along the ACTUAL curved arc length
 * - Stays safely inside map bounds while exploring ALL 4 quadrants & real terrain hills!
 */
export function computeSpellingLayout(
  rawWord: string,
  opts: {
    mapSize?: number;
    secondsPerLetter?: number;
    leadInSec?: number;
    celebrateSec?: number;
    preferredSpeedMs?: number;
    routeSeed?: number;
    archetype?: SpellingRouteArchetype;
    excludeArchetype?: SpellingRouteArchetype;
  } = {},
): SpellingLayout {
  const words = parseWordList(rawWord);
  const word = words[0] ?? 'ARKA';
  const mapSize = Math.max(180, opts.mapSize ?? 360);
  const secondsPerLetter = clamp(opts.secondsPerLetter ?? 5, 3, 12);
  const leadInSec = clamp(opts.leadInSec ?? 2.2, 1.5, 4);
  const celebrateSec = clamp(opts.celebrateSec ?? 2.6, 1.8, 6);
  const safeHalf = mapSize * 0.39; // broader exploration across real hills & quadrants!
  const routeSeed = opts.routeSeed ?? hashSeed(`${word}:${Math.round(secondsPerLetter * 10)}`);
  const rng = makeRng(routeSeed);
  const archetype = pickArchetype(rng, opts.archetype, opts.excludeArchetype);

  const n = word.length;
  const desiredSpeed = clamp(opts.preferredSpeedMs ?? 9.2, 6.5, 13.5);
  const stepLen = clamp(desiredSpeed * secondsPerLetter * 0.96, 36, 62);
  const leadLen = Math.max(22, stepLen * (leadInSec / secondsPerLetter));
  const exitLen = 18;

  const { approachPoint, rawLetterPts } = generateArchetypePoints(
    archetype,
    n,
    safeHalf,
    stepLen,
    leadLen,
    rng,
  );

  // Build control points with gentle scenic exit tail for celebratory full-word zoom!
  // Never clamp exitPoint backwards onto lastPt (which creates a sharp 180° hairpin cusp).
  const lastPt = rawLetterPts[rawLetterPts.length - 1] ?? { x: 0, z: 0 };
  const prevPt = rawLetterPts[rawLetterPts.length - 2] ?? approachPoint;
  const exitAng = Math.atan2(lastPt.z - prevPt.z, lastPt.x - prevPt.x);
  const exitBound = safeHalf * 1.15;
  let exitX = lastPt.x + Math.cos(exitAng) * exitLen;
  let exitZ = lastPt.z + Math.sin(exitAng) * exitLen;
  if (Math.abs(exitX) > exitBound || Math.abs(exitZ) > exitBound) {
    // Gently blend toward inward direction (max ~35°) so exit stays tangent-smooth!
    const inwardAng = Math.atan2(-lastPt.z, -lastPt.x);
    const delta = shortestAngleDelta(exitAng, inwardAng);
    const blendedAng = exitAng + Math.max(-0.6, Math.min(0.6, delta));
    exitX = lastPt.x + Math.cos(blendedAng) * Math.min(exitLen, 12);
    exitZ = lastPt.z + Math.sin(blendedAng) * Math.min(exitLen, 12);
  }
  const exitPoint = { x: exitX, z: exitZ };

  const controlPts = [
    approachPoint,
    ...rawLetterPts,
    exitPoint,
  ];

  // Ultra-dense Catmull-Rom spline (40 samples/seg) for silky-smooth steering & zero chording!
  const samplesPerSeg = 40;
  const rawSamples: { x: number; z: number }[] = [];
  const controlDistIndices: number[] = [];

  for (let seg = 0; seg < controlPts.length - 1; seg++) {
    controlDistIndices.push(rawSamples.length);
    const p1 = controlPts[seg];
    const p2 = controlPts[seg + 1];
    // Linearly extrapolated phantom endpoints prevent zero-velocity cusps at d=0 and d=end!
    const p0 = seg === 0
      ? { x: 2 * p1.x - p2.x, z: 2 * p1.z - p2.z }
      : controlPts[seg - 1];
    const p3 = seg === controlPts.length - 2
      ? { x: 2 * p2.x - p1.x, z: 2 * p2.z - p1.z }
      : controlPts[seg + 2];

    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      rawSamples.push(centripetalCatmullRom2D(p0, p1, p2, p3, t));
    }
  }
  controlDistIndices.push(rawSamples.length);
  rawSamples.push({ x: exitPoint.x, z: exitPoint.z });

  // Build cumulative arc length + continuous UNWRAPPED C1 heading tangents (using wide central difference window!)
  const pathPoints: SpellingPathPoint[] = [];
  let accDist = 0;
  let prevYaw = 0;
  for (let i = 0; i < rawSamples.length; i++) {
    const p = rawSamples[i];
    if (i > 0) {
      accDist += Math.hypot(p.x - rawSamples[i - 1].x, p.z - rawSamples[i - 1].z);
    }
    const back = rawSamples[Math.max(0, i - 6)];
    const ahead = rawSamples[Math.min(rawSamples.length - 1, i + 6)];
    const rawYaw = Math.atan2(-(ahead.x - back.x), -(ahead.z - back.z));
    const yaw = i === 0 ? rawYaw : prevYaw + shortestAngleDelta(prevYaw, rawYaw);
    prevYaw = yaw;
    pathPoints.push({
      x: Number(p.x.toFixed(3)),
      z: Number(p.z.toFixed(3)),
      dist: Number(accDist.toFixed(4)),
      headingRotY: yaw,
    });
  }

  // Exact curved letter-to-letter arc lengths & speed calibration
  const letterDists: number[] = rawLetterPts.map((_, i) => pathPoints[controlDistIndices[i + 1]]?.dist ?? 0);
  const avgSegDist = n > 1 ? (letterDists[n - 1] - letterDists[0]) / (n - 1) : stepLen;
  const speedMs = Number((avgSegDist / secondsPerLetter).toFixed(4));

  const letters: SpellingLetterNode[] = rawLetterPts.map((pt, i) => {
    const idxInPath = controlDistIndices[i + 1];
    const sample = pathPoints[idxInPath] ?? pathPoints[pathPoints.length - 1];
    return {
      index: i,
      letter: word[i],
      color: SPELLING_COLORS[i % SPELLING_COLORS.length],
      x: Number(pt.x.toFixed(2)),
      z: Number(pt.z.toFixed(2)),
      headingRotY: sample?.headingRotY ?? 0,
      distAlongPath: Number((letterDists[i] ?? 0).toFixed(3)),
      // Exact hit timing anchored strictly to secondsPerLetter per letter step!
      hitTimeSec: Number((leadInSec + i * secondsPerLetter).toFixed(3)),
    };
  });

  const totalDriveDist = Number(accDist.toFixed(3));
  const totalDriveSec = Number(
    (leadInSec + Math.max(0, n - 1) * secondsPerLetter + exitLen / Math.max(4, speedMs)).toFixed(3),
  );

  return {
    word,
    archetype,
    archetypeLabel: SPELLING_ARCHETYPE_LABELS[archetype],
    letters,
    pathPoints,
    approachPoint: { x: Number(approachPoint.x.toFixed(2)), z: Number(approachPoint.z.toFixed(2)) },
    exitPoint: { x: Number(exitPoint.x.toFixed(2)), z: Number(exitPoint.z.toFixed(2)) },
    letterSpacingM: Number(avgSegDist.toFixed(2)),
    secondsPerLetter,
    leadInSec,
    celebrateSec,
    speedMs,
    totalDriveDist,
    totalDriveSec,
    totalWordSec: Number((totalDriveSec + celebrateSec).toFixed(3)),
    routeSeed,
  };
}

/**
 * Smoothly maps elapsed time -> exact arc distance passing through each letter node at
 * EXACTLY `letter.hitTimeSec` (guaranteed `secondsPerLetter` seconds between hits!).
 */
function elapsedToArcDist(layout: SpellingLayout, elapsedSec: number): number {
  const n = layout.letters.length;
  if (n === 0) return 0;
  const t = Math.max(0, elapsedSec);

  const l0 = layout.letters[0];
  if (t <= l0.hitTimeSec) {
    const k = l0.hitTimeSec > 0 ? t / l0.hitTimeSec : 1;
    // Slight ease-out approach so start feels natural and buttery
    return l0.distAlongPath * k;
  }

  for (let i = 0; i < n - 1; i++) {
    const a = layout.letters[i];
    const b = layout.letters[i + 1];
    if (t <= b.hitTimeSec) {
      const span = b.hitTimeSec - a.hitTimeSec;
      const k = span > 0 ? (t - a.hitTimeSec) / span : 1;
      return a.distAlongPath + (b.distAlongPath - a.distAlongPath) * k;
    }
  }

  const last = layout.letters[n - 1];
  const exitDur = Math.max(0.2, layout.totalDriveSec - last.hitTimeSec);
  const k = clamp((t - last.hitTimeSec) / exitDur, 0, 1);
  // Gentle smooth slowdown into the celebration zoom!
  const eased = 1 - Math.pow(1 - k, 2);
  return last.distAlongPath + (layout.totalDriveDist - last.distAlongPath) * eased;
}

/**
 * Samples world (x, z, rotationY) along the dense C1-smooth spelling spline at arc distance `dist`.
 * Interpolates BOTH position AND precomputed unwrapped tangent heading linearly -> ZERO snapping!
 */
export function sampleSpellingPath(
  layout: SpellingLayout,
  dist: number,
): { x: number; z: number; rotationY: number } {
  const clamped = clamp(dist, 0, layout.totalDriveDist);
  const pts = layout.pathPoints;
  if (pts.length === 0) return { x: 0, z: 0, rotationY: 0 };
  if (pts.length === 1) return { x: pts[0].x, z: pts[0].z, rotationY: pts[0].headingRotY };

  // Binary search for fast O(log N) lookup on dense spline
  let lo = 0;
  let hi = pts.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].dist <= clamped) lo = mid;
    else hi = mid;
  }

  const a = pts[lo];
  const b = pts[hi];
  const span = b.dist - a.dist;
  const t = span > 0.0001 ? clamp((clamped - a.dist) / span, 0, 1) : 0;
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    rotationY: a.headingRotY + shortestAngleDelta(a.headingRotY, b.headingRotY) * t,
  };
}

/**
 * Returns true if (x, z) lies inside the cleared safety corridor around ANY segment
 * of the curved spelling trail — keeping the driving path 100% obstacle-free while
 * surrounding meadows, houses, trees, balls, and shapes frame the adventure!
 */
export function isPointInSpellingCorridor(
  x: number,
  z: number,
  layout: SpellingLayout,
  halfWidth = 13,
): boolean {
  const rSq = halfWidth * halfWidth;
  const pts = layout.pathPoints;
  for (let i = 0; i < pts.length - 1; i += 4) {
    const a = pts[i];
    const b = pts[Math.min(pts.length - 1, i + 4)];
    if (pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z) <= rSq) {
      return true;
    }
  }
  return false;
}

/**
 * Evaluates exact spelling progression from elapsed seconds in the current word.
 */
export function computeSpellingTimeline(
  layout: SpellingLayout,
  elapsedSec: number,
): SpellingTimelineState {
  const t = Math.max(0, elapsedSec);
  const n = layout.letters.length;
  const lastHitTime = layout.letters[n - 1]?.hitTimeSec ?? layout.leadInSec;

  if (t >= layout.totalDriveSec) {
    const celElapsed = t - layout.totalDriveSec;
    const norm = clamp(celElapsed / layout.celebrateSec, 0, 1);
    let zoomFactor = 1;
    if (norm < 0.22) {
      const k = norm / 0.22;
      zoomFactor = k * k * (3 - 2 * k);
    } else if (norm > 0.82) {
      const k = (1 - norm) / 0.18;
      zoomFactor = k * k * (3 - 2 * k);
    }
    return {
      phase: 'celebrating',
      hitCount: n,
      nextLetterIndex: n,
      secToNextLetter: 0,
      driveDist: layout.totalDriveDist,
      zoomFactor,
      finishedWord: t >= layout.totalWordSec,
    };
  }

  let hitCount = 0;
  for (let i = 0; i < n; i++) {
    if (t >= layout.letters[i].hitTimeSec) hitCount = i + 1;
  }
  const nextIdx = Math.min(n, hitCount);
  const nextTime = nextIdx < n ? layout.letters[nextIdx].hitTimeSec : lastHitTime;
  const secToNextLetter = nextIdx < n ? Math.max(0, nextTime - t) : 0;

  return {
    phase: hitCount === 0 ? 'approach' : 'driving',
    hitCount,
    nextLetterIndex: nextIdx,
    secToNextLetter: Number(secToNextLetter.toFixed(2)),
    driveDist: elapsedToArcDist(layout, t),
    zoomFactor: 0,
    finishedWord: false,
  };
}
