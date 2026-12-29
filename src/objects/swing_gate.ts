import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 42,
  id: 'swing_gate',
  name: 'Pintu Ayun',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#ec4899',
  defaultScale: 1,
  halfExtents: { x: 4.1, y: 2.6, z: 1.2 },
  mass: 800,
  maxSpeed: 0,
  tags: ['pintu', 'ayun', 'gerbang', 'playground', 'fisika', 'anak'],
  description: 'Gerbang ganda warna-warni yang terbuka berayun saat didorong kendaraan lalu membal menutup.',
  build3D({ bodyGroup, trimMat }) {
    const leftPost = shadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 4.4, 12), mat('#3b82f6', 0.35, 0.12)),
    );
    leftPost.position.set(-3.9, 2.2, 0);
    bodyGroup.add(leftPost);

    const rightPost = shadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 4.4, 12), mat('#a855f7', 0.35, 0.12)),
    );
    rightPost.position.set(3.9, 2.2, 0);
    bodyGroup.add(rightPost);

    // Overhead playful arch beam
    const topBar = shadow(
      new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.52, 0.58), mat('#facc15', 0.32, 0.14)),
    );
    topBar.position.set(0, 4.5, 0);
    bodyGroup.add(topBar);

    for (const sx of [-3.9, 3.9]) {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), trimMat);
      finial.position.set(sx, 4.82, 0);
      bodyGroup.add(finial);
    }

    // Left hinged door
    const leftPivot = new THREE.Group();
    leftPivot.name = 'swing_door_left';
    leftPivot.position.set(-3.65, 0, 0);

    const leftLeaf = shadow(
      new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.65, 0.24), mat('#ec4899', 0.32, 0.1)),
    );
    leftLeaf.position.set(1.78, 1.5, 0);
    leftPivot.add(leftLeaf);

    const leftStripe = new THREE.Mesh(
      new THREE.BoxGeometry(3.15, 0.42, 0.3),
      mat('#ffffff', 0.3, 0.05),
    );
    leftStripe.position.set(1.78, 1.5, 0);
    leftPivot.add(leftStripe);

    const leftBumper = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 8),
      mat('#facc15', 0.25, 0.15),
    );
    leftBumper.position.set(3.32, 1.5, 0);
    leftPivot.add(leftBumper);
    bodyGroup.add(leftPivot);

    // Right hinged door
    const rightPivot = new THREE.Group();
    rightPivot.name = 'swing_door_right';
    rightPivot.position.set(3.65, 0, 0);

    const rightLeaf = shadow(
      new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.65, 0.24), mat('#06b6d4', 0.32, 0.1)),
    );
    rightLeaf.position.set(-1.78, 1.5, 0);
    rightPivot.add(rightLeaf);

    const rightStripe = new THREE.Mesh(
      new THREE.BoxGeometry(3.15, 0.42, 0.3),
      mat('#ffffff', 0.3, 0.05),
    );
    rightStripe.position.set(-1.78, 1.5, 0);
    rightPivot.add(rightStripe);

    const rightBumper = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 8),
      mat('#facc15', 0.25, 0.15),
    );
    rightBumper.position.set(-3.32, 1.5, 0);
    rightPivot.add(rightBumper);
    bodyGroup.add(rightPivot);
  },
};

export default objectPlugin;
