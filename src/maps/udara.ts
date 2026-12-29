import type { StandardMapPlugin } from './types.ts';
import { populateStandardMapProps, spawnObj } from './shared.ts';

const udaraMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'udara',
  order: 7,
  preset: {
    id: 'udara',
    name: 'Udara & Pulau Awan',
    description: 'Arena terapung di atas samudra awan lengkap dengan gerbang cincin langit, balon udara, pesawat, dan mobil terbang.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#d9ecff',
    groundTint: '#e6f3ff',
    accentColor: '#eef6ff',
    skyTop: '#1d69d1',
    skyHorizon: '#dff2ff',
    fogDensity: 0.0021,
    waterLevel: -4.2,
  },
  sampleTerrain(x, z, size) {
    const dist = Math.hypot(x, z);
    // Soft rolling cloud plateau in the middle, gentle sky wave peaks around edges
    const plateau = dist < size * 0.16 ? 0.5 : 0.5 + Math.sin(x * 0.036) * Math.cos(z * 0.034) * 3.8;
    const drop = dist > size * 0.34 ? -((dist - size * 0.34) * 0.25) : 0;
    const height = Math.max(-6, plateau + drop);
    const paint = Math.abs(x) < 4.5 && Math.abs(z) < 38 ? 4 : dist < size * 0.2 ? 0 : 3;
    return { height, paint };
  },
  buildObjects() {
    const list = [
      spawnObj('light_jet', { x: 0, y: 12, z: 18 }, {
        id: 'udara_main',
        name: 'Jet Utama',
        color: '#38bdf8',
        isMainVehicle: true,
        rotationY: 0,
        waypoints: [
          { x: 0, y: 12, z: 22 },
          { x: 24, y: 16, z: -8 },
          { x: 0, y: 14, z: -28 },
          { x: -24, y: 15, z: -6 },
        ],
      }),
      spawnObj('helicopter', { x: -16, y: 13, z: 8 }, {
        id: 'udara_secondary',
        name: 'Heli Ke-2',
        color: '#ec4899',
        isSecondaryVehicle: true,
        rotationY: -0.6,
        waypoints: [
          { x: -22, y: 13, z: 12 },
          { x: 18, y: 15, z: 14 },
          { x: 22, y: 12, z: -22 },
          { x: -18, y: 14, z: -22 },
        ],
      }),
      spawnObj('prop_plane', { x: 18, y: 14, z: -16 }, {
        id: 'udara_plane',
        name: 'Pesawat Awan',
        color: '#facc15',
      }),
      spawnObj('sport_car', { x: 0, y: 0.6, z: 8 }, {
        id: 'udara_car1',
        name: 'Sport Awan',
        color: '#ef4444',
      }),
      spawnObj('suv_offroad', { x: 12, y: 0.6, z: 2 }, {
        id: 'udara_car2',
        name: 'SUV Langit',
        color: '#a855f7',
      }),
      spawnObj('road_strip', { x: 0, y: 0.5, z: 12 }),
      spawnObj('road_strip', { x: 0, y: 0.5, z: 0 }),
      spawnObj('road_strip', { x: 0, y: 0.5, z: -12 }),
      spawnObj('road_strip', { x: 0, y: 0.5, z: -24 }),
      spawnObj('ramp', { x: 8, y: 0.5, z: -6 }, { rotationY: -0.4 }),
      spawnObj('bridge', { x: -14, y: 0.6, z: -8 }, { rotationY: Math.PI / 2 }),
      spawnObj('ring_gate', { x: 0, y: 12, z: -24 }),
      spawnObj('ring_gate', { x: 22, y: 15, z: -6 }, { rotationY: Math.PI / 2 }),
      spawnObj('ring_gate', { x: -22, y: 14, z: -6 }, { rotationY: Math.PI / 2 }),
      spawnObj('hot_air_balloon', { x: -24, y: 18, z: -28 }, { color: '#ef4444' }),
      spawnObj('hot_air_balloon', { x: 26, y: 20, z: -26 }, { color: '#22c55e' }),
      spawnObj('hot_air_balloon', { x: 0, y: 23, z: -40 }, { color: '#a855f7' }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 173, { x: 0, z: -14, rotationY: 0 });
  },
};

export default udaraMap;
