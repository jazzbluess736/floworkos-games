import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow, getCrateTex } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 30,
  id: "crate",
  name: "Peti Kayu",
  category: "dekorasi",
  interaction: "destructible",
  defaultColor: "#b47b3d",
  defaultScale: 1,
  halfExtents: { x: 0.65, y: 0.65, z: 0.65 },
  mass: 40,
  maxSpeed: 0,
  tags: ["peti","kayu","hancur"],
  description: "Peti kayu yang pecah berkeping-keping saat ditabrak.",
  build3D({ obj, bodyGroup }) {
    if (obj.isExplosiveBarrel) {
      const barrelMat = mat(obj.color || '#dc2626', 0.35, 0.42, {
        emissive: new THREE.Color('#7f1d1d'),
        emissiveIntensity: 0.25,
      });
      const drum = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.55, 16), barrelMat));
      drum.position.y = 0.775;
      bodyGroup.add(drum);

      const bandMat = mat('#facc15', 0.38, 0.15, {
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 0.35,
      });
      const midBand = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.24, 16), bandMat);
      midBand.position.y = 0.78;
      bodyGroup.add(midBand);

      const rimMat = mat('#111827', 0.5, 0.6);
      [0.14, 1.44].forEach((ry) => {
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.12, 16), rimMat);
        rim.position.y = ry;
        bodyGroup.add(rim);
      });

      const warnCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10),
        mat('#fb7185', 0.2, 0.1, {
          emissive: new THREE.Color('#ef4444'),
          emissiveIntensity: 1.8,
        }),
      );
      warnCap.position.set(0.22, 1.58, 0);
      bodyGroup.add(warnCap);
      return;
    }
    const crateMat = mat(obj.color || '#d97706', 0.8, 0.04, { map: getCrateTex() });
    const box = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crateMat));
    box.position.y = 0.65;
    bodyGroup.add(box);
  },
};

export default objectPlugin;
