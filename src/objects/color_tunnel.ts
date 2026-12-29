import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 37,
  id: "color_tunnel",
  name: "Terowongan Warna",
  category: "dekorasi",
  interaction: "decor",
  defaultColor: "#ec4899",
  defaultScale: 1,
  halfExtents: { x: 4.4, y: 4.2, z: 2.8 },
  mass: 1800,
  maxSpeed: 0,
  tags: ["terowongan","warna","carwash","pelangi","edukasi","anak"],
  description: "Terowongan pelangi / Car Wash yang mengubah warna kendaraan secara acak & menyebut namanya.",
  build3D({ bodyGroup, trimMat }) {
    // Multi-band Rainbow Car Wash / Color Tunnel arch wide enough for buses & trucks
    const rainbowBands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
    const archCount = 3;
    const spacing = 2.1;
    for (let k = 0; k < archCount; k++) {
      const zOff = (k - (archCount - 1) / 2) * spacing;
      const archG = new THREE.Group();
      archG.position.z = zOff;
      rainbowBands.forEach((hex, idx) => {
        const rad = 4.65 - idx * 0.28;
        const tube = new THREE.Mesh(
          new THREE.TorusGeometry(rad, 0.19, 10, 28, Math.PI),
          mat(hex, 0.26, 0.12, {
            emissive: new THREE.Color(hex),
            emissiveIntensity: 0.22,
          }),
        );
        tube.position.y = 1.25;
        archG.add(tube);
      });
      // Glossy white side support columns with cheerful foam bubble spheres
      for (const sx of [-4.55, 4.55]) {
        const col = shadow(
          new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 1.85, 14), trimMat),
        );
        col.position.set(sx, 0.92, 0);
        archG.add(col);
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 12, 10),
          mat('#ffffff', 0.18, 0.05, { emissive: new THREE.Color('#e0f2fe'), emissiveIntensity: 0.35 }),
        );
        cap.position.set(sx, 1.9, 0);
        archG.add(cap);
      }
      bodyGroup.add(archG);
    }
    // Subtle translucent sparkle deck strip under the tunnel
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.08, spacing * archCount + 1.4),
      mat('#f8fafc', 0.4, 0.05, { transparent: true, opacity: 0.45 }),
    );
    pad.position.y = 0.04;
    bodyGroup.add(pad);
  },
};

export default objectPlugin;
