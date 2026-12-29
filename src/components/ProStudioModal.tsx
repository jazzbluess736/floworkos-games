import { useRef, useState } from 'react';
import {
  X,
  Globe,
  BookOpen,
  Sparkles,
  Film,
  MessageSquare,
  BadgeCheck,
  Package,
  Download,
  Upload,
  Play,
  Square,
  Cake,
  CloudRain,
  RefreshCw,
  Trash2,
  Plus,
  Car,
} from 'lucide-react';
import {
  GARAGE_COLOR_PALETTE,
  GLOBAL_LANG_LIST,
  THEME_EFFECT_OPTIONS,
  THEME_PACK_DEFS,
  type BirthdaySettings,
  type BrandingSettings,
  type ChatQueueItem,
  type DirectorScript,
  type GlobalLangCode,
  type SceneThemeEffect,
  type ThemePackDef,
  type ThemePackId,
} from '../sim/studioPro.ts';
import type { RuntimePluginIndex, RuntimePluginEntry } from '../sim/runtimePlugins.ts';

type ProTab = 'edukasi' | 'cerita' | 'shorts' | 'chat' | 'branding' | 'plugins';

interface ProStudioModalProps {
  open: boolean;
  onClose: () => void;
  globalLang: GlobalLangCode;
  onChangeLang: (lang: GlobalLangCode) => void;
  phonicsMode: boolean;
  onTogglePhonics: () => void;
  cartoonEyes: boolean;
  onToggleCartoonEyes: () => void;
  countingDropActive: boolean;
  onToggleCountingDrop: () => void;
  onSpawnGarageSet: () => void;
  onSpawnPlaygroundSet?: () => void;
  onOpenThumbnailStudio?: () => void;
  rescueModeActive: boolean;
  onToggleRescueMode: () => void;
  themeEffect: SceneThemeEffect;
  onChangeThemeEffect: (effect: SceneThemeEffect) => void;
  birthdaySettings: BirthdaySettings;
  onChangeBirthday: (next: BirthdaySettings) => void;
  onPlayBirthdaySong: () => void;
  onStartBirthdayWithSpell: (settings: BirthdaySettings) => void;
  batchStatus: { running: boolean; currentWord: string; index: number; total: number };
  onStartBatchShorts: (rawWords: string) => void;
  onStopBatchShorts: () => void;
  directorRecording: boolean;
  directorPlaying: boolean;
  directorKeyframeCount: number;
  loadedScript: DirectorScript | null;
  onToggleDirectorRecord: () => void;
  onExportDirectorScript: () => void;
  onImportDirectorScript: (file: File) => void;
  onPlayDirectorScript: () => void;
  chatQueue: ChatQueueItem[];
  onAddChatCommands: (rawText: string) => void;
  onPopNextChat: () => void;
  onRemoveChatItem: (id: string) => void;
  onClearChatQueue: () => void;
  brandingSettings: BrandingSettings;
  onChangeBranding: (next: BrandingSettings) => void;
  onApplyThemePack: (pack: ThemePackDef) => void;
  onExportThemePackZip: (packId: ThemePackId) => void;
  onImportThemePackZip: (file: File) => void;
  runtimePlugins: RuntimePluginIndex;
  onRefreshRuntimePlugins: () => void;
  onLoadRuntimePlugin: (entry: RuntimePluginEntry) => void;
}

const TABS: { id: ProTab; label: string; icon: typeof BookOpen }[] = [
  { id: 'edukasi', label: 'Edukasi', icon: BookOpen },
  { id: 'cerita', label: 'Cerita & Pesta', icon: Sparkles },
  { id: 'shorts', label: 'Shorts & Script', icon: Film },
  { id: 'chat', label: 'Live Chat', icon: MessageSquare },
  { id: 'branding', label: 'Branding', icon: BadgeCheck },
  { id: 'plugins', label: 'Pack & Plugin', icon: Package },
];

