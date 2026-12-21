import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Camera,
  Plane,
  Trash2,
  X,
} from 'lucide-react';
import { BIOME_OPTIONS } from '../data/expeditions';
import type { DestinationSeries } from '../types/atlas';
import { playCameraShutter } from '../utils/sound';
import { composeStoryCanvas, getSiteHost } from '../utils/storyCanvas';
import { FlipPreviewCard } from './FlipPreviewCard';
import { SocialShareStudio, type ExportMode } from './SocialShareStudio';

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
  const [step, setStep] = useState<'customize' | 'share'>('customize');
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setStep('customize');
    }
  }, [open, initialTab]);
  const [countryId, setCountryId] = useState(selectedDestination.id);

  // Traveler Passport & VIP Season Pass state
  const passFormat = 'id' as const;
  const [explorerName, setExplorerName] = useState('');
  const [homeCity, setHomeCity] = useState('');
  const [postcardName, setPostcardName] = useState('');
  const [postcardNote, setPostcardNote] = useState('');
  const [postcardFlipped, setPostcardFlipped] = useState(false);
  const [passFlipped, setPassFlipped] = useState(false);
  const [exportMode, setExportMode] = useState<ExportMode>('card');
  const [sharePreviewUrl, setSharePreviewUrl] = useState<string | null>(null);
  const [postcardLoading, setPostcardLoading] = useState(true);
  const [passLoading, setPassLoading] = useState(true);
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [openPassMenu, setOpenPassMenu] = useState<'since' | 'dest' | 'style' | null>(null);
  const [sinceSeason, setSinceSeason] = useState(12);
  const [travelStyle, setTravelStyle] = useState<string>(TRAVEL_STYLES[0]);
  const [userPhotoUrl, setUserPhotoUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const postcardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const passCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [bannerImg, setBannerImg] = useState<HTMLImageElement | null>(null);
  const [userAvatarImg, setUserAvatarImg] = useState<HTMLImageElement | null>(null);
  const [showCameraSnap, setShowCameraSnap] = useState(false);
  const cameraSnapTimerRef = useRef<number | null>(null);

  const handleSouvenirFeedback = (label: string) => {
    const lower = label.toLowerCase();
    if (!lower.startsWith('could not') && !lower.includes('failed')) {
      setShowCameraSnap(true);
      if (cameraSnapTimerRef.current) window.clearTimeout(cameraSnapTimerRef.current);
      cameraSnapTimerRef.current = window.setTimeout(() => setShowCameraSnap(false), 1800);
    }
    onDownloaded(label);
  };

  useEffect(() => {
    return () => {
      if (cameraSnapTimerRef.current) window.clearTimeout(cameraSnapTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    loadImage('/logo.webp')
      .then((img) => {
        if (!cancelled) setLogoImg(img);
      })
      .catch(() => { });
    loadImage('/banner.webp')
      .then((img) => {
        if (!cancelled) setBannerImg(img);
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!userPhotoUrl) {
      setUserAvatarImg(null);
      return;
    }
    let cancelled = false;
    loadImage(userPhotoUrl)
      .then((img) => {
        if (!cancelled) setUserAvatarImg(img);
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [userPhotoUrl]);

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

  const getActiveSourceCanvas = () =>
    tab === 'postcard' ? postcardCanvasRef.current : passCanvasRef.current;

  const getExportCanvas = () => {
    const source = getActiveSourceCanvas();
    if (!source) return null;
    if (exportMode === 'card') return source;
    return composeStoryCanvas(
      source,
      tab === 'postcard'
        ? {
          badgeLabel: `${activeDest.seasonLabel} · Postcard`,
          headline: `Greetings from ${activeDest.shortName}`,
          note: postcardNote,
          logoImage: logoImg,
          bannerImage: bannerImg,
        }
        : {
          badgeLabel:
            passFormat === 'id'
              ? `Passport · ${makePassportCode(explorerName.trim() || 'Traveler', sinceSeason)}`
              : `VIP Season Pass · S${sinceSeason}`,
          headline: `${explorerName.trim() || 'Traveler'} · ${activeDest.shortName}`,
          logoImage: logoImg,
          userAvatarImage: userAvatarImg,
          bannerImage: bannerImg,
        }
    );
  };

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
    setPostcardLoading(true);
    const w = (canvas.width = 1200);
    const h = (canvas.height = 800);

    const biomeScene =
      BIOME_OPTIONS.find((b) => b.id === activeDest.biome)?.image ??
      '/backgrounds/tropical-beach.webp';

    const countrySlug = activeDest.shortName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const customWebpPath = `/postcards/${countrySlug}.webp`;
    const customJpgPath = `/postcards/${countrySlug}.jpg`;

    const bgPromise = loadImage(customWebpPath)
      .catch(() => loadImage(customJpgPath))
      .catch(() => loadImage(biomeScene));

    Promise.all([bgPromise, loadImage('/logo.webp')])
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
        ctx.translate(w - 165, 138);
        ctx.rotate(-0.14);
        ctx.strokeStyle = '#AF3019';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 82, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 66, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#AF3019';
        ctx.font = 'bold 21px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('AIR MAIL', 0, -18);
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(activeDest.seasonLabel.toUpperCase(), 0, 12);
        ctx.font = 'bold 18px monospace';
        ctx.fillText(`${activeDest.videos.length} VLOGS`, 0, 40);
        ctx.restore();

        // Optional personal travel note pill on the postcard
        const cleanNote = postcardNote.trim();
        if (cleanNote) {
          ctx.save();
          ctx.fillStyle = 'rgba(255, 253, 247, 0.95)';
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(74, h - 266, w - 148, 66, 18);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#181C20';
          ctx.font = 'italic bold 28px sans-serif';
          ctx.fillText(`“${cleanNote}”`, 98, h - 224, w - 196);
          ctx.restore();
        }

        // Greetings text bottom-left (safe maxWidth so long names never clip)
        ctx.fillStyle = '#FFD166';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText('GREETINGS FROM', 74, h - 154);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 76px sans-serif';
        ctx.fillText(activeDest.shortName.toUpperCase(), 74, h - 78, 560);

        ctx.fillStyle = '#8EE3EF';
        ctx.font = 'bold 24px monospace';
        ctx.textAlign = 'right';
        const cleanPostcardName = postcardName.trim();
        const footerMeta = cleanPostcardName
          ? `${activeDest.lat.toFixed(2)}°, ${activeDest.lon.toFixed(2)}°  |  ${cleanPostcardName}`
          : `${activeDest.lat.toFixed(2)}°, ${activeDest.lon.toFixed(2)}°  |  @BackpackerKumar`;
        ctx.fillText(footerMeta, w - 72, h - 110);

        ctx.fillStyle = '#FFD166';
        ctx.font = 'bold 22px monospace';
        ctx.fillText(getSiteHost(), w - 72, h - 74);
        ctx.textAlign = 'left';
      })
      .catch(() => {
        // ignore load error
      })
      .finally(() => {
        if (!cancelled) setPostcardLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, tab, activeDest, postcardName, postcardNote]);

  // Render live Gang ID Card OR VIP Season Pass Ticket onto canvas
  useEffect(() => {
    if (!open || tab !== 'pass') return;
    const canvas = passCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    setPassLoading(true);
    const displayName = (explorerName.trim() || 'Traveler').slice(0, 22);
    const displayCity = (homeCity.trim() || 'Earth').slice(0, 24);
    const passportCode = makePassportCode(displayName, sinceSeason);
    const styleBadge = travelStyle.toUpperCase();

    const photoPromise = userPhotoUrl
      ? loadImage(userPhotoUrl).catch(() => null)
      : Promise.resolve(null);

    Promise.all([loadImage('/logo.webp'), loadImage('/banner.webp').catch(() => null), photoPromise])
      .then(([logo, banner, userPhoto]) => {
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
          ctx.save();
          ctx.fillStyle = '#005D90';
          ctx.beginPath();
          ctx.roundRect(22, 22, w - 44, 114, [28, 28, 0, 0]);
          ctx.fill();
          if (banner) {
            ctx.clip();
            ctx.globalAlpha = 0.22;
            drawCoverImage(ctx, banner, 22, 22, w - 44, 114);
            ctx.globalAlpha = 1;
          }
          ctx.restore();
          ctx.strokeStyle = '#181C20';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.roundRect(22, 22, w - 44, 114, [28, 28, 0, 0]);
          ctx.stroke();

          ctx.fillStyle = '#FFD166';
          ctx.font = 'bold 17px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`PASSPORT NO. ${passportCode} · @BACKPACKERKUMAR`, w / 2, 60);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 34px sans-serif';
          ctx.fillText('BACKPACKER KUMAR · SEASON PASS', w / 2, 106, w - 120);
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
          ctx.font = 'bold 17px monospace';
          ctx.fillText(
            `FROM ${displayCity.toUpperCase()}  ->  ${activeDest.shortName.toUpperCase()}  |  ${passportCode}`,
            58,
            558,
            w - 360
          );
          ctx.fillStyle = '#005D90';
          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'right';
          ctx.fillText(getSiteHost(), w - 58, 558);
          ctx.textAlign = 'left';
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
          ctx.save();
          ctx.fillStyle = '#FE694C';
          ctx.beginPath();
          ctx.roundRect(28, 28, w - 56, 150, [32, 32, 0, 0]);
          ctx.fill();
          if (banner) {
            ctx.clip();
            ctx.globalAlpha = 0.22;
            drawCoverImage(ctx, banner, 28, 28, w - 56, 150);
            ctx.globalAlpha = 1;
          }
          ctx.restore();
          ctx.beginPath();
          ctx.roundRect(28, 28, w - 56, 150, [32, 32, 0, 0]);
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
          ctx.fillText('@BACKPACKERKUMAR', 196, 886, 380);
          ctx.fillStyle = '#058163';
          ctx.font = 'bold 16px monospace';
          ctx.fillText(`SINCE SEASON ${sinceSeason} · 67 COUNTRIES`, 196, 918, 380);
          ctx.fillStyle = '#005D90';
          ctx.font = 'bold 15px monospace';
          ctx.fillText(getSiteHost(), 196, 948, 380);
        }
      })
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (!cancelled) setPassLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, tab, passFormat, explorerName, homeCity, sinceSeason, travelStyle, userPhotoUrl, activeDest]);

  // Refresh live desktop/tablet export preview whenever Step 2 or exportMode changes
  useEffect(() => {
    if (!open || step !== 'share') return;
    const timer = window.setTimeout(() => {
      const canvas = getExportCanvas();
      setSharePreviewUrl(canvas ? canvas.toDataURL('image/png') : null);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [
    open,
    step,
    exportMode,
    tab,
    passFormat,
    activeDest,
    postcardNote,
    postcardName,
    explorerName,
    homeCity,
    sinceSeason,
    travelStyle,
    userPhotoUrl,
    logoImg,
    bannerImg,
    userAvatarImg,
  ]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="souvenirs-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 sm:bg-black/65 sm:backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative animate-sheet-up w-full ${tab === 'pass' ? 'sm:max-w-4xl' : 'sm:max-w-3xl'
          } max-h-[94dvh] sm:h-auto sm:max-h-[90dvh] rounded-t-2xl sm:rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-t-2 border-x-2 sm:border-2 border-light-on-surface sticker-shadow-lg p-3.5 sm:p-6 flex flex-col gap-3 sm:gap-4 overflow-hidden`}
      >
        <header className="flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <div>
              <span className="font-label text-xs font-semibold text-light-secondary dark:text-dark-secondary uppercase">
                Free Travel Collectibles
              </span>
              <h2 id="souvenirs-title" className="font-headline text-2xl sm:text-3xl leading-none">
                {tab === 'postcard' ? 'Country Postcards' : 'Season Pass'}
              </h2>
            </div>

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

        {/* Scrollable Center Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden atlas-scroll pr-0.5">
          {/* Postcards View (keeps canvas mounted in both steps) */}
          {tab === 'postcard' && (
            <div className={step === 'customize' ? 'grid grid-cols-1 md:grid-cols-[290px_1fr] gap-4 items-start' : 'hidden'}>
              {/* Left Column: Postcard Controls + Next CTA */}
              <div className="flex flex-col gap-2.5">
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

                <textarea
                  rows={3}
                  value={postcardNote}
                  onChange={(e) => setPostcardNote(e.target.value)}
                  maxLength={90}
                  placeholder="Write a personal travel note on the postcard..."
                  aria-label="Personal note on postcard"
                  className="w-full px-3.5 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-body text-sm leading-snug resize-none focus:outline-none focus:ring-2 focus:ring-light-primary"
                />

                <button
                  type="button"
                  onClick={() => setStep('share')}
                  className="hidden md:inline-flex interactive-lift w-full items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-sm font-bold cursor-pointer mt-1"
                >
                  <span>Next: Share &amp; Download</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Right Column: Live 3D Flip Postcard */}
              <div className="flex items-center justify-center sm:rounded-xl sm:bg-light-surface-container-low sm:dark:bg-dark-surface-container-high sm:border-2 sm:border-light-outline-variant sm:dark:border-dark-outline-variant p-1 sm:p-4">
                <FlipPreviewCard
                  flipped={postcardFlipped}
                  onToggleFlip={() => setPostcardFlipped((f) => !f)}
                  containerClassName="w-full max-w-[460px] aspect-[3/2]"
                  hintLabel="Flip Postcard"
                  front={
                    <div className="relative w-full h-full">
                      <canvas
                        ref={postcardCanvasRef}
                        className="w-full h-full rounded-lg border-2 border-light-on-surface bg-light-surface-container"
                      />
                      {postcardLoading && (
                        <div className="absolute inset-0 rounded-lg border-2 border-light-on-surface bg-light-surface-container-low/95 dark:bg-dark-surface-container-high/95 flex flex-col items-center justify-center gap-3 px-6">
                          <div className="w-full max-w-[220px] flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                              HOME
                            </span>
                            <div className="relative flex-1 h-5 flex items-center">
                              <div className="w-full border-t-2 border-dashed border-light-primary/50" />
                              <motion.div
                                animate={
                                  prefersReducedMotion
                                    ? undefined
                                    : { x: ['0%', '82%', '0%'] }
                                }
                                transition={{
                                  duration: 2.2,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }}
                                className="absolute left-0 flex items-center justify-center text-light-primary"
                              >
                                <Plane className="w-4 h-4 rotate-45 fill-current" />
                              </motion.div>
                            </div>
                            <span className="font-mono text-[10px] font-bold uppercase text-light-secondary dark:text-dark-secondary truncate max-w-[80px]">
                              {activeDest.shortName}
                            </span>
                          </div>
                          <span className="font-label text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            In transit to {activeDest.shortName}…
                          </span>
                        </div>
                      )}
                    </div>
                  }
                  back={
                    <div className="w-full h-full rounded-lg border-2 border-light-on-surface bg-[#FFFDF7] text-[#181C20] p-4 sm:p-5 flex flex-col justify-between">
                      <div className="flex items-start justify-between border-b-2 border-dashed border-[#707881] pb-2.5">
                        <div>
                          <p className="font-mono text-[10px] font-bold text-[#AF3019] uppercase">
                            Air Mail · {activeDest.seasonLabel}
                          </p>
                          <h3 className="font-headline text-xl sm:text-2xl">
                            Greetings from {activeDest.shortName}
                          </h3>
                        </div>
                        <div className="px-2 py-0.5 rounded-lg border-2 border-[#AF3019] font-mono text-[10px] font-bold text-[#AF3019] rotate-3">
                          {activeDest.videos.length} VLOGS
                        </div>
                      </div>
                      <div className="my-auto py-2">
                        <p className="font-mono text-[10px] uppercase text-[#404850] mb-1">
                          Personal Message
                        </p>
                        <p className="font-body text-sm italic leading-relaxed">
                          {postcardNote.trim()
                            ? `“${postcardNote.trim()}”`
                            : `“Exploring ${activeDest.shortName} with @BackpackerKumar!”`}
                        </p>
                        {postcardName.trim() && (
                          <p className="font-label text-xs font-bold text-[#005D90] mt-1.5">
                            — {postcardName.trim()}
                          </p>
                        )}
                      </div>
                      <div className="[container-type:inline-size] flex items-center justify-between gap-2 border-t-2 border-dashed border-[#707881] pt-2 font-mono text-[clamp(8px,2.5cqw,11px)]">
                        <span className="text-[#404850] shrink-0">
                          {activeDest.lat.toFixed(2)}°, {activeDest.lon.toFixed(2)}°
                        </span>
                        <span className="font-bold text-[#005D90] truncate">
                          {getSiteHost()}
                        </span>
                      </div>
                    </div>
                  }
                />
              </div>

            </div>
          )}

          {/* Season Pass & Gang ID Tab (keeps canvas mounted in both steps) */}
          {tab === 'pass' && (
            <div className={step === 'customize' ? 'grid grid-cols-1 md:grid-cols-[310px_1fr] gap-5 items-start' : 'hidden'}>
              {/* Left Column: Controls & Actions */}
              <div className="flex flex-col gap-3">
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
                      placeholder="Your Name"
                      aria-label="Your name"
                      className="w-full px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-body text-xs sm:text-sm"
                    />
                    <input
                      type="text"
                      value={homeCity}
                      maxLength={24}
                      onChange={(e) => setHomeCity(e.target.value)}
                      placeholder="Your Place"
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

                  {/* Desktop Primary CTA */}
                  <button
                    type="button"
                    onClick={() => setStep('share')}
                    className="hidden md:inline-flex interactive-lift w-full items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-sm font-bold cursor-pointer mt-1"
                  >
                    <span>Next: Share &amp; Download</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Right Column: Live 3D Flip Stage */}
              <div className="flex items-center justify-center sm:rounded-xl sm:bg-light-surface-container-low sm:dark:bg-dark-surface-container-high sm:border-2 sm:border-light-outline-variant sm:dark:border-dark-outline-variant p-1 sm:p-4 sm:min-h-[320px]">
                <FlipPreviewCard
                  flipped={passFlipped}
                  onToggleFlip={() => setPassFlipped((f) => !f)}
                  hintLabel="Flip Pass"
                  containerClassName={
                    passFormat === 'id'
                      ? 'w-full max-w-[460px] aspect-[1000/620]'
                      : 'h-[370px] w-auto aspect-[640/1020]'
                  }
                  front={
                    <div className="relative w-full h-full">
                      <canvas
                        ref={passCanvasRef}
                        className={
                          passFormat === 'id'
                            ? 'w-full h-full rounded-lg border-2 border-light-on-surface bg-sand-gold'
                            : 'w-full h-full rounded-lg border-2 border-light-on-surface bg-lagoon-sky'
                        }
                      />
                      {passLoading && (
                        <div className="absolute inset-0 rounded-lg border-2 border-light-on-surface bg-light-surface-container-low/95 dark:bg-dark-surface-container-high/95 flex flex-col items-center justify-center gap-3 px-6">
                          <div className="w-full max-w-[200px] flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                              GATE
                            </span>
                            <div className="relative flex-1 h-5 flex items-center">
                              <div className="w-full border-t-2 border-dashed border-light-primary/50" />
                              <motion.div
                                animate={
                                  prefersReducedMotion
                                    ? undefined
                                    : { x: ['0%', '80%', '0%'] }
                                }
                                transition={{
                                  duration: 2.2,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }}
                                className="absolute left-0 flex items-center justify-center text-light-primary"
                              >
                                <Plane className="w-4 h-4 rotate-45 fill-current" />
                              </motion.div>
                            </div>
                            <span className="font-mono text-[10px] font-bold uppercase text-light-secondary dark:text-dark-secondary shrink-0">
                              PASS
                            </span>
                          </div>
                          <span className="font-label text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Printing Season Pass…
                          </span>
                        </div>
                      )}
                    </div>
                  }
                  back={
                    <div className="w-full h-full rounded-lg border-2 border-light-on-surface bg-[#FFFDF7] text-[#181C20] p-4 sm:p-5 flex flex-col justify-between">
                      <div className="flex items-center justify-between border-b-2 border-[#181C20] pb-2">
                        <span className="font-mono text-[11px] font-bold text-[#005D90]">
                          {makePassportCode(explorerName.trim() || 'Traveler', sinceSeason)}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#FFD166] border border-[#181C20] font-mono text-[10px] font-bold">
                          VERIFIED FAN
                        </span>
                      </div>
                      <div className="my-auto flex flex-col gap-1.5 text-center">
                        <p className="font-mono text-[10px] uppercase text-[#404850]">
                          Official Traveler Credential
                        </p>
                        <p className="font-headline text-xl sm:text-2xl text-[#181C20]">
                          {explorerName.trim() || 'Traveler'}
                        </p>
                        <p className="font-label text-xs font-bold text-[#AF3019]">
                          {travelStyle} · Fan Since S{sinceSeason}
                        </p>
                        <p className="font-body text-xs text-[#404850]">
                          Next Stop: {activeDest.shortName} ({activeDest.seasonLabel})
                        </p>
                      </div>
                      <div className="[container-type:inline-size] rounded-lg bg-[#F1F4F9] border border-[#181C20] px-2.5 py-2 text-center overflow-hidden">
                        <p className="font-mono text-[clamp(7px,3.6cqw,10px)] text-[#404850] whitespace-nowrap">
                          CLAIM YOUR PASSPORT FREE AT
                        </p>
                        <p className="font-mono text-[clamp(8px,4.8cqw,12px)] font-bold text-[#005D90] whitespace-nowrap">
                          {getSiteHost()}
                        </p>
                      </div>
                    </div>
                  }
                />
              </div>
            </div>
          )}

          {/* Step 2: Dedicated Zero-Scroll Share Studio (with Live Preview on Tablet/Desktop) */}
          {step === 'share' && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.18, ease: [0.23, 1, 0.32, 1] }
              }
              className="w-full grid grid-cols-1 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr] gap-4 items-stretch"
            >
              {/* Live Export Preview (Tablet & Desktop only) */}
              <div className="hidden md:flex h-full flex-col items-center justify-center gap-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-outline-variant dark:border-dark-outline-variant p-3 min-h-[300px]">
                <div className="relative flex items-center justify-center">
                  {sharePreviewUrl ? (
                    <img
                      src={sharePreviewUrl}
                      alt={`${tab === 'postcard' ? 'Postcard' : 'Season Pass'} ${exportMode} preview`}
                      className={
                        exportMode === 'card'
                          ? 'max-h-[250px] w-auto max-w-full rounded-lg border-2 border-light-on-surface sticker-shadow-sm object-contain'
                          : 'h-[310px] w-auto rounded-xl border-2 border-light-on-surface sticker-shadow-sm object-contain'
                      }
                    />
                  ) : (
                    <div className="h-[220px] w-[200px] rounded-lg border-2 border-dashed border-light-outline-variant flex items-center justify-center font-label text-xs text-light-on-surface-variant">
                      Generating preview…
                    </div>
                  )}
                  {exportMode === 'reel' && (
                    <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-1 rounded-full bg-light-on-surface/90 text-light-surface-container-lowest font-mono text-[10px] font-bold">
                      10s Animated Reel · With Music
                    </span>
                  )}
                </div>
                <span className="font-label text-[10px] font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {exportMode === 'card'
                    ? 'Photo Export Preview'
                    : exportMode === 'story'
                      ? '9:16 Story Preview'
                      : '9:16 Video Preview'}
                </span>
              </div>

              <SocialShareStudio
                exportMode={exportMode}
                onExportModeChange={setExportMode}
                getSourceCanvas={getActiveSourceCanvas}
                getExportCanvas={getExportCanvas}
                reelOptions={
                  tab === 'postcard'
                    ? {
                      badgeLabel: `${activeDest.seasonLabel} · Postcard`,
                      headline: `Greetings from ${activeDest.shortName}`,
                      note: postcardNote,
                      stampLabel: 'AIR MAIL',
                      logoImage: logoImg,
                      bannerImage: bannerImg,
                      backLines: [
                        postcardNote.trim() || `Exploring ${activeDest.shortName}!`,
                        postcardName.trim() ? `From ${postcardName.trim()}` : '@BackpackerKumar',
                        `${activeDest.lat.toFixed(2)}°, ${activeDest.lon.toFixed(2)}°`,
                      ],
                    }
                    : {
                      badgeLabel:
                        passFormat === 'id'
                          ? `Passport · ${makePassportCode(explorerName.trim() || 'Traveler', sinceSeason)}`
                          : `VIP Season Pass · S${sinceSeason}`,
                      headline: `${explorerName.trim() || 'Traveler'} · ${activeDest.shortName}`,
                      stampLabel: `SEASON ${sinceSeason}`,
                      logoImage: logoImg,
                      bannerImage: bannerImg,
                      userAvatarImage: userAvatarImg,
                      backLines: [
                        `${travelStyle} · Fan Since S${sinceSeason}`,
                        `Home: ${homeCity.trim() || 'Earth'}`,
                        `Dream Dest: ${activeDest.shortName}`,
                      ],
                    }
                }
                shareTitle={
                  tab === 'postcard'
                    ? `Backpacker Kumar — ${activeDest.shortName} Postcard`
                    : `Backpacker Kumar — ${passFormat === 'id' ? 'Traveler Passport' : 'VIP Season Pass'}`
                }
                filenameBase={
                  tab === 'postcard'
                    ? `kumar-postcard-${activeDest.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
                    : passFormat === 'id'
                      ? 'backpacker-kumar-traveler-passport'
                      : 'backpacker-kumar-vip-season-pass'
                }
                defaultCaption={
                  tab === 'postcard'
                    ? postcardNote.trim()
                      ? `${postcardNote.trim()} — Greetings from ${activeDest.shortName} (${activeDest.seasonLabel})! @BackpackerKumar #BackpackerPassport https://backpackerkumar.vercel.app`
                      : `Greetings from ${activeDest.shortName} (${activeDest.seasonLabel})! Claim your @BackpackerKumar postcard at https://backpackerkumar.vercel.app #BackpackerPassport`
                    : `Got my @BackpackerKumar ${passFormat === 'id' ? 'Traveler Passport' : 'VIP Season Pass'
                    } (${makePassportCode(explorerName.trim() || 'Traveler', sinceSeason)})! Fan since S${sinceSeason}, dreaming of ${activeDest.shortName}. Claim yours at https://backpackerkumar.vercel.app #BackpackerPassport`
                }
                onFeedback={handleSouvenirFeedback}
              />
            </motion.div>
          )}
        </div>

        {/* Celebratory Camera Snap overlay on postcard/pass save */}
        {showCameraSnap && !prefersReducedMotion && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            className="pointer-events-none absolute right-4 bottom-4 sm:right-6 sm:bottom-6 z-40 w-32 h-32 sm:w-44 sm:h-44"
          >
            <img
              src="/mascot/camera-snap.webp"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.45)]"
            />
          </motion.div>
        )}

        {/* Pinned Mobile Bottom CTA on Step 1 */}
        {step === 'customize' && (
          <div className="md:hidden shrink-0 pt-1 bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
            <button
              type="button"
              onClick={() => setStep('share')}
              className="interactive-lift w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-sm font-bold cursor-pointer"
            >
              <span>Next: Share &amp; Download</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
