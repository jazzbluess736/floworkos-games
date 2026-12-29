import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 38,
  id: 'color_garage',
  name: 'Garasi Warna',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#ef4444',
  defaultScale: 1,
  halfExtents: { x: 4.5, y: 3.6, z: 4.2 },
  mass: 2400,
  maxSpeed: 0,
  tags: ['garasi', 'warna', 'sortir', 'edukasi', 'anak', 'garage'],
  description: 'Garasi sortir warna interaktif — kendaraan sewarna masuk untuk perayaan warna!',
  build3D({ bodyGroup, paintMat, trimMat, obj }) {
    const color = obj.color || '#ef4444';
    const bodyMat = paintMat;
    const glowMat = mat(color, 0.25, 0.1, {
      emissive: new THREE.Color(color),
      emissiveIntensity: 0.32,
    });
    const whiteTrim = trimMat;

    // Left & right thick garage walls (pass-through wide center opening: 7.4m clear)
    for (const sx of [-4.15, 4.15]) {
      const wall = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.1, 7.6), bodyMat));
      wall.position.set(sx, 2.55, 0);
      bodyGroup.add(wall);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.52, 7.7), whiteTrim);
      stripe.position.set(sx, 1.15, 0);
      bodyGroup.add(stripe);

      // Front glowing pillars
      for (const sz of [-3.75, 3.75]) {
        const pillar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.2, 12), whiteTrim));
        pillar.position.set(sx * 0.96, 2.6, sz);
        bodyGroup.add(pillar);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), glowMat);
        beacon.position.set(sx * 0.96, 5.45, sz);
        bodyGroup.add(beacon);
      }
    }

    // Sloped pitched garage roof
    const roofBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.65, 8.4), bodyMat));
    roofBase.position.set(0, 5.35, 0);
    bodyGroup.add(roofBase);

    const roofTop = shadow(new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.72, 7.4), whiteTrim));
    roofTop.position.set(0, 5.95, 0);
    bodyGroup.add(roofTop);

    // Front & back glowing arch signage strips
    for (const sz of [-4.18, 4.18]) {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.78, 0.24), glowMat);
      sign.position.set(0, 5.35, sz);
      bodyGroup.add(sign);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 0.28), mat('#ffffff', 0.2, 0.05, {
        emissive: new THREE.Color('#fef9c3'),
        emissiveIntensity: 0.75,
      }));
      bulb.position.set(0, 5.35, sz);
      bodyGroup.add(bulb);
    }

    // Translucent colored floor pad inside the garage
    const floorPad = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 0.09, 7.8),
      mat(color, 0.35, 0.05, {
        transparent: true,
        opacity: 0.55,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.18,
      }),
    );
    floorPad.position.y = 0.045;
    bodyGroup.add(floorPad);

    // Entry chevron line bars
    for (const sz of [-3.3, 0, 3.3]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.11, 0.28), whiteTrim);
      bar.position.set(0, 0.06, sz);
      bodyGroup.add(bar);
    }
  },
};

export default objectPlugin;
