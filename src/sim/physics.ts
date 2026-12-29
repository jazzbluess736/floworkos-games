import type {
  BrushSettings,
  MapPresetId,
  PaintTexture,
  RecordedFrame,
  SceneObject,
  TerrainState,
  Vec3,
  Waypoint,
} from './types.ts';
import { getPreset } from './catalog.ts';
import { getStandardMapPlugin } from '../maps/registry.ts';

export const PAINT_CODE_MAP: Record<PaintTexture, number> = {
  reset: 0,
  grass: 1,
  soil: 2,
  sand: 3,
  asphalt: 4,
  gravel: 5,
};

export function createTerrainForPreset(presetId: MapPresetId): TerrainState {
  const preset = getPreset(presetId);
  const { terrainSize: size, gridRes: res } = preset;
  const heights = new Array<number>(res * res).fill(0);
  const paint = new Array<number>(res * res).fill(0);

  const half = size / 2;
  for (let gz = 0; gz < res; gz++) {
    for (let gx = 0; gx < res; gx++) {
      const idx = gz * res + gx;
      const x = (gx / (res - 1)) * size - half;
      const z = (gz / (res - 1)) * size - half;
      const distFromCenter = Math.hypot(x, z);

      const edgeStart = size * 0.28;
      const edgeSpan = size * 0.24;
      const pluginSampler = getStandardMapPlugin(presetId)?.sampleTerrain;
      let h = 0;
      if (pluginSampler) {
        const sample = pluginSampler(x, z, size);
        h = sample.height;
        paint[idx] = sample.paint;
      } else {
        // Generic flat-hub rolling hills fallback for custom maps without sampleTerrain
        const edge = Math.max(0, (distFromCenter - edgeStart) / edgeSpan);
        h = edge * edge * Math.max(0, Math.sin(x * 0.04) * Math.cos(z * 0.04) * 4.5 + 2.0);
      }

      heights[idx] = Number(h.toFixed(3));
    }
  }

  return {
    presetId,
    size,
    res,
    heights,
    paint,
    groundTint: preset.groundTint,
  };
}

/** Resize terrain world size while preserving sculpted heights & painted ground textures */
export function resizeTerrain(
  terrain: TerrainState,
  newSize: number,
  newRes?: number,
): TerrainState {
  const safeSize = Math.max(120, Math.min(1000, Math.round(newSize)));
  const res = newRes ?? terrain.res;
  const heights = new Array<number>(res * res).fill(0);
  const paint = new Array<number>(res * res).fill(0);
  const oldHalf = terrain.size / 2;
  const newHalf = safeSize / 2;

  for (let gz = 0; gz < res; gz++) {
    for (let gx = 0; gx < res; gx++) {
      const idx = gz * res + gx;
      const wx = (gx / (res - 1)) * safeSize - newHalf;
      const wz = (gz / (res - 1)) * safeSize - newHalf;
      if (Math.abs(wx) <= oldHalf && Math.abs(wz) <= oldHalf) {
        heights[idx] = Number(sampleTerrainHeight(terrain, wx, wz).toFixed(3));
        const ox = Math.round(((wx + oldHalf) / terrain.size) * (terrain.res - 1));
        const oz = Math.round(((wz + oldHalf) / terrain.size) * (terrain.res - 1));
        paint[idx] = terrain.paint[oz * terrain.res + ox] ?? 0;
      } else {
        heights[idx] = 0;
        paint[idx] = terrain.presetId === 'pesisir' ? 3 : 0;
      }
    }
  }

  return {
    ...terrain,
    size: safeSize,
    res,
    heights,
    paint,
  };
}

/** Bilinear height interpolation at world (x, z) */
export function sampleTerrainHeight(terrain: TerrainState, x: number, z: number): number {
  const { size, res, heights } = terrain;
  if (res < 2 || heights.length !== res * res) return 0;

  const half = size / 2;
  const u = Math.max(0, Math.min(1, (x + half) / size));
  const v = Math.max(0, Math.min(1, (z + half) / size));

  const fx = u * (res - 1);
  const fz = v * (res - 1);
  const x0 = Math.floor(fx);
  const z0 = Math.floor(fz);
  const x1 = Math.min(res - 1, x0 + 1);
  const z1 = Math.min(res - 1, z0 + 1);
  const tx = fx - x0;
  const tz = fz - z0;

  const h00 = heights[z0 * res + x0];
  const h10 = heights[z0 * res + x1];
  const h01 = heights[z1 * res + x0];
  const h11 = heights[z1 * res + x1];

  const h0 = h00 + (h10 - h00) * tx;
  const h1 = h01 + (h11 - h01) * tx;
  return h0 + (h1 - h0) * tz;
}

