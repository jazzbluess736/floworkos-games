import { useState } from 'react';
import {
  Eye,
  EyeOff,
  Film,
  Layers,
  Music2,
  Square,
  Video,
  Volume2,
  VolumeX,
  Gauge,
  Image as ImageIcon,
  Leaf,
} from 'lucide-react';
import type { PanelVisibility, QualityLevel, RecordResolution } from '../sim/types.ts';
import { OfflineIndicator } from './PWAControls.tsx';

interface TopRightControlsProps {
  quality: QualityLevel;
  muted: boolean;
  uiHidden: boolean;
  isRecordingVideo: boolean;
  recordAspect: '16:9' | '9:16';
  recordResolution: RecordResolution;
  clipCount: number;
  visibility: PanelVisibility;
  audioOpen: boolean;
  ecoMode: boolean;
  onToggleEco: () => void;
  onCycleQuality: () => void;
  onToggleMute: () => void;
  onToggleAudioPanel: () => void;
  onToggleHideUi: () => void;
  onToggleVisibility: (key: keyof PanelVisibility) => void;
  onToggleRecordVideo: () => void;
  onChangeAspect: (aspect: '16:9' | '9:16') => void;
  onChangeResolution: (res: RecordResolution) => void;
  onOpenClips: () => void;
  onOpenThumbnailStudio?: () => void;
}

const QUALITY_LABEL: Record<QualityLevel, string> = {
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
};

