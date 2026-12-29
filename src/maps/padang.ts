import type { StandardMapPlugin } from './types.ts';
import { populateStandardMapProps, spawnObj } from './shared.ts';

const padangMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'padang',
  order: 1,
  preset: {
    id: 'padang',
    name: 'Padang Rumput',
    description: 'Lembah hijau sangat luas dengan perbukitan halus, jalan lintas panjang, dan area uji kendaraan.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#5c8a47',
    groundTint: '#6c9c52',
    accentColor: '#486e37',
    skyTop: '#2f6db8',
    skyHorizon: '#c5e0f4',
    fogDensity: 0.0028,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const distFromCenter = Math.hypot(x, z);
    const edgeStart = size * 0.28;
    const edgeSpan = size * 0.24;
    const edge = Math.max(0, (distFromCenter - edgeStart) / edgeSpan);
    const hills =
      Math.sin(x * 0.045) * Math.cos(z * 0.042) * 5.8 +
      Math.sin((x + z) * 0.028) * 3.8;
    const height = edge * edge * Math.max(0, hills + 2.8);
    const paint = Math.abs(x) < 4.5 && z < 28 && z > -70 ? 4 : 0;
    return { height, paint };
  },
  buildObjects() {
    const list = [
      spawnObj('dump_truck', { x: 0, y: 0, z: 4 }, {
        id: 'main_dump',
        name: 'Truk Dump Utama',
        isMainVehicle: true,
        rotationY: 0,
        waypoints: [
          { x: 0, y: 0, z: 4 },
          { x: 0, y: 0, z: -22 },
          { x: 24, y: 0, z: -26 },
          { x: 28, y: 0, z: 8 },
          { x: 6, y: 0, z: 16 },
        ],
      }),
      spawnObj('suv_offroad', { x: -7, y: 0, z: 5 }, {
        id: 'suv_1',
        name: 'SUV Jelajah',
        rotationY: 0.15,
      }),
      spawnObj('sport_car', { x: 7.5, y: 0, z: 6 }, {
        id: 'sport_1',
        name: 'Coupe Merah',
        rotationY: -0.2,
      }),
      spawnObj('prop_plane', { x: -24, y: 0, z: -18 }, {
        id: 'plane_1',
        name: 'Pesawat Latih',
        rotationY: 0.5,
      }),
      spawnObj('citizen', { x: 4, y: 0, z: 2.5 }, {
        id: 'citizen_1',
        name: 'Operator',
        rotationY: -1.1,
      }),
      // Roads & ramp
      spawnObj('road_strip', { x: 0, y: 0, z: 22 }, { rotationY: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: 10 }, { rotationY: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -2 }, { rotationY: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -14 }, { rotationY: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -26 }, { rotationY: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -38 }, { rotationY: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -50 }, { rotationY: 0 }),
      spawnObj('road_strip', { x: 0, y: 0, z: -62 }, { rotationY: 0 }),
      spawnObj('mud_puddle', { x: 0, y: 0, z: -7 }, { id: 'padang_mud', name: 'Jalan Becek', rotationY: 0 }),
      spawnObj('foam_car_wash', { x: 0, y: 0, z: -28 }, { id: 'padang_wash', name: 'Cuci Mobil Berbusa', rotationY: 0 }),
      spawnObj('ramp', { x: 16, y: 0, z: -14 }, { rotationY: 0 }),
      // Buildings & props
      spawnObj('house', { x: -18, y: 0, z: 12 }, { rotationY: 1.57 }),
      spawnObj('barn', { x: 28, y: 0, z: -32 }, { rotationY: -0.4 }),
      spawnObj('street_lamp', { x: -4.2, y: 0, z: -4 }, { rotationY: 0 }),
      spawnObj('street_lamp', { x: 4.2, y: 0, z: -18 }, { rotationY: Math.PI }),
      spawnObj('hot_air_balloon', { x: -16, y: 18, z: -34 }),
      spawnObj('ring_gate', { x: 16, y: 11, z: -28 }, { rotationY: 0 }),
      // Interactive props
      spawnObj('physics_ball', { x: 5.5, y: 0, z: -10 }, { color: '#ec4899' }),
      spawnObj('physics_ball', { x: -5.5, y: 0, z: -14 }, { color: '#06b6d4' }),
      spawnObj('crate', { x: 2.2, y: 0, z: -16 }),
      spawnObj('crate', { x: 3.6, y: 0, z: -16 }),
      spawnObj('crate', { x: 2.9, y: 1.35, z: -16 }),
      spawnObj('traffic_cone', { x: -3.2, y: 0, z: -8 }),
      spawnObj('traffic_cone', { x: -3.2, y: 0, z: -12 }),
      spawnObj('traffic_cone', { x: -3.2, y: 0, z: -16 }),
      // Nature & Animals
      spawnObj('cow', { x: 18, y: 0, z: 14 }, { rotationY: -1.8 }),
      spawnObj('horse', { x: 23, y: 0, z: 10 }, { rotationY: -2.2 }),
      spawnObj('sheep', { x: 15, y: 0, z: 19 }, { rotationY: 0.9 }),
      spawnObj('dog', { x: -4.5, y: 0, z: 8 }, { rotationY: 0.6 }),
      spawnObj('oak_tree', { x: -14, y: 0, z: -4 }, { scale: 1.15 }),
      spawnObj('oak_tree', { x: 12, y: 0, z: 10 }, { scale: 1.0 }),
      spawnObj('pine_tree', { x: -24, y: 0, z: 22 }, { scale: 1.25 }),
      spawnObj('pine_tree', { x: 34, y: 0, z: -8 }, { scale: 1.1 }),
      spawnObj('rock_cluster', { x: -28, y: 0, z: -6 }, { scale: 1.2 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 11, { x: 0, z: -48, rotationY: 0 });
  },
};

export default padangMap;
