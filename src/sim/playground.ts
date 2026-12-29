import type { SceneObject } from './types.ts';

export const PLAYGROUND_ASSET_IDS = [
  'wobble_bridge',
  'swing_gate',
  'trampoline',
  'foam_car_wash',
  'mud_puddle',
  'domino_block',
] as const;

export type PlaygroundAssetId = (typeof PLAYGROUND_ASSET_IDS)[number];

export function isPlaygroundAsset(assetId: string): boolean {
  return (PLAYGROUND_ASSET_IDS as readonly string[]).includes(assetId);
}

/**
 * Computes damped deck oscillation for the Wobble Bridge when a vehicle drives over it.
 */
export function computeWobbleBridgeState(
  hitElapsedSec: number,
  intensity = 1,
): { rollRad: number; pitchRad: number; dipY: number; active: boolean } {
  const duration = 2.6;
  if (hitElapsedSec < 0 || hitElapsedSec >= duration) {
    return { rollRad: 0, pitchRad: 0, dipY: 0, active: false };
  }
  const damp = Math.exp(-hitElapsedSec * 1.9);
  const k = Math.max(0.2, Math.min(2, intensity));
  return {
    rollRad: Math.sin(hitElapsedSec * 9.5) * 0.14 * damp * k,
    pitchRad: Math.cos(hitElapsedSec * 6.2) * 0.055 * damp * k,
    dipY: -Math.abs(Math.sin(hitElapsedSec * 5.2)) * 0.24 * damp * k,
    active: true,
  };
}

/**
 * Advances damped spring-return physics for dual playground swing gate doors.
 * Positive angle opens forward; negative angle opens backward.
 */
export function stepSwingGateSpring(
  angle: number,
  angularVel: number,
  dt: number,
  stiffness = 22,
  damping = 4.6,
): { angle: number; angularVel: number; settled: boolean } {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const accel = -stiffness * angle - damping * angularVel;
  let nextVel = angularVel + accel * safeDt;
  let nextAngle = angle + nextVel * safeDt;
  // Soft physical clamp so doors stay readable
  const maxAngle = Math.PI * 0.58;
  if (nextAngle > maxAngle) {
    nextAngle = maxAngle;
    nextVel = Math.min(0, -nextVel * 0.35);
  } else if (nextAngle < -maxAngle) {
    nextAngle = -maxAngle;
    nextVel = Math.max(0, -nextVel * 0.35);
  }
  const settled = Math.abs(nextAngle) < 0.008 && Math.abs(nextVel) < 0.02;
  if (settled) {
    return { angle: 0, angularVel: 0, settled: true };
  }
  return { angle: nextAngle, angularVel: nextVel, settled: false };
}

/**
 * Computes elastic squash-and-stretch scale for the Trampoline pad after a bounce.
 */
export function computeTrampolineBounce(
  elapsedSec: number,
): { scaleX: number; scaleY: number; scaleZ: number; active: boolean } {
  const duration = 0.85;
  if (elapsedSec < 0 || elapsedSec >= duration) {
    return { scaleX: 1, scaleY: 1, scaleZ: 1, active: false };
  }
  const damp = Math.exp(-elapsedSec * 4.8);
  const wave = Math.sin(elapsedSec * 22) * damp;
  const scaleY = Math.max(0.62, 1 - wave * 0.34);
  const scaleXZ = 1 + wave * 0.14;
  return { scaleX: scaleXZ, scaleY, scaleZ: scaleXZ, active: true };
}

export const DOMINO_FALL_DURATION_SEC = 0.58;
export const DOMINO_CHAIN_TRIGGER_SEC = 0.24;
export const DOMINO_MAX_TILT_RAD = Math.PI * 0.46;

/**
 * Smooth gravity-accelerated domino tip curve with a subtle settle bounce on the ground.
 */
export function computeDominoFallAngle(
  hitElapsedSec: number,
  direction: 1 | -1 = 1,
): { tiltRad: number; fallen: boolean; shouldTriggerNext: boolean } {
  if (hitElapsedSec <= 0) {
    return { tiltRad: 0, fallen: false, shouldTriggerNext: false };
  }
  const shouldTriggerNext = hitElapsedSec >= DOMINO_CHAIN_TRIGGER_SEC;
  if (hitElapsedSec >= DOMINO_FALL_DURATION_SEC) {
    // Tiny settle ripple
    const after = hitElapsedSec - DOMINO_FALL_DURATION_SEC;
    const bounce = after < 0.22 ? Math.sin((after / 0.22) * Math.PI) * 0.045 : 0;
    return {
      tiltRad: direction * (DOMINO_MAX_TILT_RAD - bounce),
      fallen: true,
      shouldTriggerNext: true,
    };
  }
  const u = hitElapsedSec / DOMINO_FALL_DURATION_SEC;
  // Accelerating fall (quadratic-cubic blend)
  const eased = u * u * (0.45 + 0.55 * u);
  return {
    tiltRad: direction * eased * DOMINO_MAX_TILT_RAD,
    fallen: false,
    shouldTriggerNext,
  };
}

