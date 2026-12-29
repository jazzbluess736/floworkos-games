import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { getLetterBlockTex, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 45,
  id: 'domino_block',
  name: 'Domino Balok',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#ef4444',
  defaultScale: 1,
  halfExtents: { x: 1.05, y: 1.85, z: 0.34 },
  mass: 85,
  maxSpeed: 0,
  tags: ['domino', 'balok', 'huruf', 'berantai', 'playground', 'fisika', 'anak'],
  description: 'Balok domino huruf warna-warni yang jatuh berantai (chain reaction) saat ditabrak!',
  build3D({ obj, bodyGroup }) {
    const ch = (obj.decalText || obj.name || 'D').toUpperCase().match(/[A-Z0-9]/)?.[0] ?? 'D';
    const color = obj.color || '#ef4444';
    const faceTex = getLetterBlockTex(ch, color);
    const sideMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.36,
      metalness: 0.06,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.32,
      metalness: 0.05,
    });
    // BoxGeometry materials order: +X, -X, +Y, -Y, +Z, -Z
    const materials = [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat];
    const slab = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.05, 3.7, 0.56), materials));
    slab.position.y = 1.85;
    bodyGroup.add(slab);
  },
};

export default objectPlugin;
