import type { StandardMapPlugin } from './types.ts';
import { populateStandardMapProps, spawnObj } from './shared.ts';

const saljuMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'salju',
  order: 9,
  preset: {
    id: 'salju',
    name: 'Salju & Danau Es',
    description: 'Hamparan salju putih bersalju turun, bukit es berkilau, hutan pinus beku, dan balapan tabrakan musim dingin.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#edf5fc',
    groundTint: '#f1f7fd',
    accentColor: '#dbeafe',
    skyTop: '#3b82f6',
    skyHorizon: '#e0f2fe',
    fogDensity: 0.0029,
    waterLevel: -0.4,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    const edgeStart = size * 0.25;
    const edge = Math.max(0, (dist - edgeStart) / (size * 0.24));
    const drifts = Math.sin(x * 0.044) * Math.cos(z * 0.041) * 5.2 + Math.cos((x + z) * 0.03) * 3.1;
    // Frozen ice pond dipping just below water level
    const lake = Math.hypot(x - 24, z + 18) < 16 ? -0.95 : 0;
    const height = Math.max(-1.2, edge * edge * Math.max(0, drifts + 3.2) + lake);
    const paint = Math.abs(x) < 4.5 && Math.abs(z) < 42 ? 4 : 0;
    return { height, paint };
  },
  buildObjects() {
    const list = [
      spawnObj('suv_offroad', { x: 0, y: 0, z: 10 }, {
        id: 'salju_main',
        name: 'SUV Salju Utama',
        color: '#ef4444',
        isMainVehicle: true,
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 14 },
          { x: 0, y: 0, z: -24 },
          { x: 20, y: 0, z: -22 },
          { x: 20, y: 0, z: 12 },
        ],
      }),
      spawnObj('sport_car', { x: -16, y: 0, z: 4 }, {
        id: 'salju_secondary',
        name: 'Sport Es Ke-2',
        color: '#38bdf8',
        isSecondaryVehicle: true,
        rotationY: -1.1,
        waypoints: [
          { x: -18, y: 0, z: 4 },
          { x: 18, y: 0, z: -6 },
          { x: 16, y: 0, z: 18 },
          { x: -16, y: 0, z: 16 },
        ],
      }),
      spawnObj('dump_truck', { x: 14, y: 0, z: -8 }, {
        id: 'salju_plow',
        name: 'Truk Salju',
        color: '#f59e0b',
      }),
      spawnObj('city_bus', { x: -12, y: 0, z: -18 }, {
        id: 'salju_bus',
        name: 'Bus Arktik',
        color: '#06b6d4',
      }),
      spawnObj('helicopter', { x: -18, y: 12, z: -20 }, {
        id: 'salju_heli',
        name: 'Heli Kutub',
        color: '#f43f5e',
      }),
      spawnObj('road_strip', { x: 0, y: 0, z: 12 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -12 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -24 }),
      spawnObj('ramp', { x: 8, y: 0, z: -10 }),
      spawnObj('house', { x: -22, y: 0, z: 12 }, { color: '#ef4444', rotationY: 1.2 }),
      spawnObj('barn', { x: 24, y: 0, z: 18 }, { color: '#0284c7', rotationY: -0.9 }),
      spawnObj('pine_tree', { x: -14, y: 0, z: -4 }, { scale: 1.3 }),
      spawnObj('pine_tree', { x: 18, y: 0, z: 4 }, { scale: 1.2 }),
      spawnObj('pine_tree', { x: -26, y: 0, z: -14 }, { scale: 1.4 }),
      spawnObj('hot_air_balloon', { x: 18, y: 19, z: -30 }, { color: '#ec4899' }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -24 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 257, { x: 0, z: -14, rotationY: 0 });
  },
};

export default saljuMap;
