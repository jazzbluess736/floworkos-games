import type { SceneObject, Vec3 } from './types.ts';

export type VehicleRole = 'primary' | 'secondary' | 'none';

export type VehicleDamageStage = 'intact' | 'smoking' | 'burning' | 'exploded';

export interface VehicleFireState {
  damage: number; // 0..1
  stage: VehicleDamageStage;
  explodedAt: number | null;
  respawnAt: number | null;
  burnStartedAt: number | null;
}

export interface TrafficAgentState {
  targetX: number;
  targetZ: number;
  cruiseSpeed: number;
  angleSeed: number;
  retargetAt: number;
}

export const VEHICLE_DAMAGE_SMOKE_THRESHOLD = 0.28;
export const VEHICLE_DAMAGE_BURN_THRESHOLD = 0.56;
export const VEHICLE_DAMAGE_EXPLODE_THRESHOLD = 1.0;
export const VEHICLE_WRECK_RESPAWN_SEC = 8.5;

export function getVehicleRole(obj: Pick<SceneObject, 'isMainVehicle' | 'isSecondaryVehicle'>): VehicleRole {
  if (obj.isMainVehicle) return 'primary';
  if (obj.isSecondaryVehicle) return 'secondary';
  return 'none';
}

export function applyVehicleRole<T extends Pick<SceneObject, 'id' | 'isMainVehicle' | 'isSecondaryVehicle'>>(
  objects: T[],
  targetId: string,
  role: VehicleRole,
): T[] {
  return objects.map((obj) => {
    const isTarget = obj.id === targetId;
    if (role === 'primary') {
      return {
        ...obj,
        isMainVehicle: isTarget,
        isSecondaryVehicle: isTarget ? false : obj.isSecondaryVehicle,
      };
    }
    if (role === 'secondary') {
      return {
        ...obj,
        isMainVehicle: isTarget ? false : obj.isMainVehicle,
        isSecondaryVehicle: isTarget,
      };
    }
    return isTarget
      ? { ...obj, isMainVehicle: false, isSecondaryVehicle: false }
      : obj;
  });
}

export function evaluateVehicleDamageStage(damage: number): VehicleDamageStage {
  if (!Number.isFinite(damage) || damage < VEHICLE_DAMAGE_SMOKE_THRESHOLD) return 'intact';
  if (damage < VEHICLE_DAMAGE_BURN_THRESHOLD) return 'smoking';
  if (damage < VEHICLE_DAMAGE_EXPLODE_THRESHOLD) return 'burning';
  return 'exploded';
}

export function applyDamageTick(
  prev: VehicleFireState | undefined,
  deltaDamage: number,
  nowSec: number,
  respawnDelaySec = VEHICLE_WRECK_RESPAWN_SEC,
): { next: VehicleFireState; justCaughtFire: boolean; justExploded: boolean } {
  const base: VehicleFireState = prev ?? {
    damage: 0,
    stage: 'intact',
    explodedAt: null,
    respawnAt: null,
    burnStartedAt: null,
  };

  if (base.stage === 'exploded') {
    return { next: base, justCaughtFire: false, justExploded: false };
  }

  const nextDamage = Math.max(0, Math.min(1, base.damage + Math.max(0, deltaDamage)));
  const nextStage = evaluateVehicleDamageStage(nextDamage);
  const justCaughtFire = base.stage !== 'burning' && nextStage === 'burning';
  const justExploded = nextStage === 'exploded';

  const next: VehicleFireState = {
    damage: nextDamage,
    stage: nextStage,
    burnStartedAt:
      nextStage === 'burning' || nextStage === 'exploded'
        ? base.burnStartedAt ?? nowSec
        : null,
    explodedAt: justExploded ? nowSec : base.explodedAt,
    respawnAt: justExploded ? nowSec + respawnDelaySec : null,
  };

  return { next, justCaughtFire, justExploded };
}

export function isFireRespawnReady(state: VehicleFireState | undefined, nowSec: number): boolean {
  if (!state || state.stage !== 'exploded' || state.respawnAt === null) return false;
  return nowSec >= state.respawnAt;
}

