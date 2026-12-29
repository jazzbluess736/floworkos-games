import type { KidsMapPlugin } from './types.ts';
import {
  DEFAULT_MAP_VISUAL,
  enrichKidsPreset,
  makeOvalLoop,
  rotateWaypoints,
  spawnObj,
} from './shared.ts';

const pantaiPesawatMap: KidsMapPlugin = {
  kind: 'kids',
  id: 'pantai_pesawat',
  order: 4,
  title: 'Pesawat & Balon Udara',
  subtitle: 'Pesawat melewati gerbang udara & balon warna di pesisir',
  accent: '#0ea5e9',
  terrainPreset: 'pesisir',
  buildScene(createTerrain) {
    const terrain = createTerrain('pesisir');
    const airLoop = makeOvalLoop(52, 36, 16, 16);
    const groundLoop = makeOvalLoop(30, 18, 12, 0, terrain);

    const objs = [
      spawnObj('prop_plane', airLoop[0], {
        name: 'Pesawat Biru',
        color: '#0ea5e9',
        eduLabelEn: 'BLUE AIRPLANE',
        eduColorName: 'BIRU',
        isMainVehicle: true,
        waypoints: airLoop,
      }),
      spawnObj('light_jet', airLoop[8], {
        name: 'Jet Merah',
        color: '#ef4444',
        eduLabelEn: 'RED JET',
        eduColorName: 'MERAH',
        waypoints: rotateWaypoints(airLoop, 8),
      }),
      spawnObj('suv_offroad', groundLoop[0], {
        name: 'Jip Pantai',
        color: '#facc15',
        eduLabelEn: 'YELLOW BEACH JEEP',
        eduColorName: 'KUNING',
        waypoints: groundLoop,
      }),
    ];

    for (let i = 0; i < 4; i++) {
      const p = airLoop[i * 4];
      objs.push(
        spawnObj('ring_gate', { x: p.x, y: 15, z: p.z }, {
          name: `Cincin Udara #${i + 1}`,
          color: '#facc15',
          scale: 1.4,
        }),
      );
    }

    const bColors = ['#ec4899', '#f59e0b', '#22c55e', '#a855f7'];
    bColors.forEach((c, idx) => {
      const a = (idx / bColors.length) * Math.PI * 2 + 0.4;
      objs.push(
        spawnObj('hot_air_balloon', { x: Math.cos(a) * 65, y: 20 + idx * 2, z: Math.sin(a) * 50 }, {
          color: c,
          name: `Balon Pantai #${idx + 1}`,
        }),
      );
    });

    return {
      name: 'Pesawat & Balon Udara',
      terrain,
      objects: enrichKidsPreset(objs, terrain, 30, 18),
      visual: { ...DEFAULT_MAP_VISUAL, exposure: 1.18, saturation: 1.24, fogDistance: 480 },
      runSpeed: 18,
    };
  },
};

export default pantaiPesawatMap;
