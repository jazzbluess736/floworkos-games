import { useMemo, useRef, useState } from 'react';
import {
  Box,
  Brush,
  Car,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  Focus,
  FolderArchive,
  Layers,
  Map as MapIcon,
  Mountain,
  PawPrint,
  Pencil,
  Plane,
  Plus,
  Search,
  Sparkles,
  Tractor,
  Trash2,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import type {
  AssetCatalogItem,
  BrushSettings,
  BrushTool,
  DockTab,
  LibraryItemMeta,
  MapPresetId,
  ObjectCategory,
  PaintTexture,
  SavedMapSlot,
  SceneObject,
  TerrainState,
  TimeOfDay,
  VisualSettings,
} from '../sim/types.ts';
import { ASSET_CATALOG, MAP_PRESETS, MAP_SIZE_OPTIONS } from '../sim/catalog.ts';

interface EditorDockProps {
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  terrain: TerrainState;
  objects: SceneObject[];
  selectedId: string | null;
  savedMaps: SavedMapSlot[];
  storageBytes: number;
  visual: VisualSettings;
  brush: BrushSettings;
  onLoadPreset: (id: MapPresetId) => void;
  onResizeTerrain: (size: number, res: number) => void;
  onLoadSavedMap: (slot: SavedMapSlot) => void;
  onDeleteSavedMap: (id: string) => void;
  onDuplicateSavedMap: (id: string) => void;
  onSpawnAsset: (item: AssetCatalogItem, role?: 'primary' | 'secondary') => void;
  onSetVehicleRole?: (id: string, role: 'primary' | 'secondary') => void;
  onUploadCustomModel: (file: File, category: ObjectCategory | 'map') => void;
  onSelectObject: (id: string) => void;
  onFocusObject: (id: string) => void;
  onToggleObjVisible: (id: string) => void;
  onDuplicateObj: (id: string) => void;
  onDeleteObj: (id: string) => void;
  onUpdateVisual: (patch: Partial<VisualSettings>) => void;
  onSetTimeOfDay: (tod: TimeOfDay) => void;
  onUpdateBrush: (patch: Partial<BrushSettings>) => void;
  onChangeGroundTint: (hex: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onUndoTerrain: () => void;
  canUndoTerrain: boolean;
  libraryItems: LibraryItemMeta[];
  libraryBytes: number;
  onSpawnLibraryItem: (item: LibraryItemMeta) => void;
  onApplyLibraryMap: (item: LibraryItemMeta) => void;
  onExportLibraryZip: (item: LibraryItemMeta) => void;
  onUpdateLibraryItem: (key: string, patch: Partial<LibraryItemMeta>) => void;
  onDeleteLibraryItem: (key: string) => void;
  onClearCustomMap: () => void;
}

const TABS: { id: DockTab; label: string; icon: typeof MapIcon }[] = [
  { id: 'backup', label: 'BACKUP', icon: Database },
  { id: 'peta', label: 'PETA', icon: MapIcon },
  { id: 'koleksi', label: 'KOLEKSI', icon: FolderArchive },
  { id: 'kendaraan', label: 'KENDARAAN', icon: Car },
  { id: 'pesawat', label: 'PESAWAT', icon: Plane },
  { id: 'tractor', label: 'TRACTOR', icon: Tractor },
  { id: 'karakter', label: 'KARAKTER', icon: UserRound },
  { id: 'animal', label: 'ANIMAL', icon: PawPrint },
  { id: 'dekorasi', label: 'DEKORASI', icon: Sparkles },
  { id: 'objek', label: 'OBJEK', icon: Layers },
  { id: 'lanskap', label: 'LANSKAP', icon: Mountain },
  { id: 'sketch', label: 'SKETCH', icon: Brush },
];

const PAINT_SWATCHES: { id: PaintTexture; label: string; color: string }[] = [
  { id: 'grass', label: 'Rumput', color: '#5a8f46' },
  { id: 'soil', label: 'Tanah', color: '#8e6e48' },
  { id: 'sand', label: 'Pasir', color: '#d2b782' },
  { id: 'asphalt', label: 'Aspal', color: '#3b424c' },
  { id: 'gravel', label: 'Kerikil', color: '#8a8c88' },
  { id: 'reset', label: 'Hapus', color: '#1e293b' },
];

export function EditorDock({
  activeTab,
  onTabChange,
  terrain,
  objects,
  selectedId,
  savedMaps,
  storageBytes,
  visual,
  brush,
  onLoadPreset,
  onResizeTerrain,
  onLoadSavedMap,
  onDeleteSavedMap,
  onDuplicateSavedMap,
  onSpawnAsset,
  onSetVehicleRole,
  onUploadCustomModel,
  onSelectObject,
  onFocusObject,
  onToggleObjVisible,
  onDuplicateObj,
  onDeleteObj,
  onUpdateVisual,
  onSetTimeOfDay,
  onUpdateBrush,
  onChangeGroundTint,
  onExportBackup,
  onImportBackup,
  onUndoTerrain,
  canUndoTerrain,
  libraryItems,
  libraryBytes,
  onSpawnLibraryItem,
  onApplyLibraryMap,
  onExportLibraryZip,
  onUpdateLibraryItem,
  onDeleteLibraryItem,
  onClearCustomMap,
}: EditorDockProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState('');
  const [libQuery, setLibQuery] = useState('');
  const [libFilter, setLibFilter] = useState<'all' | 'map' | ObjectCategory>('all');
  const [editingLib, setEditingLib] = useState<LibraryItemMeta | null>(null);
  const [editDraft, setEditDraft] = useState<{
    name: string;
    category: ObjectCategory;
    eduLabelEn: string;
    eduColorName: string;
    color: string;
  }>({ name: '', category: 'kendaraan', eduLabelEn: '', eduColorName: '', color: '#f59e0b' });
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const modelInputRef = useRef<HTMLInputElement | null>(null);
  const uploadCatRef = useRef<ObjectCategory | 'map'>('kendaraan');

  const filteredLibrary = useMemo(() => {
    const q = libQuery.trim().toLowerCase();
    return libraryItems.filter((item) => {
      if (libFilter === 'map' && item.kind !== 'map') return false;
      if (libFilter !== 'all' && libFilter !== 'map' && (item.kind === 'map' || item.category !== libFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q) ||
        (item.eduLabelEn?.toLowerCase().includes(q) ?? false) ||
        (item.eduColorName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [libraryItems, libQuery, libFilter]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ASSET_CATALOG.filter((item) => {
      if (item.category !== activeTab) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.tags.some((t) => t.includes(q)) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [activeTab, query]);

  const triggerModelUpload = (cat: ObjectCategory | 'map') => {
    uploadCatRef.current = cat;
    modelInputRef.current?.click();
  };

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-25 flex flex-col pointer-events-none"
      aria-label="Dock Editor Peta"
    >
      {/* Hidden file inputs */}
      <input
        ref={backupInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportBackup(f);
          e.target.value = '';
        }}
      />
      <input
        ref={modelInputRef}
        type="file"
        accept=".glb,.gltf,.obj,.fbx,.zip,.GLB,.GLTF,.OBJ,.FBX,.ZIP"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadCustomModel(f, uploadCatRef.current);
          e.target.value = '';
        }}
      />

      {/* Tab strip */}
      <div className="flex items-center justify-between px-3 gap-2 pointer-events-auto">
        <div className="flex items-center gap-1 overflow-x-auto studio-scroll bg-[#0d131c]/94 border border-b-0 border-slate-500/25 rounded-t-lg p-1 shadow-xl">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id && !collapsed;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (activeTab === id && !collapsed) {
                    setCollapsed(true);
                  } else {
                    setCollapsed(false);
                    if (activeTab !== id) setQuery('');
                    onTabChange(id);
                    if (id !== 'sketch' && brush.tool !== 'none') {
                      onUpdateBrush({ tool: 'none' });
                    }
                  }
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-700/60 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-t-lg bg-[#0d131c]/94 border border-b-0 border-slate-500/25 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer shrink-0 whitespace-nowrap"
          aria-label={collapsed ? 'Buka menu bawah' : 'Tutup menu bawah'}
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{collapsed ? 'Buka menu' : 'Tutup menu'}</span>
        </button>
      </div>

      {/* Content drawer */}
      {!collapsed && (
        <div className="bg-[#0d131c]/95 border-t border-slate-500/25 px-3 py-2.5 h-[142px] overflow-x-auto overflow-y-hidden studio-scroll pointer-events-auto">
          {/* BACKUP */}
          {activeTab === 'backup' && (
            <div className="flex items-center gap-3 h-full">
              <div className="p-3 rounded-lg bg-slate-800/70 border border-slate-600/40 w-64 shrink-0 space-y-1.5">
                <div className="text-xs font-bold text-slate-100">Cadangan &amp; Pulihkan (.JSON)</div>
                <div className="text-[11px] text-slate-400">
                  Penyimpanan lokal: <span className="font-mono-num text-amber-300">{(storageBytes / 1024).toFixed(1)} KB</span>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Ekspor
                  </button>
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs font-semibold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" /> Impor
                  </button>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-600/30 w-72 shrink-0 text-[11px] text-slate-300 leading-relaxed">
                <div className="font-semibold text-slate-100 mb-1">Kompatibilitas Linux Desktop</div>
                Semua peta, bentuk bukit, cat tanah, jalur RUN, dan konfigurasi visual disimpan lokal sehingga bisa dibuka kembali di browser Linux maupun aplikasi desktop AppImage/DEB.
              </div>
            </div>
          )}

          {/* PETA */}
          {activeTab === 'peta' && (
            <div className="flex items-stretch gap-2.5 h-full">
              {MAP_PRESETS.map((p) => {
                const active = terrain.presetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onLoadPreset(p.id)}
                    className={`w-48 shrink-0 text-left p-2.5 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'bg-amber-500/15 border-amber-500/60 text-slate-100'
                        : 'bg-slate-800/70 border-slate-600/40 hover:border-slate-400/60 text-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="w-3 h-3 rounded-sm border border-white/30 shrink-0"
                          style={{ backgroundColor: p.groundTint }}
                        />
                        <span className="text-xs font-bold truncate">{p.name}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 line-clamp-2">{p.description}</p>
                    </div>
                    <div className="text-[10px] font-mono-num uppercase text-amber-400">
                      {active ? 'Aktif' : 'Muat Preset'}
                    </div>
                  </button>
                );
              })}

              {/* Active custom map indicator */}
              {terrain.customMapKey && (
                <div className="w-44 shrink-0 p-2.5 rounded-lg bg-sky-500/15 border border-sky-400/50 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-sky-300">Map Kustom Aktif</div>
                    <div className="text-xs font-bold text-white truncate">{terrain.customMapName || 'Peta 3D'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={onClearCustomMap}
                    className="py-1 rounded bg-slate-900 hover:bg-slate-800 text-[10px] text-sky-200 cursor-pointer"
                  >
                    Lepas Map Kustom
                  </button>
                </div>
              )}

              {/* Upload Custom 3D Map */}
              <button
                type="button"
                onClick={() => triggerModelUpload('map')}
                className="w-36 shrink-0 p-2.5 rounded-lg border border-dashed border-sky-400/50 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-5 h-5" />
                <span className="text-[11px] font-bold">Impor Peta 3D</span>
                <span className="text-[9px] font-mono-num text-sky-300/80">GLB/OBJ/FBX/ZIP</span>
              </button>

              {/* Map Size Switcher */}
              <div className="w-52 shrink-0 p-2.5 rounded-lg bg-slate-800/75 border border-slate-600/40 flex flex-col justify-between">
                <div className="text-[11px] font-bold text-slate-100">Ukuran Peta ({terrain.size}m)</div>
                <div className="grid grid-cols-2 gap-1">
                  {MAP_SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.size}
                      type="button"
                      onClick={() => onResizeTerrain(opt.size, opt.res)}
                      className={`py-1.5 rounded text-[10px] font-semibold cursor-pointer ${
                        terrain.size === opt.size
                          ? 'bg-emerald-500 text-slate-950 font-bold'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Saved Map Slots */}
              {savedMaps.map((slot) => (
                <div
                  key={slot.id}
                  className="w-48 shrink-0 p-2 rounded-lg bg-slate-800/80 border border-slate-600/40 flex flex-col justify-between gap-1"
                >
                  <button
                    type="button"
                    onClick={() => onLoadSavedMap(slot)}
                    className="flex items-center gap-2 text-left cursor-pointer"
                  >
                    {slot.thumbnail ? (
                      <img
                        src={slot.thumbnail}
                        alt={slot.name}
                        className="w-14 h-10 rounded object-cover border border-slate-600/50 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-10 rounded bg-slate-700 flex items-center justify-center shrink-0">
                        <MapIcon className="w-4 h-4 text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-100 truncate">{slot.name}</div>
                      <div className="text-[10px] font-mono-num text-slate-400">{slot.objectCount} objek</div>
                    </div>
                  </button>
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onDuplicateSavedMap(slot.id)}
                      className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer"
                      title="Duplikat"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedMap(slot.id)}
                      className="p-1 rounded hover:bg-red-500/20 text-slate-300 hover:text-red-300 cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* KOLEKSI (Permanent IndexedDB Pluggable Library) */}
          {activeTab === 'koleksi' && (
            <div className="flex items-stretch gap-2.5 h-full">
              <div className="w-52 shrink-0 p-2 rounded-lg bg-slate-800/75 border border-slate-600/40 flex flex-col justify-between gap-1">
                <div className="flex items-center justify-between gap-1">
                  <div className="text-[11px] font-bold text-slate-100">Koleksi Lokal</div>
                  <div className="text-[10px] font-mono-num text-amber-300">
                    {libraryItems.length} item ·{' '}
                    {libraryBytes === 0
                      ? '0 KB'
                      : libraryBytes < 1024 * 1024
                        ? `${(libraryBytes / 1024).toFixed(1)} KB`
                        : `${(libraryBytes / 1024 / 1024).toFixed(2)} MB`}
                  </div>
                </div>
                <div className="flex gap-1">
                  <div className="relative flex-1">
                    <Search className="w-3 h-3 text-slate-400 absolute left-1.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={libQuery}
                      onChange={(e) => setLibQuery(e.target.value)}
                      placeholder="Cari..."
                      aria-label="Cari koleksi"
                      className="w-full pl-5 pr-1.5 py-1 rounded bg-slate-900 border border-slate-600/40 text-[10px] text-slate-100"
                    />
                  </div>
                  <select
                    value={libFilter}
                    onChange={(e) => setLibFilter(e.target.value as 'all' | 'map' | ObjectCategory)}
                    aria-label="Filter kategori koleksi"
                    className="px-1 py-1 rounded bg-slate-900 border border-slate-600/40 text-[10px] text-slate-200 max-w-[74px]"
                  >
                    <option value="all">Semua</option>
                    <option value="map">Map</option>
                    <option value="kendaraan">Mobil</option>
                    <option value="pesawat">Pesawat</option>
                    <option value="karakter">Karakter</option>
                    <option value="animal">Hewan</option>
                    <option value="dekorasi">Dekor</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => triggerModelUpload('kendaraan')}
                    className="py-1 rounded bg-amber-500 hover:bg-amber-400 text-[10px] font-bold text-slate-950 cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Objek
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerModelUpload('map')}
                    className="py-1 rounded bg-sky-500 hover:bg-sky-400 text-[10px] font-bold text-slate-950 cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Map
                  </button>
                </div>
              </div>

              {filteredLibrary.length === 0 ? (
                <div className="flex-1 min-w-[280px] rounded-lg border border-dashed border-slate-600/60 bg-slate-900/50 flex items-center justify-center px-4 text-center text-xs text-slate-400">
                  {libraryItems.length === 0 ? (
                    <>Belum ada aset kustom tersimpan. Klik <strong className="text-amber-300 mx-1">+ Objek</strong> atau <strong className="text-sky-300 mx-1">+ Map</strong> untuk upload file GLB / glTF / OBJ / FBX / ZIP permanen (tersimpan di IndexedDB).</>
                  ) : (
                    <>Tidak ada aset yang cocok dengan pencarian/filter saat ini.</>
                  )}
                </div>
              ) : (
                filteredLibrary.map((item) => (
                  <div
                    key={item.key}
                    className="w-52 shrink-0 p-2 rounded-lg bg-slate-800/80 border border-slate-600/40 flex flex-col justify-between gap-1"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {item.thumbnail ? (
                        <img
                          src={item.thumbnail}
                          alt={item.name}
                          className="w-12 h-12 rounded object-cover border border-slate-600/50 shrink-0 bg-slate-950"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                          {item.kind === 'map' ? (
                            <MapIcon className="w-5 h-5 text-sky-400" />
                          ) : (
                            <Box className="w-5 h-5 text-amber-400" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-100 truncate">{item.name}</div>
                        <div className="text-[10px] font-mono-num text-amber-300 uppercase">
                          {item.kind === 'map' ? 'MAP' : item.category} · {item.format}
                        </div>
                        <div className="text-[9px] text-slate-400 truncate">
                          {item.animationCount > 0 ? `${item.animationCount} anim` : 'Statis/Auto'}
                          {item.socketSummary.length > 0 ? ` · ${item.socketSummary.join(', ')}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => (item.kind === 'map' ? onApplyLibraryMap(item) : onSpawnLibraryItem(item))}
                        className={`flex-1 py-1 rounded text-[10px] font-bold cursor-pointer ${
                          item.kind === 'map'
                            ? 'bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-400/40'
                            : 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/40'
                        }`}
                      >
                        {item.kind === 'map' ? 'Pakai Map' : '+ Tambah'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLib(item);
                          setEditDraft({
                            name: item.name,
                            category: item.category,
                            eduLabelEn: item.eduLabelEn ?? '',
                            eduColorName: item.eduColorName ?? '',
                            color: item.color,
                          });
                        }}
                        title="Edit info aset"
                        className="p-1.5 rounded bg-slate-900 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onExportLibraryZip(item)}
                        title="Ekspor paket .ZIP lengkap dengan manifest JSON"
                        className="p-1.5 rounded bg-slate-900 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteLibraryItem(item.key)}
                        title="Hapus dari Library"
                        className="p-1.5 rounded bg-slate-900 hover:bg-red-500/25 text-slate-300 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}

              {editingLib && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 pointer-events-auto">
                  <div className="w-full max-w-sm rounded-xl bg-[#0f1623] border border-slate-500/40 p-4 space-y-3 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
                      <h3 className="text-xs font-bold text-amber-300 uppercase">Edit Info Aset Koleksi</h3>
                      <button type="button" onClick={() => setEditingLib(null)} className="text-slate-400 hover:text-white cursor-pointer">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <label className="block text-[11px] text-slate-300 space-y-1">
                      <span>Nama Tampilan</span>
                      <input
                        type="text"
                        value={editDraft.name}
                        onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-600/60 text-xs text-white"
                      />
                    </label>
                    {editingLib.kind === 'object' && (
                      <label className="block text-[11px] text-slate-300 space-y-1">
                        <span>Kategori</span>
                        <select
                          value={editDraft.category}
                          onChange={(e) => setEditDraft((d) => ({ ...d, category: e.target.value as ObjectCategory }))}
                          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-600/60 text-xs text-white"
                        >
                          <option value="kendaraan">Kendaraan</option>
                          <option value="pesawat">Pesawat</option>
                          <option value="tractor">Traktor</option>
                          <option value="karakter">Karakter / Stickman</option>
                          <option value="animal">Hewan</option>
                          <option value="dekorasi">Dekorasi</option>
                        </select>
                      </label>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block text-[11px] text-slate-300 space-y-1">
                        <span>Label Inggris</span>
                        <input
                          type="text"
                          value={editDraft.eduLabelEn}
                          onChange={(e) => setEditDraft((d) => ({ ...d, eduLabelEn: e.target.value }))}
                          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-600/60 text-xs text-white"
                        />
                      </label>
                      <label className="block text-[11px] text-slate-300 space-y-1">
                        <span>Warna Edukasi</span>
                        <input
                          type="text"
                          value={editDraft.eduColorName}
                          onChange={(e) => setEditDraft((d) => ({ ...d, eduColorName: e.target.value }))}
                          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-600/60 text-xs text-white"
                        />
                      </label>
                    </div>
                    <label className="flex items-center justify-between text-[11px] text-slate-300">
                      <span>Warna Identitas</span>
                      <input
                        type="color"
                        value={editDraft.color}
                        onChange={(e) => setEditDraft((d) => ({ ...d, color: e.target.value }))}
                        className="w-8 h-6 rounded bg-transparent border border-slate-600 cursor-pointer"
                      />
                    </label>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingLib(null)}
                        className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateLibraryItem(editingLib.key, {
                            name: editDraft.name.trim() || editingLib.name,
                            category: editDraft.category,
                            eduLabelEn: editDraft.eduLabelEn.trim() || undefined,
                            eduColorName: editDraft.eduColorName.trim() || undefined,
                            color: editDraft.color,
                          });
                          setEditingLib(null);
                        }}
                        className="px-4 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
                      >
                        Simpan Perubahan
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ASSET CATALOG TABS */}
          {(['kendaraan', 'pesawat', 'tractor', 'karakter', 'animal', 'dekorasi'] as DockTab[]).includes(
            activeTab,
          ) && (
            <div className="flex items-stretch gap-2.5 h-full">
              {/* Search + Custom Upload Column */}
              <div className="w-44 shrink-0 flex flex-col justify-between gap-1.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari aset..."
                    aria-label="Cari aset"
                    className="w-full pl-7 pr-2 py-1.5 rounded-md bg-slate-900/90 border border-slate-600/40 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => triggerModelUpload(activeTab as ObjectCategory)}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-md border border-dashed border-amber-400/50 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-[11px] font-semibold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload 3D</span>
                </button>
                <div className="text-[10px] font-mono-num text-slate-400 text-center">
                  GLB · glTF · OBJ · FBX · ZIP
                </div>
              </div>

              {/* Cards */}
              {filteredCatalog.map((item) => {
                const isVehicleItem =
                  item.interaction === 'vehicle' ||
                  item.interaction === 'aircraft' ||
                  item.id === 'roblox_avatar';
                return isVehicleItem ? (
                  <div
                    key={item.id}
                    className="w-48 shrink-0 text-left p-2.5 rounded-lg bg-slate-800/75 border border-slate-600/45 hover:border-amber-500/60 transition-colors flex flex-col justify-between gap-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => onSpawnAsset(item)}
                      className="text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span
                          className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: item.defaultColor }}
                        />
                        <span className="text-[9px] font-mono-num uppercase text-slate-400 px-1.5 py-0.5 rounded bg-slate-900/70">
                          {item.interaction}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-100 truncate">{item.name}</div>
                      <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{item.description}</p>
                    </button>
                    <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-600/35">
                      <button
                        type="button"
                        onClick={() => onSpawnAsset(item, 'primary')}
                        className="py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[9px] font-bold text-emerald-200 cursor-pointer whitespace-nowrap"
                        title={`Tambah ${item.name} sebagai Objek Utama`}
                      >
                        ★ Utama
                      </button>
                      <button
                        type="button"
                        onClick={() => onSpawnAsset(item, 'secondary')}
                        className="py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[9px] font-bold text-sky-200 cursor-pointer whitespace-nowrap"
                        title={`Tambah ${item.name} sebagai Objek Ke-2`}
                      >
                        ◆ Ke-2
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSpawnAsset(item)}
                    className="w-44 shrink-0 text-left p-2.5 rounded-lg bg-slate-800/70 hover:bg-slate-700/80 border border-slate-600/40 hover:border-amber-500/60 transition-colors cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span
                          className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: item.defaultColor }}
                        />
                        <span className="text-[9px] font-mono-num uppercase text-slate-400 px-1.5 py-0.5 rounded bg-slate-900/70">
                          {item.interaction}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-100 truncate">{item.name}</div>
                      <p className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-amber-400 mt-1">
                      <Plus className="w-3 h-3" />
                      <span>Tambah ke Peta</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* OBJEK HIERARCHY */}
          {activeTab === 'objek' && (
            <div className="flex items-stretch gap-2 h-full overflow-x-auto">
              {objects.map((o) => {
                const isSel = o.id === selectedId;
                return (
                  <div
                    key={o.id}
                    className={`w-48 shrink-0 p-2 rounded-lg border flex flex-col justify-between ${
                      isSel
                        ? 'bg-amber-500/15 border-amber-500/60'
                        : 'bg-slate-800/70 border-slate-600/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectObject(o.id)}
                      className="text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: o.color }}
                        />
                        <span className="text-xs font-bold text-slate-100 truncate flex-1">{o.name}</span>
                        {o.isMainVehicle && (
                          <span className="px-1 py-0.5 rounded bg-emerald-500/25 text-emerald-300 text-[8px] font-bold">
                            UTAMA
                          </span>
                        )}
                        {o.isSecondaryVehicle && (
                          <span className="px-1 py-0.5 rounded bg-sky-500/25 text-sky-300 text-[8px] font-bold">
                            KE-2
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono-num text-slate-400 mt-0.5">
                        {o.category} · {Math.round(o.position.x)}, {Math.round(o.position.z)}
                      </div>
                    </button>
                    {onSetVehicleRole && (o.interaction === 'vehicle' || o.interaction === 'aircraft') && (
                      <div className="grid grid-cols-2 gap-1 pt-1">
                        <button
                          type="button"
                          onClick={() => onSetVehicleRole(o.id, 'primary')}
                          className={`py-0.5 rounded text-[9px] font-bold cursor-pointer border ${
                            o.isMainVehicle
                              ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                              : 'bg-slate-900/70 border-slate-600/40 text-slate-300 hover:bg-emerald-500/15'
                          }`}
                        >
                          Utama
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetVehicleRole(o.id, 'secondary')}
                          className={`py-0.5 rounded text-[9px] font-bold cursor-pointer border ${
                            o.isSecondaryVehicle
                              ? 'bg-sky-500/30 border-sky-400 text-sky-200'
                              : 'bg-slate-900/70 border-slate-600/40 text-slate-300 hover:bg-sky-500/15'
                          }`}
                        >
                          Ke-2
                        </button>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-600/30">
                      <button
                        type="button"
                        onClick={() => onFocusObject(o.id)}
                        title="Fokus Kamera"
                        className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer"
                      >
                        <Focus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleObjVisible(o.id)}
                        title={o.visible ? 'Sembunyikan' : 'Tampilkan'}
                        className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer"
                      >
                        {o.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateObj(o.id)}
                        title="Duplikat"
                        className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteObj(o.id)}
                        title="Hapus"
                        className="p-1 rounded hover:bg-red-500/20 text-slate-300 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* LANSKAP */}
          {activeTab === 'lanskap' && (
            <div className="flex items-stretch gap-3 h-full">
              <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-60 shrink-0 space-y-2">
                <div className="text-[11px] font-bold text-slate-100">Waktu &amp; Pencahayaan</div>
                <div className="grid grid-cols-4 gap-1">
                  {(['siang', 'sore', 'senja', 'malam'] as TimeOfDay[]).map((tod) => (
                    <button
                      key={tod}
                      type="button"
                      onClick={() => onSetTimeOfDay(tod)}
                      className={`py-1.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                        visual.timeOfDay === tod
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {tod}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1">
                  {(['cerah', 'mendung'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onUpdateVisual({ weather: w })}
                      className={`flex-1 py-1 rounded text-[10px] font-semibold uppercase cursor-pointer ${
                        visual.weather === w
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-64 shrink-0 space-y-2">
                <div className="text-[11px] font-bold text-slate-100">Matahari &amp; Kabut</div>
                <label className="block text-[10px] text-slate-300">
                  <div className="flex justify-between">
                    <span>Tinggi Matahari</span>
                    <span className="font-mono-num">{visual.sunElevation}°</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={85}
                    value={visual.sunElevation}
                    onChange={(e) => onUpdateVisual({ sunElevation: Number(e.target.value) })}
                    className="w-full studio-range"
                  />
                </label>
                <label className="block text-[10px] text-slate-300">
                  <div className="flex justify-between">
                    <span>Jarak Kabut</span>
                    <span className="font-mono-num">{visual.fogDistance}m</span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={800}
                    step={10}
                    value={visual.fogDistance}
                    onChange={(e) => onUpdateVisual({ fogDistance: Number(e.target.value) })}
                    className="w-full studio-range"
                  />
                </label>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-56 shrink-0 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-100">Ukuran Peta ({terrain.size}x{terrain.size}m)</div>
                <div className="grid grid-cols-2 gap-1">
                  {MAP_SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.size}
                      type="button"
                      onClick={() => onResizeTerrain(opt.size, opt.res)}
                      className={`py-1.5 rounded text-[10px] font-semibold cursor-pointer ${
                        terrain.size === opt.size
                          ? 'bg-emerald-500 text-slate-950 font-bold'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-44 shrink-0 space-y-2">
                <div className="text-[11px] font-bold text-slate-100">Warna Dasar Tanah</div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={terrain.groundTint}
                    onChange={(e) => onChangeGroundTint(e.target.value)}
                    className="w-9 h-8 rounded border border-slate-500 bg-transparent cursor-pointer"
                    aria-label="Warna dasar tanah"
                  />
                  <span className="text-xs font-mono-num text-slate-300">{terrain.groundTint}</span>
                </div>
              </div>
            </div>
          )}

          {/* SKETCH (TERRAIN SCULPT & PAINT) */}
          {activeTab === 'sketch' && (
            <div className="flex items-stretch gap-3 h-full">
              <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-[330px] shrink-0 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-100">Alat Pahat &amp; Kuas Tanah</span>
                  <button
                    type="button"
                    disabled={!canUndoTerrain}
                    onClick={onUndoTerrain}
                    className="text-[10px] px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-slate-200 cursor-pointer"
                  >
                    Undo
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {(
                    [
                      ['none', 'Pilih'],
                      ['raise', 'Naik'],
                      ['lower', 'Turun'],
                      ['flatten', 'Rata'],
                      ['smooth', 'Halus'],
                      ['paint', 'Lukis'],
                    ] as [BrushTool, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateBrush({ tool: id })}
                      className={`py-1.5 rounded text-[10px] font-bold cursor-pointer ${
                        brush.tool === id
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="text-[10px] text-slate-400">
                  Klik &amp; tahan pada tanah 3D untuk memahat atau melukis.
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-56 shrink-0 space-y-2">
                <label className="block text-[10px] text-slate-300">
                  <div className="flex justify-between">
                    <span>Ukuran Kuas</span>
                    <span className="font-mono-num">{brush.radius}m</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={22}
                    step={1}
                    value={brush.radius}
                    onChange={(e) => onUpdateBrush({ radius: Number(e.target.value) })}
                    className="w-full studio-range"
                  />
                </label>
                <label className="block text-[10px] text-slate-300">
                  <div className="flex justify-between">
                    <span>Kekuatan</span>
                    <span className="font-mono-num">{Math.round(brush.strength * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={brush.strength}
                    onChange={(e) => onUpdateBrush({ strength: Number(e.target.value) })}
                    className="w-full studio-range"
                  />
                </label>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-72 shrink-0 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-100">Tekstur Lukis Tanah</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {PAINT_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => onUpdateBrush({ tool: 'paint', texture: sw.id })}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-[10px] font-semibold cursor-pointer border ${
                        brush.tool === 'paint' && brush.texture === sw.id
                          ? 'border-amber-400 bg-amber-500/20 text-white'
                          : 'border-slate-600/40 bg-slate-900 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-white/25 shrink-0"
                        style={{ backgroundColor: sw.color }}
                      />
                      <span>{sw.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
