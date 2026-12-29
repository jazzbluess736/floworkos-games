import type { StandardMapPlugin } from './types.ts';
import { populateStandardMapProps, spawnObj } from './shared.ts';

const lautMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'laut',
  order: 6,
  preset: {
    id: 'laut',
    name: 'Laut & Kepulauan',
    description: 'Samudra biru luas dengan gugusan pulau pasir, jembatan dermaga, helikopter, dan jalur kendaraan lintas pulau.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#d9c28c',
    groundTint: '#e3cc98',
    accentColor: '#0c5f8a',
    skyTop: '#0e69b8',
    skyHorizon: '#bae6fd',
    fogDensity: 0.0024,
    waterLevel: -0.25,
  },
  sampleTerrain(x, z, size) {
    // Central main island + surrounding coral atolls above turquoise ocean
    const dCenter = Math.hypot(x, z);
    const mainIsland = Math.max(-2.6, 1.35 - (dCenter / (size * 0.145)) ** 2 * 3.1);
    const atoll1 = Math.max(-2.6, 1.9 - (Math.hypot(x - 56, z + 38) / 26) ** 2 * 3.4);
    const atoll2 = Math.max(-2.6, 1.7 - (Math.hypot(x + 54, z + 32) / 24) ** 2 * 3.4);
    const atoll3 = Math.max(-2.6, 1.6 - (Math.hypot(x - 28, z - 58) / 25) ** 2 * 3.2);
    const causeway = Math.abs(x) < 6 && Math.abs(z) < 55 ? 0.45 : -2.6;
    const height = Math.max(mainIsland, atoll1, atoll2, atoll3, causeway);
    const paint = Math.abs(x) < 5 && Math.abs(z) < 42 ? 4 : height > 0.65 ? 1 : 3;
    return { height, paint };
  },
  buildObjects() {
    const list = [
      spawnObj('suv_offroad', { x: 0, y: 0.5, z: 12 }, {
        id: 'laut_main',
        name: 'SUV Pulau Utama',
        color: '#0284c7',
        isMainVehicle: true,
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0.5, z: 16 },
          { x: 0, y: 0.5, z: -24 },
          { x: 18, y: 0.2, z: -18 },
          { x: 16, y: 0.2, z: 14 },
        ],
      }),
      spawnObj('sport_car', { x: -16, y: 0.3, z: -6 }, {
        id: 'laut_secondary',
        name: 'Sport Dermaga Ke-2',
        color: '#f97316',
        isSecondaryVehicle: true,
        rotationY: -1.2,
        waypoints: [
          { x: -18, y: 0.2, z: -10 },
          { x: 18, y: 0.2, z: -10 },
          { x: 14, y: 0.2, z: 12 },
          { x: -14, y: 0.2, z: 12 },
        ],
      }),
      spawnObj('helicopter', { x: -20, y: 12, z: -20 }, {
        id: 'laut_heli',
        name: 'Heli Laut',
        color: '#ef4444',
        waypoints: [
          { x: -24, y: 12, z: -24 },
          { x: 24, y: 13, z: -20 },
          { x: 22, y: 11, z: 22 },
          { x: -22, y: 12, z: 20 },
        ],
      }),
      spawnObj('prop_plane', { x: 28, y: 15, z: 8 }, {
        id: 'laut_plane',
        name: 'Pesawat Amfibi',
        color: '#facc15',
      }),
      spawnObj('dump_truck', { x: 10, y: 0.3, z: 8 }, {
        id: 'laut_rescue',
        name: 'Truk SAR',
        color: '#ef4444',
      }),
      spawnObj('kapal_laut', { x: -46, y: -0.2, z: 22 }, {
        id: 'laut_ship',
        name: 'Kapal Patroli Laut',
        color: '#f8fafc',
        rotationY: -0.5,
      }),
      spawnObj('bridge', { x: 0, y: 0.25, z: 28 }),
      spawnObj('bridge', { x: 0, y: 0.25, z: -28 }),
      spawnObj('road_strip', { x: 0, y: 0.5, z: 0 }),
      spawnObj('road_strip', { x: 0, y: 0.5, z: -12 }),
      spawnObj('road_strip', { x: 0, y: 0.5, z: 12 }),
      spawnObj('ramp', { x: 10, y: 0.3, z: -14 }, { rotationY: -0.5 }),
      spawnObj('house', { x: -20, y: 0.4, z: 12 }, { color: '#f8fafc', rotationY: 0.9 }),
      spawnObj('hot_air_balloon', { x: 24, y: 20, z: -32 }, { color: '#06b6d4' }),
      spawnObj('hot_air_balloon', { x: -32, y: 18, z: -24 }, { color: '#f43f5e' }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -24 }),
      spawnObj('rock_cluster', { x: 28, y: 0, z: -18 }, { scale: 1.5 }),
      spawnObj('rock_cluster', { x: -30, y: 0, z: 4 }, { scale: 1.4 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 137, { x: 0, z: -16, rotationY: 0 });
  },
};

export default lautMap;
