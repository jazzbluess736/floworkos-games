import type { KidsMapPlugin } from './types.ts';
import {
  DEFAULT_MAP_VISUAL,
  enrichKidsPreset,
  makeOvalLoop,
  rotateWaypoints,
  spawnObj,
} from './shared.ts';

const tanjakanBolaMap: KidsMapPlugin = {
  kind: 'kids',
  id: 'tanjakan_bola',
  order: 2,
  title: 'Aksi Tanjakan & Bola',
  subtitle: 'Lompat ramp menabrak peti & bola raksasa (auto-reset)',
  accent: '#ec4899',
  terrainPreset: 'padang',
  buildScene(createTerrain) {
    const terrain = createTerrain('padang');
    const loop = makeOvalLoop(38, 28, 16, 0, terrain);
    const objs = [
      spawnObj('dump_truck', loop[0], {
        name: 'Truk Kuning',
        color: '#f59e0b',
        eduLabelEn: 'YELLOW TRUCK',
        eduColorName: 'KUNING',
        isMainVehicle: true,
        waypoints: loop,
      }),
      spawnObj('sport_car', loop[5], {
        name: 'Mobil Merah',
        color: '#ef4444',
        eduLabelEn: 'RED RACE CAR',
        eduColorName: 'MERAH',
        waypoints: rotateWaypoints(loop, 5),
      }),
      spawnObj('suv_offroad', loop[10], {
        name: 'SUV Biru',
        color: '#3b82f6',
        eduLabelEn: 'BLUE SUV',
        eduColorName: 'BIRU',
        waypoints: rotateWaypoints(loop, 10),
      }),
      spawnObj('ramp', { x: 0, y: 0, z: 28 }, { rotationY: Math.PI / 2, color: '#f97316' }),
      spawnObj('ramp', { x: 0, y: 0, z: -28 }, { rotationY: -Math.PI / 2, color: '#ec4899' }),
      spawnObj('ring_gate', { x: 18, y: 0.4, z: 26 }, { name: 'Gerbang Bintang', color: '#facc15', rotationY: Math.PI / 2 }),
    ];

    const colors = ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#ec4899', '#f97316'];
    for (let i = 0; i < 10; i++) {
      objs.push(
        spawnObj('crate', { x: -6 + (i % 5) * 3.0, y: 0, z: 28 + Math.floor(i / 5) * 1.8 - 0.9 }, {
          name: `Peti #${i + 1}`,
          color: colors[i % colors.length],
        }),
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      objs.push(
        spawnObj('physics_ball', { x: Math.cos(a) * 37, y: 0, z: Math.sin(a) * 27 }, {
          name: `Bola #${i + 1}`,
          color: colors[i % colors.length],
          scale: 1.35,
        }),
      );
    }
    for (let i = 0; i < 6; i++) {
      objs.push(spawnObj('traffic_cone', { x: -12 + i * 4.8, y: 0, z: -28 }, { color: '#f97316' }));
    }
    objs.push(spawnObj('hot_air_balloon', { x: -25, y: 22, z: -40 }, { color: '#ec4899' }));
    objs.push(spawnObj('hot_air_balloon', { x: 35, y: 26, z: -22 }, { color: '#3b82f6' }));

    return {
      name: 'Aksi Tanjakan & Bola',
      terrain,
      objects: enrichKidsPreset(objs, terrain, 38, 28),
      visual: { ...DEFAULT_MAP_VISUAL, exposure: 1.15, saturation: 1.24, fogDistance: 420 },
      runSpeed: 15,
    };
  },
};

export default tanjakanBolaMap;
