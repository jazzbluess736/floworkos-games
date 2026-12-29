import type { KidsMapPlugin } from './types.ts';
import {
  DEFAULT_MAP_VISUAL,
  enrichKidsPreset,
  makeOvalLoop,
  rotateWaypoints,
  spawnObj,
} from './shared.ts';

const paradeWarnaMap: KidsMapPlugin = {
  kind: 'kids',
  id: 'parade_warna',
  order: 1,
  title: 'Parade Warna-Warni',
  subtitle: 'Konvoi truk, bus & traktor warna cerah memutar tanpa henti',
  accent: '#f59e0b',
  terrainPreset: 'sirkuit',
  buildScene(createTerrain) {
    const terrain = createTerrain('sirkuit');
    const loop = makeOvalLoop(48, 32, 16, 0, terrain);
    const objs = [];

    const paradeSpecs: {
      asset: string;
      name: string;
      color: string;
      en: string;
      colorId: string;
      offset: number;
      main?: boolean;
    }[] = [
      { asset: 'dump_truck', name: 'Truk Merah', color: '#ef4444', en: 'RED DUMP TRUCK', colorId: 'MERAH', offset: 0, main: true },
      { asset: 'city_bus', name: 'Bus Kuning', color: '#facc15', en: 'YELLOW BUS', colorId: 'KUNING', offset: 2 },
      { asset: 'cargo_truck', name: 'Truk Biru', color: '#3b82f6', en: 'BLUE CARGO TRUCK', colorId: 'BIRU', offset: 4 },
      { asset: 'farm_tractor', name: 'Traktor Hijau', color: '#22c55e', en: 'GREEN TRACTOR', colorId: 'HIJAU', offset: 6 },
      { asset: 'suv_offroad', name: 'SUV Oranye', color: '#f97316', en: 'ORANGE SUV', colorId: 'ORANYE', offset: 8 },
      { asset: 'sport_car', name: 'Mobil Pink', color: '#ec4899', en: 'PINK SPORTS CAR', colorId: 'PINK', offset: 10 },
      { asset: 'heavy_tractor', name: 'Traktor Ungu', color: '#a855f7', en: 'PURPLE TRACTOR', colorId: 'UNGU', offset: 12 },
    ];

    for (const s of paradeSpecs) {
      const wp = rotateWaypoints(loop, s.offset);
      const start = wp[0];
      objs.push(
        spawnObj(s.asset, { x: start.x, y: start.y, z: start.z }, {
          name: s.name,
          color: s.color,
          eduLabelEn: s.en,
          eduColorName: s.colorId,
          isMainVehicle: Boolean(s.main),
          waypoints: wp,
        }),
      );
    }

    objs.push(spawnObj('ring_gate', { x: 0, y: 0.2, z: 32 }, { name: 'Gerbang Hitung', color: '#facc15' }));

    const ballColors = ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#ec4899', '#a855f7'];
    ballColors.forEach((c, idx) => {
      const a = (idx / ballColors.length) * Math.PI * 2;
      objs.push(
        spawnObj('physics_ball', { x: Math.cos(a) * 28, y: 0, z: Math.sin(a) * 16 }, {
          name: `Bola #${idx + 1}`,
          color: c,
          scale: 1.45,
        }),
      );
      objs.push(
        spawnObj('hot_air_balloon', { x: Math.cos(a) * 72, y: 20 + (idx % 3) * 4, z: Math.sin(a) * 52 }, {
          name: `Balon #${idx + 1}`,
          color: c,
        }),
      );
    });

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      objs.push(spawnObj('street_lamp', { x: Math.cos(a) * 40, y: 0, z: Math.sin(a) * 24 }, { color: '#334155' }));
    }

    return {
      name: 'Parade Warna-Warni',
      terrain,
      objects: enrichKidsPreset(objs, terrain, 48, 32),
      visual: { ...DEFAULT_MAP_VISUAL, exposure: 1.16, saturation: 1.25, fogDistance: 440 },
      runSpeed: 13,
    };
  },
};

export default paradeWarnaMap;
