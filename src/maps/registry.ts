import type { KidsMapPlugin, MapPlugin, StandardMapPlugin } from './types.ts';
import { MAP_MODULES } from './index.ts';

/**
 * Auto-discovered list of all MapPlugins from `src/maps/*.ts`.
 */
export const MAP_PLUGINS: MapPlugin[] = [...MAP_MODULES].sort((a, b) => {
  const oa = a.order ?? 999;
  const ob = b.order ?? 999;
  if (oa !== ob) return oa - ob;
  return a.id.localeCompare(b.id);
});

export const STANDARD_MAP_PLUGINS: StandardMapPlugin[] = MAP_PLUGINS.filter(
  (m): m is StandardMapPlugin => m.kind === 'standard',
);

export const KIDS_MAP_PLUGINS: KidsMapPlugin[] = MAP_PLUGINS.filter(
  (m): m is KidsMapPlugin => m.kind === 'kids',
);

export const STANDARD_MAP_LOOKUP: Map<string, StandardMapPlugin> = new Map(
  STANDARD_MAP_PLUGINS.map((m) => [m.id, m]),
);

export const KIDS_MAP_LOOKUP: Map<string, KidsMapPlugin> = new Map(
  KIDS_MAP_PLUGINS.map((m) => [m.id, m]),
);

export function getStandardMapPlugin(id: string): StandardMapPlugin | undefined {
  return STANDARD_MAP_LOOKUP.get(id);
}

export function getKidsMapPlugin(id: string): KidsMapPlugin | undefined {
  return KIDS_MAP_LOOKUP.get(id);
}
