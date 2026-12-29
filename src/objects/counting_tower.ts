import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 39,
  id: 'counting_tower',
  name: 'Menara Hitung',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#38bdf8',
  defaultScale: 1,
  halfExtents: { x: 2.2, y: 6.2, z: 2.2 },
  mass: 1600,
  maxSpeed: 0,
  tags: ['menara', 'hitung', 'angka', 'bola', 'edukasi', 'counting'],
  description: 'Menara akrilik bening untuk menjatuhkan bola angka 1 hingga 20 secara fisika.',
  build3D({ bodyGroup, trimMat, obj }) {
    const color = obj.color || '#38bdf8';
    const ringMat = mat(color, 0.22, 0.2, {
      emissive: new THREE.Color(color),
      emissiveIntensity: 0.45,
    });

    // Heavy pastel base platform
    const base = shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.15, 0.65, 24), trimMat));
    base.position.y = 0.325;
    bodyGroup.add(base);

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.16, 10, 28), ringMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.68;
    bodyGroup.add(baseRing);

    // Transparent acrylic cylinder shell
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(2.25, 2.25, 11.4, 24, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: '#e0f2fe',
        transparent: true,
        opacity: 0.22,
        roughness: 0.08,
        metalness: 0.05,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    glass.position.y = 6.35;
    bodyGroup.add(glass);

    // Vertical guide struts
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const strut = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 11.5, 8), trimMat));
      strut.position.set(Math.cos(ang) * 2.32, 6.4, Math.sin(ang) * 2.32);
      bodyGroup.add(strut);
    }

    // Glowing measurement rings
    for (const h of [3.5, 6.5, 9.5, 12.1]) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.11, 8, 28), ringMat);
      r.rotation.x = Math.PI / 2;
      r.position.y = h;
      bodyGroup.add(r);
    }

    // Open funnel rim at the top
    const funnel = new THREE.Mesh(
      new THREE.CylinderGeometry(2.85, 2.25, 0.8, 24, 1, true),
      mat(color, 0.25, 0.15, { side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
    );
    funnel.position.y = 12.45;
    bodyGroup.add(funnel);
  },
};

export default objectPlugin;
