import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 41,
  id: 'wobble_bridge',
  name: 'Jembatan Goyang',
  category: 'dekorasi',
  interaction: 'surface',
  defaultColor: '#f59e0b',
  defaultScale: 1,
  halfExtents: { x: 3.2, y: 0.75, z: 6.2 },
  mass: 2400,
  maxSpeed: 0,
  tags: ['jembatan', 'goyang', 'playground', 'fisika', 'kayu', 'anak'],
  description: 'Jembatan papan kayu warna-warni yang bergoyang & memantul saat dilewati kendaraan.',
  build3D({ bodyGroup, paintMat }) {
    const deckGroup = new THREE.Group();
    deckGroup.name = 'wobble_deck';

    const plankColors = ['#f59e0b', '#fbbf24', '#f97316', '#facc15', '#ea580c'];
    const plankCount = 12;
    const totalLen = 12.2;
    const plankGap = totalLen / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const z = -totalLen / 2 + (i + 0.5) * plankGap;
      const arch = Math.sin((i / (plankCount - 1)) * Math.PI) * 0.42;
      const plank = shadow(
        new THREE.Mesh(
          new THREE.BoxGeometry(6.1, 0.24, plankGap * 0.84),
          mat(plankColors[i % plankColors.length], 0.58, 0.06),
        ),
      );
      plank.position.set(0, 0.32 + arch, z);
      deckGroup.add(plank);
    }

    // Side suspension beams
    for (const sx of [-2.95, 2.95]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, totalLen), paintMat));
      rail.position.set(sx, 0.32, 0);
      deckGroup.add(rail);
    }

    // Ropes & vertical cords
    const ropeMat = mat('#fef08a', 0.8, 0.02);
    for (const sx of [-2.95, 2.95]) {
      const curvePts: THREE.Vector3[] = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const z = -totalLen / 2 + t * totalLen;
        const sag = 1.95 - Math.sin(t * Math.PI) * 0.55;
        curvePts.push(new THREE.Vector3(sx, sag, z));
      }
      const ropeCurve = new THREE.CatmullRomCurve3(curvePts);
      const ropeMesh = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 18, 0.07, 6, false), ropeMat);
      deckGroup.add(ropeMesh);

      for (let k = 1; k <= 7; k++) {
        const z = -totalLen / 2 + (k / 8) * totalLen;
        const topY = 1.95 - Math.sin((k / 8) * Math.PI) * 0.55;
        const h = topY - 0.38;
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 6), ropeMat);
        cord.position.set(sx, 0.38 + h / 2, z);
        deckGroup.add(cord);
      }
    }

    bodyGroup.add(deckGroup);

    // Fixed anchor posts at both ends
    const postMat = mat('#ef4444', 0.42, 0.12);
    const capMat = mat('#facc15', 0.25, 0.2);
    for (const sx of [-3.05, 3.05]) {
      for (const sz of [-6.0, 6.0]) {
        const post = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.35, 10), postMat));
        post.position.set(sx, 1.17, sz);
        bodyGroup.add(post);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), capMat);
        cap.position.set(sx, 2.4, sz);
        bodyGroup.add(cap);
      }
    }
  },
};

export default objectPlugin;
