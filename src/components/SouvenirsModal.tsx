import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  IdCard,
  Image as ImageIcon,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import { BIOME_OPTIONS } from '../data/expeditions';
import type { BiomeId, DestinationSeries } from '../types/atlas';
import { SelectPill } from './SelectPill';

interface SouvenirsModalProps {
  open: boolean;
  initialTab?: 'postcard' | 'pass';
  destinations: DestinationSeries[];
  selectedDestination: DestinationSeries;
  onClose: () => void;
  onDownloaded: (label: string) => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function triggerDownload(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

async function shareCanvasToPlatform(
  canvas: HTMLCanvasElement | null,
  filename: string,
  caption: string,
  platform: 'x' | 'facebook' | 'instagram',
  onFeedback: (msg: string) => void
) {
  if (!canvas) return;
  const pageUrl = typeof window !== 'undefined' ? window.location.href : 'https://youtube.com/@BackpackerKumar';

  if (platform === 'instagram') {
    triggerDownload(canvas.toDataURL('image/png'), filename);
    try {
      await navigator.clipboard.writeText(caption);
      onFeedback('Saved PNG & copied caption for Instagram!');
    } catch {
      onFeedback('Saved PNG! Ready to post on Instagram.');
    }
    return;
  }

  // Download PNG first so the user can attach it to their post
  triggerDownload(canvas.toDataURL('image/png'), filename);

  if (platform === 'x') {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    onFeedback('Image saved! Opening X to post.');
    return;
  }

  if (platform === 'facebook') {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      pageUrl
    )}&quote=${encodeURIComponent(caption)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    onFeedback('Image saved! Opening Facebook to post.');
  }
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const scale = Math.max(dw / img.width, dh / img.height);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (img.width - sw) / 2;
  const sy = (img.height - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function getGangRank(sinceSeason: number, watchHours: number): string {
  if (sinceSeason <= 4 || watchHours >= 100) return 'DAY-1 BACKPACKER OG';
  if (sinceSeason <= 10 || watchHours >= 40) return 'BORDER CROSSER';
  if (watchHours >= 15) return 'BUDGET NOMAD';
  return 'NEW CREW MEMBER';
}

export const SouvenirsModal: React.FC<SouvenirsModalProps> = ({
  open,
  initialTab = 'postcard',
  destinations,
  selectedDestination,
  onClose,
  onDownloaded,
}) => {
  const [tab, setTab] = useState<'postcard' | 'pass'>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);
  const [countryId, setCountryId] = useState(selectedDestination.id);
  const [postcardScene, setPostcardScene] = useState<'auto' | BiomeId>('auto');

  // Gang ID & VIP Season Pass state
  const [passFormat, setPassFormat] = useState<'id' | 'ticket'>('id');
  const [explorerName, setExplorerName] = useState('Madhavan');
  const [homeCity, setHomeCity] = useState('Chennai, India');
  const [sinceSeason, setSinceSeason] = useState(1);
  const [watchHours, setWatchHours] = useState(45);
  const [userPhotoUrl, setUserPhotoUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const postcardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const passCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setCountryId(selectedDestination.id);
  }, [selectedDestination.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activeDest =
    destinations.find((d) => d.id === countryId) ?? selectedDestination;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUserPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Render live Postcard preview onto canvas
  useEffect(() => {
    if (!open || tab !== 'postcard') return;
    const canvas = postcardCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const w = (canvas.width = 1200);
    const h = (canvas.height = 800);

    const targetBiome = postcardScene === 'auto' ? activeDest.biome : postcardScene;
    const biomeScene =
      BIOME_OPTIONS.find((b) => b.id === targetBiome)?.image ??
      '/backgrounds/tropical-beach.png';

    const countrySlug = activeDest.shortName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const customWebpPath = `/postcards/${countrySlug}.webp`;
    const customJpgPath = `/postcards/${countrySlug}.jpg`;

    const bgPromise =
      postcardScene === 'auto'
        ? loadImage(customWebpPath)
            .catch(() => loadImage(customJpgPath))
            .catch(() => loadImage(biomeScene))
        : loadImage(biomeScene);

    Promise.all([bgPromise, loadImage('/logo.jpg')])
      .then(([bg, logo]) => {
        if (cancelled) return;
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(0, 0, w, h);

        const pad = 36;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 24);
        ctx.clip();
        drawCoverImage(ctx, bg, pad, pad, w - pad * 2, h - pad * 2);

        const grad = ctx.createLinearGradient(0, h * 0.45, 0, h);
        grad.addColorStop(0, 'rgba(24,28,32,0)');
        grad.addColorStop(1, 'rgba(24,28,32,0.86)');
        ctx.fillStyle = grad;
        ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);
        ctx.restore();

        ctx.strokeStyle = '#181C20';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 24);
        ctx.stroke();

        // Circular Backpacker Kumar badge top-left
        ctx.save();
        ctx.beginPath();
        ctx.arc(118, 118, 54, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#181C20';
        ctx.stroke();
        ctx.clip();
        ctx.drawImage(logo, 64, 64, 108, 108);
        ctx.restore();

        // Ink Postmark Stamp top-right
        ctx.save();
        ctx.translate(w - 155, 130);
        ctx.rotate(-0.14);
        ctx.strokeStyle = '#AF3019';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#AF3019';
        ctx.font = 'bold 17px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('AIR MAIL', 0, -14);
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText(activeDest.seasonLabel.toUpperCase(), 0, 12);
        ctx.font = 'bold 14px monospace';
        ctx.fillText(`${activeDest.videos.length} VLOGS`, 0, 34);
        ctx.restore();

        // Greetings text bottom-left (safe maxWidth so long names never clip)
        ctx.fillStyle = '#FFD166';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText('GREETINGS FROM', 74, h - 142);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 64px sans-serif';
        ctx.fillText(activeDest.shortName.toUpperCase(), 74, h - 78, 630);

        ctx.fillStyle = '#8EE3EF';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(
          `${activeDest.lat.toFixed(2)}°, ${activeDest.lon.toFixed(2)}°  |  @BackpackerKumar`,
          w - 72,
          h - 78
        );
        ctx.textAlign = 'left';
      })
      .catch(() => {
        // ignore load error
      });

    return () => {
      cancelled = true;
    };
  }, [open, tab, activeDest, postcardScene]);

  // Render live Gang ID Card OR VIP Season Pass Ticket onto canvas
  useEffect(() => {
    if (!open || tab !== 'pass') return;
    const canvas = passCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const rank = getGangRank(sinceSeason, watchHours);
    const displayName = (explorerName.trim() || 'Traveler').slice(0, 22);
    const displayCity = (homeCity.trim() || 'Earth').slice(0, 24);
    const watchSummary = `${watchHours}+ HRS · SINCE S${sinceSeason}`;

    const photoPromise = userPhotoUrl
      ? loadImage(userPhotoUrl).catch(() => null)
      : Promise.resolve(null);

    Promise.all([loadImage('/logo.jpg'), photoPromise])
      .then(([logo, userPhoto]) => {
        if (cancelled) return;

        if (passFormat === 'id') {
          const w = (canvas.width = 1000);
          const h = (canvas.height = 620);

          // Sunset coral + gold travel card frame
          ctx.fillStyle = '#FFD166';
          ctx.fillRect(0, 0, w, h);

          ctx.fillStyle = '#FFFDF7';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.roundRect(22, 22, w - 44, h - 44, 28);
          ctx.fill();
          ctx.stroke();

          // Top Banner ("WELCOME TO THE BACKPACKER GANG!" - centered & never overflows)
          ctx.fillStyle = '#005D90';
          ctx.beginPath();
          ctx.roundRect(22, 22, w - 44, 114, [28, 28, 0, 0]);
          ctx.fill();
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 6;
          ctx.stroke();

          ctx.fillStyle = '#FFD166';
          ctx.font = 'bold 17px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('OFFICIAL CREW CREDENTIAL · @BACKPACKERKUMAR', w / 2, 60);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 34px sans-serif';
          ctx.fillText('WELCOME TO THE BACKPACKER GANG!', w / 2, 106, w - 120);
          ctx.textAlign = 'left';

          // Left Photo Box (User Uploaded Photo or Fallback Explorer Crest)
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(58, 166, 220, 250, 20);
          ctx.fillStyle = '#8EE3EF';
          ctx.fill();
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#181C20';
          ctx.stroke();
          ctx.clip();
          if (userPhoto) {
            drawCoverImage(ctx, userPhoto, 58, 166, 220, 250);
          } else {
            ctx.drawImage(logo, 58, 181, 220, 220);
          }
          ctx.restore();

          // Official Kumar Gang Seal overlapping photo corner
          ctx.save();
          ctx.beginPath();
          ctx.arc(266, 396, 40, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#181C20';
          ctx.stroke();
          ctx.clip();
          ctx.drawImage(logo, 226, 356, 80, 80);
          ctx.restore();

          // Gang Rank Pill under photo
          ctx.fillStyle = '#FE694C';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(58, 434, 220, 42, 21);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 15px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(rank, 168, 460, 200);
          ctx.textAlign = 'left';

          // Right-side Metadata Fields
          ctx.fillStyle = '#404850';
          ctx.font = 'bold 16px monospace';
          ctx.fillText('GANG MEMBER', 320, 196);
          ctx.fillStyle = '#181C20';
          ctx.font = 'bold 44px sans-serif';
          ctx.fillText(displayName, 320, 242, 610);

          ctx.fillStyle = '#404850';
          ctx.font = 'bold 16px monospace';
          ctx.fillText('HOME BASE', 320, 286);
          ctx.fillStyle = '#005D90';
          ctx.font = 'bold 26px sans-serif';
          ctx.fillText(displayCity, 320, 318, 320);

          ctx.fillStyle = '#404850';
          ctx.font = 'bold 16px monospace';
          ctx.fillText('FAVORITE STOP', 655, 286);
          ctx.fillStyle = '#AF3019';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText(activeDest.shortName, 655, 318, 290);

          // Watch Time Telemetry Box
          ctx.fillStyle = '#F1F4F9';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(320, 352, 622, 92, 16);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#058163';
          ctx.font = 'bold 15px monospace';
          ctx.fillText('VERIFIED WATCH TIME & TENURE', 344, 384);
          ctx.fillStyle = '#181C20';
          ctx.font = 'bold 30px monospace';
          ctx.fillText(watchSummary, 344, 424, 570);

          // Bottom Perforation + Boarding Barcode Strip
          ctx.setLineDash([8, 6]);
          ctx.strokeStyle = '#707881';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(46, 514);
          ctx.lineTo(w - 46, 514);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#181C20';
          ctx.font = 'bold 18px monospace';
          ctx.fillText(
            `MAA  ->  ${activeDest.shortName.toUpperCase()}  |  67 COUNTRIES  |  WELCOME TO THE GANG`,
            58,
            558,
            w - 116
          );
        } else {
          // Format B: Vertical VIP Season Pass Boarding Ticket (640 x 1020)
          const w = (canvas.width = 640);
          const h = (canvas.height = 1020);

          ctx.fillStyle = '#8EE3EF';
          ctx.fillRect(0, 0, w, h);

          // Ticket body
          ctx.fillStyle = '#FFFDF7';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.roundRect(28, 28, w - 56, h - 56, 32);
          ctx.fill();
          ctx.stroke();

          // Top Coral Festival Header
          ctx.fillStyle = '#FE694C';
          ctx.beginPath();
          ctx.roundRect(28, 28, w - 56, 150, [32, 32, 0, 0]);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FFD166';
          ctx.font = 'bold 18px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('ADMIT ONE · ALL-ACCESS FAN TICKET', w / 2, 76);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 38px sans-serif';
          ctx.fillText('VIP SEASON PASS', w / 2, 128, w - 96);

          ctx.fillStyle = '#181C20';
          ctx.font = 'bold 16px monospace';
          ctx.fillText('WELCOME TO THE BACKPACKER GANG!', w / 2, 160);

          // Circular User Portrait
          ctx.save();
          ctx.beginPath();
          ctx.arc(w / 2, 300, 96, 0, Math.PI * 2);
          ctx.fillStyle = '#FFD166';
          ctx.fill();
          ctx.lineWidth = 6;
          ctx.strokeStyle = '#181C20';
          ctx.stroke();
          ctx.clip();
          if (userPhoto) {
            drawCoverImage(ctx, userPhoto, w / 2 - 96, 204, 192, 192);
          } else {
            ctx.drawImage(logo, w / 2 - 96, 204, 192, 192);
          }
          ctx.restore();

          // Explorer Name & Home
          ctx.fillStyle = '#181C20';
          ctx.font = 'bold 42px sans-serif';
          ctx.fillText(displayName, w / 2, 444, w - 96);
          ctx.fillStyle = '#404850';
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText(displayCity, w / 2, 478, w - 96);

          // Rank Pill
          ctx.fillStyle = '#058163';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(w / 2 - 140, 504, 280, 44, 22);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 16px monospace';
          ctx.fillText(rank, w / 2, 532, 260);

          // Ticket Info Grid
          ctx.textAlign = 'left';
          const boxX = 64;
          const boxW = w - 128;
          ctx.fillStyle = '#F1F4F9';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(boxX, 578, boxW, 196, 20);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#404850';
          ctx.font = 'bold 14px monospace';
          ctx.fillText('BOARDING SEASON', boxX + 24, 612);
          ctx.fillText('WATCH TIME', boxX + 280, 612);

          ctx.fillStyle = '#005D90';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText(activeDest.seasonLabel, boxX + 24, 646, 230);
          ctx.fillStyle = '#AF3019';
          ctx.fillText(`${watchHours}+ Hours`, boxX + 280, 646, 210);

          ctx.fillStyle = '#404850';
          ctx.font = 'bold 14px monospace';
          ctx.fillText('DESTINATION STAMP', boxX + 24, 700);
          ctx.fillText('SEAT / CLASS', boxX + 280, 700);

          ctx.fillStyle = '#181C20';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText(activeDest.shortName, boxX + 24, 736, 230);
          ctx.fillText('WINDOW · BUDGET', boxX + 280, 736, 210);

          // Perforated tear-off line
          ctx.setLineDash([10, 8]);
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(42, 818);
          ctx.lineTo(w - 42, 818);
          ctx.stroke();
          ctx.setLineDash([]);

          // Tear-off stub with Kumar Seal
          ctx.save();
          ctx.beginPath();
          ctx.arc(122, 904, 50, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#181C20';
          ctx.stroke();
          ctx.clip();
          ctx.drawImage(logo, 72, 854, 100, 100);
          ctx.restore();

          ctx.fillStyle = '#181C20';
          ctx.font = 'bold 22px monospace';
          ctx.fillText('@BACKPACKERKUMAR', 196, 892, 380);
          ctx.fillStyle = '#058163';
          ctx.font = 'bold 17px monospace';
          ctx.fillText(`SINCE SEASON ${sinceSeason} · 67 COUNTRIES`, 196, 926, 380);
        }
      })
      .catch(() => {
        // ignore
      });

    return () => {
      cancelled = true;
    };
  }, [open, tab, passFormat, explorerName, homeCity, sinceSeason, watchHours, userPhotoUrl, activeDest]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="souvenirs-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-on-surface sticker-shadow-lg p-4 sm:p-6 flex flex-col gap-4 max-h-[90dvh] overflow-y-auto atlas-scroll">
        <header className="flex items-start justify-between gap-3">
          <div>
            <span className="font-label text-xs font-semibold text-light-secondary dark:text-dark-secondary uppercase">
              Free Travel Collectibles
            </span>
            <h2 id="souvenirs-title" className="font-headline text-2xl sm:text-3xl">
              Postcards &amp; Season Pass
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close downloads"
            className="w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'postcard', label: 'Country Postcards', icon: ImageIcon },
              { id: 'pass', label: 'Season Pass', icon: IdCard },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-2 border-light-on-surface font-label text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === id
                  ? 'bg-light-primary text-light-on-primary sticker-shadow-sm'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Postcards Tab */}
        {tab === 'postcard' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <SelectPill
                  aria-label="Postcard destination"
                  value={countryId}
                  onChange={(e) => setCountryId(e.target.value)}
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.shortName} ({d.seasonLabel})
                    </option>
                  ))}
                </SelectPill>

