import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Sparkles,
  X,
} from 'lucide-react';
import {
  GLOBAL_LANG_LIST,
  type GlobalLangCode,
} from '../sim/studioPro.ts';
import {
  THUMBNAIL_THEMES,
  drawYouTubeThumbnail,
  formatMetadataTextFile,
  generateYouTubeMetadata,
  type ThumbnailThemeId,
  type YouTubeMetadata,
} from '../sim/youtubeStudio.ts';

interface ThumbnailStudioModalProps {
  open: boolean;
  onClose: () => void;
  initialAspect: '16:9' | '9:16';
  initialFrameDataUrl?: string;
  initialMeta?: YouTubeMetadata | null;
  globalLang: GlobalLangCode;
  wordsRaw: string;
  presetName: string;
  channelName: string;
  hasBirthday: boolean;
  birthdayName: string;
  hasPlayground: boolean;
  onCaptureNewFrame: () => string | undefined;
  onToast: (msg: string) => void;
}

export function ThumbnailStudioModal({
  open,
  onClose,
  initialAspect,
  initialFrameDataUrl,
  initialMeta,
  globalLang,
  wordsRaw,
  presetName,
  channelName,
  hasBirthday,
  birthdayName,
  hasPlayground,
  onCaptureNewFrame,
  onToast,
}: ThumbnailStudioModalProps) {
  const [aspect, setAspect] = useState<'16:9' | '9:16'>(initialAspect);
  const [lang, setLang] = useState<GlobalLangCode>(initialMeta?.lang ?? globalLang);
  const [themeId, setThemeId] = useState<ThumbnailThemeId>('rainbow');
  const [showChannel, setShowChannel] = useState(true);
  const [frameUrl, setFrameUrl] = useState<string | undefined>(initialFrameDataUrl);
  const [meta, setMeta] = useState<YouTubeMetadata>(() =>
    initialMeta ??
    generateYouTubeMetadata({
      wordsRaw,
      lang: globalLang,
      aspect: initialAspect,
      presetName,
      channelName,
      hasBirthday,
      birthdayName,
      hasPlayground,
    }),
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceImgRef = useRef<HTMLImageElement | null>(null);

  // Sync incoming clip/state when modal opens
  useEffect(() => {
    if (!open) return;
    setAspect(initialAspect);
    setLang(initialMeta?.lang ?? globalLang);
    const freshFrame = initialFrameDataUrl || onCaptureNewFrame();
    setFrameUrl(freshFrame);
    setMeta(
      initialMeta ??
        generateYouTubeMetadata({
          wordsRaw,
          lang: globalLang,
          aspect: initialAspect,
          presetName,
          channelName,
          hasBirthday,
          birthdayName,
          hasPlayground,
        }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialFrameDataUrl, initialMeta, initialAspect]);

  // Render preview canvas whenever image, headline, badge, theme, or aspect changes
  useEffect(() => {
    if (!open) return;
    const render = (img: HTMLImageElement | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = aspect === '9:16' ? 1080 : 1280;
      const h = aspect === '9:16' ? 1920 : 720;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawYouTubeThumbnail(ctx, w, h, img, img?.naturalWidth ?? 0, img?.naturalHeight ?? 0, {
        aspect,
        headline: meta.thumbnailHeadline,
        badge: meta.thumbnailBadge,
        channelName,
        showChannel,
        themeId,
      });
    };

    if (!frameUrl) {
      sourceImgRef.current = null;
      render(null);
      return;
    }

    const img = new Image();
    img.onload = () => {
      sourceImgRef.current = img;
      render(img);
    };
    img.onerror = () => {
      sourceImgRef.current = null;
      render(null);
    };
    img.src = frameUrl;
  }, [open, frameUrl, aspect, meta.thumbnailHeadline, meta.thumbnailBadge, channelName, showChannel, themeId]);

  if (!open) return null;

  const regenerateMeta = (nextLang: GlobalLangCode, nextAspect: '16:9' | '9:16') => {
    setLang(nextLang);
    setAspect(nextAspect);
    setMeta(
      generateYouTubeMetadata({
        wordsRaw,
        lang: nextLang,
        aspect: nextAspect,
        presetName,
        channelName,
        hasBirthday,
        birthdayName,
        hasPlayground,
      }),
    );
  };

  const handleRecapture = () => {
    const next = onCaptureNewFrame();
    if (next) {
      setFrameUrl(next);
      onToast('Frame 3D baru diambil untuk thumbnail!');
    }
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const slug = (meta.thumbnailHeadline || 'flowkids-thumb')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thumbnail-${slug || 'flowkids'}-${aspect === '9:16' ? '9x16' : '16x9'}.png`;
    a.click();
    onToast('Thumbnail PNG siap upload berhasil diunduh!');
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([formatMetadataTextFile(meta)], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `youtube-metadata-${lang}-${aspect === '9:16' ? '9x16' : '16x9'}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    onToast('File metadata YouTube (.txt) berhasil diunduh!');
  };

  const copyText = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onToast(`${label} disalin ke clipboard!`);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      onToast(`Gagal menyalin ${label}.`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 pointer-events-auto"
      role="dialog"
      aria-label="Studio Auto-Thumbnail dan Metadata YouTube"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-xl bg-[#0d131c] border border-slate-500/35 shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/60 bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-amber-400 text-slate-950 flex items-center justify-center font-black">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">
                Auto-Thumbnail &amp; Metadata YouTube
              </h2>
              <p className="text-[11px] text-slate-400">
                Hasilkan PNG thumbnail tajam + judul, deskripsi &amp; tag ramah anak siap upload
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Studio Thumbnail"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto studio-scroll p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Live Thumbnail Preview */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="rounded-xl bg-[#070b12] border border-slate-700/60 p-3 flex items-center justify-center min-h-[280px]">
              <canvas
                ref={canvasRef}
                data-testid="thumbnail-preview-canvas"
                className={`rounded-lg shadow-2xl border border-slate-600/40 object-contain ${
                  aspect === '9:16' ? 'max-h-[420px] w-auto' : 'w-full h-auto max-h-[380px]'
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRecapture}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-sky-400" />
                <span>Ambil Frame Baru</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Thumbnail PNG ({aspect === '9:16' ? '1080×1920' : '1280×720'})</span>
              </button>
              <div className="ml-auto flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg p-1">
                {(['16:9', '9:16'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => regenerateMeta(lang, ratio)}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      aspect === ratio
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            {/* Headline, Badge & Theme Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-900/70 border border-slate-700/50">
              <label className="text-xs space-y-1 block">
                <span className="text-slate-400">Teks Judul Thumbnail</span>
                <input
                  type="text"
                  value={meta.thumbnailHeadline}
                  onChange={(e) => setMeta((m) => ({ ...m, thumbnailHeadline: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 font-bold uppercase text-xs"
                />
              </label>
              <label className="text-xs space-y-1 block">
                <span className="text-slate-400">Label Badge Atas</span>
                <input
                  type="text"
                  value={meta.thumbnailBadge}
                  onChange={(e) => setMeta((m) => ({ ...m, thumbnailBadge: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 font-bold uppercase text-xs"
                />
              </label>
              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 mr-1">Tema:</span>
                  {THUMBNAIL_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setThemeId(t.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                        themeId === t.id
                          ? 'bg-slate-100 text-slate-950 border-white'
                          : 'bg-slate-800 text-slate-200 border-slate-600/50 hover:border-slate-400'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showChannel}
                    onChange={(e) => setShowChannel(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <span>Tampilkan nama channel</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right: YouTube Metadata Panel */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider">
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Metadata YouTube</span>
              </div>
              <div className="flex items-center gap-1">
                {GLOBAL_LANG_LIST.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => regenerateMeta(l.code, aspect)}
                    className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                      lang === l.code
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {l.flag}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-400">
                  Judul Video ({meta.title.length}/100)
                </span>
                <CopyBtn
                  active={copiedKey === 'title'}
                  onClick={() => copyText('title', meta.title, 'Judul')}
                  label="Salin"
                />
              </div>
              <textarea
                rows={2}
                maxLength={100}
                value={meta.title}
                onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
                className="w-full px-2.5 py-2 rounded-md bg-slate-800 border border-slate-600 text-xs font-semibold text-slate-100 leading-snug resize-none"
              />
            </div>

            <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-400">Deskripsi Video</span>
                <CopyBtn
                  active={copiedKey === 'desc'}
                  onClick={() => copyText('desc', meta.description, 'Deskripsi')}
                  label="Salin"
                />
              </div>
              <textarea
                rows={5}
                value={meta.description}
                onChange={(e) => setMeta((m) => ({ ...m, description: e.target.value }))}
                className="w-full px-2.5 py-2 rounded-md bg-slate-800 border border-slate-600 text-xs text-slate-200 leading-relaxed"
              />
            </div>

            <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-400">
                  Tag ({meta.tags.length})
                </span>
                <CopyBtn
                  active={copiedKey === 'tags'}
                  onClick={() => copyText('tags', meta.tags.join(', '), 'Tag')}
                  label="Salin Tag"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {meta.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-medium text-sky-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => copyText('all', formatMetadataTextFile(meta), 'Semua metadata')}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {copiedKey === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'all' ? 'Tersalin!' : 'Salin Semua'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>.TXT</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CopyBtn({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-[10px] font-bold text-slate-200 cursor-pointer"
    >
      {active ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
      <span>{active ? 'Disalin' : label}</span>
    </button>
  );
}
