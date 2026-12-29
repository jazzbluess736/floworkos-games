import { useState } from 'react';
import {
  Anchor,
  Copy,
  Focus,
  RefreshCw,
  RotateCw,
  Star,
  Trash2,
  X,
  Grid2X2,
  Route,
} from 'lucide-react';
import type { AssetCatalogItem, InteractionMode, LibraryItemMeta, SceneObject } from '../sim/types.ts';
import { ASSET_CATALOG, COLOR_SWATCHES } from '../sim/catalog.ts';
import { ALPHABET_LETTERS, normalizeShapeKind, SHAPE_DEFS } from '../sim/pluggable.ts';
import { getNumberWordEn, getNumberWordId, normalizeNumberValue, NUMBER_VALUES } from '../sim/edu.ts';
import { getAllWeaponChoices, getWeaponForAsset } from '../sim/weapons.ts';

interface InspectorPanelProps {
  obj: SceneObject;
  libraryObjects: LibraryItemMeta[];
  onClose: () => void;
  onChange: (patch: Partial<SceneObject>) => void;
  onHotSwapBuiltin: (item: AssetCatalogItem) => void;
  onHotSwapCustom: (item: LibraryItemMeta) => void;
  onSnapToGround: () => void;
  onFlip180: () => void;
  onDuplicate: () => void;
  onArrayDuplicate: () => void;
  onFocus: () => void;
  onSetMainVehicle: () => void;
  onSetSecondaryVehicle: () => void;
  onStartDrawTrack: () => void;
  onClearTrack: () => void;
  onDelete: () => void;
}

const INTERACTION_OPTIONS: { value: InteractionMode; label: string }[] = [
  { value: 'static', label: 'Statis (Solid)' },
  { value: 'surface', label: 'Permukaan / Ramp' },
  { value: 'dynamic', label: 'Dinamis / Bola' },
  { value: 'destructible', label: 'Dapat Dihancurkan' },
  { value: 'decor', label: 'Dekorasi' },
  { value: 'vehicle', label: 'Kendaraan' },
  { value: 'trailer', label: 'Trailer' },
  { value: 'aircraft', label: 'Pesawat' },
  { value: 'character', label: 'Karakter' },
  { value: 'animal', label: 'Hewan' },
];

