export interface RuntimePluginEntry {
  id: string;
  file: string;
  url: string;
  kind: 'object' | 'map';
  ext: string;
  sizeBytes?: number;
}

export interface RuntimePluginIndex {
  generatedAt?: string;
  objects: RuntimePluginEntry[];
  maps: RuntimePluginEntry[];
}

export async function fetchRuntimePluginIndex(): Promise<RuntimePluginIndex> {
  try {
    const res = await fetch('/plugins/index.json', { cache: 'no-store' });
    if (!res.ok) {
      return { objects: [], maps: [] };
    }
    const raw = (await res.json()) as {
      generatedAt?: string;
      runtimeObjects?: unknown[];
      runtimeMaps?: unknown[];
      objects?: unknown[];
      maps?: unknown[];
    };

    const normalize = (items: unknown[] | undefined, kind: 'object' | 'map'): RuntimePluginEntry[] => {
      if (!Array.isArray(items)) return [];
      const out: RuntimePluginEntry[] = [];
      for (const item of items) {
        if (typeof item === 'string') {
          const file = item.split('/').pop() ?? item;
          const ext = file.includes('.') ? `.${file.split('.').pop()!.toLowerCase()}` : '';
          out.push({
            id: file.replace(/\.[^.]+$/, ''),
            file,
            url: item.startsWith('/') ? item : `/plugins/${kind === 'object' ? 'objects' : 'maps'}/${file}`,
            kind,
            ext,
          });
        } else if (item && typeof item === 'object') {
          const o = item as Record<string, unknown>;
          const file = String(o.file ?? o.name ?? '');
          if (!file) continue;
          const ext = file.includes('.') ? `.${file.split('.').pop()!.toLowerCase()}` : '';
          out.push({
            id: String(o.id ?? file.replace(/\.[^.]+$/, '')),
            file,
            url: String(o.url ?? `/plugins/${kind === 'object' ? 'objects' : 'maps'}/${file}`),
            kind,
            ext,
            sizeBytes: typeof o.sizeBytes === 'number' ? o.sizeBytes : undefined,
          });
        }
      }
      return out;
    };

    return {
      generatedAt: raw.generatedAt,
      objects: normalize(raw.runtimeObjects ?? raw.objects, 'object'),
      maps: normalize(raw.runtimeMaps ?? raw.maps, 'map'),
    };
  } catch {
    return { objects: [], maps: [] };
  }
}

export async function downloadRuntimePluginFile(entry: RuntimePluginEntry): Promise<File> {
  const res = await fetch(entry.url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Gagal memuat plugin ${entry.file} (${res.status}).`);
  }
  const blob = await res.blob();
  const mime =
    entry.ext === '.json'
      ? 'application/json'
      : entry.ext === '.zip'
        ? 'application/zip'
        : 'model/gltf-binary';
  return new File([blob], entry.file, { type: mime });
}
