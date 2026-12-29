import { useEffect, useState } from 'react';
import { Radio, RefreshCw, Sparkles, Wrench, ArrowLeft } from 'lucide-react';
import { KIDS_LIVE_PRESETS } from '../sim/kidsPresets.ts';
import type { KidsPresetId, LiveStudioSettings } from '../sim/types.ts';

export const OPERATOR_CHANNEL_NAME = 'terradrive_operator_v1';

export type OperatorCommand =
  | { type: 'toggle_live'; active?: boolean }
  | { type: 'load_preset'; id: KidsPresetId }
  | { type: 'update_settings'; patch: Partial<LiveStudioSettings> }
  | { type: 'reset_destructibles' }
  | { type: 'repair_vehicles' }
  | { type: 'ping_state' };

export interface OperatorStateSnapshot {
  liveActive: boolean;
  banner: string;
  autoCamera: boolean;
  autoDayNight: boolean;
  eduLanguage: LiveStudioSettings['eduLanguage'];
  visualTheme: LiveStudioSettings['visualTheme'];
  gateCount: number;
  damagePct: number;
  mapName: string;
}

export function RemoteOperatorView({ onReturnToStudio }: { onReturnToStudio: () => void }) {
  const [state, setState] = useState<OperatorStateSnapshot>({
    liveActive: false,
    banner: '',
    autoCamera: true,
    autoDayNight: false,
    eduLanguage: 'bilingual',
    visualTheme: 'default',
    gateCount: 0,
    damagePct: 0,
    mapName: 'Padang Rumput',
  });
  const [bannerDraft, setBannerDraft] = useState('');
  const [lastAck, setLastAck] = useState<string>('Menunggu tab layar siaran...');

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') {
      setLastAck('Browser tidak mendukung BroadcastChannel.');
      return;
    }
    const ch = new BroadcastChannel(OPERATOR_CHANNEL_NAME);
    ch.onmessage = (ev) => {
      const msg = ev.data as { type?: string; payload?: OperatorStateSnapshot };
      if (msg?.type === 'state_sync' && msg.payload) {
        setState(msg.payload);
        setBannerDraft((prev) => (prev === '' ? msg.payload!.banner : prev));
        setLastAck(`Terhubung · Peta: ${msg.payload.mapName}`);
      }
    };
    ch.postMessage({ type: 'ping_state' } as OperatorCommand);
    return () => ch.close();
  }, []);

  const send = (cmd: OperatorCommand, note?: string) => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(OPERATOR_CHANNEL_NAME);
    ch.postMessage(cmd);
    ch.close();
    if (note) setLastAck(`Perintah terkirim: ${note}`);
  };

  return (
    <div className="min-h-screen bg-[#0a0f18] text-slate-100 p-4 sm:p-6">
      <div className="max-w-xl mx-auto space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
          <div className="flex items-center gap-2">
            <Radio className={`w-5 h-5 ${state.liveActive ? 'text-rose-400' : 'text-slate-400'}`} />
            <div>
              <h1 className="text-base font-extrabold">Remote Panel Operator</h1>
              <p className="text-xs text-slate-400">{lastAck}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onReturnToStudio}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Studio
          </button>
        </div>

        {/* Status Card */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-700/60">
            <div className="text-[10px] uppercase text-slate-400">Status OBS</div>
            <div className={`text-sm font-extrabold ${state.liveActive ? 'text-rose-400' : 'text-emerald-300'}`}>
              {state.liveActive ? 'LIVE' : 'EDITOR'}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-700/60">
            <div className="text-[10px] uppercase text-slate-400">Gerbang Hitung</div>
            <div className="text-sm font-extrabold font-mono-num text-amber-300">★ {state.gateCount}</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-700/60">
            <div className="text-[10px] uppercase text-slate-400">Kerusakan Mobil</div>
            <div className="text-sm font-extrabold font-mono-num text-sky-300">{state.damagePct}%</div>
          </div>
        </div>

        {/* Main Actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => send({ type: 'toggle_live' }, 'Toggle Mode Live')}
            className={`py-2.5 rounded-lg font-extrabold text-xs cursor-pointer ${
              state.liveActive
                ? 'bg-slate-700 hover:bg-slate-600 text-white'
                : 'bg-rose-500 hover:bg-rose-400 text-white'
            }`}
          >
            {state.liveActive ? 'Keluar Mode Live' : 'Mulai Mode Live (OBS)'}
          </button>
          <button
            type="button"
            onClick={() => send({ type: 'update_settings', patch: { autoCamera: !state.autoCamera } }, 'Auto-Camera')}
            className={`py-2.5 rounded-lg font-bold text-xs border cursor-pointer ${
              state.autoCamera
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-slate-800 border-slate-600 text-slate-300'
            }`}
          >
            Auto-Camera: {state.autoCamera ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => send({ type: 'reset_destructibles' }, 'Reset Peti & Cone')}
            className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-bold text-amber-200 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset Peti &amp; Bola
          </button>
          <button
            type="button"
            onClick={() => send({ type: 'repair_vehicles' }, 'Perbaiki Kendaraan')}
            className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-xs font-bold text-sky-200 cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5" /> Perbaiki Mobil Penyok
          </button>
        </div>

        {/* Presets */}
        <div className="space-y-2 p-3 rounded-xl bg-slate-900/80 border border-slate-700/60">
          <div className="text-[11px] uppercase tracking-wider font-bold text-amber-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Ganti Preset Konten Anak (Real-Time)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {KIDS_LIVE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => send({ type: 'load_preset', id: p.id }, p.title)}
                className="text-left p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/50 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.accent }} />
                  <span className="text-xs font-bold">{p.title}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Live Banner Edit */}
        <div className="space-y-2 p-3 rounded-xl bg-slate-900/80 border border-slate-700/60">
          <div className="text-xs font-bold text-slate-200">Judul Acara / Banner Live</div>
          <div className="flex gap-2">
            <input
              type="text"
              value={bannerDraft}
              onChange={(e) => setBannerDraft(e.target.value)}
              placeholder="Misal: Belajar Warna & Kendaraan"
              className="flex-1 px-2.5 py-1.5 rounded bg-slate-800 border border-slate-600/60 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => send({ type: 'update_settings', patch: { showTitleBanner: bannerDraft } }, 'Update Banner')}
              className="px-4 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
            >
              Terapkan
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => send({ type: 'update_settings', patch: { autoDayNight: !state.autoDayNight } }, 'Auto Siang-Malam')}
              className="py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-[11px] font-semibold cursor-pointer"
            >
              Siang-Malam: {state.autoDayNight ? 'ON' : 'OFF'}
            </button>
            <select
              value={state.visualTheme}
              onChange={(e) =>
                send(
                  { type: 'update_settings', patch: { visualTheme: e.target.value as LiveStudioSettings['visualTheme'] } },
                  'Tema Visual',
                )
              }
              className="px-2 py-1.5 rounded bg-slate-800 border border-slate-600/50 text-[11px]"
            >
              <option value="default">Tema: Standar</option>
              <option value="sunny">Tema: Sunny Cartoon</option>
              <option value="pastel">Tema: Pastel Morning</option>
              <option value="golden">Tema: Golden Playground</option>
            </select>
          </div>
        </div>
        <p className="text-[11px] text-slate-400">
          Buka alamat yang sama dengan akhiran <code className="text-amber-300">#operator</code> di jendela browser kedua / monitor samping agar semua perubahan berjalan tanpa terlihat di tangkapan OBS.
        </p>
      </div>
    </div>
  );
}
