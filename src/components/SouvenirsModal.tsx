import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  IdCard,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import { BIOME_OPTIONS } from '../data/expeditions';
import type { DestinationSeries } from '../types/atlas';
import { playCameraShutter, playStampThud } from '../utils/sound';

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
  const pageUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : 'https://youtube.com/@BackpackerKumar';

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

  triggerDownload(canvas.toDataURL('image/png'), filename);

  if (platform === 'x') {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`,
      '_blank',
      'noopener,noreferrer'
    );
    onFeedback('Image saved! Opening X to post.');
    return;
  }

  if (platform === 'facebook') {
    navigator.clipboard?.writeText(caption).catch(() => { });
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        pageUrl
      )}&quote=${encodeURIComponent(caption)}`,
      '_blank',
      'noopener,noreferrer'
    );
    onFeedback('PNG saved & caption copied — paste in Facebook!');
    return;
  }

  if (platform === 'instagram') {
    navigator.clipboard?.writeText(caption).catch(() => { });
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    onFeedback('PNG saved & caption copied — upload on Instagram!');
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

const TRAVEL_STYLES = [
  'Budget Backpacker',
  'Solo Explorer',
  'Mountain & Snow',
  'Island Hopper',
  'Food & Culture',
] as const;

function makePassportCode(name: string, sinceSeason: number): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 9000;
  }
  return `BPK-S${String(sinceSeason).padStart(2, '0')}-${String(1000 + hash)}`;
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

  // Traveler Passport & VIP Season Pass state
  const [passFormat, setPassFormat] = useState<'id' | 'ticket'>('id');
  const [explorerName, setExplorerName] = useState('YOUR NAME');
  const [homeCity, setHomeCity] = useState('YOUR PLACE');
  const [postcardName, setPostcardName] = useState('');
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [openPassMenu, setOpenPassMenu] = useState<'since' | 'dest' | 'style' | null>(null);
  const [sinceSeason, setSinceSeason] = useState(12);
  const [travelStyle, setTravelStyle] = useState<string>(TRAVEL_STYLES[0]);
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
    playCameraShutter();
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

    const biomeScene =
      BIOME_OPTIONS.find((b) => b.id === activeDest.biome)?.image ??
      '/backgrounds/tropical-beach.png';

    const countrySlug = activeDest.shortName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const customWebpPath = `/postcards/${countrySlug}.webp`;
    const customJpgPath = `/postcards/${countrySlug}.jpg`;

    const bgPromise = loadImage(customWebpPath)
      .catch(() => loadImage(customJpgPath))
      .catch(() => loadImage(biomeScene));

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
        const cleanPostcardName = postcardName.trim();
        const footerMeta = cleanPostcardName
          ? `${activeDest.lat.toFixed(2)}°, ${activeDest.lon.toFixed(2)}°  |  ${cleanPostcardName}  |  @BackpackerKumar`
          : `${activeDest.lat.toFixed(2)}°, ${activeDest.lon.toFixed(2)}°  |  @BackpackerKumar`;
        ctx.fillText(footerMeta, w - 72, h - 78);
        ctx.textAlign = 'left';
      })
      .catch(() => {
        // ignore load error
      });

    return () => {
      cancelled = true;
    };
  }, [open, tab, activeDest, postcardName]);

  // Render live Gang ID Card OR VIP Season Pass Ticket onto canvas
  useEffect(() => {
    if (!open || tab !== 'pass') return;
    const canvas = passCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const displayName = (explorerName.trim() || 'Traveler').slice(0, 22);
    const displayCity = (homeCity.trim() || 'Earth').slice(0, 24);
    const passportCode = makePassportCode(displayName, sinceSeason);
    const styleBadge = travelStyle.toUpperCase();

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
          ctx.fillText(`PASSPORT NO. ${passportCode} · @BACKPACKERKUMAR`, w / 2, 60);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 34px sans-serif';
          ctx.fillText('BACKPACKER KUMAR · TRAVELER PASSPORT', w / 2, 106, w - 120);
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

          // Travel Style Pill under photo
          ctx.fillStyle = '#FE694C';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(58, 434, 220, 42, 21);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 14px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(styleBadge, 168, 460, 200);
          ctx.textAlign = 'left';

          // Right-side Metadata Fields
          ctx.fillStyle = '#404850';
          ctx.font = 'bold 16px monospace';
          ctx.fillText('TRAVELER', 320, 196);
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
          ctx.fillText('DREAM DESTINATION', 655, 286);
          ctx.fillStyle = '#AF3019';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText(activeDest.shortName, 655, 318, 290);

          // Fan Tenure & Series Stamp Box
          ctx.fillStyle = '#F1F4F9';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(320, 352, 622, 92, 16);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#058163';
          ctx.font = 'bold 15px monospace';
          ctx.fillText('FAN TENURE & FAVORITE SERIES', 344, 384);
          ctx.fillStyle = '#181C20';
          ctx.font = 'bold 28px monospace';
          ctx.fillText(
            `FAN SINCE S${sinceSeason} · ${activeDest.seasonLabel.toUpperCase()}`,
            344,
            424,
            570
          );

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
            `FROM ${displayCity.toUpperCase()}  ->  ${activeDest.shortName.toUpperCase()}  |  ${passportCode}`,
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
          ctx.fillText('OFFICIAL TRAVELER CREDENTIAL', w / 2, 160);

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

          // Style Pill
          ctx.fillStyle = '#058163';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(w / 2 - 140, 504, 280, 44, 22);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 15px monospace';
          ctx.fillText(styleBadge, w / 2, 532, 260);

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
          ctx.fillText('FAN SINCE', boxX + 280, 612);

          ctx.fillStyle = '#005D90';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText(activeDest.seasonLabel, boxX + 24, 646, 230);
          ctx.fillStyle = '#AF3019';
          ctx.fillText(`Season ${sinceSeason}`, boxX + 280, 646, 210);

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
  }, [open, tab, passFormat, explorerName, homeCity, sinceSeason, travelStyle, userPhotoUrl, activeDest]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="souvenirs-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-sheet-up w-full ${tab === 'pass' ? 'sm:max-w-4xl' : 'sm:max-w-3xl'
          } max-h-[92dvh] h-auto sm:max-h-[90dvh] rounded-t-2xl sm:rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-t-2 border-x-2 sm:border-2 border-light-on-surface sticker-shadow-lg p-4 sm:p-6 flex flex-col gap-4 overflow-y-auto atlas-scroll`}
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <span className="font-label text-xs font-semibold text-light-secondary dark:text-dark-secondary uppercase">
              Free Travel Collectibles
            </span>
            <h2 id="souvenirs-title" className="font-headline text-2xl sm:text-3xl">
              {tab === 'postcard' ? 'Country Postcards' : 'Season Pass'}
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

        {/* Postcards View */}
        {tab === 'postcard' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setCountryDropdownOpen((o) => !o);
                    setCountrySearch('');
                  }}
                  className="w-full inline-flex items-center justify-between gap-2 px-3.5 py-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <span className="truncate">
                    {activeDest.shortName} ({activeDest.seasonLabel})
                  </span>
                  <span className="text-[10px] opacity-70">▼</span>
                </button>

                {countryDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface sticker-shadow-lg p-2 flex flex-col gap-1.5">
                    <input
                      type="search"
                      autoFocus
                      value={countrySearch}
                      onChange={(e) => setCountrySearch(e.target.value)}
                      placeholder="Search country or season..."
                      className="w-full px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-body text-base sm:text-xs focus:outline-none focus:ring-2 focus:ring-light-primary"
                    />
                    <div className="max-h-52 overflow-y-auto atlas-scroll flex flex-col gap-1">
                      {destinations
                        .filter((d) => {
                          const q = countrySearch.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            d.shortName.toLowerCase().includes(q) ||
                            d.seasonLabel.toLowerCase().includes(q)
                          );
                        })
                        .map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              setCountryId(d.id);
                              setCountryDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3 py-1.5 rounded-lg font-label text-xs font-semibold cursor-pointer ${d.id === activeDest.id
                              ? 'bg-light-primary text-light-on-primary'
                              : 'hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                              }`}
                          >
                            {d.shortName} ({d.seasonLabel})
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              <input
                type="text"
                value={postcardName}
                onChange={(e) => setPostcardName(e.target.value)}
                maxLength={28}
                placeholder="Your Name (optional)"
                aria-label="Your Name (optional)"
                className="w-full px-3.5 py-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-body text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>

            <canvas
              ref={postcardCanvasRef}
              className="w-full aspect-[3/2] rounded-lg border-2 border-light-on-surface bg-light-surface-container"
            />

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
              className="interactive-lift w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-sm font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download PNG</span>
            </button>
          </div>
        )}

        {/* Season Pass & Gang ID Tab */}
        {tab === 'pass' && (
          <div className="grid grid-cols-1 md:grid-cols-[310px_1fr] gap-5 items-start">
            {/* Left Column: Controls & Actions */}
            <div className="flex flex-col gap-3">
              {/* Format Toggle */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface">
                <button
                  type="button"
                  onClick={() => setPassFormat('id')}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full font-label text-xs font-bold cursor-pointer transition-colors ${passFormat === 'id'
                    ? 'bg-light-secondary text-light-on-secondary'
                    : 'text-light-on-surface dark:text-dark-on-surface hover:bg-sand-gold/30'
                    }`}
                >
                  <IdCard className="w-3.5 h-3.5 shrink-0" />
                  <span>Passport</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPassFormat('ticket')}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full font-label text-xs font-bold cursor-pointer transition-colors ${passFormat === 'ticket'
                    ? 'bg-light-secondary text-light-on-secondary'
                    : 'text-light-on-surface dark:text-dark-on-surface hover:bg-sand-gold/30'
                    }`}
                >
                  <Ticket className="w-3.5 h-3.5 shrink-0" />
                  <span>VIP Pass</span>
                </button>
              </div>

              {/* Photo Upload */}
              <div className="flex items-center gap-2">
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
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-lagoon-sky text-on-lagoon-sky border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer hover:-translate-y-0.5 transition-transform duration-150"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{userPhotoUrl ? 'Change Photo' : 'Upload Your Photo'}</span>
                </button>
                {userPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => setUserPhotoUrl(null)}
                    aria-label="Remove uploaded photo"
                    className="w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex items-center justify-center hover:bg-light-error-container cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Personalization Fields */}
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={explorerName}
                    maxLength={22}
                    onChange={(e) => setExplorerName(e.target.value)}
                    placeholder="Your name..."
                    aria-label="Your name"
                    className="w-full px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-body text-xs sm:text-sm"
                  />
                  <input
                    type="text"
                    value={homeCity}
                    maxLength={24}
                    onChange={(e) => setHomeCity(e.target.value)}
                    placeholder="Home city..."
                    aria-label="Home city"
                    className="w-full px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-body text-xs sm:text-sm"
                  />
                </div>
                {/* Watching Since */}
                <div className="relative w-full">
                  <button
                    type="button"
                    onClick={() => setOpenPassMenu((m) => (m === 'since' ? null : 'since'))}
                    className="w-full flex items-center justify-between gap-2 px-3.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <span>Watching Since S{sinceSeason}</span>
                    <span className="text-[10px] opacity-70">▼</span>
                  </button>
                  {openPassMenu === 'since' && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface sticker-shadow-lg p-2 flex flex-col gap-1 max-h-52 overflow-y-auto atlas-scroll">
                      {Array.from({ length: 17 }, (_, i) => i + 1).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setSinceSeason(s);
                            setOpenPassMenu(null);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-lg font-label text-xs font-semibold cursor-pointer ${sinceSeason === s
                            ? 'bg-light-primary text-light-on-primary'
                            : 'hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                            }`}
                        >
                          Watching Since S{s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Dream Destination */}
                <div className="relative w-full">
                  <button
                    type="button"
                    onClick={() => setOpenPassMenu((m) => (m === 'dest' ? null : 'dest'))}
                    className="w-full flex items-center justify-between gap-2 px-3.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <span className="truncate">
                      Dream Destination: {activeDest.shortName} ({activeDest.seasonLabel})
                    </span>
                    <span className="text-[10px] opacity-70 shrink-0">▼</span>
                  </button>
                  {openPassMenu === 'dest' && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface sticker-shadow-lg p-2 flex flex-col gap-1 max-h-52 overflow-y-auto atlas-scroll">
                      {destinations.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setCountryId(d.id);
                            setOpenPassMenu(null);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-lg font-label text-xs font-semibold cursor-pointer ${d.id === activeDest.id
                            ? 'bg-light-primary text-light-on-primary'
                            : 'hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                            }`}
                        >
                          Dream Destination: {d.shortName} ({d.seasonLabel})
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Travel Style */}
                <div className="relative w-full">
                  <button
                    type="button"
                    onClick={() => setOpenPassMenu((m) => (m === 'style' ? null : 'style'))}
                    className="w-full flex items-center justify-between gap-2 px-3.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <span className="truncate">Travel Style: {travelStyle}</span>
                    <span className="text-[10px] opacity-70 shrink-0">▼</span>
                  </button>
                  {openPassMenu === 'style' && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface sticker-shadow-lg p-2 flex flex-col gap-1 max-h-52 overflow-y-auto atlas-scroll">
                      {TRAVEL_STYLES.map((style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => {
                            setTravelStyle(style);
                            setOpenPassMenu(null);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-lg font-label text-xs font-semibold cursor-pointer ${travelStyle === style
                            ? 'bg-light-primary text-light-on-primary'
                            : 'hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                            }`}
                        >
                          Travel Style: {style}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Download & Share */}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const c = passCanvasRef.current;
                    if (!c) return;
                    playStampThud();
                    triggerDownload(
                      c.toDataURL('image/png'),
                      passFormat === 'id'
                        ? 'backpacker-kumar-traveler-passport.png'
                        : 'backpacker-kumar-vip-season-pass.png'
                    );
                    onDownloaded(
                      passFormat === 'id' ? 'Downloaded Traveler Passport!' : 'Downloaded VIP Season Pass!'
                    );
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer hover:-translate-y-0.5 transition-transform duration-150"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{passFormat === 'id' ? 'Download Passport PNG' : 'Download VIP Pass PNG'}</span>
                </button>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      shareCanvasToPlatform(
                        passCanvasRef.current,
                        passFormat === 'id'
                          ? 'backpacker-kumar-traveler-passport.png'
                          : 'backpacker-kumar-vip-season-pass.png',
                        `Got my @BackpackerKumar Traveler Passport! Fan since Season ${sinceSeason}, dreaming of ${activeDest.shortName}.`,
                        'x',
                        onDownloaded
                      )
                    }
                    className="px-2.5 py-1.5 rounded-full bg-[#181C20] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
                  >
                    Share X
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      shareCanvasToPlatform(
                        passCanvasRef.current,
                        passFormat === 'id'
                          ? 'backpacker-kumar-traveler-passport.png'
                          : 'backpacker-kumar-vip-season-pass.png',
                        `Got my @BackpackerKumar Traveler Passport! Fan since Season ${sinceSeason}, dreaming of ${activeDest.shortName}.`,
                        'facebook',
                        onDownloaded
                      )
                    }
                    className="px-2.5 py-1.5 rounded-full bg-[#1877F2] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
                  >
                    Facebook
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      shareCanvasToPlatform(
                        passCanvasRef.current,
                        passFormat === 'id'
                          ? 'backpacker-kumar-traveler-passport.png'
                          : 'backpacker-kumar-vip-season-pass.png',
                        `Got my @BackpackerKumar Traveler Passport! Fan since Season ${sinceSeason}, dreaming of ${activeDest.shortName}.`,
                        'instagram',
                        onDownloaded
                      )
                    }
                    className="px-2.5 py-1.5 rounded-full bg-[#E1306C] text-white border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
                  >
                    Instagram
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Live Preview Stage */}
            <div className="flex items-center justify-center rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-outline-variant dark:border-dark-outline-variant p-4 min-h-[340px]">
              <canvas
                ref={passCanvasRef}
                className={
                  passFormat === 'id'
                    ? 'w-full max-w-[480px] aspect-[1000/620] rounded-lg border-2 border-light-on-surface bg-sand-gold'
                    : 'h-[400px] w-auto aspect-[640/1020] rounded-lg border-2 border-light-on-surface bg-lagoon-sky'
                }
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
