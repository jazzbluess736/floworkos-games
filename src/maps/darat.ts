import type { StandardMapPlugin } from './types.ts';
import { populateStandardMapProps, spawnObj } from './shared.ts';

const daratMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'darat',
  order: 5,
  preset: {
    id: 'darat',
    name: 'Darat & Simpang Kota',
    description: 'Daratan luas dengan jalan simpang empat ramai, perumahan, ngarai hangat, dan tabrakan kendaraan lintas jalur.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#b59262',
    groundTint: '#c29f6d',
    accentColor: '#6f853c',
    skyTop: '#2f6fc2',
    skyHorizon: '#e9dcc5',
    fogDensity: 0.0026,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    const rim = Math.max(0, (dist - size * 0.30) / (size * 0.22));
    const mesa = Math.sin(x * 0.032) * Math.cos(z * 0.035) * 6.5 + Math.cos((x - z) * 0.025) * 3.0;
    const height = rim * rim * Math.max(0, mesa + 4.0);
    // Crossroads asphalt highway (X and Z)
    const onCrossRoad = (Math.abs(x) < 5.5 && Math.abs(z) < 76) || (Math.abs(z) < 5.5 && Math.abs(x) < 76);
    const paint = onCrossRoad ? 4 : Math.abs(x) < 9 || Math.abs(z) < 9 ? 5 : dist > size * 0.24 ? 1 : 2;
    return { height, paint };
  },
  buildObjects() {
    const list = [
      spawnObj('sport_car', { x: 0, y: 0, z: 24 }, {
        id: 'darat_main',
        name: 'Sport Utama',
        color: '#ef4444',
        isMainVehicle: true,
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 24 },
          { x: 0, y: 0, z: -26 },
          { x: 24, y: 0, z: -26 },
          { x: 24, y: 0, z: 24 },
        ],
      }),
      spawnObj('suv_offroad', { x: -24, y: 0, z: 0 }, {
        id: 'darat_secondary',
        name: 'SUV Ke-2',
        color: '#0ea5e9',
        isSecondaryVehicle: true,
        rotationY: -Math.PI / 2,
        waypoints: [
          { x: -24, y: 0, z: 0 },
          { x: 26, y: 0, z: 0 },
          { x: 26, y: 0, z: -20 },
          { x: -24, y: 0, z: -20 },
        ],
      }),
      spawnObj('dump_truck', { x: 22, y: 0, z: 0 }, {
        id: 'darat_truck',
        name: 'Truk Simpang',
        color: '#f59e0b',
        rotationY: Math.PI / 2,
        waypoints: [
          { x: 22, y: 0, z: 0 },
          { x: -22, y: 0, z: 0 },
          { x: -22, y: 0, z: 22 },
          { x: 22, y: 0, z: 22 },
        ],
      }),
      spawnObj('city_bus', { x: 0, y: 0, z: -22 }, {
        id: 'darat_bus',
        name: 'Bus Kota',
        color: '#22c55e',
        rotationY: Math.PI,
      }),
      spawnObj('cargo_truck', { x: -16, y: 0, z: 16 }, {
        id: 'darat_cargo',
        name: 'Truk Kargo',
        color: '#a855f7',
      }),
      spawnObj('suv_offroad', { x: 16, y: 0, z: -14 }, {
        id: 'darat_patrol',
        name: 'SUV Patroli',
        color: '#2563eb',
      }),
      // Crossroad strips
      spawnObj('road_strip', { x: 0, y: 0, z: 24 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 12 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -12 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -24 }),
      spawnObj('road_strip', { x: 12, y: 0, z: 0 }, { rotationY: Math.PI / 2 }),
      spawnObj('road_strip', { x: 24, y: 0, z: 0 }, { rotationY: Math.PI / 2 }),
      spawnObj('road_strip', { x: -12, y: 0, z: 0 }, { rotationY: Math.PI / 2 }),
      spawnObj('road_strip', { x: -24, y: 0, z: 0 }, { rotationY: Math.PI / 2 }),
      spawnObj('mud_puddle', { x: 0, y: 0, z: 12 }, { id: 'darat_mud', name: 'Jalan Becek', rotationY: 0 }),
      spawnObj('foam_car_wash', { x: 0, y: 0, z: -16 }, { id: 'darat_wash', name: 'Cuci Mobil Berbusa', rotationY: 0 }),
      // Town blocks & props
      spawnObj('house', { x: -16, y: 0, z: -16 }, { color: '#fef3c7', rotationY: 0 }),
      spawnObj('house', { x: 16, y: 0, z: -16 }, { color: '#fed7aa', rotationY: Math.PI }),
      spawnObj('barn', { x: -20, y: 0, z: 20 }, { rotationY: 0.7 }),
      spawnObj('ramp', { x: 14, y: 0, z: 16 }, { rotationY: -0.7 }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: -6.5 }),
      spawnObj('street_lamp', { x: 6.5, y: 0, z: 6.5 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -6.5, y: 0, z: 6.5 }),
      spawnObj('street_lamp', { x: 6.5, y: 0, z: -6.5 }, { rotationY: Math.PI }),
      spawnObj('ring_gate', { x: 0, y: 11, z: -18 }),
      spawnObj('rock_cluster', { x: 34, y: 0, z: -26 }, { scale: 1.4 }),
      spawnObj('rock_cluster', { x: -34, y: 0, z: 26 }, { scale: 1.5 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 105, { x: 0, z: -36, rotationY: 0 });
  },
};

export default daratMap;
