import type { StandardMapPlugin } from './types.ts';
import { populateStandardMapProps, spawnObj } from './shared.ts';

const ladangMap: StandardMapPlugin = {
  kind: 'standard',
  id: 'ladang',
  order: 3,
  preset: {
    id: 'ladang',
    name: 'Ladang Pertanian',
    description: 'Lahan tanah subur luas dengan jalur traktor, gudang hasil panen, dan kontur bertingkat.',
    terrainSize: 360,
    gridRes: 65,
    baseColor: '#8d7352',
    groundTint: '#9c805a',
    accentColor: '#698541',
    skyTop: '#3a79be',
    skyHorizon: '#dce4cc',
    fogDensity: 0.0027,
    waterLevel: null,
  },
  sampleTerrain(x, z, size) {
    const distFromCenter = Math.hypot(x, z);
    const edgeStart = size * 0.28;
    const edgeSpan = size * 0.24;
    const outer = Math.max(0, (distFromCenter - edgeStart) / edgeSpan);
    const ridge = Math.sin(x * 0.036) * 3.6 + Math.cos(z * 0.04) * 3.0;
    const height = outer * outer * (ridge + 2.4);
    const paint = x > 6 && x < 42 && z > -24 && z < 28 ? 1 : Math.abs(x) < 4.5 ? 5 : 2;
    return { height, paint };
  },
  buildObjects() {
    const list = [
      spawnObj('farm_tractor', { x: 0, y: 0, z: 4 }, {
        id: 'main_tractor',
        name: 'Traktor Utama',
        isMainVehicle: true,
        waypoints: [
          { x: 0, y: 0, z: 4 },
          { x: 0, y: 0, z: -24 },
          { x: 18, y: 0, z: -24 },
          { x: 18, y: 0, z: 6 },
        ],
      }),
      spawnObj('farm_trailer', { x: 0, y: 0, z: 9.8 }, {
        id: 'farm_trailer_1',
        name: 'Trailer Panen',
        hitchedToId: 'main_tractor',
      }),
      spawnObj('heavy_tractor', { x: -10, y: 0, z: 4 }, {
        id: 'heavy_1',
        name: 'Traktor Berat',
      }),
      spawnObj('barn', { x: 24, y: 0, z: -18 }, { rotationY: -1.57 }),
      spawnObj('house', { x: -22, y: 0, z: -14 }, { rotationY: 1.2 }),
      spawnObj('cow', { x: 14, y: 0, z: -2 }, { rotationY: -1.4 }),
      spawnObj('cow', { x: 18, y: 0, z: 4 }, { rotationY: -2.0 }),
      spawnObj('sheep', { x: 12, y: 0, z: 8 }, { rotationY: 0.4 }),
      spawnObj('sheep', { x: 15, y: 0, z: 10 }, { rotationY: 1.1 }),
      spawnObj('horse', { x: -16, y: 0, z: 14 }, { rotationY: 0.8 }),
      spawnObj('crate', { x: 16, y: 0, z: -16 }),
      spawnObj('crate', { x: 17.4, y: 0, z: -16 }),
      spawnObj('crate', { x: 16, y: 0, z: -14.5 }),
      spawnObj('oak_tree', { x: -26, y: 0, z: 2 }),
      spawnObj('pine_tree', { x: 28, y: 0, z: 12 }),
    ];

    return populateStandardMapProps(list, this.preset.terrainSize, 47, { x: 0, z: -14, rotationY: 0 });
  },
};

export default ladangMap;
