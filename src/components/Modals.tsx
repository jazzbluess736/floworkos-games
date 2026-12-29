import { useRef, useState } from 'react';
import { Download, Music2, Pause, Play, Shuffle, SkipBack, SkipForward, Trash2, Upload, X } from 'lucide-react';
import type {
  AudioSettings,
  EngineSoundClass,
  MusicTrackItem,
  VideoClip,
  VisualSettings,
} from '../sim/types.ts';
import { AUDIO_PRESETS } from '../sim/edu.ts';
import { WEAPON_HOTKEY, getAllWeaponGuideEntries } from '../sim/weapons.ts';

interface SaveMapModalProps {
  defaultName: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

export function SaveMapModal({ defaultName, onSave, onClose }: SaveMapModalProps) {
  const [name, setName] = useState(defaultName);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 pointer-events-auto">
      <div className="w-full max-w-sm rounded-xl bg-[#101722] border border-slate-500/35 shadow-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-100">Simpan Peta ke Slot</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama peta..."
          autoFocus
          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-600/50 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onSave(name.trim() || defaultName)}
            className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
          >
            Simpan Peta
          </button>
        </div>
      </div>
    </div>
  );
}

export function InfoHelpModal({ onClose }: { onClose: () => void }) {
  const weapons = getAllWeaponGuideEntries();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl bg-[#101722] border border-slate-500/35 shadow-2xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
          <h2 className="text-sm font-bold text-slate-100">Panduan &amp; Pintasan Keyboard</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3 text-xs text-slate-300 overflow-y-auto studio-scroll pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">WASD / Panah</kbd> Kemudi / Terbang</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 font-mono-num text-amber-200 font-bold">{WEAPON_HOTKEY}</kbd> <strong className="text-amber-200">Tembak Senjata Kendaraan</strong></div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">Space</kbd> Rem / Naik (Pesawat)</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">Shift / Ctrl / C / Q</kbd> Turun (Pesawat) · C Trailer</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">F</kbd> Masuk / Keluar Kendaraan</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">B</kbd> Klakson</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">K</kbd> Siklus Lampu Kendaraan</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-emerald-300">R</kbd> Perbaiki Mobil Penyok</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-rose-300">L</kbd> Mode Siaran Live (OBS)</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">O</kbd> Panel Operator Live</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">1–4</kbd> Preset Konten Anak</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">V</kbd> Mode Hover Pesawat</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">H</kbd> Sembunyikan Antarmuka</div>
          </div>

          <div className="pt-2.5 border-t border-slate-700/60 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Daftar Senjata Unik Kendaraan (Tombol {WEAPON_HOTKEY})
              </h3>
              <span className="text-[10px] text-slate-400">{weapons.length} Kendaraan</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {weapons.map((w) => (
                <div
                  key={w.assetId}
                  className="rounded-lg bg-slate-900/90 border border-slate-700/50 px-2.5 py-1.5 flex items-start gap-2"
                >
                  <span
                    className="mt-1 w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: w.color }}
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-100 leading-tight">
                      {w.vehicleName}{' '}
                      <span className="text-amber-300 font-semibold">— {w.weaponName}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">{w.shortDesc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-700/60 text-slate-400">
            <strong className="text-slate-200">Mode Konstruksi:</strong> Klik objek untuk memilih, klik &amp; geser objek terpilih untuk memindahkan, gunakan tab <strong>KOLEKSI</strong> untuk aset/map pluggable permanen, tab <strong>SKETCH</strong> untuk memahat/melukis tanah, dan panel <strong>Live</strong> untuk siaran otomatis.
          </div>
        </div>
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}

interface VisualStudioPanelProps {
  visual: VisualSettings;
  onUpdate: (patch: Partial<VisualSettings>) => void;
  onResetCamera: () => void;
  onClose: () => void;
}

export function VisualStudioPanel({
  visual,
  onUpdate,
  onResetCamera,
  onClose,
}: VisualStudioPanelProps) {
  return (
    <div className="fixed top-16 left-[272px] max-w-[calc(100vw-290px)] z-35 w-72 rounded-xl bg-[#0d131c]/95 border border-slate-500/35 shadow-2xl p-3 space-y-2.5 pointer-events-auto">
      <div className="flex items-center justify-between border-b border-slate-700/60 pb-1.5">
        <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Visual Studio</span>
        <button type="button" onClick={onClose} className="p-0.5 text-slate-400 hover:text-white cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
      {(
        [
          ['exposure', 'Eksposur', 0.6, 1.8, 0.02],
          ['contrast', 'Kontras', 0.8, 1.4, 0.02],
          ['saturation', 'Saturasi', 0.6, 1.5, 0.02],
          ['sunAzimuth', 'Arah Matahari (°)', 0, 360, 2],
          ['sunElevation', 'Tinggi Matahari (°)', 10, 85, 1],
          ['sunIntensity', 'Intensitas Cahaya', 0.2, 3.0, 0.05],
          ['shadowSoftness', 'Kehalusan Bayangan', 1, 6, 0.5],
          ['fogDistance', 'Jarak Kabut (m)', 80, 800, 10],
        ] as [keyof VisualSettings, string, number, number, number][]
      ).map(([key, label, min, max, step]) => (
        <label key={key} className="block text-[11px] text-slate-300">
          <div className="flex justify-between mb-0.5">
            <span>{label}</span>
            <span className="font-mono-num text-amber-300">{String(visual[key])}</span>
          </div>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={visual[key] as number}
            onChange={(e) => onUpdate({ [key]: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      ))}
      <label className="flex items-center justify-between text-[11px] text-slate-300 pt-1 cursor-pointer">
        <span>Efek Tilt-Shift (Miniatur)</span>
        <input
          type="checkbox"
          checked={visual.tiltShift}
          onChange={(e) => onUpdate({ tiltShift: e.target.checked })}
          className="accent-amber-500 cursor-pointer"
        />
      </label>
      <button
        type="button"
        onClick={onResetCamera}
        className="w-full py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
      >
        Reset Posisi Kamera
      </button>
    </div>
  );
}

interface AudioMusicPanelProps {
  settings: AudioSettings;
  tracks: MusicTrackItem[];
  activeIdx: number;
  playing: boolean;
  onUpdate: (patch: Partial<AudioSettings>) => void;
  onAddTracks: (files: FileList) => void;
  onRemoveTrack: (idx: number) => void;
  onSelectTrack: (idx: number) => void;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onClose: () => void;
}

export function AudioMusicPanel({
  settings,
  tracks,
  activeIdx,
  playing,
  onUpdate,
  onAddTracks,
  onRemoveTrack,
  onSelectTrack,
  onTogglePlay,
  onNextTrack,
  onPrevTrack,
  onClose,
}: AudioMusicPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="fixed top-16 right-3 z-35 w-80 max-h-[calc(100vh-110px)] overflow-y-auto studio-scroll rounded-xl bg-[#0d131c]/95 border border-slate-500/35 shadow-2xl p-3 space-y-2.5 pointer-events-auto">
      <div className="flex items-center justify-between border-b border-slate-700/60 pb-1.5">
        <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
          <Music2 className="w-3.5 h-3.5" /> Audio &amp; Playlist Musik
        </span>
        <button type="button" onClick={onClose} className="p-0.5 text-slate-400 hover:text-white cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content Audio Presets */}
      <div className="space-y-1">
        <span className="text-[10px] uppercase tracking-wider text-slate-400">Preset Audio per Konten</span>
        <div className="grid grid-cols-3 gap-1">
          {AUDIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={preset.description}
              onClick={() => onUpdate(preset.patch)}
              className="py-1.5 px-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/28 border border-emerald-400/35 text-[10px] font-bold text-emerald-200 cursor-pointer leading-tight text-center transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <span className="text-[10px] uppercase tracking-wider text-slate-400">Karakter Suara Mesin</span>
        <select
          value={settings.engineClass}
          onChange={(e) => onUpdate({ engineClass: e.target.value as EngineSoundClass })}
          className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-600/40 text-xs text-slate-100"
        >
          <option value="sedan">Sedan / Sport</option>
          <option value="truck">Truk / Bus Diesel</option>
          <option value="tractor">Traktor Pertanian</option>
          <option value="aircraft">Pesawat Propeller/Jet</option>
          <option value="heli">Helikopter</option>
        </select>
      </div>

      {(
        [
          ['engineVolume', 'Mesin'],
          ['sfxVolume', 'Efek & Klakson'],
          ['ambientVolume', 'Suasana Angin'],
          ['musicVolume', 'Musik Latar'],
        ] as [keyof AudioSettings, string][]
      ).map(([k, label]) => (
        <label key={k} className="block text-[11px] text-slate-300">
          <div className="flex justify-between">
            <span>{label}</span>
            <span className="font-mono-num">{Math.round((settings[k] as number) * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings[k] as number}
            onChange={(e) => onUpdate({ [k]: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      ))}

      <div className="space-y-1.5 pt-1 border-t border-slate-700/60 text-[11px] text-slate-300">
        <label className="flex items-center justify-between cursor-pointer">
          <span>Auto-Ducking (mesin pelan saat musik main)</span>
          <input
            type="checkbox"
            checked={settings.autoDucking}
            onChange={(e) => onUpdate({ autoDucking: e.target.checked })}
            className="accent-amber-500"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span>Tampilkan Judul Lagu di Mode Live</span>
          <input
            type="checkbox"
            checked={settings.showNowPlaying}
            onChange={(e) => onUpdate({ showNowPlaying: e.target.checked })}
            className="accent-amber-500"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span>Ulang Semua Lagu (Loop All)</span>
          <input
            type="checkbox"
            checked={settings.loopMusic}
            onChange={(e) => onUpdate({ loopMusic: e.target.checked })}
            className="accent-amber-500"
          />
        </label>
        <label className="block">
          <div className="flex justify-between">
            <span>Crossfade antar lagu</span>
            <span className="font-mono-num text-amber-300">{settings.crossfadeSec} dtk</span>
          </div>
          <input
            type="range"
            min={0}
            max={4}
            step={0.5}
            value={settings.crossfadeSec}
            onChange={(e) => onUpdate({ crossfadeSec: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      </div>

      <div className="pt-2 border-t border-slate-700/60 space-y-2">
        <input
          ref={fileRef}
          type="file"
          accept="audio/*,.mp3,.ogg,.wav,.m4a"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) onAddTracks(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
          >
            <Upload className="w-3 h-3" /> Tambah Lagu
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ shuffleMusic: !settings.shuffleMusic })}
            title="Acak Playlist"
            className={`px-2 py-1.5 rounded border cursor-pointer ${
              settings.shuffleMusic
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={tracks.length === 0}
            onClick={onPrevTrack}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 cursor-pointer"
            aria-label="Lagu Sebelumnya"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={activeIdx < 0}
            onClick={onTogglePlay}
            className="px-4 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 cursor-pointer"
            aria-label="Putar atau Jeda Musik"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            disabled={tracks.length === 0}
            onClick={onNextTrack}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 cursor-pointer"
            aria-label="Lagu Berikutnya"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {tracks.length > 0 && (
          <div className="max-h-28 overflow-y-auto studio-scroll space-y-1">
            {tracks.map((t, i) => (
              <div
                key={t.id}
                onClick={() => onSelectTrack(i)}
                className={`flex items-center justify-between px-2 py-1 rounded text-[11px] cursor-pointer ${
                  i === activeIdx ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span className="truncate">{i + 1}. {t.name}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveTrack(i);
                  }}
                  className="text-slate-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function VideoClipsModal({
  clips,
  onDelete,
  onOpenThumbnail,
  onClose,
}: {
  clips: VideoClip[];
  onDelete: (id: string) => void;
  onOpenThumbnail?: (clip: VideoClip) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 pointer-events-auto">
      <div className="w-full max-w-xl rounded-xl bg-[#101722] border border-slate-500/35 shadow-2xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
          <h2 className="text-sm font-bold text-slate-100">Rekaman Video ({clips.length})</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto studio-scroll space-y-2.5">
          {clips.map((c) => (
            <div key={c.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-700/60 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <video
                  src={c.url}
                  controls
                  poster={c.thumbnailDataUrl}
                  className={`${c.thumbnailDataUrl ? 'sm:col-span-8' : 'sm:col-span-12'} w-full rounded bg-black max-h-44`}
                />
                {c.thumbnailDataUrl && (
                  <img
                    src={c.thumbnailDataUrl}
                    alt={`Thumbnail ${c.name}`}
                    className="sm:col-span-4 w-full h-full max-h-44 object-cover rounded border border-amber-400/40"
                  />
                )}
              </div>
              {c.youtubeMeta && (
                <div className="px-2 py-1.5 rounded bg-slate-800/80 border border-slate-700/50 text-[11px] text-amber-200 font-semibold truncate">
                  {c.youtubeMeta.title}
                </div>
              )}
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-slate-300">
                <div>
                  <div className="font-semibold text-slate-100">{c.name}</div>
                  <div className="text-[10px] font-mono-num text-slate-400">
                    <span className="font-black text-sky-300">{(c.format ?? 'webm').toUpperCase()}</span> ·{' '}
                    {c.resolution ? `${c.resolution.toUpperCase()} (${c.width}×${c.height}) · ` : ''}
                    {c.aspect} · {c.durationSec}d · {(c.sizeBytes / 1024 / 1024).toFixed(2)} MB
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {onOpenThumbnail && (
                    <button
                      type="button"
                      onClick={() => onOpenThumbnail(c)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                    >
                      Thumbnail &amp; YT
                    </button>
                  )}
                  <a
                    href={c.url}
                    download={`${c.name.replace(/\s+/g, '_')}.${c.format === 'mp4' ? 'mp4' : 'webm'}`}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px]"
                  >
                    <Download className="w-3 h-3" /> Unduh {(c.format ?? 'webm').toUpperCase()}
                  </a>
                  <button
                    type="button"
                    onClick={() => onDelete(c.id)}
                    className="p-1 rounded bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