                <SelectPill
                  aria-label="Postcard scene artwork"
                  value={postcardScene}
                  onChange={(e) => setPostcardScene(e.target.value as 'auto' | BiomeId)}
                >
                  <option value="auto">Scene: Auto</option>
                  {BIOME_OPTIONS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </SelectPill>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const c = postcardCanvasRef.current;
                    if (!c) return;
                    triggerDownload(
                      c.toDataURL('image/png'),
                      `kumar-postcard-${activeDest.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
                    );
                    onDownloaded(`Saved ${activeDest.shortName} Postcard!`);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer hover:-translate-y-0.5 transition-transform duration-150"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    shareCanvasToPlatform(
                      postcardCanvasRef.current,
                      `kumar-postcard-${activeDest.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
                      `Greetings from ${activeDest.shortName} (${activeDest.seasonLabel}) on @BackpackerKumar World Map!`,
                      'x',
                      onDownloaded
                    )
                  }
                  className="px-3 py-2 rounded-full bg-[#181C20] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
                >
                  Share X
                </button>
                <button
                  type="button"
                  onClick={() =>
                    shareCanvasToPlatform(
                      postcardCanvasRef.current,
                      `kumar-postcard-${activeDest.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
                      `Greetings from ${activeDest.shortName} (${activeDest.seasonLabel}) on @BackpackerKumar World Map!`,
                      'facebook',
                      onDownloaded
                    )
                  }
                  className="px-3 py-2 rounded-full bg-[#1877F2] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
                >
                  Facebook
                </button>
                <button
                  type="button"
                  onClick={() =>
                    shareCanvasToPlatform(
                      postcardCanvasRef.current,
                      `kumar-postcard-${activeDest.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
                      `Greetings from ${activeDest.shortName} (${activeDest.seasonLabel}) on @BackpackerKumar World Map!`,
                      'instagram',
                      onDownloaded
                    )
                  }
                  className="px-3 py-2 rounded-full bg-[#E1306C] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
                >
                  Instagram
                </button>
              </div>
            </div>

            <canvas
              ref={postcardCanvasRef}
              className="w-full aspect-[3/2] rounded-lg border-2 border-light-on-surface bg-light-surface-container"
            />
          </div>
        )}

