export type CarWashPhase = 'idle' | 'soap' | 'rinse' | 'clean';

export interface CarWashState {
  phase: CarWashPhase;
  washId: string | null;
  timer: number;
  hadFireOrSmoke: boolean;
  hadDirtOrDamage: boolean;
  cooldownUntil: number;
}

export const MUD_COLOR_HEX = '#4a3520';
export const SOAP_DURATION_SEC = 1.1;
export const RINSE_DURATION_SEC = 1.5;

export function createIdleCarWashState(): CarWashState {
  return {
    phase: 'idle',
    washId: null,
    timer: 0,
    hadFireOrSmoke: false,
    hadDirtOrDamage: false,
    cooldownUntil: -99,
  };
}

/** Smoothly accumulates mud dirt on a vehicle while driving over a muddy road puddle (0..1). */
export function stepVehicleDirt(currentDirt: number, onMud: boolean, speedAbs: number, dt: number): number {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const clamped = Math.max(0, Math.min(1, currentDirt));
  if (!onMud || speedAbs < 0.3) return clamped;
  const speedFactor = Math.min(1.8, 0.55 + speedAbs / 14);
  return Math.max(0, Math.min(1, clamped + 0.42 * speedFactor * safeDt));
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r || 0, g || 0, b || 0];
  }
  const n = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(n)) return [200, 200, 200];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHexByte(v: number): string {
  return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
}

/** Blends original glossy vehicle paint realistically toward earthy wet mud brown. */
export function applyDirtToColorHex(baseHex: string, dirt: number): string {
  const t = Math.max(0, Math.min(1, dirt)) * 0.78;
  if (t <= 0.01) return baseHex;
  const [br, bg, bb] = parseHexRgb(baseHex);
  const [mr, mg, mb] = parseHexRgb(MUD_COLOR_HEX);
  return `#${toHexByte(br + (mr - br) * t)}${toHexByte(bg + (mg - bg) * t)}${toHexByte(bb + (mb - bb) * t)}`;
}

export interface CarWashStepResult {
  next: CarWashState;
  nextDirt: number;
  nextDamage: number;
  emitFoam: boolean;
  emitWaterSpray: boolean;
  extinguishFire: boolean;
  justStartedSoap: boolean;
  justStartedRinse: boolean;
  justFinishedClean: boolean;
  justExtinguished: boolean;
}

/**
 * Advances the realistic automatic car wash cycle:
 * 1) soap (thick billowing lather foam across roof & body)
 * 2) rinse (high-pressure water spray draining dirt -> 0, extinguishing smoke/fire/damage -> 0)
 * 3) clean (completed glossy vehicle + short cooldown before re-triggering)
 */
export function stepCarWashCycle(input: {
  prev: CarWashState | undefined;
  insideWash: boolean;
  washId: string | null;
  currentDirt: number;
  currentDamage: number;
  isBurningOrSmoking: boolean;
  clockSec: number;
  dt: number;
}): CarWashStepResult {
  const { prev, insideWash, washId, currentDirt, currentDamage, isBurningOrSmoking, clockSec, dt } = input;
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const cur = prev ?? createIdleCarWashState();

  let nextDirt = Math.max(0, Math.min(1, currentDirt));
  let nextDamage = Math.max(0, Math.min(1, currentDamage));
  let emitFoam = false;
  let emitWaterSpray = false;
  let extinguishFire = false;
  let justStartedSoap = false;
  let justStartedRinse = false;
  let justFinishedClean = false;
  let justExtinguished = false;

  if (cur.phase === 'idle') {
    if (insideWash && washId && clockSec >= cur.cooldownUntil) {
      const next: CarWashState = {
        phase: 'soap',
        washId,
        timer: 0,
        hadFireOrSmoke: isBurningOrSmoking || currentDamage >= 0.28,
        hadDirtOrDamage: currentDirt > 0.05 || currentDamage > 0.02 || isBurningOrSmoking,
        cooldownUntil: cur.cooldownUntil,
      };
      return {
        next,
        nextDirt,
        nextDamage,
        emitFoam: true,
        emitWaterSpray: false,
        extinguishFire: isBurningOrSmoking,
        justStartedSoap: true,
        justStartedRinse: false,
        justFinishedClean: false,
        justExtinguished: isBurningOrSmoking,
      };
    }
    return {
      next: cur,
      nextDirt,
      nextDamage,
      emitFoam,
      emitWaterSpray,
      extinguishFire,
      justStartedSoap,
      justStartedRinse,
      justFinishedClean,
      justExtinguished,
    };
  }

  const nextTimer = cur.timer + safeDt;

  if (cur.phase === 'soap') {
    emitFoam = true;
    // Start cooling active fire immediately when entering wash mist
    if (isBurningOrSmoking) {
      extinguishFire = true;
      justExtinguished = !cur.hadFireOrSmoke;
      nextDamage = Math.max(0, nextDamage - safeDt * 0.45);
    }
    if (nextTimer >= SOAP_DURATION_SEC) {
      justStartedRinse = true;
      return {
        next: { ...cur, phase: 'rinse', timer: 0, hadFireOrSmoke: cur.hadFireOrSmoke || isBurningOrSmoking },
        nextDirt,
        nextDamage,
        emitFoam: true,
        emitWaterSpray: true,
        extinguishFire: true,
        justStartedSoap,
        justStartedRinse,
        justFinishedClean,
        justExtinguished,
      };
    }
    return {
      next: { ...cur, timer: nextTimer },
      nextDirt,
      nextDamage,
      emitFoam,
      emitWaterSpray,
      extinguishFire,
      justStartedSoap,
      justStartedRinse,
      justFinishedClean,
      justExtinguished,
    };
  }

  if (cur.phase === 'rinse') {
    emitWaterSpray = true;
    extinguishFire = true;
    const drainRate = 1 / Math.max(0.5, RINSE_DURATION_SEC);
    nextDirt = Math.max(0, nextDirt - safeDt * (drainRate * 1.25));
    nextDamage = Math.max(0, nextDamage - safeDt * (drainRate * 1.35));
    if (nextTimer >= RINSE_DURATION_SEC) {
      nextDirt = 0;
      nextDamage = 0;
      justFinishedClean = true;
      return {
        next: {
          phase: 'idle',
          washId: null,
          timer: 0,
          hadFireOrSmoke: cur.hadFireOrSmoke,
          hadDirtOrDamage: cur.hadDirtOrDamage,
          cooldownUntil: clockSec + 2.6,
        },
        nextDirt,
        nextDamage,
        emitFoam: false,
        emitWaterSpray: true,
        extinguishFire: true,
        justStartedSoap: false,
        justStartedRinse: false,
        justFinishedClean,
        justExtinguished: cur.hadFireOrSmoke,
      };
    }
    return {
      next: { ...cur, timer: nextTimer },
      nextDirt,
      nextDamage,
      emitFoam,
      emitWaterSpray,
      extinguishFire,
      justStartedSoap,
      justStartedRinse,
      justFinishedClean,
      justExtinguished,
    };
  }

  return {
    next: createIdleCarWashState(),
    nextDirt,
    nextDamage,
    emitFoam,
    emitWaterSpray,
    extinguishFire,
    justStartedSoap,
    justStartedRinse,
    justFinishedClean,
    justExtinguished,
  };
}
