import type { Vec3 } from './types.ts';

export type EmergencyRole = 'fire_truck' | 'police_car' | 'ambulance' | null;

export interface EmergencyCandidate {
  id: string;
  position: Vec3;
  damage: number;
  stage: 'intact' | 'smoking' | 'burning' | 'exploded';
}

export interface SirenLightState {
  redIntensity: number;
  blueIntensity: number;
}

export interface AutoVehicleLightState {
  brakeIntensity: number;
  reverseIntensity: number;
  hazardLeftOn: boolean;
  hazardRightOn: boolean;
}

export type TireSurfaceKind = 'none' | 'dust' | 'splash' | 'snow' | 'skid';

export interface TireSurfaceEffect {
  kind: TireSurfaceKind;
  color: string;
  leaveSkid: boolean;
  rate: number;
}

export interface SlowMoState {
  remainingSec: number;
  durationSec: number;
  timeScale: number;
  targetPos: Vec3 | null;
}

export interface LightningState {
  flashIntensity: number;
  nextBoltAt: number;
  justStruck: boolean;
}

export function getEmergencyRole(assetId: string): EmergencyRole {
  if (assetId === 'fire_truck') return 'fire_truck';
  if (assetId === 'police_car') return 'police_car';
  if (assetId === 'ambulance') return 'ambulance';
  return null;
}

/** Alternating crisp red/blue emergency siren lightbar pattern */
export function computeSirenState(clockSec: number, urgent = true): SirenLightState {
  if (!urgent) {
    return { redIntensity: 0.45, blueIntensity: 0.45 };
  }
  const cycle = (clockSec * 5.2) % 2;
  const flash = Math.sin(clockSec * 28) > -0.25 ? 1 : 0.2;
  if (cycle < 1) {
    return { redIntensity: 3.1 * flash, blueIntensity: 0.15 };
  }
  return { redIntensity: 0.15, blueIntensity: 3.1 * flash };
}

/** Automatic brake lights, reverse lamps, and hazard blinkers when damaged/stopped */
export function computeAutoVehicleLights(input: {
  speed: number;
  throttle: number;
  brake: boolean;
  damage: number;
  clockSec: number;
  manualSignal?: 'none' | 'left' | 'right' | 'hazard';
}): AutoVehicleLightState {
  const isReversing = input.speed < -0.35 || input.throttle < -0.1;
  const isBraking = input.brake || (input.speed > 0.6 && input.throttle < -0.05);
  const autoHazard = input.damage >= 0.28 || input.manualSignal === 'hazard';
  const blinkOn = Math.floor(input.clockSec * 2.4) % 2 === 0;

  return {
    brakeIntensity: isBraking ? 2.8 : 0.28,
    reverseIntensity: isReversing ? 2.2 : 0,
    hazardLeftOn: (autoHazard || input.manualSignal === 'left') && blinkOn,
    hazardRightOn: (autoHazard || input.manualSignal === 'right') && blinkOn,
  };
}

/** Tire particle spray and skidmark profile per biome surface */
export function computeTireSurfaceEffect(
  biomeId: string,
  speedAbs: number,
  brakingOrSharpTurn: boolean,
): TireSurfaceEffect {
  if (speedAbs < 3.2) {
    return { kind: 'none', color: '#cbd5e1', leaveSkid: false, rate: 0 };
  }
  if (biomeId === 'salju') {
    return {
      kind: 'snow',
      color: '#f1f5f9',
      leaveSkid: brakingOrSharpTurn,
      rate: Math.min(1, speedAbs / 18),
    };
  }
  if (biomeId === 'laut' || biomeId === 'pesisir') {
    return {
      kind: 'splash',
      color: '#bae6fd',
      leaveSkid: false,
      rate: Math.min(1, speedAbs / 16),
    };
  }
  if (brakingOrSharpTurn && speedAbs > 6.5) {
    return {
      kind: 'skid',
      color: biomeId === 'sirkuit' || biomeId === 'darat' ? '#cbd5e1' : '#d6b48a',
      leaveSkid: true,
      rate: Math.min(1, speedAbs / 20),
    };
  }
  return {
    kind: 'dust',
    color: biomeId === 'sirkuit' ? '#cbd5e1' : '#cbb08a',
    leaveSkid: false,
    rate: Math.min(0.85, (speedAbs - 3) / 22),
  };
}

