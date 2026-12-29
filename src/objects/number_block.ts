import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { shadow, getNumberBlockTex } from './shared.ts';
import { normalizeNumberValue } from '../sim/edu.ts';

const objectPlugin: ObjectPlugin = {
  order: 36,
  id: "number_block",
  name: "Balok Angka 1–20",
  category: "dekorasi",
  interaction: "destructible",
  defaultColor: "#3b82f6",
  defaultScale: 1,
  halfExtents: { x: 1.05, y: 1.05, z: 1.05 },
  mass: 52,
  maxSpeed: 0,
  tags: ["angka","number","123","edukasi","anak","hitung"],
  description: "Balok angka 1–20 warna-warni yang menyebut angka Bahasa Inggris saat ditabrak.",
  build3D({ obj, bodyGroup }) {
    const n = normalizeNumberValue(obj.decalText ?? obj.name);
    const tex = getNumberBlockTex(n, obj.color || '#3b82f6');
    const numMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.32,
      metalness: 0.08,
    });
    const box = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 2.1), numMat));
    box.position.y = 1.05;
    bodyGroup.add(box);
  },
};

export default objectPlugin;