        {/* Season Pass & Gang ID Tab */}
        {tab === 'pass' && (
          <div className="flex flex-col gap-3">
            {/* Format Switch + Photo Upload */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPassFormat('id')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-light-on-surface font-label text-xs font-semibold cursor-pointer ${
                    passFormat === 'id'
                      ? 'bg-light-secondary text-light-on-secondary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'
                  }`}
                >
                  <IdCard className="w-3.5 h-3.5" />
                  <span>Gang ID Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPassFormat('ticket')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-light-on-surface font-label text-xs font-semibold cursor-pointer ${
                    passFormat === 'ticket'
                      ? 'bg-light-secondary text-light-on-secondary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'
                  }`}
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>VIP Season Pass</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-lagoon-sky text-on-lagoon-sky border-2 border-light-on-surface font-label text-xs font-bold cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{userPhotoUrl ? 'Change Photo' : 'Upload Your Photo'}</span>
                </button>
                {userPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => setUserPhotoUrl(null)}
                    aria-label="Remove uploaded photo"
                    className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex items-center justify-center hover:bg-light-error-container cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Personalization Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <input
                type="text"
                value={explorerName}
                maxLength={22}
                onChange={(e) => setExplorerName(e.target.value)}
                placeholder="Your name..."
                className="px-3.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-body text-xs sm:text-sm"
              />
              <input
                type="text"
                value={homeCity}
                maxLength={24}
                onChange={(e) => setHomeCity(e.target.value)}
                placeholder="City / @handle..."
                className="px-3.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-body text-xs sm:text-sm"
              />
              <SelectPill
                aria-label="Watching since season"
                value={sinceSeason}
                onChange={(e) => setSinceSeason(Number(e.target.value))}
                wrapperClassName="w-full"
                className="w-full bg-light-surface-container-low dark:bg-dark-surface-container-high"
              >
                {Array.from({ length: 17 }, (_, i) => i + 1).map((s) => (
                  <option key={s} value={s}>
                    Watching Since S{s}
                  </option>
                ))}
              </SelectPill>
              <SelectPill
                aria-label="Favorite expedition"
                value={countryId}
                onChange={(e) => setCountryId(e.target.value)}
                wrapperClassName="w-full"
                className="w-full bg-light-surface-container-low dark:bg-dark-surface-container-high"
              >
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.shortName} ({d.seasonLabel})
                  </option>
                ))}
              </SelectPill>
            </div>

            {/* Watch Time Slider + Download */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-light-surface-container-low dark:bg-dark-surface-container-high px-3.5 py-2 rounded-xl border-2 border-light-outline-variant dark:border-dark-outline-variant">
              <label className="flex items-center gap-2.5 flex-1 min-w-[200px] font-label text-xs font-semibold">
                <span className="shrink-0">Watch Time:</span>
                <input
                  type="range"
                  min={1}
                  max={200}
                  value={watchHours}
                  onChange={(e) => setWatchHours(Number(e.target.value))}
                  className="flex-1 accent-light-primary cursor-pointer"
                />
                <span className="font-mono text-xs font-bold tabular-nums shrink-0">
                  {watchHours}+ hrs
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const c = passCanvasRef.current;
                    if (!c) return;
                    triggerDownload(
                      c.toDataURL('image/png'),
                      passFormat === 'id'
                        ? 'backpacker-gang-id-card.png'
                        : 'backpacker-kumar-vip-season-pass.png'
                    );
                    onDownloaded(
                      passFormat === 'id' ? 'Downloaded Gang ID Card!' : 'Downloaded VIP Season Pass!'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer hover:-translate-y-0.5 transition-transform duration-150"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    shareCanvasToPlatform(
                      passCanvasRef.current,
                      passFormat === 'id'
                        ? 'backpacker-gang-id-card.png'
                        : 'backpacker-kumar-vip-season-pass.png',
                      `Joined the @BackpackerKumar World Explorer Gang! Watching since Season ${sinceSeason} (${watchHours}+ hrs).`,
                      'x',
                      onDownloaded
                    )
                  }
                  className="px-3 py-1.5 rounded-full bg-[#181C20] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
                >
                  Share X
                </button>
                <button
                  type="button"
                  onClick={() =>
                    shareCanvasToPlatform(
                      passCanvasRef.current,
                      passFormat === 'id'
                        ? 'backpacker-gang-id-card.png'
                        : 'backpacker-kumar-vip-season-pass.png',
                      `Joined the @BackpackerKumar World Explorer Gang! Watching since Season ${sinceSeason} (${watchHours}+ hrs).`,
                      'facebook',
                      onDownloaded
                    )
                  }
                  className="px-3 py-1.5 rounded-full bg-[#1877F2] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
                >
                  Facebook
                </button>
                <button
                  type="button"
                  onClick={() =>
                    shareCanvasToPlatform(
                      passCanvasRef.current,
                      passFormat === 'id'
                        ? 'backpacker-gang-id-card.png'
                        : 'backpacker-kumar-vip-season-pass.png',
                      `Joined the @BackpackerKumar World Explorer Gang! Watching since Season ${sinceSeason} (${watchHours}+ hrs).`,
                      'instagram',
                      onDownloaded
                    )
                  }
                  className="px-3 py-1.5 rounded-full bg-[#E1306C] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
                >
                  Instagram
                </button>
              </div>
            </div>

            {/* Live Preview */}
            <div className="flex justify-center">
              <canvas
                ref={passCanvasRef}
                className={
                  passFormat === 'id'
                    ? 'w-full aspect-[1000/620] rounded-lg border-2 border-light-on-surface bg-sand-gold'
                    : 'w-full max-w-[300px] aspect-[640/1020] rounded-lg border-2 border-light-on-surface bg-lagoon-sky'
                }
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