export function InspectorPanel({
  obj,
  libraryObjects,
  onClose,
  onChange,
  onHotSwapBuiltin,
  onHotSwapCustom,
  onSnapToGround,
  onFlip180,
  onDuplicate,
  onArrayDuplicate,
  onFocus,
  onSetMainVehicle,
  onSetSecondaryVehicle,
  onStartDrawTrack,
  onClearTrack,
  onDelete,
}: InspectorPanelProps) {
  const [swapOpen, setSwapOpen] = useState(false);
  const yawDeg = Math.round(((obj.rotationY * 180) / Math.PI) % 360);
  const canDrive = obj.interaction === 'vehicle' || obj.interaction === 'aircraft' || obj.interaction === 'character';

  return (
    <aside
      aria-label="Inspector Objek"
      className="fixed top-16 right-3 z-25 w-[268px] max-h-[calc(100vh-250px)] overflow-y-auto studio-scroll rounded-lg bg-[#0d131c]/94 border border-slate-500/25 shadow-2xl p-3 space-y-3 pointer-events-auto"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-600/30">
        <div className="min-w-0 flex-1">
          <input
            type="text"
            value={obj.name}
            onChange={(e) => onChange({ name: e.target.value })}
            aria-label="Nama Objek"
            className="w-full bg-transparent text-sm font-bold text-slate-100 focus:outline-none focus:bg-slate-800/70 rounded px-1 -ml-1"
          />
          <div className="text-[10px] font-mono-num uppercase text-amber-400">
            {obj.category} · {obj.isMainVehicle ? 'OBJEK UTAMA' : obj.isSecondaryVehicle ? 'OBJEK KE-2' : obj.assetId}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Inspector"
          className="p-1 rounded hover:bg-slate-700/60 text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Interaction Mode */}
      <div className="space-y-1">
        <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
          Jenis Interaksi
        </label>
        <select
          value={obj.interaction}
          onChange={(e) => onChange({ interaction: e.target.value as InteractionMode })}
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-600/40 text-xs text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
        >
          {INTERACTION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {obj.assetId === 'letter_block' && (
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
            Huruf Abjad (A–Z)
          </label>
          <select
            value={(obj.decalText || 'A').toUpperCase().match(/[A-Z]/)?.[0] ?? 'A'}
            onChange={(e) => {
              const ch = e.target.value;
              onChange({
                decalText: ch,
                name: `Huruf ${ch}`,
                eduColorName: `HURUF ${ch}`,
                eduLabelEn: `LETTER ${ch}`,
              });
            }}
            className="w-full px-2 py-1.5 rounded bg-slate-900 border border-amber-500/40 text-xs font-bold text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {ALPHABET_LETTERS.map((ch) => (
              <option key={ch} value={ch}>
                Huruf {ch}
              </option>
            ))}
          </select>
        </div>
      )}

      {obj.assetId === 'number_block' && (
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-sky-300 font-semibold">
            Angka Edukasi (1–20)
          </label>
          <select
            value={normalizeNumberValue(obj.decalText ?? obj.name)}
            onChange={(e) => {
              const n = normalizeNumberValue(e.target.value);
              onChange({
                decalText: String(n),
                name: `Number ${n}`,
                eduColorName: getNumberWordId(n).toUpperCase(),
                eduLabelEn: getNumberWordEn(n).toUpperCase(),
              });
            }}
            className="w-full px-2 py-1.5 rounded bg-slate-900 border border-sky-500/40 text-xs font-bold text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer"
          >
            {NUMBER_VALUES.map((n) => (
              <option key={n} value={n}>
                {n} — {getNumberWordEn(n)} ({getNumberWordId(n)})
              </option>
            ))}
          </select>
        </div>
      )}

      {obj.assetId === 'shape_block' && (
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">
            Bentuk 3D (Shape)
          </label>
          <select
            value={normalizeShapeKind(obj.decalText ?? obj.name)}
            onChange={(e) => {
              const def = SHAPE_DEFS.find((d) => d.id === e.target.value) ?? SHAPE_DEFS[0];
              onChange({
                decalText: def.id,
                name: def.labelEn,
                color: def.defaultColor,
                eduColorName: def.labelId.toUpperCase(),
                eduLabelEn: def.labelEn.toUpperCase(),
              });
            }}
            className="w-full px-2 py-1.5 rounded bg-slate-900 border border-emerald-500/40 text-xs font-bold text-slate-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
          >
            {SHAPE_DEFS.map((def) => (
              <option key={def.id} value={def.id}>
                {def.labelEn} ({def.labelId})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Hot-Swap Model (preserve position, waypoints, schedule) */}
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => setSwapOpen((v) => !v)}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-[11px] font-bold text-indigo-200 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" /> Ganti Model (Rute Tetap)
        </button>
        {swapOpen && (
          <div className="max-h-40 overflow-y-auto studio-scroll rounded-lg bg-slate-950 border border-slate-700/70 p-1.5 space-y-1">
            {libraryObjects.length > 0 && (
              <>
                <div className="text-[9px] uppercase font-bold text-amber-400 px-1 pt-0.5">Koleksi Kustom</div>
                {libraryObjects.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onHotSwapCustom(item);
                      setSwapOpen(false);
                    }}
                    className="w-full text-left px-2 py-1 rounded text-[11px] text-amber-100 hover:bg-amber-500/20 flex items-center justify-between cursor-pointer"
                  >
                    <span className="truncate">{item.name}</span>
                    <span className="text-[9px] font-mono-num text-amber-400">{item.format}</span>
                  </button>
                ))}
              </>
            )}
            <div className="text-[9px] uppercase font-bold text-slate-400 px-1 pt-1">Aset Bawaan</div>
            {ASSET_CATALOG.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onHotSwapBuiltin(item);
                  setSwapOpen(false);
                }}
                className="w-full text-left px-2 py-1 rounded text-[11px] text-slate-200 hover:bg-slate-800 flex items-center justify-between cursor-pointer"
              >
                <span className="truncate">{item.name}</span>
                <span className="text-[9px] text-slate-500 uppercase">{item.category}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Position X Y Z */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            Posisi (m)
          </span>
          <button
            type="button"
            onClick={onSnapToGround}
            className="flex items-center gap-1 text-[10px] text-sky-400 hover:text-sky-300 cursor-pointer"
          >
            <Anchor className="w-3 h-3" /> Tempel tanah
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['x', 'y', 'z'] as const).map((axis) => (
            <label key={axis} className="block">
              <span className="text-[10px] font-mono-num uppercase text-slate-400">{axis}</span>
              <input
                type="number"
                step={0.5}
                value={Number(obj.position[axis].toFixed(1))}
                onChange={(e) =>
                  onChange({
                    position: { ...obj.position, [axis]: Number(e.target.value) || 0 },
                  })
                }
                className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-600/40 text-xs font-mono-num text-slate-100"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Yaw & Scale */}
      <div className="space-y-2">
        <label className="block text-[11px] text-slate-300">
          <div className="flex justify-between mb-1">
            <span>Putar (Yaw)</span>
            <span className="font-mono-num text-amber-300">{yawDeg}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            value={Math.round((obj.rotationY * 180) / Math.PI)}
            onChange={(e) => onChange({ rotationY: (Number(e.target.value) * Math.PI) / 180 })}
            className="w-full studio-range"
          />
        </label>

        <label className="block text-[11px] text-slate-300">
          <div className="flex justify-between mb-1">
            <span>Skala</span>
            <span className="font-mono-num text-amber-300">{Math.round(obj.scale * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.2}
            max={5.0}
            step={0.05}
            value={obj.scale}
            onChange={(e) => onChange({ scale: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      </div>

      {/* Color & Swatches */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            Warna / Material
          </span>
          <input
            type="color"
            value={obj.color}
            onChange={(e) => onChange({ color: e.target.value })}
            aria-label="Pilih warna objek"
            className="w-6 h-5 rounded border border-slate-500 bg-transparent cursor-pointer"
          />
        </div>
        <div className="grid grid-cols-6 gap-1">
          {COLOR_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => onChange({ color: hex })}
              title={hex}
              className={`h-5 rounded border cursor-pointer ${
                obj.color.toLowerCase() === hex.toLowerCase()
                  ? 'border-white scale-105'
                  : 'border-slate-600/50'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>

      {/* Optional 3D Decal Text */}
      {(obj.category === 'kendaraan' || obj.assetId === 'cargo_trailer') && (
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            Tulisan Stiker 3D
          </label>
          <input
            type="text"
            maxLength={18}
            value={obj.decalText ?? ''}
            onChange={(e) => onChange({ decalText: e.target.value })}
            placeholder="Misal: EKSPEDISI"
            className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-600/40 text-xs text-slate-100 placeholder:text-slate-500"
          />
        </div>
      )}

      {/* Track Controls for selected vehicle */}
      {canDrive && (
        <div className="pt-2 border-t border-slate-600/30 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            <span>Lintasan RUN ({obj.waypoints.length})</span>
            {obj.waypoints.length > 0 && (
              <button
                type="button"
                onClick={onClearTrack}
                className="text-red-400 hover:underline cursor-pointer"
              >
                Bersihkan
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onSetMainVehicle}
              className={`flex items-center justify-center gap-1 py-1.5 rounded text-[11px] font-bold cursor-pointer border transition-colors ${
                obj.isMainVehicle
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                  : 'bg-slate-800 hover:bg-emerald-500/15 border-slate-600/40 text-slate-200'
              }`}
            >
              <Star className="w-3 h-3" /> {obj.isMainVehicle ? 'Utama Aktif' : 'Objek Utama'}
            </button>
            <button
              type="button"
              onClick={onSetSecondaryVehicle}
              className={`flex items-center justify-center gap-1 py-1.5 rounded text-[11px] font-bold cursor-pointer border transition-colors ${
                obj.isSecondaryVehicle
                  ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                  : 'bg-slate-800 hover:bg-sky-500/15 border-slate-600/40 text-slate-200'
              }`}
            >
              <Star className="w-3 h-3" /> {obj.isSecondaryVehicle ? 'Ke-2 Aktif' : 'Objek Ke-2'}
            </button>
          </div>
          <button
            type="button"
            onClick={onStartDrawTrack}
            className="w-full flex items-center justify-center gap-1 py-1.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-[11px] font-semibold text-sky-200 cursor-pointer"
          >
            <Route className="w-3 h-3" /> Gambar Lintasan
          </button>

          <div className="pt-1 space-y-1">
            <label className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold block">
              Jenis Senjata
            </label>
            <select
              value={obj.weaponOverride || 'default'}
              onChange={(e) => onChange({ weaponOverride: e.target.value })}
              aria-label="Jenis Senjata Objek"
              className="w-full px-2 py-1.5 rounded bg-slate-900 border border-amber-500/40 text-xs text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              <option value="default">
                Bawaan ({getWeaponForAsset(obj.assetId).weaponName})
              </option>
              {getAllWeaponChoices().map((w) => (
                <option key={w.weaponId} value={w.weaponId}>
                  {w.weaponName}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="pt-2 border-t border-slate-600/30 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onFocus}
          className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
        >
          <Focus className="w-3 h-3" /> Fokus
        </button>
        <button
          type="button"
          onClick={onFlip180}
          className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
        >
          <RotateCw className="w-3 h-3" /> Putar 180°
        </button>
        <button
          type="button"
          onClick={onDuplicate}
          className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
        >
          <Copy className="w-3 h-3" /> Duplikat
        </button>
        <button
          type="button"
          onClick={onArrayDuplicate}
          className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
        >
          <Grid2X2 className="w-3 h-3" /> Baris x3
        </button>
      </div>

      <button
        type="button"
        onClick={onDelete}
        className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded bg-red-500/15 hover:bg-red-500/30 border border-red-500/40 text-xs font-semibold text-red-300 cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" /> Hapus Objek
      </button>
    </aside>
  );
}
