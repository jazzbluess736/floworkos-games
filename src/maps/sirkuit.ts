import type { StandardMapPlugin } from './types.ts';
import { populateStandardMapProps, spawnObj } from './shared.ts';

const sirkuitMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'sirkuit',
  order: 4,
  preset: {
    id: 'sirkuit',
    name: 'Sirkuit Aspal',
    description: 'Area sangat luas beraspal lengkap dengan lintasan lurus panjang, tikungan lebar, dan rintangan uji.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#525862',
    groundTint: '#606875',
    accentColor: '#5c8546',
    skyTop: '#2d63a8',
    skyHorizon: '#c9d7e6',
    fogDensity: 0.0025,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const distFromCenter = Math.hypot(x, z);
    const rim = Math.max(0, (distFromCenter - size * 0.34) / (size * 0.18));
    const height = rim * rim * (3.5 + Math.sin(x * 0.05) * 1.8);
    const paint = distFromCenter < size * 0.28 ? 4 : 1;
    return { height, paint };
  },
  buildObjects() {
    const list = [
      spawnObj('sport_car', { x: 0, y: 0, z: 12 }, {
        id: 'main_sport',
        name: 'Sport Utama',
        isMainVehicle: true,
        color: '#ef4444',
        waypoints: [
          { x: 0, y: 0, z: 12 },
          { x: 0, y: 0, z: -28 },
          { x: 28, y: 0, z: -28 },
          { x: 28, y: 0, z: 16 },
          { x: 0, y: 0, z: 22 },
        ],
      }),
      spawnObj('city_bus', { x: -8, y: 0, z: 14 }, { id: 'bus_1' }),
      spawnObj('cargo_truck', { x: 8, y: 0, z: 14 }, { id: 'cargo_1' }),
      spawnObj('light_jet', { x: -24, y: 0, z: -16 }, { id: 'jet_1', rotationY: 0.25 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 12 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -12 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -24 }),
      spawnObj('ramp', { x: 14, y: 0, z: -8 }),
      spawnObj('bridge', { x: 28, y: 0, z: -4 }),
      spawnObj('barrier', { x: -5, y: 0, z: -6 }, { rotationY: Math.PI / 2 }),
      spawnObj('barrier', { x: -5, y: 0, z: -12 }, { rotationY: Math.PI / 2 }),
      spawnObj('barrier', { x: 5, y: 0, z: -6 }, { rotationY: Math.PI / 2 }),
      spawnObj('traffic_cone', { x: 0, y: 0, z: -18 }),
      spawnObj('traffic_cone', { x: 2, y: 0, z: -20 }),
      spawnObj('traffic_cone', { x: -2, y: 0, z: -20 }),
      spawnObj('street_lamp', { x: -5.5, y: 0, z: 4 }),
      spawnObj('street_lamp', { x: 5.5, y: 0, z: 4 }, { rotationY: Math.PI }),
      spawnObj('street_lamp', { x: -5.5, y: 0, z: -20 }),
      spawnObj('physics_ball', { x: 14, y: 0, z: -20 }, { color: '#eab308' }),
      spawnObj('ring_gate', { x: 14, y: 12, z: -28 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 73, { x: 0, z: -12, rotationY: 0 });
  },
};

export default sirkuitMap;