export function ProStudioModal({
  open,
  onClose,
  globalLang,
  onChangeLang,
  phonicsMode,
  onTogglePhonics,
  cartoonEyes,
  onToggleCartoonEyes,
  countingDropActive,
  onToggleCountingDrop,
  onSpawnGarageSet,
  onSpawnPlaygroundSet,
  onOpenThumbnailStudio,
  rescueModeActive,
  onToggleRescueMode,
  themeEffect,
  onChangeThemeEffect,
  birthdaySettings,
  onChangeBirthday,
  onPlayBirthdaySong,
  onStartBirthdayWithSpell,
  batchStatus,
  onStartBatchShorts,
  onStopBatchShorts,
  directorRecording,
  directorPlaying,
  directorKeyframeCount,
  loadedScript,
  onToggleDirectorRecord,
  onExportDirectorScript,
  onImportDirectorScript,
  onPlayDirectorScript,
  chatQueue,
  onAddChatCommands,
  onPopNextChat,
  onRemoveChatItem,
  onClearChatQueue,
  brandingSettings,
  onChangeBranding,
  onApplyThemePack,
  onExportThemePackZip,
  onImportThemePackZip,
  runtimePlugins,
  onRefreshRuntimePlugins,
  onLoadRuntimePlugin,
}: ProStudioModalProps) {
  const [tab, setTab] = useState<ProTab>('edukasi');
  const [batchWords, setBatchWords] = useState('ARKA,CARS,SUN,BUS,PLAY');
  const [chatInput, setChatInput] = useState('@budi: !nama ARKA\n@sari: !nama LINA');
  const scriptInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const packInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeBranding({ ...brandingSettings, logoDataUrl: reader.result, enabled: true });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3"
      role="dialog"
      aria-label="Pro Studio FLOW-ANIMATION"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-[#0d131c] border border-slate-500/35 shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/60 bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-xs">
              PRO
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">Pro Studio — FLOW-ANIMATION</div>
              <div className="text-[11px] text-slate-400">
                Edukasi global, cerita 3 babak, batch shorts, live chat, branding & theme pack
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pro Studio"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-700/50 overflow-x-auto bg-[#0a0f17]">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'edukasi' && (
            <div className="space-y-4">
              {/* #29 Global Languages */}
              <div className="p-3.5 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <Globe className="w-3.5 h-3.5" />
                  <span>Bahasa Suara Global (RPM Tinggi)</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {GLOBAL_LANG_LIST.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => onChangeLang(l.code)}
                      className={`px-2 py-2 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                        globalLang === l.code
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-slate-800/80 text-slate-200 border-slate-600/40 hover:border-sky-400/50'
                      }`}
                    >
                      <div>{l.flag}</div>
                      <div className="text-[10px] font-normal opacity-80">{l.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ToggleCard
                  title="Phonics Mode (A–Z)"
                  desc='Menabrak huruf bicara "A is for Apple — /æ/!" & kartu emoji.'
                  active={phonicsMode}
                  onClick={onTogglePhonics}
                />
                <ToggleCard
                  title="Mata Kartun & Squash-Stretch"
                  desc="Mata berkedip di kaca depan kendaraan + pantulan kenyal."
                  active={cartoonEyes}
                  onClick={onToggleCartoonEyes}
                />
                <ToggleCard
                  title="Menara Hitung Fisika (1 → 20)"
                  desc="Jatuhkan bola angka 1–20 ke menara bening + pesta confetti."
                  active={countingDropActive}
                  onClick={onToggleCountingDrop}
                />
                <div className="p-3.5 rounded-lg bg-slate-900/70 border border-slate-700/50 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-100">Garasi Sortir Warna</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Tambah deretan garasi warna (Merah, Biru, Hijau, Kuning, Pink, Ungu).
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onSpawnGarageSet}
                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    <Car className="w-3.5 h-3.5" />
                    <span>Spawn Set Garasi Warna</span>
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {GARAGE_COLOR_PALETTE.map((c) => (
                  <span
                    key={c.key}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-800/80 border border-slate-700/60 text-[10px] font-semibold uppercase text-slate-300"
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                    {c.key}
                  </span>
                ))}
              </div>
            </div>
          )}

          {tab === 'cerita' && (
            <div className="space-y-4">
              {/* Physics Playground Showcase (#8) */}
              {onSpawnPlaygroundSet && (
                <div className="p-3.5 rounded-lg bg-slate-900/80 border border-cyan-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                      Physics Playground Lanjutan
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      Spawn langsung Jembatan Goyang, Pintu Ayun, Trampolin, Cuci Mobil Berbusa, dan 8 Domino Balok berantai!
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onSpawnPlaygroundSet}
                    className="shrink-0 flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Spawn Playground!</span>
                  </button>
                </div>
              )}

              {/* #26 Rescue Mode */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ToggleCard
                  title="Mini-Story 3 Babak (Rescue)"
                  desc="Babak 1 terjebak → Babak 2 truk penyelamat & winch → Babak 3 pesta."
                  active={rescueModeActive}
                  onClick={onToggleRescueMode}
                />
                {/* #30 Weather & Theme Trigger */}
                <div className="p-3.5 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
                    <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                    <span>Cuaca & Tema Instan</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {THEME_EFFECT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeThemeEffect(opt.id)}
                        className={`px-2 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                          themeEffect === opt.id
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-800 text-slate-200 border-slate-600/50 hover:border-amber-400/50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* #33 Birthday Mode */}
              <div className="p-4 rounded-lg bg-slate-900/70 border border-pink-500/35 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs font-bold text-pink-300 uppercase tracking-wider">
                    <Cake className="w-4 h-4" />
                    <span>Mode Video Ulang Tahun</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onPlayBirthdaySong}
                      className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-pink-500/20 text-pink-200 border border-pink-400/40 hover:bg-pink-500/30 cursor-pointer"
                    >
                      Putar Lagu Ultah
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeBirthday({ ...birthdaySettings, active: !birthdaySettings.active })
                      }
                      className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        birthdaySettings.active
                          ? 'bg-pink-500 text-slate-950'
                          : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                      }`}
                    >
                      {birthdaySettings.active ? 'Pesta Aktif' : 'Aktifkan'}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="text-xs space-y-1 block">
                    <span className="text-slate-400">Nama Anak / Request</span>
                    <input
                      type="text"
                      value={birthdaySettings.childName}
                      onChange={(e) =>
                        onChangeBirthday({ ...birthdaySettings, childName: e.target.value })
                      }
                      placeholder="ARKA"
                      className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 text-xs font-bold uppercase"
                    />
                  </label>
                  <label className="text-xs space-y-1 block">
                    <span className="text-slate-400">Tulisan di Kue</span>
                    <input
                      type="text"
                      value={birthdaySettings.cakeMessage ?? 'HAPPY BIRTHDAY'}
                      onChange={(e) =>
                        onChangeBirthday({ ...birthdaySettings, cakeMessage: e.target.value })
                      }
                      placeholder="HAPPY BIRTHDAY"
                      className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 text-xs uppercase"
                    />
                  </label>
                  <label className="text-xs space-y-1 block">
                    <span className="text-slate-400">Warna Kue / Tema</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={birthdaySettings.vehicleColor}
                        onChange={(e) =>
                          onChangeBirthday({ ...birthdaySettings, vehicleColor: e.target.value })
                        }
                        className="w-9 h-8 rounded border border-slate-600 bg-transparent cursor-pointer"
                      />
                      <span className="text-xs font-mono text-slate-300">
                        {birthdaySettings.vehicleColor}
                      </span>
                    </div>
                  </label>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-pink-500/20">
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={birthdaySettings.autoSpell ?? true}
                      onChange={(e) =>
                        onChangeBirthday({ ...birthdaySettings, autoSpell: e.target.checked })
                      }
                    />
                    <span>Otomatis aktifkan Mode Eja Kata saat pesta dimulai</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onStartBirthdayWithSpell({ ...birthdaySettings, active: true, autoSpell: true })
                    }
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-gradient-to-r from-pink-500 to-amber-400 hover:brightness-110 text-slate-950 text-xs font-extrabold cursor-pointer shadow-lg"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Pesta + Eja Nama!</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'shorts' && (
            <div className="space-y-4">
              {/* #27 Batch Shorts Factory */}
              <div className="p-4 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Batch Shorts Factory (Auto Rekam 9:16)
                </div>
                <p className="text-[11px] text-slate-400">
                  Masukkan daftar kata dipisah koma. Studio otomatis merekam tiap kata berurutan
                  dalam format vertikal 9:16 dan menyimpannya ke daftar klip video.
                </p>
                <input
                  type="text"
                  value={batchWords}
                  onChange={(e) => setBatchWords(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-slate-800 border border-slate-600 text-slate-100 text-xs font-mono uppercase"
                  placeholder="ARKA,CARS,SUN,BUS"
                />
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {batchStatus.running ? (
                    <div className="flex items-center gap-2 text-xs text-rose-300 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                      <span>
                        Merekam {batchStatus.index}/{batchStatus.total}: {batchStatus.currentWord}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400">Siap menjalankan antrean 9:16.</span>
                  )}
                  {batchStatus.running ? (
                    <button
                      type="button"
                      onClick={onStopBatchShorts}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>Hentikan Batch</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStartBatchShorts(batchWords)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Mulai Batch 9:16</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Auto-Thumbnail & Metadata YouTube */}
              {onOpenThumbnailStudio && (
                <div className="p-4 rounded-lg bg-slate-900/70 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Auto-Thumbnail &amp; Metadata YouTube
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Buat PNG thumbnail tajam (16:9 / 9:16) beserta judul, deskripsi &amp; tag ramah anak siap upload.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenThumbnailStudio}
                    className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Buka Studio Thumbnail</span>
                  </button>
                </div>
              )}

              {/* #28 Director Script Replay */}
              <div className="p-4 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    Director Script Replay (.json)
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {directorKeyframeCount} keyframe
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={onToggleDirectorRecord}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                      directorRecording
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-800 border border-slate-600 text-slate-100 hover:bg-slate-700'
                    }`}
                  >
                    {directorRecording ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{directorRecording ? 'Stop Rekam Script' : 'Rekam Keyframe'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExportDirectorScript}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 border border-slate-600 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Export .json</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => scriptInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 border border-slate-600 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-400" />
                    <span>Import .json</span>
                  </button>
                  <input
                    ref={scriptInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onImportDirectorScript(f);
                      e.target.value = '';
                    }}
                  />
                  {loadedScript && (
                    <button
                      type="button"
                      onClick={onPlayDirectorScript}
                      disabled={directorPlaying}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{directorPlaying ? 'Memutar...' : `Putar: ${loadedScript.title}`}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'chat' && (
            <div className="space-y-4">
              {/* #32 Live Chat Queue */}
              <div className="p-4 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Antrean Komentar Live (!nama ARKA)
                </div>
                <textarea
                  rows={3}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="@viewer: !nama ARKA"
                  className="w-full px-3 py-2 rounded-md bg-slate-800 border border-slate-600 text-xs font-mono text-slate-100"
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      onAddChatCommands(chatInput);
                      setChatInput('');
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Masukkan ke Antrean</span>
                  </button>
                  <button
                    type="button"
                    onClick={onPopNextChat}
                    disabled={chatQueue.length === 0}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-40"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Eja Berikutnya ({chatQueue.length})</span>
                  </button>
                  {chatQueue.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearChatQueue}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 text-rose-300 hover:bg-rose-500/20 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Kosongkan</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                {chatQueue.length === 0 ? (
                  <div className="text-xs text-slate-400 p-4 text-center rounded-lg border border-dashed border-slate-700">
                    Belum ada antrean. Paste komentar berformat <code>@nama: !nama KATA</code> di atas.
                  </div>
                ) : (
                  chatQueue.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between px-3 py-2 rounded-md bg-slate-900 border border-slate-700/50 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-slate-400">#{idx + 1}</span>
                        <span className="font-bold text-amber-300">{item.word}</span>
                        <span className="text-slate-400">@{item.viewer}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveChatItem(item.id)}
                        className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'branding' && (
            <div className="space-y-4">
              {/* #31 Auto Branding */}
              <div className="p-4 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Watermark & Branding Otomatis
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBranding({ ...brandingSettings, enabled: !brandingSettings.enabled })
                    }
                    className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                      brandingSettings.enabled
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {brandingSettings.enabled ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="text-xs space-y-1 block">
                    <span className="text-slate-400">Nama Channel</span>
                    <input
                      type="text"
                      value={brandingSettings.channelName}
                      onChange={(e) =>
                        onChangeBranding({ ...brandingSettings, channelName: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 text-xs"
                    />
                  </label>
                  <label className="text-xs space-y-1 block">
                    <span className="text-slate-400">Teks CTA Pojok Bawah</span>
                    <input
                      type="text"
                      value={brandingSettings.ctaText}
                      onChange={(e) =>
                        onChangeBranding({ ...brandingSettings, ctaText: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 text-xs"
                    />
                  </label>
                  <label className="text-xs space-y-1 block">
                    <span className="text-slate-400">Warna Aksen</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={brandingSettings.accentColor}
                        onChange={(e) =>
                          onChangeBranding({ ...brandingSettings, accentColor: e.target.value })
                        }
                        className="w-9 h-8 rounded border border-slate-600 bg-transparent cursor-pointer"
                      />
                      <span className="font-mono text-slate-300">{brandingSettings.accentColor}</span>
                    </div>
                  </label>
                  <div className="text-xs space-y-1">
                    <span className="text-slate-400 block">Logo Channel (PNG/JPG/SVG)</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-md bg-slate-800 border border-slate-600 hover:bg-slate-700 font-semibold cursor-pointer"
                      >
                        Upload Logo
                      </button>
                      {brandingSettings.logoDataUrl && (
                        <img
                          src={brandingSettings.logoDataUrl}
                          alt="Logo preview"
                          className="w-8 h-8 rounded object-cover border border-slate-600"
                        />
                      )}
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleLogoUpload(f);
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={brandingSettings.showCta}
                    onChange={(e) =>
                      onChangeBranding({ ...brandingSettings, showCta: e.target.checked })
                    }
                  />
                  <span>Tampilkan badge CTA di layar & hasil rekaman video</span>
                </label>
              </div>
            </div>
          )}

          {tab === 'plugins' && (
            <div className="space-y-4">
              {/* #34 Theme Pack .zip */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Theme Pack Pluggable (.zip)
                  </div>
                  <button
                    type="button"
                    onClick={() => packInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200 text-xs font-bold hover:bg-sky-500/30 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import Pack .zip</span>
                  </button>
                  <input
                    ref={packInputRef}
                    type="file"
                    accept=".zip,application/zip"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onImportThemePackZip(f);
                      e.target.value = '';
                    }}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {THEME_PACK_DEFS.map((pack) => (
                    <div
                      key={pack.id}
                      className="p-3 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: pack.accent }}
                        />
                        <div className="text-xs font-bold text-slate-100">{pack.name}</div>
                      </div>
                      <div className="text-[11px] text-slate-400">{pack.subtitle}</div>
                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onApplyThemePack(pack)}
                          className="flex-1 px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                        >
                          Terapkan
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportThemePackZip(pack.id)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-semibold cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>.zip</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* #37 Runtime Drop-In Plugins */}
              <div className="p-3.5 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      Drop-In Plugin Runtime (<span className="normal-case font-mono">/plugins/index.json</span>)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Taruh file <code>.glb/.zip</code> di <code>public/plugins/objects/</code> atau{' '}
                      <code>.json</code> di <code>public/plugins/maps/</code>.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshRuntimePlugins}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh</span>
                  </button>
                </div>

                {runtimePlugins.objects.length === 0 && runtimePlugins.maps.length === 0 ? (
                  <div className="text-[11px] text-slate-400 p-3 rounded-md border border-dashed border-slate-700 text-center">
                    Terdeteksi 0 plugin runtime eksternal (45 objek &amp; 8 peta bawaan sudah aktif).
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {[...runtimePlugins.objects, ...runtimePlugins.maps].map((entry) => (
                      <div
                        key={`${entry.kind}:${entry.file}`}
                        className="flex items-center justify-between px-3 py-2 rounded-md bg-slate-800/80 border border-slate-700/60 text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-100">{entry.file}</span>
                          <span className="ml-2 text-[10px] uppercase text-sky-300">
                            {entry.kind}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onLoadRuntimePlugin(entry)}
                          className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                        >
                          Muat
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ToggleCard({
  title,
  desc,
  active,
  onClick,
}: {
  title: string;
  desc: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
        active
          ? 'bg-amber-500/15 border-amber-400/60 text-slate-100'
          : 'bg-slate-900/70 border-slate-700/50 text-slate-200 hover:border-slate-500'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-bold">{title}</div>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
            active ? 'bg-amber-500 text-slate-950' : 'bg-slate-700 text-slate-300'
          }`}
        >
          {active ? 'ON' : 'OFF'}
        </span>
      </div>
      <div className="text-[11px] text-slate-400 mt-1">{desc}</div>
    </button>
  );
}