export function triggerSlowMo(targetPos: Vec3, durationSec = 1.25): SlowMoState {
  const safeDur = Math.max(0.4, Math.min(2.5, durationSec));
  return {
    remainingSec: safeDur,
    durationSec: safeDur,
    timeScale: 0.34,
    targetPos: { x: targetPos.x, y: targetPos.y, z: targetPos.z },
  };
}

/** Smoothly ease slow-motion back to real-time 1.0x speed */
export function stepSlowMoState(prev: SlowMoState, rawDt: number): SlowMoState {
  if (prev.remainingSec <= 0) {
    return { remainingSec: 0, durationSec: prev.durationSec, timeScale: 1, targetPos: null };
  }
  const safeDt = Math.max(0, Math.min(0.08, rawDt));
  const rem = Math.max(0, prev.remainingSec - safeDt);
  const progress = 1 - rem / Math.max(0.1, prev.durationSec);
  // Hold ~0.34x for the first half, smoothly ramp back to 1.0x during the second half
  const scale = progress < 0.45 ? 0.34 : 0.34 + ((progress - 0.45) / 0.55) * 0.66;
  return {
    remainingSec: rem,
    durationSec: prev.durationSec,
    timeScale: rem <= 0 ? 1 : Math.min(1, Math.max(0.32, scale)),
    targetPos: rem <= 0 ? null : prev.targetPos,
  };
}

/** Find closest burning/exploded vehicle for a fire truck to extinguish */
export function findNearestBurningTarget(
  selfPos: Vec3,
  candidates: readonly EmergencyCandidate[],
  selfId?: string,
): EmergencyCandidate | null {
  let best: EmergencyCandidate | null = null;
  let bestDist = Infinity;
  for (const c of candidates) {
    if (c.id === selfId) continue;
    if (c.stage !== 'burning' && c.stage !== 'exploded') continue;
    const d = Math.hypot(c.position.x - selfPos.x, c.position.z - selfPos.z);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

/** Find closest damaged vehicle for an ambulance to rescue & repair */
export function findNearestDamagedTarget(
  selfPos: Vec3,
  candidates: readonly EmergencyCandidate[],
  selfId?: string,
): EmergencyCandidate | null {
  let best: EmergencyCandidate | null = null;
  let bestDist = Infinity;
  for (const c of candidates) {
    if (c.id === selfId) continue;
    if (c.damage < 0.28) continue;
    const d = Math.hypot(c.position.x - selfPos.x, c.position.z - selfPos.z);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

/** Cool down burning damage when hit by a fire truck water cannon jet */
export function stepFireExtinguish(
  damage: number,
  dt: number,
  coolRatePerSec = 0.42,
): { nextDamage: number; extinguished: boolean } {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const nextDamage = Math.max(0, damage - coolRatePerSec * safeDt);
  return {
    nextDamage,
    extinguished: damage > 0.01 && nextDamage <= 0.01,
  };
}

/** Periodic storm lightning flash and thunder event trigger */
export function stepLightningState(
  prev: LightningState,
  clockSec: number,
  dt: number,
  stormActive: boolean,
): LightningState {
  if (!stormActive) {
    return { flashIntensity: 0, nextBoltAt: clockSec + 3.5, justStruck: false };
  }
  const safeDt = Math.max(0, Math.min(0.1, dt));
  let flash = Math.max(0, prev.flashIntensity - safeDt * 3.8);
  let nextBoltAt = prev.nextBoltAt;
  let justStruck = false;

  if (clockSec >= prev.nextBoltAt) {
    flash = 1.0;
    justStruck = true;
    // Pseudo-random deterministic cadence between 4.2s and 7.8s
    const jitter = Math.abs(Math.sin(clockSec * 1.73 + 0.5)) * 3.6;
    nextBoltAt = clockSec + 4.2 + jitter;
  }

  return { flashIntensity: flash, nextBoltAt, justStruck };
}
