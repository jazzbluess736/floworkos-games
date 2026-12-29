import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 43,
  id: 'trampoline',
  name: 'Trampolin Lompat',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#22c55e',
  defaultScale: 1,
  halfExtents: { x: 3.1, y: 0.9, z: 3.1 },
  mass: 650,
  maxSpeed: 0,
  tags: ['trampolin', 'lompat', 'boing', 'playground', 'fisika', 'anak'],
  description: 'Trampolin bulat membal yang melontarkan kendaraan, karakter, dan bola tinggi ke udara!',
  build3D({ bodyGroup }) {
    const legMat = mat('#334155', 0.45, 0.65);
    const legCount = 6;
    for (let i = 0; i < legCount; i++) {
      const a = (i / legCount) * Math.PI * 2;
      const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.95, 8), legMat));
      leg.position.set(Math.cos(a) * 2.55, 0.47, Math.sin(a) * 2.55);
      bodyGroup.add(leg);
    }

    // Outer cushioned rainbow pad ring
    const ring = shadow(
      new THREE.Mesh(
        new THREE.TorusGeometry(2.75, 0.36, 12, 32),
        mat('#facc15', 0.35, 0.1, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.15 }),
      ),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.92;
    bodyGroup.add(ring);

    // Elastic jumping mat (animated via squash & stretch)
    const padGroup = new THREE.Group();
    padGroup.name = 'trampoline_pad';
    padGroup.position.y = 0.9;

    const bounceMat = shadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(2.58, 2.58, 0.16, 28),
        mat('#1e293b', 0.72, 0.08),
      ),
    );
    padGroup.add(bounceMat);

    // Bright bullseye rings
    const midRing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 0.18, 24),
      mat('#22c55e', 0.35, 0.06, { emissive: new THREE.Color('#16a34a'), emissiveIntensity: 0.25 }),
    );
    padGroup.add(midRing);

    const centerDot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 0.2, 20),
      mat('#ec4899', 0.28, 0.08, { emissive: new THREE.Color('#db2777'), emissiveIntensity: 0.35 }),
    );
    padGroup.add(centerDot);

    // White upward arrow chevron cue in the center
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16),
      mat('#fef08a', 0.25, 0.1, { emissive: new THREE.Color('#fde047'), emissiveIntensity: 0.4 }),
    );
    padGroup.add(core);

    bodyGroup.add(padGroup);
  },
};

export default objectPlugin;