/**
 * Finds the nearest standing domino in the falling direction for chain-reaction propagation.
 */
export function findNextChainDomino(
  source: { id: string; x: number; z: number; rotY: number },
  candidates: { id: string; x: number; z: number; fallen: boolean }[],
  dirSign: 1 | -1,
  maxDist = 4.6,
): string | null {
  // Domino slab faces local -Z; dirSign +1 tips along -Z, -1 along +Z
  const fx = -Math.sin(source.rotY) * dirSign;
  const fz = -Math.cos(source.rotY) * dirSign;
  let bestId: string | null = null;
  let bestScore = Infinity;

  for (const c of candidates) {
    if (c.id === source.id || c.fallen) continue;
    const dx = c.x - source.x;
    const dz = c.z - source.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.3 || dist > maxDist) continue;
    const dot = (dx * fx + dz * fz) / dist;
    if (dot < 0.45) continue;
    const score = dist / Math.max(0.5, dot);
    if (score < bestScore) {
      bestScore = score;
      bestId = c.id;
    }
  }
  return bestId;
}

const DOMINO_COLORS = [
  '#ef4444',
  '#f97316',
  '#facc15',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
];

/**
 * Builds a complete, cohesive Physics Playground showcase near `center`:
 * - Wobble Bridge
 * - Swing Gate
 * - Trampoline
 * - Foam Car Wash
 * - 8-piece Domino chain spelling `word` (default `FLOWKIDS`)
 */
export function buildPlaygroundShowcase(
  center: { x: number; z: number },
  sampleGroundY: (x: number, z: number) => number,
  createFromCatalog: (assetId: string, pos: { x: number; y: number; z: number }) => SceneObject,
  dominoWord = 'FLOWKIDS',
): SceneObject[] {
  const out: SceneObject[] = [];
  const cleanWord = (dominoWord || 'FLOWKIDS').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) || 'PLAY';

  // 1. Wobble Bridge
  const wbPos = { x: center.x - 16, z: center.z - 8 };
  const wb = createFromCatalog('wobble_bridge', { x: wbPos.x, y: sampleGroundY(wbPos.x, wbPos.z), z: wbPos.z });
  out.push({ ...wb, name: 'Jembatan Goyang', rotationY: Math.PI / 2 });

  // 2. Swing Gate
  const sgPos = { x: center.x, z: center.z - 8 };
  const sg = createFromCatalog('swing_gate', { x: sgPos.x, y: sampleGroundY(sgPos.x, sgPos.z), z: sgPos.z });
  out.push({ ...sg, name: 'Pintu Ayun Pelangi', rotationY: 0 });

  // 3. Trampoline
  const trPos = { x: center.x + 15, z: center.z - 8 };
  const tr = createFromCatalog('trampoline', { x: trPos.x, y: sampleGroundY(trPos.x, trPos.z), z: trPos.z });
  out.push({ ...tr, name: 'Trampolin Lompat' });

  // 4. Mud Puddle leading straight into Foam Car Wash
  const mpPos = { x: center.x, z: center.z + 24 };
  const mp = createFromCatalog('mud_puddle', { x: mpPos.x, y: sampleGroundY(mpPos.x, mpPos.z), z: mpPos.z });
  out.push({ ...mp, name: 'Jalan Becek', rotationY: 0 });

  const fwPos = { x: center.x, z: center.z + 10 };
  const fw = createFromCatalog('foam_car_wash', { x: fwPos.x, y: sampleGroundY(fwPos.x, fwPos.z), z: fwPos.z });
  out.push({ ...fw, name: 'Cuci Mobil Berbusa', rotationY: 0 });

  // 5. Domino Chain (spaced 2.65m apart facing along -Z/+Z so one hit knocks all down!)
  const spacing = 2.65;
  const startX = center.x - 16;
  const startZ = center.z + 2 + ((cleanWord.length - 1) * spacing) / 2;
  for (let i = 0; i < cleanWord.length; i++) {
    const dx = startX;
    const dz = startZ - i * spacing;
    const ch = cleanWord[i];
    const dom = createFromCatalog('domino_block', { x: dx, y: sampleGroundY(dx, dz), z: dz });
    out.push({
      ...dom,
      name: `Domino ${ch}`,
      decalText: ch,
      color: DOMINO_COLORS[i % DOMINO_COLORS.length],
      rotationY: 0,
    });
  }

  return out;
}
