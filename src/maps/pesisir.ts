import type { StandardMapPlugin } from './types.ts';
import { populateStandardMapProps, spawnObj } from './shared.ts';

const pesisirMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'pesisir',
  order: 2,
  preset: {
    id: 'pesisir',
    name: 'Pesisir Pantai',
    description: 'Garis pantai berpasir luas berbatasan dengan laut biru jernih dan perbukitan karang.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#c9b07c',
    groundTint: '#d6bd87',
    accentColor: '#5c8a4d',
    skyTop: '#2672c2',
    skyHorizon: '#d3ebf8',
    fogDensity: 0.0026,
    waterLevel: -0.35,
  },
  sampleTerrain(x, z, size) {
    const distFromCenter = Math.hypot(x, z);
    const beachSlope = Math.max(-3.2, Math.min(5.0, (z + size * 0.2) * 0.055));
    const dune = Math.sin(x * 0.05) * Math.cos(z * 0.048) * 1.1;
    const height = distFromCenter < size * 0.16 ? 0 : beachSlope + (distFromCenter > size * 0.22 ? dune : 0);
    const paint = z > size * 0.1 ? 1 : 3;
    return { height, paint };
  },
  buildObjects() {
    const list = [
      spawnObj('suv_offroad', { x: 0, y: 0, z: 6 }, {
        id: 'main_suv',
        name: 'SUV Pantai',
        color: '#0284c7',
        isMainVehicle: true,
        waypoints: [
          { x: 0, y: 0, z: 6 },
          { x: 18, y: 0, z: -4 },
          { x: 22, y: 0, z: -22 },
          { x: -12, y: 0, z: -18 },
        ],
      }),
      spawnObj('helicopter', { x: -16, y: 0, z: 4 }, {
        id: 'heli_1',
        name: 'Heli Patroli',
      }),
      spawnObj('prop_plane', { x: 22, y: 0, z: -8 }, {
        id: 'plane_coast',
        rotationY: -0.7,
      }),
      spawnObj('ramp', { x: 8, y: 0, z: -10 }, { rotationY: -0.4 }),
      spawnObj('house', { x: -22, y: 0, z: 18 }, { color: '#fef3c7', rotationY: 0.6 }),
      spawnObj('physics_ball', { x: 6, y: 0, z: 2 }, { color: '#f97316' }),
      spawnObj('hot_air_balloon', { x: 12, y: 19, z: -38 }, { color: '#0ea5e9' }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -26 }),
      spawnObj('rock_cluster', { x: -26, y: 0, z: -12 }, { scale: 1.5 }),
      spawnObj('rock_cluster', { x: 28, y: 0, z: 14 }, { scale: 1.3 }),
      spawnObj('oak_tree', { x: -12, y: 0, z: 20 }, { scale: 1.1 }),
      spawnObj('oak_tree', { x: 14, y: 0, z: 22 }, { scale: 0.95 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 29, { x: 12, z: -10, rotationY: -0.45 });
  },
};

export default pesisirMap;