export function TopRightControls({
  quality,
  muted,
  uiHidden,
  isRecordingVideo,
  recordAspect,
  recordResolution,
  clipCount,
  visibility,
  audioOpen,
  ecoMode,
  onToggleEco,
  onCycleQuality,
  onToggleMute,
  onToggleAudioPanel,
  onToggleHideUi,
  onToggleVisibility,
  onToggleRecordVideo,
  onChangeAspect,
  onChangeResolution,
  onOpenClips,
  onOpenThumbnailStudio,
}: TopRightControlsProps) {
  const [visMenuOpen, setVisMenuOpen] = useState(false);

  if (uiHidden) {
    return (
      <button
        type="button"
        onClick={onToggleHideUi}
        title="Tampilkan Antarmuka (H)"
        aria-label="Tampilkan Antarmuka"
        className="fixed top-3 right-3 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d131c]/80 border border-slate-500/30 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer pointer-events-auto"
      >
        <Eye className="w-3.5 h-3.5 text-amber-400" />
        <span>Tampil (H)</span>
      </button>
    );
  }

  return (
    <div className="fixed top-3 right-3 z-30 flex items-center gap-1.5 pointer-events-auto">
      {/* Video Recorder Bar */}
      <div className="hidden sm:flex items-center gap-1 p-1 rounded-lg bg-[#0d131c]/92 border border-slate-500/25 shadow-lg">
        <select
          value={recordResolution}
          disabled={isRecordingVideo}
          onChange={(e) => onChangeResolution(e.target.value as RecordResolution)}
          aria-label="Resolusi Video"
          title="Resolusi Rekam Video (1080p / 2K / 4K)"
          className="px-1.5 py-1 rounded-md bg-slate-800/90 border border-slate-600/40 text-[11px] font-mono-num font-bold text-amber-300 cursor-pointer disabled:opacity-50"
        >
          <option value="1080p">1080p</option>
          <option value="2k">2K</option>
          <option value="4k">4K</option>
        </select>
        <button
          type="button"
          onClick={() => onChangeAspect(recordAspect === '16:9' ? '9:16' : '16:9')}
          title="Rasio Bingkai Rekam Video"
          aria-label="Rasio Video"
          className="px-2 py-1.5 rounded-md text-[11px] font-mono-num font-semibold text-slate-300 hover:bg-slate-700/60 cursor-pointer whitespace-nowrap"
        >
          {recordAspect}
        </button>
        <button
          type="button"
          onClick={onToggleRecordVideo}
          title={isRecordingVideo ? 'Stop Rekam Video' : 'Rekam Video Kanvas (WebM)'}
          aria-label={isRecordingVideo ? 'Stop Rekam Video' : 'Rekam Video'}
          className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
            isRecordingVideo
              ? 'bg-red-600 text-white hover:bg-red-500'
              : 'text-slate-200 hover:bg-slate-700/60'
          }`}
        >
          {isRecordingVideo ? (
            <>
              <Square className="w-3 h-3 fill-current" />
              <span>Stop</span>
            </>
          ) : (
            <Video className="w-3.5 h-3.5 text-rose-400" />
          )}
        </button>
        {onOpenThumbnailStudio && (
          <button
            type="button"
            onClick={onOpenThumbnailStudio}
            title="Auto-Thumbnail & Metadata YouTube"
            aria-label="Auto-Thumbnail YouTube"
            className="flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-bold text-amber-300 hover:bg-slate-700/60 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Thumb</span>
          </button>
        )}
        {clipCount > 0 && (
          <button
            type="button"
            onClick={onOpenClips}
            title="Daftar Rekaman Video"
            aria-label="Daftar Rekaman"
            className="flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-mono-num text-amber-300 hover:bg-slate-700/60 cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" />
            <span>{clipCount}</span>
          </button>
        )}
      </div>

      {/* Main Utility Icons */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0d131c]/92 border border-slate-500/25 shadow-lg relative">
        <button
          type="button"
          onClick={onToggleEco}
          title={ecoMode ? 'Mode Hemat GPU Aktif (Klik untuk Normal)' : 'Aktifkan Mode Hemat GPU untuk Live Panjang'}
          aria-label="Mode Hemat GPU"
          className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
            ecoMode
              ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
              : 'text-slate-300 hover:bg-slate-700/60'
          }`}
        >
          <Leaf className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden xl:inline">{ecoMode ? 'Eco' : 'Eco'}</span>
        </button>

        <button
          type="button"
          onClick={onCycleQuality}
          title={`Kualitas Grafis: ${QUALITY_LABEL[quality]}`}
          aria-label="Kualitas Grafis"
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium text-slate-200 hover:bg-slate-700/60 cursor-pointer whitespace-nowrap"
        >
          <Gauge className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden md:inline">{QUALITY_LABEL[quality]}</span>
        </button>

        <button
          type="button"
          onClick={() => setVisMenuOpen((v) => !v)}
          title="Atur Bagian Antarmuka yang Tampil"
          aria-label="Atur Tampilan Panel"
          className={`p-1.5 rounded-md cursor-pointer transition-colors ${
            visMenuOpen ? 'bg-slate-700 text-amber-300' : 'text-slate-200 hover:bg-slate-700/60'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
          aria-label={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
          className="p-1.5 rounded-md text-slate-200 hover:bg-slate-700/60 cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5 text-red-400" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-sky-400" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleAudioPanel}
          title="Panel Audio & Musik Playlist"
          aria-label="Audio & Musik"
          className={`p-1.5 rounded-md cursor-pointer transition-colors ${
            audioOpen ? 'bg-amber-500/20 text-amber-300' : 'text-slate-200 hover:bg-slate-700/60'
          }`}
        >
          <Music2 className="w-3.5 h-3.5 text-amber-400" />
        </button>

        <button
          type="button"
          onClick={onToggleHideUi}
          title="Sembunyikan Antarmuka (H)"
          aria-label="Sembunyikan Antarmuka"
          className="p-1.5 rounded-md text-slate-200 hover:bg-slate-700/60 cursor-pointer"
        >
          <EyeOff className="w-3.5 h-3.5" />
        </button>

        {visMenuOpen && (
          <div className="absolute right-0 top-11 w-48 p-2 rounded-lg bg-[#101722] border border-slate-500/30 shadow-xl space-y-1">
            <div className="text-[10px] font-mono-num uppercase tracking-wider text-slate-400 px-1.5 pb-1">
              Tampilkan Bagian
            </div>
            {(
              [
                ['header', 'Header Utama'],
                ['dock', 'Menu Bawah (Dock)'],
                ['inspector', 'Inspector Objek'],
                ['runPanel', 'Panel RUN Lintasan'],
                ['hud', 'HUD Kendaraan'],
                ['controls', 'Kontrol Layar'],
              ] as [keyof PanelVisibility, string][]
            ).map(([k, label]) => (
              <label
                key={k}
                className="flex items-center justify-between px-1.5 py-1 rounded text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={visibility[k]}
                  onChange={() => onToggleVisibility(k)}
                  className="accent-amber-500 cursor-pointer"
                />
              </label>
            ))}
          </div>
        )}
      </div>
      <OfflineIndicator />
    </div>
  );
}
