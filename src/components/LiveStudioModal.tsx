import { useRef, useState } from 'react';
import { Camera, Check, Copy, ImagePlus, Music2, Radio, Sparkles, Star, Trash2, X } from 'lucide-react';
import type {
  EduLanguage,
  KidsPresetId,
  LiveStudioSettings,
  SceneObject,
} from '../sim/types.ts';
import { KIDS_LIVE_PRESETS } from '../sim/kidsPresets.ts';
import { formatEduCardCombined } from '../sim/edu.ts';

interface LiveStudioModalProps {
  settings: LiveStudioSettings;
  onUpdate: (patch: Partial<LiveStudioSettings>) => void;
  onLoadKidsPreset: (id: KidsPresetId) => void;
  onStartLiveMode: () => void;
  onCaptureThumbnail1080: () => void;
  onOpenAudio: () => void;
  onClose: () => void;
}

export function LiveStudioModal({
  settings,
  onUpdate,
  onLoadKidsPreset,
  onStartLiveMode,
  onCaptureThumbnail1080,
  onOpenAudio,
  onClose,
}: LiveStudioModalProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [copiedRemote, setCopiedRemote] = useState(false);

  const handleCopyRemoteUrl = () => {
    const base = window.location.href.split('#')[0];
    const url = `${base}#operator`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedRemote(true);
    window.setTimeout(() => setCopiedRemote(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto studio-scroll rounded-xl bg-[#0d131d] border border-slate-500/40 shadow-2xl p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-rose-400" />
            <h2 className="text-sm font-bold text-slate-100">Studio Live YouTube Kids (OBS Clean Feed)</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1-Click Kids Presets */}
        <div className="space-y-2">
          <div className="text-[11px] uppercase tracking-wider font-semibold text-amber-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Preset Konten Anak (1 Klik Langsung Jalan)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {KIDS_LIVE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onLoadKidsPreset(p.id)}
                className="text-left p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-600/40 hover:border-amber-400/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.accent }} />
                  <span className="text-xs font-bold text-slate-100">{p.title}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{p.subtitle}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Automation & Broadcast Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-700/60">
          <div className="space-y-2 p-2.5 rounded-lg bg-slate-900/70 border border-slate-700/50">
            <div className="text-[11px] font-bold text-slate-200">Kamera &amp; Lingkungan Otomatis</div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Auto-Camera Director</span>
              <input
                type="checkbox"
                checked={settings.autoCamera}
                onChange={(e) => onUpdate({ autoCamera: e.target.checked })}
                className="accent-emerald-500"
              />
            </label>
            {settings.autoCamera && (
              <label className="block text-[11px] text-slate-400">
                <div className="flex justify-between">
                  <span>Interval ganti sudut</span>
                  <span className="font-mono-num text-amber-300">{settings.camIntervalSec} dtk</span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={20}
                  step={1}
                  value={settings.camIntervalSec}
                  onChange={(e) => onUpdate({ camIntervalSec: Number(e.target.value) })}
                  className="w-full studio-range"
                />
              </label>
            )}

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Rotasi Siang → Malam</span>
              <input
                type="checkbox"
                checked={settings.autoDayNight}
                onChange={(e) => onUpdate({ autoDayNight: e.target.checked })}
                className="accent-emerald-500"
              />
            </label>
            {settings.autoDayNight && (
              <select
                value={settings.dayCycleMin}
                onChange={(e) => onUpdate({ dayCycleMin: Number(e.target.value) })}
                className="w-full px-2 py-1 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-200"
              >
                <option value={5}>1 siklus = 5 menit</option>
                <option value={15}>1 siklus = 15 menit</option>
                <option value={30}>1 siklus = 30 menit</option>
              </select>
            )}

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Auto-Reset Peti &amp; Cone</span>
              <input
                type="checkbox"
                checked={settings.autoResetDestructibles}
                onChange={(e) => onUpdate({ autoResetDestructibles: e.target.checked })}
                className="accent-emerald-500"
              />
            </label>
            {settings.autoResetDestructibles && (
              <label className="block text-[11px] text-slate-400">
                <div className="flex justify-between">
                  <span>Pulih otomatis tiap</span>
                  <span className="font-mono-num text-amber-300">{settings.resetIntervalSec} dtk</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={30}
                  step={1}
                  value={settings.resetIntervalSec}
                  onChange={(e) => onUpdate({ resetIntervalSec: Number(e.target.value) })}
                  className="w-full studio-range"
                />
              </label>
            )}

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Auto-Scene Rotation</span>
              <input
                type="checkbox"
                checked={settings.autoSceneRotation}
                onChange={(e) => onUpdate({ autoSceneRotation: e.target.checked })}
                className="accent-emerald-500"
              />
            </label>
            {settings.autoSceneRotation && (
              <select
                value={settings.sceneIntervalMin}
                onChange={(e) => onUpdate({ sceneIntervalMin: Number(e.target.value) })}
                className="w-full px-2 py-1 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-200"
              >
                <option value={5}>Ganti preset tiap 5 menit</option>
                <option value={15}>Ganti preset tiap 15 menit</option>
                <option value={30}>Ganti preset tiap 30 menit</option>
              </select>
            )}

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Anti-Stuck &amp; Auto-Respawn</span>
              <input
                type="checkbox"
                checked={settings.antiStuck}
                onChange={(e) => onUpdate({ antiStuck: e.target.checked })}
                className="accent-emerald-500"
              />
            </label>
          </div>

          <div className="space-y-2 p-2.5 rounded-lg bg-slate-900/70 border border-slate-700/50">
            <div className="text-[11px] font-bold text-slate-200">Tampilan &amp; Edukasi Anak</div>

            <label className="block text-[11px] text-slate-300 space-y-1">
              <span>Rasio Siaran OBS</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['16:9', '9:16'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onUpdate({ aspect: r })}
                    className={`py-1 rounded border text-xs font-mono-num font-bold cursor-pointer ${
                      settings.aspect === r
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-800 border-slate-600 text-slate-300'
                    }`}
                  >
                    {r} {r === '16:9' ? '(YouTube)' : '(Shorts)'}
                  </button>
                ))}
              </div>
            </label>

            <label className="block text-[11px] text-slate-300 space-y-1">
              <span>Kartu Edukasi (Nama &amp; Warna)</span>
              <select
                value={settings.eduLanguage}
                onChange={(e) => onUpdate({ eduLanguage: e.target.value as EduLanguage })}
                className="w-full px-2 py-1.5 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-200"
              >
                <option value="off">Mati</option>
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
                <option value="bilingual">Bilingual (ID / EN)</option>
              </select>
            </label>

            <label className="block text-[11px] text-slate-300 space-y-1">
              <span>Tema Visual Ceria</span>
              <select
                value={settings.visualTheme}
                onChange={(e) => onUpdate({ visualTheme: e.target.value as LiveStudioSettings['visualTheme'] })}
                className="w-full px-2 py-1.5 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-200"
              >
                <option value="default">Standar Natural</option>
                <option value="sunny">Sunny Cartoon (Cerah Kontras)</option>
                <option value="pastel">Pastel Morning (Lembut)</option>
                <option value="golden">Golden Playground (Hangat)</option>
              </select>
            </label>

            <label className="block text-[11px] text-slate-300 space-y-1">
              <span>Judul Acara / Banner (Opsional)</span>
              <input
                type="text"
                value={settings.showTitleBanner}
                onChange={(e) => onUpdate({ showTitleBanner: e.target.value })}
                placeholder="Misal: Belajar Warna & Kendaraan"
                className="w-full px-2 py-1 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-100"
              />
            </label>

            <label className="block text-[11px] text-slate-300 space-y-1">
              <span>Watermark Channel (Opsional)</span>
              <input
                type="text"
                value={settings.brandWatermark}
                onChange={(e) => onUpdate({ brandWatermark: e.target.value })}
                placeholder="Misal: @ChannelAnakCeria"
                className="w-full px-2 py-1 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-100"
              />
            </label>

            <div className="space-y-1 pt-1">
              <div className="text-[11px] text-slate-300">Logo PNG Transparan (Brand Kit)</div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file || file.size > 1_500_000) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      onUpdate({ brandLogoDataUrl: reader.result });
                    }
                  };
                  reader.readAsDataURL(file);
                }}
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-[11px] font-semibold text-slate-200 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-emerald-400" />
                  {settings.brandLogoDataUrl ? 'Ganti Logo PNG' : 'Upload Logo PNG'}
                </button>
                {settings.brandLogoDataUrl && (
                  <>
                    <img
                      src={settings.brandLogoDataUrl}
                      alt="Logo Channel"
                      className="w-8 h-8 rounded object-contain bg-slate-950 border border-slate-600/60"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdate({ brandLogoDataUrl: undefined })}
                      title="Hapus Logo"
                      className="p-1.5 rounded bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-700/60">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCaptureThumbnail1080}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-sky-400" /> Thumbnail 1080p
            </button>
            <button
              type="button"
              onClick={onOpenAudio}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <Music2 className="w-3.5 h-3.5 text-amber-400" /> Atur Musik
            </button>
            <button
              type="button"
              onClick={handleCopyRemoteUrl}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              {copiedRemote ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Link Disalin!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-violet-400" /> Remote #operator
                </>
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={onStartLiveMode}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-xs font-extrabold text-white cursor-pointer"
          >
            <Radio className="w-4 h-4" /> Mulai Mode Live (L)
          </button>
        </div>

        <p className="text-[11px] text-slate-400">
          Pintasan saat live: <kbd className="px-1 rounded bg-slate-800 text-amber-300">L</kbd> keluar/masuk Mode Live ·{' '}
          <kbd className="px-1 rounded bg-slate-800 text-amber-300">1–4</kbd> ganti Preset Anak ·{' '}
          <kbd className="px-1 rounded bg-slate-800 text-amber-300">O</kbd> buka pengaturan operator.
        </p>
      </div>
    </div>
  );
}

