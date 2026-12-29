import { useState } from 'react';
import { Box, Map as MapIcon, Sparkles, X } from 'lucide-react';
import type {
  EngineSoundClass,
  InteractionMode,
  ObjectCategory,
  PluggableManifest,
} from '../sim/types.ts';
import { COLOR_SWATCHES } from '../sim/catalog.ts';

export interface ImportWizardResult {
  kind: 'object' | 'map';
  name: string;
  category: ObjectCategory;
  interaction: InteractionMode;
  forwardYawDeg: number;
  targetSize: number;
  maxSpeed: number;
  soundClass: EngineSoundClass;
  color: string;
  eduColorName: string;
  eduLabelEn: string;
  waterLevel: number | null;
  skyHorizon: string;
}

interface ImportWizardModalProps {
  file: File;
  defaultKind: 'object' | 'map';
  defaultCategory: ObjectCategory;
  manifest: PluggableManifest | null;
  busy: boolean;
  errorText: string | null;
  onConfirm: (result: ImportWizardResult) => void;
  onClose: () => void;
}

function defaultInteractionForCategory(cat: ObjectCategory): InteractionMode {
  if (cat === 'kendaraan' || cat === 'tractor') return 'vehicle';
  if (cat === 'pesawat') return 'aircraft';
  if (cat === 'karakter') return 'character';
  if (cat === 'animal') return 'animal';
  return 'static';
}

