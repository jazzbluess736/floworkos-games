import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import { mat, shadow } from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 40,
  id: 'birthday_cake',
  name: 'Kue Ulang Tahun',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#f472b6',
  defaultScale: 1,
  halfExtents: { x: 2.8, y: 2.6, z: 2.8 },
  mass: 800,
  maxSpeed: 0,
  tags: ['kue', 'ulang tahun', 'pesta', 'birthday', 'cake'],
  description: 'Kue ulang tahun raksasa 3 tingkat dengan lilin menyala untuk mode pesta ulang tahun.',
  build3D({ bodyGroup, obj }) {
    const color = obj.color || '#f472b6';
    const plate = shadow(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.28, 28), mat('#f8fafc', 0.25, 0.15)));
    plate.position.y = 0.14;
    bodyGroup.add(plate);

    // Tier 1 (bottom)
    const t1 = shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.95, 1.55, 28), mat(color, 0.45, 0.05)));
    t1.position.y = 1.05;
    bodyGroup.add(t1);
    const f1 = new THREE.Mesh(new THREE.TorusGeometry(2.86, 0.2, 10, 28), mat('#fff7ed', 0.35, 0.02));
    f1.rotation.x = Math.PI / 2;
    f1.position.y = 1.82;
    bodyGroup.add(f1);

    // Tier 2 (middle)
    const t2 = shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.15, 1.35, 24), mat('#fef08a', 0.42, 0.04)));
    t2.position.y = 2.5;
    bodyGroup.add(t2);
    const f2 = new THREE.Mesh(new THREE.TorusGeometry(2.06, 0.18, 10, 24), mat('#ffffff', 0.3, 0.02));
    f2.rotation.x = Math.PI / 2;
    f2.position.y = 3.16;
    bodyGroup.add(f2);

    // Tier 3 (top)
    const t3 = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.36, 1.1, 22), mat('#7dd3fc', 0.4, 0.04)));
    t3.position.y = 3.72;
    bodyGroup.add(t3);
    const f3 = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.14, 10, 22), mat('#ffffff', 0.25, 0.02));
    f3.rotation.x = Math.PI / 2;
    f3.position.y = 4.26;
    bodyGroup.add(f3);

    // Decorative sprinkles pearls around tier 1
    const pearlColors = ['#facc15', '#38bdf8', '#22c55e', '#a855f7', '#fb7185'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 8),
        mat(pearlColors[i % pearlColors.length], 0.22, 0.08),
      );
      p.position.set(Math.cos(a) * 2.9, 1.05, Math.sin(a) * 2.9);
      bodyGroup.add(p);
    }

    // 5 glowing birthday candles on top
    const candleColors = ['#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#f59e0b'];
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const cx = i === 0 ? 0 : Math.cos(ang) * 0.68;
      const cz = i === 0 ? 0 : Math.sin(ang) * 0.68;
      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.92, 10),
        mat(candleColors[i % candleColors.length], 0.35, 0.05),
      );
      candle.position.set(cx, 4.72, cz);
      bodyGroup.add(candle);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.34, 8),
        mat('#fde047', 0.15, 0, {
          emissive: new THREE.Color('#f97316'),
          emissiveIntensity: 1.4,
        }),
      );
      flame.position.set(cx, 5.32, cz);
      bodyGroup.add(flame);
    }
  },
};

export default objectPlugin;
