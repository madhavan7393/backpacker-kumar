import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  IdCard,
  Image as ImageIcon,
  Sticker,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import { BIOME_OPTIONS } from '../data/expeditions';
import type { BiomeId, DestinationSeries } from '../types/atlas';
import { STICKER_ITEMS, StickerArtwork, type StickerKey } from './StickerStage';
import { SelectPill } from './SelectPill';

interface SouvenirsModalProps {
  open: boolean;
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
  destinations,
  selectedDestination,
  onClose,
  onDownloaded,
}) => {
  const [tab, setTab] = useState<'postcard' | 'stickers' | 'pass'>('postcard');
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

  const handleDownloadSticker = (key: StickerKey) => {
    const svgMap: Record<StickerKey, string> = {
      'boarding-pass':
        '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 128 128"><rect x="6" y="34" width="116" height="60" rx="12" fill="#FFFFFF" stroke="#181C20" stroke-width="4"/><rect x="12" y="40" width="104" height="48" rx="8" fill="#FFD166" stroke="#181C20" stroke-width="3"/><line x1="84" y1="42" x2="84" y2="86" stroke="#181C20" stroke-width="2.5" stroke-dasharray="4 4"/><text x="22" y="61" fill="#181C20" font-size="11" font-weight="800" font-family="monospace">MAA -> WORLD</text><text x="22" y="79" fill="#AF3019" font-size="9" font-weight="800" font-family="sans-serif">BACKPACKER KUMAR</text><text x="90" y="68" fill="#AF3019" font-size="10" font-weight="800" font-family="monospace">BPK</text></svg>',
      'vintage-camera':
        '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 90 90"><rect x="8" y="20" width="74" height="52" rx="14" fill="#FFFFFF" stroke="#181C20" stroke-width="3"/><rect x="14" y="26" width="62" height="40" rx="10" fill="#FE694C" stroke="#181C20" stroke-width="3"/><rect x="28" y="16" width="22" height="12" rx="4" fill="#FFD166" stroke="#181C20" stroke-width="3"/><circle cx="45" cy="46" r="14" fill="#8EE3EF" stroke="#181C20" stroke-width="3"/><circle cx="45" cy="46" r="7" fill="#005D90" stroke="#181C20" stroke-width="2"/></svg>',
      'coconut-drink':
        '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 90 90"><circle cx="45" cy="52" r="28" fill="#FFFFFF" stroke="#181C20" stroke-width="3"/><path d="M50 28 L64 10 L71 14" stroke="#FE694C" stroke-width="5" stroke-linecap="round"/><circle cx="45" cy="52" r="22" fill="#8C5327" stroke="#181C20" stroke-width="3"/><ellipse cx="45" cy="36" rx="16" ry="7" fill="#FFFFFF" stroke="#181C20" stroke-width="2.5"/><circle cx="60" cy="32" r="7" fill="#FFD166" stroke="#181C20" stroke-width="2"/></svg>',
      'tiki-mask':
        '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 90 90"><rect x="18" y="8" width="54" height="74" rx="16" fill="#FFFFFF" stroke="#181C20" stroke-width="3"/><rect x="24" y="14" width="42" height="62" rx="12" fill="#B56537" stroke="#181C20" stroke-width="3"/><path d="M29 29 L41 34 L29 38 Z" fill="#FFD166" stroke="#181C20" stroke-width="2"/><path d="M61 29 L49 34 L61 38 Z" fill="#FFD166" stroke="#181C20" stroke-width="2"/><rect x="31" y="51" width="28" height="14" rx="5" fill="#FFFFFF" stroke="#181C20" stroke-width="2.5"/></svg>',
      polaroid:
        '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 90 90"><rect x="12" y="6" width="66" height="78" rx="8" fill="#FFFFFF" stroke="#181C20" stroke-width="4"/><rect x="19" y="13" width="52" height="44" rx="4" fill="#8EE3EF" stroke="#181C20" stroke-width="2.5"/><path d="M19 47 L37 30 L50 40 L60 32 L71 47 V57 H19 Z" fill="#058163"/><circle cx="58" cy="24" r="5" fill="#FFD166"/><text x="26" y="74" fill="#181C20" font-size="10" font-weight="800" font-family="sans-serif">ALOHA!</text></svg>',
      'passport-stamp':
        '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 90 90"><circle cx="45" cy="45" r="38" fill="#FFFFFF" stroke="#181C20" stroke-width="3"/><circle cx="45" cy="45" r="32" fill="#DEFFEF" stroke="#058163" stroke-width="3.5" stroke-dasharray="6 3"/><text x="45" y="42" text-anchor="middle" fill="#058163" font-size="10" font-weight="800" font-family="monospace">VISITED</text><text x="45" y="56" text-anchor="middle" fill="#AF3019" font-size="12" font-weight="800" font-family="monospace">67/195</text></svg>',
    };

    const blob = new Blob([svgMap[key]], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    loadImage(url)
      .then((img) => {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 512, 512);
          triggerDownload(c.toDataURL('image/png'), `backpacker-kumar-${key}.png`);
          onDownloaded(`Downloaded ${key} sticker!`);
        }
        URL.revokeObjectURL(url);
      })
      .catch(() => URL.revokeObjectURL(url));
  };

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
              Postcards, Stickers &amp; Gang Pass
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
              { id: 'stickers', label: 'Die-Cut Stickers', icon: Sticker },
              { id: 'pass', label: 'Gang ID & Season Pass', icon: IdCard },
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs sm:text-sm font-bold cursor-pointer hover:-translate-y-0.5 transition-transform duration-150"
              >
                <Download className="w-4 h-4" />
                <span>Download Postcard PNG</span>
              </button>
            </div>

            <canvas
              ref={postcardCanvasRef}
              className="w-full aspect-[3/2] rounded-lg border-2 border-light-on-surface bg-light-surface-container"
            />
          </div>
        )}

        {/* Transparent Die-Cut Stickers Tab */}
        {tab === 'stickers' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {STICKER_ITEMS.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex flex-col items-center gap-2.5 text-center"
              >
                <div className="h-20 flex items-center justify-center">
                  <StickerArtwork id={item.id} size={58} />
                </div>
                <span className="font-title text-sm font-semibold">{item.label}</span>
                <button
                  type="button"
                  onClick={() => handleDownloadSticker(item.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface font-label text-xs font-bold cursor-pointer hover:-translate-y-0.5 transition-transform duration-150"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Gang ID Card & VIP Season Pass Tab */}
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
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs sm:text-sm font-bold cursor-pointer hover:-translate-y-0.5 transition-transform duration-150"
              >
                <Download className="w-4 h-4" />
                <span>Download {passFormat === 'id' ? 'ID Card' : 'Season Pass'} PNG</span>
              </button>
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