export function ImportWizardModal({
  file,
  defaultKind,
  defaultCategory,
  manifest,
  busy,
  errorText,
  onConfirm,
  onClose,
}: ImportWizardModalProps) {
  const baseName = manifest?.name || file.name.replace(/\.(glb|gltf|obj|fbx|zip)$/i, '');
  const initialKind = manifest?.manifestType ?? defaultKind;
  const initialCat = manifest?.category ?? defaultCategory;

  const [kind, setKind] = useState<'object' | 'map'>(initialKind);
  const [name, setName] = useState(baseName);
  const [category, setCategory] = useState<ObjectCategory>(initialCat);
  const [interaction, setInteraction] = useState<InteractionMode>(
    manifest?.interaction ?? defaultInteractionForCategory(initialCat),
  );
  const [forwardYawDeg, setForwardYawDeg] = useState<number>(manifest?.forwardYawDeg ?? 0);
  const [targetSize, setTargetSize] = useState<number>(
    manifest?.targetSize ?? (initialKind === 'map' ? 180 : initialCat === 'karakter' ? 2.4 : 6.2),
  );
  const [maxSpeed, setMaxSpeed] = useState<number>(
    manifest?.maxSpeed ?? (initialCat === 'pesawat' ? 38 : initialCat === 'karakter' ? 7 : 18),
  );
  const [soundClass, setSoundClass] = useState<EngineSoundClass>(
    manifest?.soundClass ?? (initialCat === 'pesawat' ? 'aircraft' : initialCat === 'tractor' ? 'tractor' : 'truck'),
  );
  const [color, setColor] = useState(manifest?.color ?? '#f59e0b');
  const [eduColorName, setEduColorName] = useState(manifest?.eduColorName ?? '');
  const [eduLabelEn, setEduLabelEn] = useState(manifest?.eduLabelEn ?? '');
  const [useWater, setUseWater] = useState(manifest?.waterLevel !== null && manifest?.waterLevel !== undefined);
  const [waterLevel, setWaterLevel] = useState<number>(manifest?.waterLevel ?? -0.5);
  const [skyHorizon, setSkyHorizon] = useState(manifest?.skyHorizon ?? '#9ec9ea');

  const handleKindChange = (next: 'object' | 'map') => {
    setKind(next);
    if (next === 'map' && targetSize < 40) setTargetSize(180);
    if (next === 'object' && targetSize > 30) setTargetSize(category === 'karakter' ? 2.4 : 6.2);
  };

  const handleCategoryChange = (next: ObjectCategory) => {
    setCategory(next);
    setInteraction(defaultInteractionForCategory(next));
    if (kind === 'object') {
      if (next === 'karakter') {
        setTargetSize(2.4);
        setMaxSpeed(7);
      } else if (next === 'animal') {
        setTargetSize(2.2);
        setMaxSpeed(5);
      } else if (next === 'pesawat') {
        setTargetSize(9.5);
        setMaxSpeed(38);
        setSoundClass('aircraft');
      } else if (next === 'tractor') {
        setTargetSize(5.5);
        setMaxSpeed(12);
        setSoundClass('tractor');
      } else {
        setTargetSize(6.2);
        setMaxSpeed(18);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto studio-scroll rounded-xl bg-[#0f1622] border border-slate-500/40 shadow-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2 border-b border-slate-700/60 pb-2">
          <div>
            <h2 className="text-sm font-bold text-slate-100">Wizard Impor Aset Pluggable</h2>
            <p className="text-[11px] font-mono-num text-slate-400 truncate max-w-[360px]">
              {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Tutup Wizard Impor"
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {manifest && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-[11px] text-emerald-200">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              Manifest <strong>{manifest.manifestType === 'map' ? 'map.json' : 'object.json'}</strong> terdeteksi — pengaturan diisi otomatis.
            </span>
          </div>
        )}

        {/* Kind switch */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleKindChange('object')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg border text-xs font-bold cursor-pointer ${
              kind === 'object'
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            <Box className="w-4 h-4" /> Object 3D (Kendaraan / Stickman)
          </button>
          <button
            type="button"
            onClick={() => handleKindChange('map')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg border text-xs font-bold cursor-pointer ${
              kind === 'map'
                ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            <MapIcon className="w-4 h-4" /> Map / Arena 3D
          </button>
        </div>

        {/* Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="block text-[11px] text-slate-300 space-y-1">
            <span>Nama (Label Indonesia)</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </label>
          <label className="block text-[11px] text-slate-300 space-y-1">
            <span>Label Inggris (Edukasi Opsional)</span>
            <input
              type="text"
              value={eduLabelEn}
              onChange={(e) => setEduLabelEn(e.target.value)}
              placeholder={kind === 'map' ? 'Misal: Sunny Village' : 'Misal: Red Dump Truck'}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </label>
        </div>

        {kind === 'object' ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-[11px] text-slate-300 space-y-1">
                <span>Kategori Library</span>
                <select
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value as ObjectCategory)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100"
                >
                  <option value="kendaraan">Kendaraan</option>
                  <option value="pesawat">Pesawat</option>
                  <option value="tractor">Traktor</option>
                  <option value="karakter">Karakter / Stickman</option>
                  <option value="animal">Hewan</option>
                  <option value="dekorasi">Dekorasi / Props</option>
                </select>
              </label>
              <label className="block text-[11px] text-slate-300 space-y-1">
                <span>Perilaku (Behavior)</span>
                <select
                  value={interaction}
                  onChange={(e) => setInteraction(e.target.value as InteractionMode)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100"
                >
                  <option value="vehicle">Kendaraan (Dapat Dikemudi)</option>
                  <option value="aircraft">Pesawat (Terbang)</option>
                  <option value="character">Karakter / Stickman</option>
                  <option value="animal">Hewan (Animasi Jalan)</option>
                  <option value="trailer">Trailer Gandeng</option>
                  <option value="dynamic">Bola / Dinamis</option>
                  <option value="destructible">Peti / Dapat Dihancurkan</option>
                  <option value="surface">Permukaan / Ramp</option>
                  <option value="static">Statis / Bangunan</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block text-[11px] text-slate-300 space-y-1">
                <span>Arah Depan</span>
                <select
                  value={forwardYawDeg}
                  onChange={(e) => setForwardYawDeg(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100 font-mono-num"
                >
                  <option value={0}>0°</option>
                  <option value={90}>90°</option>
                  <option value={180}>180°</option>
                  <option value={270}>270°</option>
                </select>
              </label>
              <label className="block text-[11px] text-slate-300 space-y-1">
                <span>Ukuran (m)</span>
                <input
                  type="number"
                  step={0.5}
                  min={0.8}
                  max={40}
                  value={targetSize}
                  onChange={(e) => setTargetSize(Math.max(0.5, Number(e.target.value) || 6))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs font-mono-num text-slate-100"
                />
              </label>
              <label className="block text-[11px] text-slate-300 space-y-1">
                <span>Kecepatan</span>
                <input
                  type="number"
                  min={2}
                  max={80}
                  value={maxSpeed}
                  onChange={(e) => setMaxSpeed(Math.max(2, Number(e.target.value) || 12))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs font-mono-num text-slate-100"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-[11px] text-slate-300 space-y-1">
                <span>Suara Mesin / Efek</span>
                <select
                  value={soundClass}
                  onChange={(e) => setSoundClass(e.target.value as EngineSoundClass)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100"
                >
                  <option value="truck">Truk / Bus</option>
                  <option value="sedan">Sedan / Sport</option>
                  <option value="tractor">Traktor</option>
                  <option value="aircraft">Pesawat</option>
                  <option value="heli">Helikopter</option>
                </select>
              </label>
              <label className="block text-[11px] text-slate-300 space-y-1">
                <span>Nama Warna Edukasi</span>
                <input
                  type="text"
                  value={eduColorName}
                  onChange={(e) => setEduColorName(e.target.value)}
                  placeholder="Otomatis dari warna"
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100"
                />
              </label>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-slate-300">Warna Utama (untuk Kartu Edukasi)</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColor(hex)}
                    className={`w-6 h-6 rounded border cursor-pointer ${
                      color.toLowerCase() === hex.toLowerCase() ? 'border-white scale-110' : 'border-slate-600'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-7 h-6 rounded border border-slate-500 bg-transparent cursor-pointer"
                />
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <label className="block text-[11px] text-slate-300 space-y-1">
                <span>Skala Peta (m)</span>
                <input
                  type="number"
                  step={10}
                  min={40}
                  max={720}
                  value={targetSize}
                  onChange={(e) => setTargetSize(Math.max(40, Math.min(720, Number(e.target.value) || 180)))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs font-mono-num text-slate-100"
                />
              </label>
              <label className="block text-[11px] text-slate-300 space-y-1">
                <span>Arah Peta</span>
                <select
                  value={forwardYawDeg}
                  onChange={(e) => setForwardYawDeg(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs font-mono-num text-slate-100"
                >
                  <option value={0}>0°</option>
                  <option value={90}>90°</option>
                  <option value={180}>180°</option>
                  <option value={270}>270°</option>
                </select>
              </label>
              <label className="block text-[11px] text-slate-300 space-y-1">
                <span>Warna Langit</span>
                <input
                  type="color"
                  value={skyHorizon}
                  onChange={(e) => setSkyHorizon(e.target.value)}
                  className="w-full h-[30px] rounded border border-slate-600/50 bg-slate-900 cursor-pointer"
                />
              </label>
            </div>
            <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-slate-900/80 border border-slate-700/60">
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useWater}
                  onChange={(e) => setUseWater(e.target.checked)}
                  className="accent-sky-500"
                />
                <span>Aktifkan Permukaan Air</span>
              </label>
              {useWater && (
                <input
                  type="number"
                  step={0.5}
                  value={waterLevel}
                  onChange={(e) => setWaterLevel(Number(e.target.value) || 0)}
                  className="w-20 px-2 py-1 rounded bg-slate-800 border border-slate-600 text-xs font-mono-num text-slate-100"
                />
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Permukaan mesh peta otomatis dijadikan pijakan collision (raycast) sehingga kendaraan &amp; stickman mengikuti jalan, jembatan, dan tanjakan di file 3D.
            </p>
          </div>
        )}

        {errorText && (
          <div className="px-3 py-2 rounded-lg bg-red-500/15 border border-red-400/50 text-xs text-red-200">
            {errorText}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-700/60">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={busy || !name.trim()}
            onClick={() =>
              onConfirm({
                kind,
                name: name.trim(),
                category,
                interaction,
                forwardYawDeg,
                targetSize,
                maxSpeed,
                soundClass,
                color,
                eduColorName: eduColorName.trim(),
                eduLabelEn: eduLabelEn.trim(),
                waterLevel: kind === 'map' && useWater ? waterLevel : null,
                skyHorizon,
              })
            }
            className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-xs font-bold text-slate-950 cursor-pointer"
          >
            {busy ? 'Menyimpan ke Library...' : 'Simpan & Gunakan'}
          </button>
        </div>
      </div>
    </div>
  );
}
