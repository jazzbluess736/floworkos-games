import type { StandardMapPlugin } from './types.ts';
import { populateStandardMapProps, spawnObj } from './shared.ts';

const gunungMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'gunung',
  order: 8,
  preset: {
    id: 'gunung',
    name: 'Gunung & Lembah Kawah',
    description: 'Puncak pegunungan tinggi berbatu, jalur berkelok ekstrem, jurang, jembatan, dan aksi tabrakan menanjak.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#626f5e',
    groundTint: '#6c7a66',
    accentColor: '#4c5752',
    skyTop: '#245c9c',
    skyHorizon: '#d4dce6',
    fogDensity: 0.0031,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    const craterFlat = Math.max(0, 1 - dist / 28);
    // Dramatic surrounding peaks with driveable valley ring
    const ring = Math.max(0, (dist - 30) / (size * 0.2));
    const peaks =
      Math.abs(Math.sin(x * 0.042 + 0.5) * Math.cos(z * 0.039)) * 18.0 +
      Math.sin((x - z) * 0.025) * 6.5;
    const height = (1 - craterFlat) * Math.min(24, ring * ring * 9.5 + peaks * ring * 0.65);
    const onRoad = Math.abs(Math.hypot(x, z) - 24) < 4.5 || (Math.abs(x) < 4.5 && Math.abs(z) < 28);
    const paint = onRoad ? 5 : height > 12 ? 5 : height > 5 ? 2 : 1;
    return { height, paint };
  },
  buildObjects() {
    const list = [
      spawnObj('dump_truck', { x: 0, y: 0, z: 20 }, {
        id: 'gunung_main',
        name: 'Truk Gunung Utama',
        color: '#f59e0b',
        isMainVehicle: true,
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 20 },
          { x: 20, y: 0, z: 12 },
          { x: 22, y: 0, z: -18 },
          { x: -18, y: 0, z: -20 },
          { x: -20, y: 0, z: 14 },
        ],
      }),
      spawnObj('heavy_tractor', { x: -16, y: 0, z: -4 }, {
        id: 'gunung_secondary',
        name: 'Traktor Raksasa Ke-2',
        color: '#ef4444',
        isSecondaryVehicle: true,
        scale: 1.25,
        rotationY: -Math.PI / 2,
        waypoints: [
          { x: -18, y: 0, z: -4 },
          { x: 18, y: 0, z: -4 },
          { x: 16, y: 0, z: 16 },
          { x: -16, y: 0, z: 16 },
        ],
      }),
      spawnObj('suv_offroad', { x: 14, y: 0, z: 4 }, {
        id: 'gunung_suv',
        name: 'SUV Pendaki',
        color: '#10b981',
      }),
      spawnObj('heavy_tractor', { x: -8, y: 0, z: 12 }, {
        id: 'gunung_tractor',
        name: 'Traktor Tebing',
      }),
      spawnObj('helicopter', { x: 0, y: 18, z: -24 }, {
        id: 'gunung_heli',
        name: 'Heli Penyelamat',
        color: '#ef4444',
      }),
      spawnObj('ramp', { x: 0, y: 0, z: -8 }),
      spawnObj('ramp', { x: 16, y: 0, z: -12 }, { rotationY: -0.9 }),
      spawnObj('bridge', { x: -12, y: 0, z: -12 }, { rotationY: 0.7 }),
      spawnObj('pine_tree', { x: -22, y: 0, z: 8 }, { scale: 1.4 }),
      spawnObj('pine_tree', { x: 24, y: 0, z: 8 }, { scale: 1.3 }),
      spawnObj('pine_tree', { x: -24, y: 0, z: -22 }, { scale: 1.45 }),
      spawnObj('pine_tree', { x: 26, y: 0, z: -24 }, { scale: 1.35 }),
      spawnObj('rock_cluster', { x: 20, y: 0, z: -2 }, { scale: 1.8 }),
      spawnObj('rock_cluster', { x: -20, y: 0, z: 2 }, { scale: 1.7 }),
      spawnObj('rock_cluster', { x: 0, y: 0, z: -32 }, { scale: 2.1 }),
      spawnObj('barn', { x: -22, y: 0, z: 22 }, { rotationY: 0.8 }),
      spawnObj('ring_gate', { x: 0, y: 14, z: -26 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 211, { x: 0, z: -22, rotationY: 0 });
  },
};

export default gunungMap;
