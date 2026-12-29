import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { shadow, getLetterBlockTex } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 31,
  id: "letter_block",
  name: "Balok Huruf ABC",
  category: "dekorasi",
  interaction: "destructible",
  defaultColor: "#ef4444",
  defaultScale: 1,
  halfExtents: { x: 1.05, y: 1.05, z: 1.05 },
  mass: 55,
  maxSpeed: 0,
  tags: ["huruf","abc","abjad","edukasi","anak"],
  description: "Balok huruf A–Z warna-warni yang menyebut suara huruf bahasa Inggris saat ditabrak.",
  build3D({ obj, bodyGroup }) {
    const ch = (obj.decalText || obj.name || 'A').toUpperCase().match(/[A-Z]/)?.[0] ?? 'A';
    const tex = getLetterBlockTex(ch, obj.color || '#ef4444');
    const blockMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.36,
      metalness: 0.06,
    });
    const box = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 2.1), blockMat));
    box.position.y = 1.05;
    bodyGroup.add(box);
  },
};

export default objectPlugin;