/** Terrain surface normal estimate using finite differences */
export function sampleTerrainNormal(terrain: TerrainState, x: number, z: number): Vec3 {
  const eps = terrain.size / Math.max(1, terrain.res - 1);
  const hL = sampleTerrainHeight(terrain, x - eps, z);
  const hR = sampleTerrainHeight(terrain, x + eps, z);
  const hD = sampleTerrainHeight(terrain, x, z - eps);
  const hU = sampleTerrainHeight(terrain, x, z + eps);

  const nx = hL - hR;
  const ny = 2 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

/** Mutates heights/paint copy based on brush tool and returns a new TerrainState */
export function applyTerrainBrush(
  terrain: TerrainState,
  worldX: number,
  worldZ: number,
  brush: BrushSettings,
  dt: number,
  flattenTargetHeight?: number,
): TerrainState {
  if (brush.tool === 'none') return terrain;

  const { size, res } = terrain;
  const half = size / 2;
  const heights = terrain.heights.slice();
  const paint = terrain.paint.slice();
  const r = Math.max(1, brush.radius);
  const rSq = r * r;
  const rate = Math.max(0.05, Math.min(1, brush.strength)) * dt * 8.0;
  const targetH =
    flattenTargetHeight !== undefined
      ? flattenTargetHeight
      : sampleTerrainHeight(terrain, worldX, worldZ);

  const paintCode = PAINT_CODE_MAP[brush.texture] ?? 0;

  for (let gz = 0; gz < res; gz++) {
    for (let gx = 0; gx < res; gx++) {
      const idx = gz * res + gx;
      const vx = (gx / (res - 1)) * size - half;
      const vz = (gz / (res - 1)) * size - half;
      const dSq = (vx - worldX) * (vx - worldX) + (vz - worldZ) * (vz - worldZ);
      if (dSq > rSq) continue;

      const falloff = 1 - Math.sqrt(dSq) / r;
      const w = falloff * falloff; // smooth bell

      if (brush.tool === 'raise') {
        heights[idx] = Math.min(22, heights[idx] + w * rate * 1.4);
      } else if (brush.tool === 'lower') {
        heights[idx] = Math.max(-8, heights[idx] - w * rate * 1.4);
      } else if (brush.tool === 'flatten') {
        heights[idx] += (targetH - heights[idx]) * Math.min(1, w * rate * 1.2);
      } else if (brush.tool === 'smooth') {
        let sum = terrain.heights[idx];
        let count = 1;
        if (gx > 0) { sum += terrain.heights[idx - 1]; count++; }
        if (gx < res - 1) { sum += terrain.heights[idx + 1]; count++; }
        if (gz > 0) { sum += terrain.heights[idx - res]; count++; }
        if (gz < res - 1) { sum += terrain.heights[idx + res]; count++; }
        const avg = sum / count;
        heights[idx] += (avg - heights[idx]) * Math.min(1, w * rate * 1.1);
      } else if (brush.tool === 'paint' && falloff > 0.15) {
        paint[idx] = paintCode;
      }
    }
  }

  return {
    ...terrain,
    heights,
    paint,
  };
}

/** Check if (x, z) lies on a driveable surface object (ramp / road_strip / bridge) */
export function sampleSurfaceHeight(
  terrain: TerrainState,
  objects: SceneObject[],
  x: number,
  z: number,
): number {
  let y = sampleTerrainHeight(terrain, x, z);

  for (const obj of objects) {
    if (!obj.visible || obj.interaction !== 'surface') continue;
    const dx = x - obj.position.x;
    const dz = z - obj.position.z;
    const c = Math.cos(-obj.rotationY);
    const s = Math.sin(-obj.rotationY);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    const hx = obj.halfExtents.x * obj.scale;
    const hz = obj.halfExtents.z * obj.scale;

    if (Math.abs(lx) <= hx && Math.abs(lz) <= hz) {
      let surfY = obj.position.y;
      if (obj.assetId === 'ramp') {
        // Local -Z is high end, +Z is ground entry
        const t = Math.max(0, Math.min(1, (hz - lz) / (2 * hz)));
        surfY = obj.position.y + t * (obj.halfExtents.y * 2 * obj.scale);
      } else if (obj.assetId === 'bridge') {
        const edgeDist = Math.min(hz - lz, lz + hz);
        const rampLen = Math.max(1.5, hz * 0.35);
        const t = Math.max(0, Math.min(1, edgeDist / rampLen));
        surfY = obj.position.y + t * (obj.halfExtents.y * obj.scale);
      } else if (obj.assetId === 'wobble_bridge') {
        const u = Math.max(0, Math.min(1, (lz + hz) / (2 * hz)));
        surfY = obj.position.y + (0.38 + Math.sin(u * Math.PI) * 0.44) * obj.scale;
      } else {
        // Flat road strip — subtle raise to avoid Z-fighting
        surfY = obj.position.y + obj.halfExtents.y * obj.scale;
      }
      if (surfY > y) y = surfY;
    }
  }

  return y;
}

export interface VehicleInput {
  throttle: number; // -1..1 (W = +1, S = -1)
  steer: number; // -1..1 (A = +1 left, D = -1 right)
  brake: boolean;
  ascend?: number; // -1..1 (Space/PageUp = +1, Shift/Ctrl/C/Q/Z/PageDown = -1)
}

export interface VehicleDynState {
  position: Vec3;
  rotationY: number;
  speed: number; // signed forward speed m/s (+ = forward along -Z local)
  steerAngle: number; // radians
  wheelSpin: number; // radians
  pitch: number;
  roll: number;
  verticalVel: number;
}

/** Step ground vehicle physics (local -Z is forward, +Y is up) */
export function stepVehicleKinematics(
  state: VehicleDynState,
  input: VehicleInput,
  maxSpeed: number,
  dt: number,
  boundsHalf: number,
): VehicleDynState {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  let { speed, rotationY, steerAngle, wheelSpin, pitch, roll } = state;

  const accelRate = maxSpeed * 0.65;
  const reverseMax = maxSpeed * 0.42;
  const drag = input.brake ? 14 : 2.8;

  if (input.brake) {
    if (Math.abs(speed) < 0.4) {
      speed = 0;
    } else {
      speed -= Math.sign(speed) * drag * safeDt;
    }
  } else if (Math.abs(input.throttle) > 0.01) {
    if (input.throttle > 0) {
      speed = Math.min(maxSpeed, speed + accelRate * input.throttle * safeDt);
    } else {
      speed = Math.max(-reverseMax, speed + accelRate * 1.15 * input.throttle * safeDt);
    }
  } else {
    // Natural rolling resistance
    if (Math.abs(speed) < 0.12) {
      speed = 0;
    } else {
      speed -= Math.sign(speed) * Math.min(Math.abs(speed), drag * safeDt);
    }
  }

  // Smooth steering angle
  const targetSteer = input.steer * 0.52;
  steerAngle += (targetSteer - steerAngle) * Math.min(1, safeDt * 10);

  // Turn rate scales with speed so stationary cars don't pivot in place
  const speedRatio = Math.min(1, Math.abs(speed) / 4.5);
  const turnSign = speed >= 0 ? 1 : -1;
  const yawRate = steerAngle * 2.35 * speedRatio * turnSign;
  rotationY += yawRate * safeDt;

  // Forward direction for local -Z axis rotated by rotationY
  const fwdX = -Math.sin(rotationY);
  const fwdZ = -Math.cos(rotationY);

  let nx = state.position.x + fwdX * speed * safeDt;
  let nz = state.position.z + fwdZ * speed * safeDt;

  // Clamp cleanly to terrain bounds with soft stop
  const limit = Math.max(10, boundsHalf - 4);
  if (nx < -limit || nx > limit) {
    nx = Math.max(-limit, Math.min(limit, nx));
    speed *= 0.2;
  }
  if (nz < -limit || nz > limit) {
    nz = Math.max(-limit, Math.min(limit, nz));
    speed *= 0.2;
  }

  wheelSpin += (speed * safeDt) / 0.48;

  // Dynamic suspension body roll & squat/dive
  const targetRoll = -steerAngle * Math.min(1, Math.abs(speed) / 14) * 0.08 * turnSign;
  const targetPitch = input.brake
    ? -0.045 * Math.min(1, Math.abs(speed) / 10)
    : input.throttle * 0.03;
  roll += (targetRoll - roll) * Math.min(1, safeDt * 8);
  pitch += (targetPitch - pitch) * Math.min(1, safeDt * 6);

  return {
    position: { x: nx, y: state.position.y, z: nz },
    rotationY,
    speed,
    steerAngle,
    wheelSpin,
    pitch,
    roll,
    verticalVel: state.verticalVel,
  };
}

/** Step aircraft / helicopter flight kinematics */
export function stepAircraftKinematics(
  state: VehicleDynState,
  input: VehicleInput,
  maxSpeed: number,
  groundY: number,
  hoverMode: boolean,
  dt: number,
  boundsHalf: number,
): VehicleDynState {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  let { speed, rotationY, pitch, roll, verticalVel } = state;
  let { x, y, z } = state.position;

  const targetSpeed =
    Math.abs(input.throttle) > 0.01
      ? input.throttle > 0
        ? maxSpeed * input.throttle
        : -maxSpeed * 0.25
      : hoverMode
        ? 0
        : speed * Math.max(0, 1 - safeDt * 0.45);

  speed += (targetSpeed - speed) * Math.min(1, safeDt * 2.4);

  const yawRate = input.steer * 1.45;
  rotationY += yawRate * safeDt;

  const ascend = input.ascend ?? 0;
  if (Math.abs(ascend) > 0.01) {
    verticalVel = ascend * 14;
  } else if (hoverMode || y > groundY + 0.05) {
    verticalVel *= Math.max(0, 1 - safeDt * 4.5);
  } else {
    verticalVel = 0;
  }

  y += verticalVel * safeDt;
  if (y < groundY) {
    y = groundY;
    verticalVel = 0;
  }
  y = Math.min(groundY + 75, y);

  const fwdX = -Math.sin(rotationY);
  const fwdZ = -Math.cos(rotationY);
  x += fwdX * speed * safeDt;
  z += fwdZ * speed * safeDt;

  const limit = Math.max(10, boundsHalf - 2);
  x = Math.max(-limit, Math.min(limit, x));
  z = Math.max(-limit, Math.min(limit, z));

  const targetRoll = input.steer * (y > groundY + 0.5 ? 0.36 : 0.05);
  const targetPitch =
    y > groundY + 0.5 ? Math.max(-0.28, Math.min(0.28, verticalVel * 0.02)) : 0;
  roll += (targetRoll - roll) * Math.min(1, safeDt * 5);
  pitch += (targetPitch - pitch) * Math.min(1, safeDt * 5);

  return {
    position: { x, y, z },
    rotationY,
    speed,
    steerAngle: input.steer * 0.3,
    wheelSpin: state.wheelSpin + Math.max(12, Math.abs(speed)) * safeDt,
    pitch,
    roll,
    verticalVel,
  };
}

/** Articulated trailer hitch following */
export function stepTrailerHitch(
  parentPos: Vec3,
  parentRotY: number,
  parentHalfZ: number,
  trailerPos: Vec3,
  trailerRotY: number,
  trailerHalfZ: number,
  groundY: number,
): { position: Vec3; rotationY: number } {
  const hitchOffset = parentHalfZ + 0.85;
  const hitchX = parentPos.x + Math.sin(parentRotY) * hitchOffset;
  const hitchZ = parentPos.z + Math.cos(parentRotY) * hitchOffset;

  const dx = hitchX - trailerPos.x;
  const dz = hitchZ - trailerPos.z;
  const dist = Math.hypot(dx, dz);

  // Maintain fixed distance behind hitch point
  const desiredRot = dist > 0.01 ? Math.atan2(-dx, -dz) : trailerRotY;
  const drawbarLen = trailerHalfZ + 0.45;

  const nx = hitchX + Math.sin(desiredRot) * drawbarLen;
  const nz = hitchZ + Math.cos(desiredRot) * drawbarLen;

  return {
    position: { x: nx, y: groundY, z: nz },
    rotationY: desiredRot,
  };
}

/** Calculate total polyline path length for RUN waypoints */
export function getWaypointPathLength(waypoints: Waypoint[], loop = false): number {
  if (waypoints.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < waypoints.length; i++) {
    total += Math.hypot(
      waypoints[i].x - waypoints[i - 1].x,
      waypoints[i].z - waypoints[i - 1].z,
    );
  }
  if (loop && waypoints.length >= 2) {
    total += Math.hypot(
      waypoints[0].x - waypoints[waypoints.length - 1].x,
      waypoints[0].z - waypoints[waypoints.length - 1].z,
    );
  }
  return total;
}

/** Sample position and heading along waypoint polyline at distance `dist` */
export function sampleWaypointPath(
  waypoints: Waypoint[],
  dist: number,
  loop = true,
): { x: number; z: number; rotationY: number; finished: boolean } {
  if (waypoints.length === 0) {
    return { x: 0, z: 0, rotationY: 0, finished: true };
  }
  if (waypoints.length === 1) {
    return { x: waypoints[0].x, z: waypoints[0].z, rotationY: 0, finished: true };
  }

  const totalLen = getWaypointPathLength(waypoints, loop);
  if (totalLen <= 0.001) {
    return { x: waypoints[0].x, z: waypoints[0].z, rotationY: 0, finished: true };
  }

  let d = dist;
  let finished = false;
  if (loop) {
    d = ((dist % totalLen) + totalLen) % totalLen;
  } else if (dist >= totalLen) {
    d = totalLen;
    finished = true;
  } else if (dist < 0) {
    d = 0;
  }

  const segCount = loop && waypoints.length >= 2 ? waypoints.length : waypoints.length - 1;
  let acc = 0;
  for (let i = 0; i < segCount; i++) {
    const a = waypoints[i];
    const b = waypoints[(i + 1) % waypoints.length];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    if (acc + segLen >= d || i === segCount - 1) {
      const t = segLen > 0.0001 ? Math.max(0, Math.min(1, (d - acc) / segLen)) : 0;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      // Forward is local -Z
      const rotationY = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      return { x, z, rotationY, finished };
    }
    acc += segLen;
  }

  const last = waypoints[waypoints.length - 1];
  return { x: last.x, z: last.z, rotationY: 0, finished: true };
}

/** Sample interpolated frame from a recorded Multi-Layer replay clip */
export function sampleRecordedLayer(
  frames: RecordedFrame[],
  timeSec: number,
  loop = true,
): RecordedFrame | null {
  if (frames.length === 0) return null;
  if (frames.length === 1) return frames[0];
  const duration = frames[frames.length - 1].t;
  if (duration <= 0.001) return frames[0];
  const t = loop ? timeSec % duration : Math.min(duration, Math.max(0, timeSec));

  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = b.t - a.t;
      const f = span > 0.0001 ? (t - a.t) / span : 0;
      // Shortest angle lerp
      let dRot = b.rotY - a.rotY;
      while (dRot > Math.PI) dRot -= Math.PI * 2;
      while (dRot < -Math.PI) dRot += Math.PI * 2;
      return {
        t,
        x: a.x + (b.x - a.x) * f,
        y: a.y + (b.y - a.y) * f,
        z: a.z + (b.z - a.z) * f,
        rotY: a.rotY + dRot * f,
        pitch: a.pitch + (b.pitch - a.pitch) * f,
        roll: a.roll + (b.roll - a.roll) * f,
        speed: a.speed + (b.speed - a.speed) * f,
      };
    }
  }
  return frames[frames.length - 1];
}

/** Circle-circle collision push check in XZ plane */
export function computeCirclePush(
  aPos: Vec3,
  aRadius: number,
  bPos: Vec3,
  bRadius: number,
): { colliding: boolean; nx: number; nz: number; overlap: number } {
  const dx = bPos.x - aPos.x;
  const dz = bPos.z - aPos.z;
  const dist = Math.hypot(dx, dz);
  const minDist = aRadius + bRadius;
  if (dist < minDist) {
    const nx = dist > 0.0001 ? dx / dist : 1;
    const nz = dist > 0.0001 ? dz / dist : 0;
    return { colliding: true, nx, nz, overlap: minDist - dist };
  }
  return { colliding: false, nx: 0, nz: 0, overlap: 0 };
}

export function normalizeAngleDeg(rad: number): number {
  let deg = (rad * 180) / Math.PI;
  deg = ((deg % 360) + 360) % 360;
  return Math.round(deg);
}
