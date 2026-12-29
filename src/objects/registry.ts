import type { ObjectPlugin } from './types.ts';
import { OBJECT_MODULES } from './index.ts';

/**
 * Auto-discovered list of all built-in ObjectPlugins from `src/objects/*.ts`.
 * Sorted by `order` ascending, then alphabetically by `id`.
 */
export const OBJECT_PLUGINS: ObjectPlugin[] = [...OBJECT_MODULES].sort((a, b) => {
  const oa = a.order ?? 999;
  const ob = b.order ?? 999;
  if (oa !== ob) return oa - ob;
  return a.id.localeCompare(b.id);
});

export const OBJECT_PLUGIN_MAP: Map<string, ObjectPlugin> = new Map(
  OBJECT_PLUGINS.map((p) => [p.id, p]),
);

export function getObjectPlugin(id: string): ObjectPlugin | undefined {
  return OBJECT_PLUGIN_MAP.get(id);
}