export function hashIndex(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export interface TrafficNeighbor {
  id: string;
  x: number;
  z: number;
}

/** Determine whether camera shake should fire (only when the main vehicle is involved in the crash) */
export function shouldTriggerCameraShake(
  involvedIds: readonly string[],
  primaryVehicleId: string | null | undefined,
): boolean {
  if (!primaryVehicleId) return false;
  return involvedIds.includes(primaryVehicleId);
}

/** Educational TTS & hit popups fire ONLY when the main object (Objek Utama) causes the collision */
export function shouldTriggerEduTts(
  actorId: string | null | undefined,
  primaryVehicleId: string | null | undefined,
): boolean {
  if (!actorId || !primaryVehicleId) return false;
  return actorId === primaryVehicleId;
}

/** Spread vehicle home sectors evenly around the arena so autonomous cars never clump together */
export function computeTrafficSectorTarget(
  slotIndex: number,
  totalCount: number,
  arenaRadius: number,
  phaseOffset = 0,
): { x: number; z: number } {
  const safeCount = Math.max(1, totalCount);
  const safeRadius = Math.max(20, Math.min(72, arenaRadius));
  const angle = ((slotIndex % safeCount) / safeCount) * Math.PI * 2 + phaseOffset;
  const ringFrac = 0.62 + ((slotIndex % 3) * 0.14); // 0.62, 0.76, 0.90 staggered rings
  const r = Math.min(safeRadius, safeRadius * ringFrac);
  return {
    x: Math.cos(angle) * r,
    z: Math.sin(angle) * r,
  };
}

/** Compute soft lateral repulsion vector so nearby autonomous vehicles fan out instead of swarming */
export function computeTrafficSeparation(
  selfId: string,
  selfPos: Vec3,
  neighbors: readonly TrafficNeighbor[],
  minDist = 12.5,
): { sx: number; sz: number } {
  let sx = 0;
  let sz = 0;
  const thresholdSq = minDist * minDist;
  for (const n of neighbors) {
    if (n.id === selfId) continue;
    const dx = selfPos.x - n.x;
    const dz = selfPos.z - n.z;
    const dSq = dx * dx + dz * dz;
    if (dSq > 0.0001 && dSq < thresholdSq) {
      const dist = Math.sqrt(dSq);
      const strength = (minDist - dist) / minDist;
      sx += (dx / dist) * strength;
      sz += (dz / dist) * strength;
    }
  }
  const mag = Math.hypot(sx, sz);
  if (mag > 1) {
    return { sx: sx / mag, sz: sz / mag };
  }
  return { sx, sz };
}

/** Pick a spread-out arena waypoint far from other active vehicles and targets */
export function pickTrafficTarget(
  agentId: string,
  currentPos: Vec3,
  arenaRadius: number,
  nowSec: number,
  role: VehicleRole,
  otherPositions: readonly TrafficNeighbor[] = [],
  prevSeed?: number,
  slotIndex = 0,
  totalCount = 1,
): TrafficAgentState {
  const safeRadius = Math.max(20, Math.min(70, arenaRadius));
  const idHash = hashIndex(agentId);
  const baseSeed = prevSeed ?? ((idHash % 360) * 0.0174533);
  // Advance each vehicle into a fresh sector across the map
  const stepAngle = 1.65 + (slotIndex % 3) * 0.45 + Math.sin(nowSec * 0.37 + (idHash % 19)) * 0.35;
  const nextSeed = baseSeed + stepAngle;

  // Evaluate 6 spread-out candidate points around staggered outer rings and pick the least crowded one
  let bestX = 0;
  let bestZ = 0;
  let bestScore = -Infinity;

  for (let i = 0; i < 6; i++) {
    const sectorSlot = (slotIndex + i * Math.max(1, Math.floor(totalCount / 3))) % Math.max(1, totalCount);
    const phase = nextSeed * 0.45 + i * 1.0472; // 60° steps
    const cand = computeTrafficSectorTarget(sectorSlot, Math.max(4, totalCount), safeRadius, phase);

    // Distance from current position (prefer meaningful travel distance, not jittering in place)
    const selfDist = Math.hypot(cand.x - currentPos.x, cand.z - currentPos.z);
    // Minimum clearance to every other vehicle or claimed target
    let minNeighborDist = safeRadius * 2;
    for (const n of otherPositions) {
      if (n.id === agentId) continue;
      const d = Math.hypot(cand.x - n.x, cand.z - n.z);
      if (d < minNeighborDist) minNeighborDist = d;
    }

    const score = minNeighborDist * 1.6 + Math.min(selfDist, safeRadius) * 0.55;
    if (score > bestScore) {
      bestScore = score;
      bestX = cand.x;
      bestZ = cand.z;
    }
  }

  return {
    targetX: Math.max(-safeRadius, Math.min(safeRadius, bestX)),
    targetZ: Math.max(-safeRadius, Math.min(safeRadius, bestZ)),
    cruiseSpeed:
      role === 'primary'
        ? 13.5
        : role === 'secondary'
          ? 14.5
          : 10.5 + (idHash % 6) * 1.2,
    angleSeed: nextSeed,
    retargetAt: nowSec + 5.2 + (idHash % 4) * 1.0,
  };
}

/** Smoothly advance a ground vehicle or aircraft toward its target with optional separation steering (forward is local -Z) */
export function stepAutonomousTrafficPose(
  pos: Vec3,
  rotY: number,
  speed: number,
  targetX: number,
  targetZ: number,
  cruiseSpeed: number,
  dt: number,
  arenaLimit: number,
  maxTurnRate = 2.1,
  separation?: { sx: number; sz: number },
): { x: number; z: number; rotationY: number; speed: number; arrived: boolean } {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const dx = targetX - pos.x;
  const dz = targetZ - pos.z;
  const dist = Math.hypot(dx, dz);

  // Blend gentle separation repulsion so vehicles spread cleanly instead of forming a pileup
  let dirX = dist > 0.25 ? dx / dist : -Math.sin(rotY);
  let dirZ = dist > 0.25 ? dz / dist : -Math.cos(rotY);
  if (separation && (Math.abs(separation.sx) > 0.001 || Math.abs(separation.sz) > 0.001)) {
    dirX += separation.sx * 1.55;
    dirZ += separation.sz * 1.55;
  }

  const desiredRot = Math.hypot(dirX, dirZ) > 0.05 ? Math.atan2(-dirX, -dirZ) : rotY;
  let dRot = desiredRot - rotY;
  while (dRot > Math.PI) dRot -= Math.PI * 2;
  while (dRot < -Math.PI) dRot += Math.PI * 2;

  const maxDelta = maxTurnRate * safeDt;
  const clampedDelta = Math.max(-maxDelta, Math.min(maxDelta, dRot));
  const nextRotY = rotY + clampedDelta;

  const turnSlow = Math.max(0.55, 1 - Math.abs(dRot) * 0.16);
  const desiredSpeed = cruiseSpeed * turnSlow;
  const nextSpeed = speed + (desiredSpeed - speed) * Math.min(1, safeDt * 3.0);

  const fwdX = -Math.sin(nextRotY);
  const fwdZ = -Math.cos(nextRotY);
  const lim = Math.max(12, arenaLimit);
  const nx = Math.max(-lim, Math.min(lim, pos.x + fwdX * nextSpeed * safeDt));
  const nz = Math.max(-lim, Math.min(lim, pos.z + fwdZ * nextSpeed * safeDt));

  return {
    x: nx,
    z: nz,
    rotationY: nextRotY,
    speed: nextSpeed,
    arrived: dist < 6.5,
  };
}

export function isAutonomousTrafficEligible(obj: Pick<SceneObject, 'interaction' | 'assetId' | 'visible'>): boolean {
  if (!obj.visible) return false;
  if (obj.interaction === 'vehicle' || obj.interaction === 'aircraft') return true;
  return false;
}

export interface BiomeVisualConfig {
  id: string;
  apronColor: string;
  waterColor: string;
  waterOpacity: number;
  hasFloatingClouds: boolean;
  autoSnow: boolean;
  hideBorderTrees: boolean;
  borderCrownColor: string;
  borderTrunkColor: string;
  waterWaveAmp: number;
}

export function getBiomeVisualConfig(presetId: string): BiomeVisualConfig {
  switch (presetId) {
    case 'laut':
      return {
        id: 'laut',
        apronColor: '#0369a1',
        waterColor: '#0284c7',
        waterOpacity: 0.88,
        hasFloatingClouds: false,
        autoSnow: false,
        hideBorderTrees: true,
        borderCrownColor: '#2e6333',
        borderTrunkColor: '#5c3c22',
        waterWaveAmp: 0.22,
      };
    case 'pesisir':
      return {
        id: 'pesisir',
        apronColor: '#257da8',
        waterColor: '#1f88b5',
        waterOpacity: 0.8,
        hasFloatingClouds: false,
        autoSnow: false,
        hideBorderTrees: false,
        borderCrownColor: '#2f7241',
        borderTrunkColor: '#6b4728',
        waterWaveAmp: 0.14,
      };
    case 'udara':
      return {
        id: 'udara',
        apronColor: '#eef6ff',
        waterColor: '#d9eeff',
        waterOpacity: 0.62,
        hasFloatingClouds: true,
        autoSnow: false,
        hideBorderTrees: true,
        borderCrownColor: '#e2f2ff',
        borderTrunkColor: '#94a3b8',
        waterWaveAmp: 0.08,
      };
    case 'gunung':
      return {
        id: 'gunung',
        apronColor: '#4c5752',
        waterColor: '#2c6d80',
        waterOpacity: 0.84,
        hasFloatingClouds: false,
        autoSnow: false,
        hideBorderTrees: false,
        borderCrownColor: '#234a36',
        borderTrunkColor: '#4d3726',
        waterWaveAmp: 0.05,
      };
    case 'salju':
      return {
        id: 'salju',
        apronColor: '#dbeafe',
        waterColor: '#67c3e6',
        waterOpacity: 0.82,
        hasFloatingClouds: false,
        autoSnow: true,
        hideBorderTrees: false,
        borderCrownColor: '#cbe4f7',
        borderTrunkColor: '#5b4b3f',
        waterWaveAmp: 0.03,
      };
    case 'darat':
      return {
        id: 'darat',
        apronColor: '#a8875a',
        waterColor: '#257da8',
        waterOpacity: 0.8,
        hasFloatingClouds: false,
        autoSnow: false,
        hideBorderTrees: false,
        borderCrownColor: '#5e7834',
        borderTrunkColor: '#664324',
        waterWaveAmp: 0.06,
      };
    default:
      return {
        id: presetId,
        apronColor: '#618253',
        waterColor: '#257da8',
        waterOpacity: 0.82,
        hasFloatingClouds: false,
        autoSnow: false,
        hideBorderTrees: false,
        borderCrownColor: '#2e6333',
        borderTrunkColor: '#5c3c22',
        waterWaveAmp: 0.08,
      };
  }
}
