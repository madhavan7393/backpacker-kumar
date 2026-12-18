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
    <div className="flex flex-col gap-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface p-3.5">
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
              <span className="truncate">
                {copiedPhoto
                  ? 'Copied!'
                  : exportMode === 'story'
                    ? 'Copy Story'
                    : 'Copy Photo'}
              </span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={renderingVideo}
            onClick={handleDownload}
            className="interactive-lift inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer disabled:opacity-70"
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

          {exportMode !== 'reel' ? (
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
              <span className="truncate">
                {copiedPhoto
                  ? 'Copied!'
                  : exportMode === 'story'
                    ? 'Copy Story'
                    : 'Copy Photo'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCopyCaption}
              className="interactive-lift inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-lagoon-sky text-on-lagoon-sky border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
            >
              {copiedCaption ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">
                {copiedCaption ? 'Caption Copied!' : 'Copy Caption'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* "Ready For" Social Strip */}
      <div className="flex flex-col gap-1.5 pt-0.5">
        <span className="font-label text-[10px] font-bold uppercase tracking-wider text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isMobileShareDevice
            ? 'Ready for (via Share Menu)'
            : exportMode === 'reel'
              ? 'Save Video & Open App'
              : 'Copy Image & Open App'}
        </span>
        <div className="grid grid-cols-5 gap-1.5">
          <button
            type="button"
            disabled={renderingVideo}
            onClick={() => handlePlatformShare('instagram')}
            className="px-1.5 py-1.5 rounded-full bg-[#E1306C] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-[11px] font-bold cursor-pointer hover:opacity-95 truncate disabled:opacity-60"
          >
            {exportMode === 'reel' ? 'IG Reel' : 'IG'}
          </button>
          <button
            type="button"
            disabled={renderingVideo}
            onClick={() => handlePlatformShare('whatsapp')}
            className="px-1.5 py-1.5 rounded-full bg-[#25D366] text-[#072B14] border-2 border-light-on-surface sticker-shadow-sm font-label text-[11px] font-bold cursor-pointer hover:opacity-95 truncate disabled:opacity-60"
          >
            WhatsApp
          </button>
          <button
            type="button"
            disabled={renderingVideo}
            onClick={() => handlePlatformShare('telegram')}
            className="px-1.5 py-1.5 rounded-full bg-[#229ED9] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-[11px] font-bold cursor-pointer hover:opacity-95 truncate disabled:opacity-60"
          >
            Telegram
          </button>
          <button
            type="button"
            disabled={renderingVideo}
            onClick={() => handlePlatformShare('x')}
            className="px-1.5 py-1.5 rounded-full bg-[#181C20] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-[11px] font-bold cursor-pointer hover:opacity-95 truncate disabled:opacity-60"
          >
            X
          </button>
          <button
            type="button"
            disabled={renderingVideo}
            onClick={() => handlePlatformShare('facebook')}
            className="px-1.5 py-1.5 rounded-full bg-[#1877F2] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-[11px] font-bold cursor-pointer hover:opacity-95 truncate disabled:opacity-60"
          >
            Facebook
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
