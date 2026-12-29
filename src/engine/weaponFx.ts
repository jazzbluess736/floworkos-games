import * as THREE from 'three';
import { createShockwaveTexture } from './realisticFx.ts';
import type { WeaponSpec } from '../sim/weapons.ts';

export interface ActiveProjectile {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  spec: WeaponSpec;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  ownerId: string;
  homingId: string | null;
  active: boolean;
}

export interface ActiveWave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxRadius: number;
  active: boolean;
}

export interface WeaponVisualSystem {
  projectiles: ActiveProjectile[];
  spawnProjectile: (
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    spec: WeaponSpec,
    ownerId: string,
    homingId: string | null,
  ) => void;
  spawnWave: (pos: THREE.Vector3, maxRadius: number, maxAge: number, colorHex: string) => void;
  showLaser: (origin: THREE.Vector3, target: THREE.Vector3, colorHex: string, durationSec?: number, thin?: boolean) => void;
  updateLaserAndWaves: (dt: number) => void;
  clear: () => void;
  dispose: () => void;
}

export function createWeaponVisualSystem(scene: THREE.Scene): WeaponVisualSystem {
  const group = new THREE.Group();
  scene.add(group);

  const sphereGeo = new THREE.IcosahedronGeometry(0.55, 1);
  const crateGeo = new THREE.BoxGeometry(0.9, 0.72, 1.15);
  const boltGeo = new THREE.CapsuleGeometry(0.14, 1.1, 4, 8);
  boltGeo.rotateX(Math.PI / 2);
  const missileGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.5, 8);
  missileGeo.rotateX(Math.PI / 2);
  const harpoonGeo = new THREE.ConeGeometry(0.14, 1.9, 6);
  harpoonGeo.rotateX(-Math.PI / 2);

  const projectiles: ActiveProjectile[] = [];
  for (let i = 0; i < 36; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fbbf24',
      emissiveIntensity: 0.6,
      roughness: 0.45,
      metalness: 0.3,
    });
    const mesh = new THREE.Mesh(boltGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    projectiles.push({
      mesh,
      mat,
      spec: null as unknown as WeaponSpec,
      vel: new THREE.Vector3(),
      age: 0,
      maxAge: 1,
      ownerId: '',
      homingId: null,
      active: false,
    });
  }

  let projCursor = 0;

  const waveTex = createShockwaveTexture();
  const waveGeo = new THREE.PlaneGeometry(2, 2);
  const waves: ActiveWave[] = [];
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: waveTex,
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(waveGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    group.add(mesh);
    waves.push({ mesh, mat, age: 0, maxAge: 0.7, maxRadius: 12, active: false });
  }
  let waveCursor = 0;

  // Pool of 6 instant scorching laser beams so mutual battles show simultaneous fire
  const laserGeo = new THREE.CylinderGeometry(0.12, 0.12, 1, 8, 1, true);
  laserGeo.rotateX(Math.PI / 2);
  const lasers: {
    core: THREE.Mesh;
    halo: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    haloMat: THREE.MeshBasicMaterial;
    remaining: number;
    duration: number;
  }[] = [];
  for (let i = 0; i < 6; i++) {
    const coreMat = new THREE.MeshBasicMaterial({
      color: '#fff1f2',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#f43f5e',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const core = new THREE.Mesh(laserGeo, coreMat);
    const halo = new THREE.Mesh(laserGeo, haloMat);
    core.visible = false;
    halo.visible = false;
    group.add(core);
    group.add(halo);
    lasers.push({ core, halo, coreMat, haloMat, remaining: 0, duration: 0.25 });
  }
  let laserCursor = 0;

  const spawnProjectile = (
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    spec: WeaponSpec,
    ownerId: string,
    homingId: string | null,
  ) => {
    const p = projectiles[projCursor++ % projectiles.length];
    p.active = true;
    p.spec = spec;
    p.vel.copy(vel);
    p.age = 0;
    p.maxAge = spec.ttlSec;
    p.ownerId = ownerId;
    p.homingId = homingId;

    if (spec.weaponId === 'boulder_cannon' || spec.weaponId === 'hay_launcher') {
      p.mesh.geometry = sphereGeo;
      p.mesh.scale.setScalar(spec.weaponId === 'boulder_cannon' ? 1.15 : 1.0);
      p.mat.color.set(spec.color);
      p.mat.emissive.set(spec.weaponId === 'hay_launcher' ? '#ff6a00' : '#111111');
      p.mat.emissiveIntensity = spec.weaponId === 'hay_launcher' ? 1.4 : 0.05;
    } else if (spec.weaponId === 'crate_mortar') {
      p.mesh.geometry = crateGeo;
      p.mesh.scale.setScalar(1.0);
      p.mat.color.set(spec.color);
      p.mat.emissive.set('#ff4d00');
      p.mat.emissiveIntensity = 0.55;
    } else if (spec.weaponId === 'heat_missile' || spec.weaponId === 'air_rocket') {
      p.mesh.geometry = missileGeo;
      p.mesh.scale.setScalar(spec.weaponId === 'heat_missile' ? 1.15 : 0.92);
      p.mat.color.set('#e2e8f0');
      p.mat.emissive.set(spec.color);
      p.mat.emissiveIntensity = 1.6;
    } else if (spec.weaponId === 'harpoon_rail') {
      p.mesh.geometry = harpoonGeo;
      p.mesh.scale.setScalar(1.0);
      p.mat.color.set('#e2e8f0');
      p.mat.emissive.set('#64748b');
      p.mat.emissiveIntensity = 0.35;
    } else if (spec.weaponId === 'naval_cannon') {
      p.mesh.geometry = sphereGeo;
      p.mesh.scale.setScalar(0.95);
      p.mat.color.set('#1f2937');
      p.mat.emissive.set('#f97316');
      p.mat.emissiveIntensity = 1.15;
    } else if (spec.weaponId === 'bazoka_blok') {
      p.mesh.geometry = missileGeo;
      p.mesh.scale.setScalar(1.52);
      p.mat.color.set('#e2e8f0');
      p.mat.emissive.set('#ef4444');
      p.mat.emissiveIntensity = 1.9;
    } else {
      // plasma / MG tracer / energy bolt
      p.mesh.geometry = boltGeo;
      p.mesh.scale.setScalar(spec.weaponId === 'dual_mg' ? 0.58 : 0.85);
      p.mat.color.set(spec.color);
      p.mat.emissive.set(spec.color);
      p.mat.emissiveIntensity = 2.4;
    }

    p.mesh.position.copy(pos);
    p.mesh.lookAt(pos.x + vel.x, pos.y + vel.y, pos.z + vel.z);
    p.mesh.visible = true;
  };

  const spawnWave = (pos: THREE.Vector3, maxRadius: number, maxAge: number, colorHex: string) => {
    const w = waves[waveCursor++ % waves.length];
    w.active = true;
    w.age = 0;
    w.maxAge = maxAge;
    w.maxRadius = maxRadius;
    w.mat.color.set(colorHex);
    w.mat.opacity = 0.85;
    w.mesh.position.set(pos.x, pos.y + 0.35, pos.z);
    w.mesh.scale.setScalar(0.8);
    w.mesh.visible = true;
  };

  const showLaser = (
    origin: THREE.Vector3,
    target: THREE.Vector3,
    colorHex: string,
    durationSec = 0.25,
    thin = false,
  ) => {
    const l = lasers[laserCursor++ % lasers.length];
    const len = Math.max(1, origin.distanceTo(target));
    const mid = origin.clone().add(target).multiplyScalar(0.5);
    l.core.position.copy(mid);
    l.halo.position.copy(mid);
    l.core.lookAt(target);
    l.halo.lookAt(target);
    l.core.scale.set(thin ? 0.14 : 0.75, thin ? 0.14 : 0.75, len);
    l.halo.scale.set(thin ? 0.42 : 2.8, thin ? 0.42 : 2.8, len);
    l.haloMat.color.set(colorHex);
    l.coreMat.opacity = 0.96;
    l.haloMat.opacity = thin ? 0.48 : 0.55;
    l.core.visible = true;
    l.halo.visible = true;
    l.remaining = durationSec;
    l.duration = durationSec;
  };

  const updateLaserAndWaves = (dt: number) => {
    for (const w of waves) {
      if (!w.active) continue;
      w.age += dt;
      if (w.age >= w.maxAge) {
        w.active = false;
        w.mesh.visible = false;
        continue;
      }
      const t = w.age / w.maxAge;
      const eased = 1 - Math.pow(1 - t, 2);
      w.mesh.scale.setScalar(0.8 + eased * w.maxRadius);
      w.mat.opacity = Math.max(0, (1 - t) * 0.88);
    }

    for (const l of lasers) {
      if (l.remaining <= 0) continue;
      l.remaining = Math.max(0, l.remaining - dt);
      const ratio = l.remaining / Math.max(0.05, l.duration);
      l.coreMat.opacity = ratio * 0.95;
      l.haloMat.opacity = ratio * 0.55;
      if (l.remaining <= 0) {
        l.core.visible = false;
        l.halo.visible = false;
      }
    }
  };

  const clear = () => {
    for (const p of projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const w of waves) {
      w.active = false;
      w.mesh.visible = false;
    }
    for (const l of lasers) {
      l.remaining = 0;
      l.core.visible = false;
      l.halo.visible = false;
    }
  };

  const dispose = () => {
    sphereGeo.dispose();
    crateGeo.dispose();
    boltGeo.dispose();
    missileGeo.dispose();
    harpoonGeo.dispose();
    waveGeo.dispose();
    waveTex.dispose();
    laserGeo.dispose();
    for (const l of lasers) {
      l.coreMat.dispose();
      l.haloMat.dispose();
    }
    for (const p of projectiles) p.mat.dispose();
    for (const w of waves) w.mat.dispose();
    scene.remove(group);
  };

  return {
    projectiles,
    spawnProjectile,
    spawnWave,
    showLaser,
    updateLaserAndWaves,
    clear,
    dispose,
  };
}