interface LiveOverlaysProps {
  settings: LiveStudioSettings;
  focusedObj: SceneObject | null;
  gateCount: number;
  nowPlayingTitle: string | null;
  onExitLive: () => void;
  onOpenOperator: () => void;
}

export function LiveOverlays({
  settings,
  focusedObj,
  gateCount,
  nowPlayingTitle,
  onExitLive,
  onOpenOperator,
}: LiveOverlaysProps) {
  const edu = focusedObj ? formatEduCardCombined(focusedObj, settings.eduLanguage) : null;

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      {/* 9:16 vertical crop guides for YouTube Shorts Live */}
      {settings.aspect === '9:16' && (
        <div className="absolute inset-0 flex justify-between">
          <div className="h-full bg-black/80" style={{ width: 'calc((100vw - 56.25vh) / 2)' }} />
          <div className="h-full bg-black/80" style={{ width: 'calc((100vw - 56.25vh) / 2)' }} />
        </div>
      )}

      {/* Optional Show Title Banner */}
      {settings.showTitleBanner.trim() && (
        <div className="absolute top-5 left-1/2 -translate-x-1/2 px-5 py-2 rounded-2xl bg-[#0d131c]/88 border-2 border-amber-400/70 shadow-xl">
          <span className="text-base sm:text-lg font-extrabold tracking-wide text-amber-200">
            {settings.showTitleBanner}
          </span>
        </div>
      )}

      {/* Optional Edu Card (Top-Left) */}
      {edu && (
        <div className="absolute top-5 left-5 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#0d131c]/88 border-2 border-white/25 shadow-2xl">
          <span
            className="w-7 h-7 rounded-full border-2 border-white shrink-0"
            style={{ backgroundColor: edu.colorDot }}
          />
          <div className="leading-tight">
            <div className="text-base sm:text-lg font-extrabold text-white tracking-wide">
              {edu.title}
            </div>
            <div className="text-xs font-bold tracking-wider text-amber-300">
              {edu.subtitle}
            </div>
          </div>
        </div>
      )}

      {/* Soft Counting Gate Badge (Top-Right) */}
      {gateCount > 0 && (
        <div className="absolute top-5 right-5 flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-lg shadow-xl border-2 border-white">
          <Star className="w-5 h-5 fill-slate-950" />
          <span className="font-mono-num">{gateCount}</span>
        </div>
      )}

      {/* Optional Brand Kit Logo PNG + Watermark (Bottom-Right) */}
      {(settings.brandLogoDataUrl || settings.brandWatermark.trim()) && (
        <div className="absolute bottom-5 right-5 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/55 border border-white/20">
          {settings.brandLogoDataUrl && (
            <img
              src={settings.brandLogoDataUrl}
              alt="Logo Channel"
              className="w-8 h-8 object-contain"
            />
          )}
          {settings.brandWatermark.trim() && (
            <span className="text-xs font-bold text-white/95">{settings.brandWatermark}</span>
          )}
        </div>
      )}

      {/* Optional Now Playing Track (Bottom-Left) */}
      {nowPlayingTitle && (
        <div className="absolute bottom-5 left-5 flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#0d131c]/82 border border-amber-400/40 text-xs font-semibold text-amber-100 shadow-lg">
          <Music2 className="w-3.5 h-3.5 text-amber-400" />
          <span className="max-w-[260px] truncate">Sedang diputar: {nowPlayingTitle}</span>
        </div>
      )}

      {/* Subtle hover-only exit/operator controls in bottom center */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 opacity-0 hover:opacity-100 transition-opacity pointer-events-auto">
        <button
          type="button"
          onClick={onOpenOperator}
          className="px-3 py-1 rounded-lg bg-slate-900/90 border border-slate-500/50 text-[11px] font-semibold text-slate-100 cursor-pointer"
        >
          Operator (O)
        </button>
        <button
          type="button"
          onClick={onExitLive}
          className="px-3 py-1 rounded-lg bg-rose-600/90 border border-rose-300/50 text-[11px] font-bold text-white cursor-pointer"
        >
          Keluar Live (L)
        </button>
      </div>
    </div>
  );
}
