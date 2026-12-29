import type {
  AssetCatalogItem,
  MapPreset,
  MapPresetId,
  SceneObject,
  VisualSettings,
} from './types.ts';
import { getObjectPlugin, OBJECT_PLUGINS } from '../objects/registry.ts';
import { getStandardMapPlugin, STANDARD_MAP_PLUGINS } from '../maps/registry.ts';
import { DEFAULT_MAP_VISUAL, spawnObj } from '../maps/shared.ts';

export const MAP_SIZE_OPTIONS: { label: string; size: number; res: number }[] = [
  { label: 'Standar 240m', size: 240, res: 57 },
  { label: 'Luas 360m', size: 360, res: 65 },
  { label: 'Besar 520m', size: 520, res: 73 },
  { label: 'Raksasa 720m', size: 720, res: 81 },
];

/**
 * Auto-populated from all `kind: 'standard'` plugins in `src/maps/*.ts`.
 * Drop a new map file into `src/maps/` and it appears automatically here and in tab PETA!
 */
export const MAP_PRESETS: MapPreset[] = STANDARD_MAP_PLUGINS.map((m) => m.preset);

/**
 * Auto-populated from all plugins in `src/objects/*.ts`.
 * Drop a new object file into `src/objects/` and it appears automatically here and in the dock!
 */
export const ASSET_CATALOG: AssetCatalogItem[] = OBJECT_PLUGINS.map(
  ({ build3D: _build3D, order: _order, ...item }) => item,
);

export const COLOR_SWATCHES = [
  '#f59e0b',
  '#ef4444',
  '#2563eb',
  '#16a34a',
  '#0ea5e9',
  '#ec4899',
  '#8b5cf6',
  '#f8fafc',
  '#334155',
  '#b45309',
  '#0f766e',
  '#eab308',
];

export const DEFAULT_VISUAL_SETTINGS: VisualSettings = { ...DEFAULT_MAP_VISUAL };

export const TIME_OF_DAY_PRESETS: Record<
  VisualSettings['timeOfDay'],
  Partial<VisualSettings>
> = {
  siang: { sunElevation: 56, sunAzimuth: 52, sunIntensity: 2.1, exposure: 1.08, fogDistance: 340 },
  sore: { sunElevation: 24, sunAzimuth: 245, sunIntensity: 1.9, exposure: 1.05, fogDistance: 270 },
  senja: { sunElevation: 12, sunAzimuth: 265, sunIntensity: 1.55, exposure: 0.98, fogDistance: 220 },
  malam: { sunElevation: 38, sunAzimuth: 120, sunIntensity: 0.45, exposure: 0.88, fogDistance: 190 },
};

export function getCatalogItem(assetId: string): AssetCatalogItem | undefined {
  const plugin = getObjectPlugin(assetId);
  if (!plugin) return undefined;
  const { build3D: _build3D, order: _order, ...item } = plugin;
  return item;
}

export function getPreset(id: MapPresetId): MapPreset {
  return getStandardMapPlugin(id)?.preset ?? MAP_PRESETS[0];
}

let idCounter = 1;
export function createObjectId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}`;
}

export function createSceneObjectFromCatalog(
  assetId: string,
  pos: { x: number; y: number; z: number },
  overrides: Partial<SceneObject> = {},
): SceneObject {
  return spawnObj(assetId, pos, {
    ...overrides,
    id: overrides.id ?? createObjectId((getObjectPlugin(assetId) ?? OBJECT_PLUGINS[0]).id),
  });
}

export function buildPresetObjects(presetId: MapPresetId): SceneObject[] {
  const plugin = getStandardMapPlugin(presetId) ?? STANDARD_MAP_PLUGINS[0];
  return plugin.buildObjects();
}
