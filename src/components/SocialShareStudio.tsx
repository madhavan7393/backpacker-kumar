import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Share2,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { playStampThud } from '../utils/sound';
import {
  canvasToPngBlob,
  copyCanvasImageToClipboard,
  getSiteOrigin,
  triggerCanvasDownload,
} from '../utils/storyCanvas';
import {
  exportAnimatedReelVideo,
  type VideoExportOptions,
} from '../utils/videoExporter';

export type ExportMode = 'card' | 'story' | 'reel';

interface SocialShareStudioProps {
  getSourceCanvas: () => HTMLCanvasElement | null;
  getExportCanvas: () => HTMLCanvasElement | null;
  reelOptions: Omit<VideoExportOptions, 'onProgress'>;
  defaultCaption: string;
  filenameBase: string;
  shareTitle: string;
  exportMode: ExportMode;
  onExportModeChange: (mode: ExportMode) => void;
  onFeedback: (msg: string) => void;
}

export const SocialShareStudio: React.FC<SocialShareStudioProps> = ({
  getSourceCanvas,
  getExportCanvas,
  reelOptions,
  defaultCaption,
  filenameBase,
  shareTitle,
  exportMode,
  onExportModeChange,
  onFeedback,
}) => {
  const [caption, setCaption] = useState(defaultCaption);
  const [isDirty, setIsDirty] = useState(false);
  const [copiedPhoto, setCopiedPhoto] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [renderingVideo, setRenderingVideo] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);

  const isMobileShareDevice =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(pointer: coarse)').matches));

  useEffect(() => {
    if (!isDirty) {
      setCaption(defaultCaption);
    }
  }, [defaultCaption, isDirty]);

  const resolvedFilename =
    exportMode === 'story' ? `${filenameBase}-story-9x16.png` : `${filenameBase}.png`;

  const renderAndDownloadReel = async (): Promise<File | null> => {
    const source = getSourceCanvas();
    if (!source || renderingVideo) return null;
    setRenderingVideo(true);
    setRenderProgress(0);
    try {
      const result = await exportAnimatedReelVideo(source, {
        ...reelOptions,
        onProgress: setRenderProgress,
      });
      const videoName = `${filenameBase}-reel.${result.extension}`;
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = videoName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      playStampThud();
      onFeedback(`Saved 10s HD Reel (.${result.extension.toUpperCase()})!`);
      return new File([result.blob], videoName, { type: result.mimeType });
    } catch (err) {
      onFeedback(
        err instanceof Error
          ? err.message
          : 'Could not render video in this browser — try 9:16 Story PNG!'
      );
      return null;
    } finally {
      setRenderingVideo(false);
      setRenderProgress(0);
    }
  };

  const handleDownload = async () => {
    if (exportMode === 'reel') {
      await renderAndDownloadReel();
      return;
    }
    const canvas = getExportCanvas();
    if (!canvas) return;
    playStampThud();
    triggerCanvasDownload(canvas, resolvedFilename);
    onFeedback(
      exportMode === 'story'
        ? 'Saved 9:16 Story PNG for IG & WhatsApp!'
        : 'Saved PNG collectible!'
    );
  };

  const handleCopyPhoto = async () => {
    const canvas = getExportCanvas();
    if (!canvas) return;
    const ok = await copyCanvasImageToClipboard(canvas);
    if (ok) {
      setCopiedPhoto(true);
      setTimeout(() => setCopiedPhoto(false), 2000);
      onFeedback('Photo copied! Paste (Ctrl/Cmd+V) into X, Facebook, WhatsApp or Telegram.');
    } else {
      triggerCanvasDownload(canvas, resolvedFilename);
      onFeedback('Clipboard image blocked by browser — saved PNG instead!');
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2000);
      onFeedback('Caption copied to clipboard!');
    } catch {
      onFeedback('Could not copy caption — select and copy manually.');
    }
  };

  const handleNativeShare = async () => {
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };

    if (exportMode === 'reel') {
      const source = getSourceCanvas();
      if (!source || renderingVideo) return;
      setRenderingVideo(true);
      setRenderProgress(0);
      try {
        const result = await exportAnimatedReelVideo(source, {
          ...reelOptions,
          onProgress: setRenderProgress,
        });
        const videoFile = new File(
          [result.blob],
          `${filenameBase}-reel.${result.extension}`,
          { type: result.mimeType }
        );
        if (
          isMobileShareDevice &&
          typeof nav.share === 'function' &&
          nav.canShare?.({ files: [videoFile] })
        ) {
          try {
            await nav.share({ files: [videoFile], title: shareTitle, text: caption });
            onFeedback('Shared Animated Reel!');
            return;
          } catch (err) {
            if ((err as Error)?.name === 'AbortError') return;
          }
        }
        const url = URL.createObjectURL(result.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = videoFile.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        await navigator.clipboard?.writeText(caption).catch(() => {});
        onFeedback('Saved Animated Reel & copied caption — ready for Reels/Shorts!');
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          onFeedback(
            err instanceof Error ? err.message : 'Could not render video in this browser.'
          );
        }
      } finally {
        setRenderingVideo(false);
        setRenderProgress(0);
      }
      return;
    }

    const canvas = getExportCanvas();
    if (!canvas) return;
    const blob = await canvasToPngBlob(canvas);
    if (!blob) return;

    const file = new File([blob], resolvedFilename, { type: 'image/png' });
    if (
      isMobileShareDevice &&
      typeof nav.share === 'function' &&
      nav.canShare?.({ files: [file] })
    ) {
      try {
        await nav.share({
          files: [file],
          title: shareTitle,
          text: caption,
        });
        onFeedback('Shared collectible!');
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    const copiedImg = await copyCanvasImageToClipboard(canvas);
    await navigator.clipboard?.writeText(caption).catch(() => {});
    if (copiedImg) {
      onFeedback('Photo copied! Paste directly into your social app, or use Save.');
    } else {
      triggerCanvasDownload(canvas, resolvedFilename);
      onFeedback('Saved PNG & copied caption! Ready to upload to Stories or feed.');
    }
  };

  const handlePlatformShare = async (
    platform: 'whatsapp' | 'telegram' | 'x' | 'facebook' | 'instagram'
  ) => {
    // Mobile: all platforms use the native OS Share Sheet with the actual file
    if (isMobileShareDevice) {
      await handleNativeShare();
      return;
    }

    // Desktop Video: render & save video + copy caption (never call navigator.share after 10s async render)
    if (exportMode === 'reel') {
      const videoFile = await renderAndDownloadReel();
      if (!videoFile) return;
      await navigator.clipboard?.writeText(caption).catch(() => {});
      if (platform === 'whatsapp') {
        window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, '_blank', 'noopener,noreferrer');
      } else if (platform === 'telegram') {
        window.open(
          `https://t.me/share/url?url=${encodeURIComponent(getSiteOrigin())}&text=${encodeURIComponent(caption)}`,
          '_blank',
          'noopener,noreferrer'
        );
      } else if (platform === 'x') {
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`, '_blank', 'noopener,noreferrer');
      } else if (platform === 'facebook') {
        window.open('https://www.facebook.com/', '_blank', 'noopener,noreferrer');
      }
      onFeedback('Video saved & caption copied — attach it in the opened app!');
      return;
    }

    const canvas = getExportCanvas();
    if (!canvas) return;

    // Desktop Photo/Story: open target synchronously inside click gesture (zero awaits before window.open)
    if (platform === 'instagram') {
      triggerCanvasDownload(canvas, resolvedFilename);
      navigator.clipboard?.writeText(caption).catch(() => {});
      onFeedback(
        exportMode === 'story'
          ? '9:16 Story saved & caption copied — upload to IG Story!'
          : 'Photo saved & caption copied — switch to 9:16 Story for IG!'
      );
      return;
    }

    if (platform === 'whatsapp') {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(caption)}`,
        '_blank',
        'noopener,noreferrer'
      );
    } else if (platform === 'telegram') {
      window.open(
        `https://t.me/share/url?url=${encodeURIComponent(getSiteOrigin())}&text=${encodeURIComponent(
          caption
        )}`,
        '_blank',
        'noopener,noreferrer'
      );
    } else if (platform === 'x') {
      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`,
        '_blank',
        'noopener,noreferrer'
      );
    } else if (platform === 'facebook') {
      navigator.clipboard?.writeText(caption).catch(() => {});
      window.open('https://www.facebook.com/', '_blank', 'noopener,noreferrer');
    }

    const copiedImg = await copyCanvasImageToClipboard(canvas);
    if (!copiedImg) {
      triggerCanvasDownload(canvas, resolvedFilename);
    }
    onFeedback(
      copiedImg
        ? 'Image copied! Press Ctrl/Cmd+V in the opened app to attach it.'
        : 'Image saved — attach it in the opened app!'
    );
  };

  return (
    <div className="h-full flex flex-col justify-between gap-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface p-3.5">
      {/* Export Format Switcher: Card PNG / 9:16 Story / Animated Reel */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1 font-label text-xs font-bold uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <Sparkles className="w-3.5 h-3.5 text-light-secondary dark:text-dark-secondary" />
          Export Format
        </span>
        <div className="inline-grid grid-cols-3 p-0.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface">
          <button
            type="button"
            onClick={() => onExportModeChange('card')}
            className={`px-2.5 py-1 rounded-full font-label text-[11px] font-bold cursor-pointer transition-colors ${
              exportMode === 'card'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface dark:text-dark-on-surface hover:bg-sand-gold/30'
            }`}
          >
            Photo
          </button>
          <button
            type="button"
            onClick={() => onExportModeChange('story')}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full font-label text-[11px] font-bold cursor-pointer transition-colors ${
              exportMode === 'story'
                ? 'bg-light-secondary text-light-on-secondary'
                : 'text-light-on-surface dark:text-dark-on-surface hover:bg-sand-gold/30'
            }`}
          >
            <Smartphone className="w-3 h-3" />
            <span>Story</span>
          </button>
          <button
            type="button"
            onClick={() => onExportModeChange('reel')}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full font-label text-[11px] font-bold cursor-pointer transition-colors ${
              exportMode === 'reel'
                ? 'bg-light-tertiary text-light-on-tertiary'
                : 'text-light-on-surface dark:text-dark-on-surface hover:bg-sand-gold/30'
            }`}
          >
            <Film className="w-3 h-3" />
            <span>Video</span>
          </button>
        </div>
      </div>

      {/* Editable Social Caption with cleanly anchored bottom-right Copy bar */}
      <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface focus-within:ring-2 focus-within:ring-light-primary overflow-hidden">
        <textarea
          rows={3}
          value={caption}
          onChange={(e) => {
            setCaption(e.target.value);
            setIsDirty(true);
          }}
          maxLength={280}
          aria-label="Write your social post caption"
          placeholder="Write your own travel caption..."
          className="w-full px-3 pt-2.5 pb-1 bg-transparent font-body text-xs leading-relaxed resize-none focus:outline-none block"
        />
        <div className="px-2 pb-2 pt-0.5 flex items-center justify-end gap-1.5">
          {isDirty && (
            <button
              type="button"
              onClick={() => {
                setCaption(defaultCaption);
                setIsDirty(false);
              }}
              title="Reset caption"
              aria-label="Reset caption"
              className="p-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface/40 hover:border-light-on-surface cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyCaption}
            title="Copy caption"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface/50 font-label text-[11px] font-bold hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
          >
            {copiedCaption ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span>{copiedCaption ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Primary Actions — Adaptive for Mobile (Share-first) vs Desktop (Save/Copy-first) */}
      {isMobileShareDevice ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={renderingVideo}
            onClick={handleNativeShare}
            className="col-span-2 interactive-lift inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-tertiary text-light-on-tertiary border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer disabled:opacity-70"
          >
            {renderingVideo ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Share2 className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">
              {renderingVideo
                ? `Preparing Video… ${renderProgress}%`
                : exportMode === 'reel'
                  ? 'Share Video to Apps'
                  : exportMode === 'story'
                    ? 'Share Story to Apps'
                    : 'Share Photo to Apps'}
            </span>
          </button>

          <button
            type="button"
            disabled={renderingVideo}
            onClick={handleDownload}
            className={`interactive-lift inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer disabled:opacity-70 ${
              exportMode === 'reel' ? 'col-span-2' : ''
            }`}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {exportMode === 'reel'
                ? 'Save Video'
                : exportMode === 'story'
                  ? 'Save Story'
                  : 'Save Photo'}
            </span>
          </button>

          {exportMode !== 'reel' && (
            <button
              type="button"
              onClick={handleCopyPhoto}
              className="interactive-lift inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-lagoon-sky text-on-lagoon-sky border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
            >
              {copiedPhoto ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{copiedPhoto ? 'Image Copied!' : 'Copy Image'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={renderingVideo}
            onClick={handleDownload}
            className={`interactive-lift inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer disabled:opacity-70 ${
              exportMode === 'reel' ? 'col-span-2' : ''
            }`}
          >
            {renderingVideo ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Download className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">
              {renderingVideo
                ? `Rendering Video… ${renderProgress}%`
                : exportMode === 'reel'
                  ? 'Save Video'
                  : exportMode === 'story'
                    ? 'Save Story'
                    : 'Save Photo'}
            </span>
          </button>

          {exportMode !== 'reel' && (
            <button
              type="button"
              onClick={handleCopyPhoto}
              className="interactive-lift inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-lagoon-sky text-on-lagoon-sky border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
            >
              {copiedPhoto ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{copiedPhoto ? 'Image Copied!' : 'Copy Image'}</span>
            </button>
          )}
        </div>
      )}

      {/* "Ready For" Social Logo Strip */}
      <div className="flex flex-col items-center gap-2 pt-0.5">
        <span className="font-label text-[10px] font-bold uppercase tracking-wider text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isMobileShareDevice
            ? 'Ready for (via Share Menu)'
            : exportMode === 'reel'
              ? 'Save Video & Open App'
              : 'Copy Image & Open App'}
        </span>
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            disabled={renderingVideo}
            onClick={() => handlePlatformShare('instagram')}
            title={exportMode === 'reel' ? 'Instagram Reel' : 'Instagram Story'}
            aria-label={exportMode === 'reel' ? 'Instagram Reel' : 'Instagram Story'}
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
              <defs>
                <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FD5949" />
                  <stop offset="50%" stopColor="#D6249F" />
                  <stop offset="100%" stopColor="#285AEB" />
                </linearGradient>
              </defs>
              <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#ig-grad)" />
              <circle cx="12" cy="12" r="4.2" fill="none" stroke="#FFFFFF" strokeWidth="1.9" />
              <circle cx="17.3" cy="6.7" r="1.2" fill="#FFFFFF" />
            </svg>
          </button>

          <button
            type="button"
            disabled={renderingVideo}
            onClick={() => handlePlatformShare('whatsapp')}
            title="WhatsApp"
            aria-label="WhatsApp"
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#25D366" />
              <path
                fill="#FFFFFF"
                d="M16.6 14.3c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.7.9-.1.2-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5.1-.1.2-.3.4-.4.1-.1.2-.2.2-.4.1-.1 0-.3 0-.4-.1-.1-.5-1.3-.7-1.7-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.2 1.6 2.5 3.9 3.4.5.2 1 .4 1.3.5.5.2 1 .1 1.4.1.4-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.2-.2-.5-.3z"
              />
            </svg>
          </button>

          <button
            type="button"
            disabled={renderingVideo}
            onClick={() => handlePlatformShare('telegram')}
            title="Telegram"
            aria-label="Telegram"
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#229ED9" />
              <path
                fill="#FFFFFF"
                d="M16.9 7.8L6.5 11.8c-.7.3-.7.7-.1.9l2.7.8 6.2-3.9c.3-.2.6-.1.3.1l-5 4.5-.2 2.8c.3 0 .4-.1.6-.3l1.4-1.3 2.8 2.1c.5.3.9.1 1-.5l1.8-8.5c.2-.7-.3-1-.8-.7z"
              />
            </svg>
          </button>

          <button
            type="button"
            disabled={renderingVideo}
            onClick={() => handlePlatformShare('x')}
            title="X (Twitter)"
            aria-label="X (Twitter)"
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#0F1419" />
              <path
                fill="#FFFFFF"
                d="M13.2 11.1L17.4 6.2h-1l-3.6 4.2L9.9 6.2H6.5l4.4 6.4-4.4 5.2h1l3.8-4.5 3.1 4.5h3.4l-4.6-6.7zm-1.4 1.6l-.5-.6-3.5-5h1.5l2.8 4 .5.6 3.7 5.3h-1.5l-3-4.3z"
              />
            </svg>
          </button>

          <button
            type="button"
            disabled={renderingVideo}
            onClick={() => handlePlatformShare('facebook')}
            title="Facebook"
            aria-label="Facebook"
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#1877F2" />
              <path
                fill="#FFFFFF"
                d="M13.4 19v-6.3h2.1l.3-2.5h-2.4V8.6c0-.7.2-1.2 1.2-1.2h1.3V5.2c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.1-3.2 3.3v1.8H8.7v2.5h2.1V19h2.6z"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Creator-Tag Incentive */}
      <p className="font-body text-[11px] text-center text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
        Tag <strong className="text-light-on-surface dark:text-dark-on-surface">@BackpackerKumar</strong> &amp;{' '}
        <strong className="text-light-secondary dark:text-dark-secondary">#BackpackerPassport</strong> on IG Stories or Reels to get featured!
      </p>
    </div>
  );
};
