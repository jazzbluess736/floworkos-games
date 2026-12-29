import JSZip from 'jszip';
import { THEME_PACK_DEFS, type ThemePackDef, type ThemePackId, type SceneThemeEffect } from './studioPro.ts';

export interface ThemePackManifest {
  format: 'flow-animation-theme-pack';
  version: 1;
  pack: ThemePackDef;
  exportedAt: string;
}

export function getThemePackById(id: ThemePackId): ThemePackDef {
  return THEME_PACK_DEFS.find((p) => p.id === id) ?? THEME_PACK_DEFS[0];
}

export async function exportThemePackZip(packId: ThemePackId): Promise<Blob> {
  const pack = getThemePackById(packId);
  const zip = new JSZip();
  const manifest: ThemePackManifest = {
    format: 'flow-animation-theme-pack',
    version: 1,
    pack,
    exportedAt: new Date().toISOString(),
  };
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('words.txt', pack.words.split(',').join('\n'));
  zip.file(
    'README.txt',
    `FLOW-ANIMATION Theme Pack: ${pack.name}\nImport file .zip ini dari menu Pro -> Pack & Plugin.`,
  );
  return zip.generateAsync({ type: 'blob' });
}

const VALID_WEATHER: SceneThemeEffect[] = ['none', 'neon_party', 'snow', 'rainbow_rain'];

export async function parseThemePackZip(file: File): Promise<ThemePackDef> {
  const buf = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buf);
  const manifestFile = zip.file('manifest.json') ?? zip.file('pack.json');
  if (!manifestFile) {
    throw new Error('File manifest.json tidak ditemukan di dalam .zip.');
  }
  const parsed = JSON.parse(await manifestFile.async('string')) as Partial<ThemePackManifest> & Partial<ThemePackDef>;
  const rawPack = (parsed.pack && typeof parsed.pack === 'object' ? parsed.pack : parsed) as Partial<ThemePackDef>;
  if (!rawPack.name || typeof rawPack.name !== 'string') {
    throw new Error('Format Theme Pack tidak valid (nama kosong).');
  }
  const weatherEffect: SceneThemeEffect = VALID_WEATHER.includes(rawPack.weatherEffect as SceneThemeEffect)
    ? (rawPack.weatherEffect as SceneThemeEffect)
    : 'none';
  return {
    id: (['dinosaur', 'space', 'emergency', 'construction'].includes(String(rawPack.id))
      ? rawPack.id
      : 'dinosaur') as ThemePackId,
    name: rawPack.name.slice(0, 48),
    subtitle: typeof rawPack.subtitle === 'string' ? rawPack.subtitle.slice(0, 100) : 'Pack tema kustom .zip',
    accent: typeof rawPack.accent === 'string' ? rawPack.accent : '#f59e0b',
    skyTop: typeof rawPack.skyTop === 'string' ? rawPack.skyTop : '#2563eb',
    skyHorizon: typeof rawPack.skyHorizon === 'string' ? rawPack.skyHorizon : '#dbeafe',
    weatherEffect,
    words: typeof rawPack.words === 'string' ? rawPack.words : 'FLOW,KIDS,PLAY',
    vehicleColor: typeof rawPack.vehicleColor === 'string' ? rawPack.vehicleColor : '#f59e0b',
    props: Array.isArray(rawPack.props)
      ? rawPack.props
          .filter((p) => p && typeof p.assetId === 'string')
          .slice(0, 12)
          .map((p) => ({
            assetId: String(p.assetId),
            count: Math.max(1, Math.min(16, Number(p.count) || 4)),
            color: typeof p.color === 'string' ? p.color : '#22c55e',
          }))
      : [],
  };
}
