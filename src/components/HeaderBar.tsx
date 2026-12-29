import {
  Info,
  Play,
  Radio,
  RotateCcw,
  Save,
  FolderOpen,
  SlidersHorizontal,
  ArrowLeft,
  LayoutGrid,
  Sparkles,
} from 'lucide-react';
import type { AppMode } from '../sim/types.ts';
import { PWAInstallButton } from './PWAControls.tsx';

interface HeaderBarProps {
  mode: AppMode;
  mapName: string;
  visualOpen: boolean;
  onToggleVisual: () => void;
  onOpenLive: () => void;
  onOpenPro: () => void;
  onOpenInfo: () => void;
  onQuickSave: () => void;
  onOpenSaveMap: () => void;
  onResetMap: () => void;
  onResetLayout: () => void;
  onToggleMode: () => void;
}

export function HeaderBar({
  mode,
  mapName,
  visualOpen,
  onToggleVisual,
  onOpenLive,
  onOpenPro,
  onOpenInfo,
  onQuickSave,
  onOpenSaveMap,
  onResetMap,
  onResetLayout,
  onToggleMode,
}: HeaderBarProps) {
  return (
    <header
      className="fixed top-3 left-3 z-30 flex items-center gap-1.5 flex-nowrap max-w-[calc(100vw-460px)] pointer-events-auto"
      aria-label="Bar Utama FLOW-ANIMATION"
    >
      {/* Brand Lockup */}
      <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#0d131c]/92 border border-slate-500/25 shadow-lg">
        <div className="w-7 h-7 rounded-md bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-xs tracking-tight shrink-0">
          FA
        </div>
        <div className="leading-tight pr-1 min-w-0">
          <div className="text-[13px] font-bold text-slate-100 whitespace-nowrap tracking-tight">
            FLOW-ANIMATION
          </div>
          <div className="text-[10px] font-mono-num uppercase tracking-wider text-amber-400 whitespace-nowrap truncate max-w-[165px]">
            {mode === 'editor' ? 'KONSTRUKSI' : 'SIMULASI'} · {mapName}
          </div>
        </div>
      </div>

      {/* Primary Toolbar Actions */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0d131c]/92 border border-slate-500/25 shadow-lg">
        <button
          type="button"
          onClick={onOpenInfo}
          title="Panduan Shortcut & Mouse"
          aria-label="Info Panduan"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-200 hover:bg-slate-700/60 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Info className="w-3.5 h-3.5 text-sky-400" />
          <span className="hidden sm:inline">Info</span>
        </button>

        <button
          type="button"
          onClick={onToggleVisual}
          title="Pengaturan Kamera & Visual Studio"
          aria-label="Visual Studio"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            visualOpen
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'text-slate-200 hover:bg-slate-700/60'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden md:inline">Visual</span>
        </button>

        <button
          type="button"
          onClick={onOpenLive}
          title="Studio Live YouTube Kids (OBS Clean Feed)"
          aria-label="Studio Live"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Radio className="w-3.5 h-3.5 text-rose-400" />
          <span>Live</span>
        </button>

        <button
          type="button"
          onClick={onOpenPro}
          title="Pro Studio: Edukasi Global, Cerita, Batch Shorts, Chat & Theme Pack"
          aria-label="Pro Studio"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Pro</span>
        </button>

        <PWAInstallButton />

        {mode === 'editor' && (
          <>
            <div className="w-px h-5 bg-slate-600/40 mx-0.5" />
            <button
              type="button"
              onClick={onQuickSave}
              title="Simpan Cepat ke Penyimpanan Lokal"
              aria-label="Simpan Cepat"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-200 hover:bg-slate-700/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden lg:inline">Simpan</span>
            </button>

            <button
              type="button"
              onClick={onOpenSaveMap}
              title="Simpan / Kelola Slot Peta"
              aria-label="Simpan Peta"
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium text-slate-200 hover:bg-slate-700/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden 2xl:inline">Simpan Peta</span>
            </button>

            <button
              type="button"
              onClick={onResetMap}
              title="Reset Peta ke Bawaan"
              aria-label="Reset Peta"
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:bg-red-500/20 hover:text-red-300 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onResetLayout}
              title="Susun Ulang Tata Letak Panel"
              aria-label="Susun Ulang Panel"
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:bg-slate-700/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        <div className="w-px h-5 bg-slate-600/40 mx-0.5" />
        <button
          type="button"
          data-start="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMode();
          }}
          aria-label={mode === 'editor' ? 'Mulai Simulasi' : 'Kembali ke Editor'}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-bold tracking-wide transition-colors whitespace-nowrap cursor-pointer ${
            mode === 'editor'
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
          }`}
        >
          {mode === 'editor' ? (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Mulai</span>
            </>
          ) : (
            <>
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Editor</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
