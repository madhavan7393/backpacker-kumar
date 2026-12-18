const DEFAULT_SITE_HOST = 'backpackerkumar.vercel.app';
const DEFAULT_SITE_ORIGIN = 'https://backpackerkumar.vercel.app';

export function getSiteHost(): string {
  if (
    typeof window !== 'undefined' &&
    window.location.host &&
    !window.location.hostname.includes('localhost') &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return window.location.host;
  }
  return DEFAULT_SITE_HOST;
}

export function getSiteOrigin(): string {
  if (
    typeof window !== 'undefined' &&
    window.location.origin &&
    !window.location.hostname.includes('localhost') &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return window.location.origin;
  }
  return DEFAULT_SITE_ORIGIN;
}

export function fitCanvasFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startPx: number,
  minPx: number,
  fontStyle: (px: number) => string
): void {
  let size = startPx;
  while (size > minPx) {
    ctx.font = fontStyle(size);
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  ctx.font = fontStyle(size);
}

export interface StoryComposeOptions {
  badgeLabel: string;
  headline: string;
  note?: string;
  accentColor?: string;
  footerTag?: string;
  logoImage?: HTMLImageElement | null;
  userAvatarImage?: HTMLImageElement | null;
  bannerImage?: HTMLImageElement | null;
}

/**
 * Converts an HTMLCanvasElement to a PNG Blob.
 */
export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

/**
 * Triggers a client-side PNG file download from a canvas.
 */
export function triggerCanvasDownload(canvas: HTMLCanvasElement, filename: string): void {
  const triggerUrl = (url: string, revoke: boolean) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (revoke) {
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  };

  if (typeof canvas.toBlob === 'function') {
    canvas.toBlob((blob) => {
      if (blob) {
        triggerUrl(URL.createObjectURL(blob), true);
      } else {
        triggerUrl(canvas.toDataURL('image/png'), false);
      }
    }, 'image/png');
    return;
  }

  triggerUrl(canvas.toDataURL('image/png'), false);
}

/**
 * Copies a canvas image as PNG to the user's system clipboard so they can
 * paste (Ctrl+V / Cmd+V) directly into X, Facebook, WhatsApp Web, or Telegram.
 */
export async function copyCanvasImageToClipboard(canvas: HTMLCanvasElement): Promise<boolean> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
    return false;
  }
  const blob = await canvasToPngBlob(canvas);
  if (!blob) return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function drawDieCutBadgeSticker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  text: string,
  bgColor: string,
  textColor: string,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  ctx.font = 'bold 28px monospace';
  const tw = ctx.measureText(text).width;
  const bw = tw + 48;
  const bh = 60;

  // Hard offset shadow
  ctx.fillStyle = 'rgba(24, 28, 32, 0.25)';
  ctx.beginPath();
  ctx.roundRect(-bw / 2 + 5, -bh / 2 + 6, bw, bh, 30);
  ctx.fill();

  // White die-cut border
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#181C20';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-bw / 2 - 5, -bh / 2 - 5, bw + 10, bh + 10, 35);
  ctx.fill();
  ctx.stroke();

  // Colored inner pill
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 30);
  ctx.fill();

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawStampCircleSticker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  topText: string,
  bottomText: string,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = 'rgba(255, 253, 247, 0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.round(radius * 0.24)}px monospace`;
  ctx.fillText(topText, 0, -radius * 0.14);
  ctx.font = `bold ${Math.round(radius * 0.22)}px sans-serif`;
  ctx.fillText(bottomText, 0, radius * 0.28);
  ctx.restore();
}

/**
 * Draws the shared Aloha Atlas travel-journal backdrop with cartographic grid,
 * flight-path arcs, die-cut travel stickers, and celebratory confetti.
 * Reused across both 9:16 Story PNG and 3s Animated Reel exports.
 */
export function drawTravelStoryBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  logoImage?: HTMLImageElement | null,
  userAvatarImage?: HTMLImageElement | null,
  bannerImage?: HTMLImageElement | null
): void {
  const s = w / 1080;

  // Bright, airy sunlit travel journal gradient (Lagoon Sky -> Warm Paper -> Sand Gold)
  const bg = ctx.createLinearGradient(0, 0, w * 0.3, h);
  bg.addColorStop(0, '#CFF4FA');
  bg.addColorStop(0.45, '#FFFDF7');
  bg.addColorStop(1, '#FFE8A6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Crisp 100%-opacity YouTube channel banner at the very top of Story & Reel
  const bannerH = bannerImage
    ? Math.round(w * (bannerImage.height / bannerImage.width))
    : 0;
  if (bannerImage && bannerH > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bannerImage, 0, 0, w, bannerH);
    ctx.strokeStyle = '#181C20';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(0, bannerH);
    ctx.lineTo(w, bannerH);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle cartographic dot grid
  ctx.save();
  ctx.fillStyle = 'rgba(0, 93, 144, 0.10)';
  const step = 44 * s;
  for (let gx = step; gx < w; gx += step) {
    for (let gy = step; gy < h; gy += step) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Sweeping dashed flight-path arcs
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 93, 144, 0.22)';
  ctx.lineWidth = 3 * s;
  ctx.setLineDash([12 * s, 10 * s]);
  ctx.beginPath();
  ctx.moveTo(-40 * s, h * 0.22);
  ctx.quadraticCurveTo(w * 0.5, h * 0.08, w + 40 * s, h * 0.28);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-40 * s, h * 0.78);
  ctx.quadraticCurveTo(w * 0.45, h * 0.90, w + 40 * s, h * 0.72);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Festive travel confetti around the perimeter
  const confettiPalette = ['#FFD166', '#FE694C', '#005D90', '#058163', '#8EE3EF'];
  const confettiPieces: Array<[number, number, number, number, number]> = [
    [0.07, 0.17, 18, 9, 0.4],
    [0.05, 0.25, 14, 14, 0.9],
    [0.86, 0.16, 20, 9, -0.5],
    [0.94, 0.23, 13, 13, 0.2],
    [0.07, 0.33, 16, 8, -0.7],
    [0.93, 0.32, 18, 9, 0.6],
    [0.06, 0.72, 18, 9, 0.5],
    [0.93, 0.74, 16, 8, -0.4],
    [0.12, 0.86, 14, 14, 0.8],
    [0.88, 0.87, 18, 9, -0.6],
    [0.08, 0.94, 16, 8, 0.3],
    [0.92, 0.94, 14, 14, -0.3],
  ];
  confettiPieces.forEach(([px, py, cw, ch, rot], idx) => {
    ctx.save();
    ctx.translate(px * w, py * h);
    ctx.rotate(rot);
    ctx.fillStyle = confettiPalette[idx % confettiPalette.length];
    ctx.strokeStyle = '#181C20';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.roundRect((-cw * s) / 2, (-ch * s) / 2, cw * s, ch * s, 3 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Clean framing stamps only (scaled up for mobile legibility)
  const topStickerY = bannerH > 0 ? bannerH + 74 * s : 128 * s;
  drawDieCutBadgeSticker(ctx, 175 * s, topStickerY, -0.11, 'WORLD ATLAS', '#FE694C', '#FFFFFF', s * 0.95);
  drawStampCircleSticker(
    ctx,
    w - 135 * s,
    topStickerY + 14 * s,
    74 * s,
    0.15,
    '67 NATIONS',
    'STAMPED',
    '#AF3019'
  );

  // Personalized Backpacker Kumar Creator Medallion below the banner
  if (logoImage) {
    const r = 64 * s;
    const cy = bannerH > 0 ? bannerH + 18 * s : 110 * s;
    const hasUser = Boolean(userAvatarImage);
    const logoX = hasUser ? w / 2 - 42 * s : w / 2;

    const drawAvatar = (img: HTMLImageElement, cx: number, ringColor: string) => {
      ctx.save();
      ctx.fillStyle = 'rgba(24, 28, 32, 0.25)';
      ctx.beginPath();
      ctx.arc(cx + 4 * s, cy + 5 * s, r + 5 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r + 5 * s, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 3.5 * s;
      ctx.strokeStyle = '#181C20';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      const scale = Math.max((r * 2) / img.width, (r * 2) / img.height);
      const sw = (r * 2) / scale;
      const sh = (r * 2) / scale;
      ctx.drawImage(
        img,
        (img.width - sw) / 2,
        (img.height - sh) / 2,
        sw,
        sh,
        cx - r,
        cy - r,
        r * 2,
        r * 2
      );
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    drawAvatar(logoImage, logoX, '#181C20');
    if (userAvatarImage) {
      drawAvatar(userAvatarImage, w / 2 + 42 * s, '#FE694C');
    }

    // Small @BackpackerKumar pill overlapping bottom of avatar
    drawDieCutBadgeSticker(
      ctx,
      w / 2,
      cy + r + 12 * s,
      0,
      '@BACKPACKERKUMAR',
      '#181C20',
      '#FFD166',
      s * 0.85
    );
  }
}

/**
 * Composes a 1080x1920 (9:16) vertical Story PNG optimized for Instagram Stories
 * and WhatsApp Status from any rendered Passport, VIP Pass, or Postcard canvas.
 */
export function composeStoryCanvas(
  sourceCanvas: HTMLCanvasElement,
  options: StoryComposeOptions
): HTMLCanvasElement {
  const story = document.createElement('canvas');
  const w = (story.width = 1080);
  const h = (story.height = 1920);
  const ctx = story.getContext('2d');
  if (!ctx) return sourceCanvas;

  drawTravelStoryBackdrop(
    ctx,
    w,
    h,
    options.logoImage,
    options.userAvatarImage,
    options.bannerImage
  );

  // Top Header Pill (generous breathing room below medallion and above headline)
  const pillW = 680;
  const pillH = 68;
  const pillX = (w - pillW) / 2;
  const pillY = options.bannerImage ? 336 : options.logoImage ? 248 : 190;
  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = '#181C20';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 34);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#181C20';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(options.badgeLabel.toUpperCase(), w / 2, pillY + 45, pillW - 48);

  // Headline in crisp deep ink (balanced gap below pill & above card)
  ctx.fillStyle = '#181C20';
  ctx.font = 'bold 62px sans-serif';
  ctx.fillText(options.headline, w / 2, options.bannerImage ? 506 : options.logoImage ? 404 : 348, w - 100);

  // Fit source card cleanly into the center frame
  const maxCardW = 960;
  const maxCardH = options.note?.trim() ? 800 : 940;
  const scale = Math.min(maxCardW / sourceCanvas.width, maxCardH / sourceCanvas.height);
  const drawW = sourceCanvas.width * scale;
  const drawH = sourceCanvas.height * scale;
  const cardX = (w - drawW) / 2;
  const cardCenterY = options.note?.trim() ? 950 : 1015;
  const cardY = cardCenterY - drawH / 2;

  // Hard sticker offset shadow
  ctx.fillStyle = '#181C20';
  ctx.beginPath();
  ctx.roundRect(cardX + 14, cardY + 14, drawW, drawH, 30);
  ctx.fill();

  // Card image with crisp ink border
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, drawW, drawH, 30);
  ctx.clip();
  ctx.drawImage(sourceCanvas, cardX, cardY, drawW, drawH);
  ctx.restore();

  ctx.strokeStyle = '#181C20';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, drawW, drawH, 30);
  ctx.stroke();

  // Playful washi-tape corners on the mounted card
  const drawWashiTape = (tx: number, ty: number, angle: number, color: string) => {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#181C20';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-64, -18, 128, 36, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  drawWashiTape(cardX + 44, cardY + 4, -0.45, 'rgba(255, 209, 102, 0.92)');
  drawWashiTape(cardX + drawW - 44, cardY + 4, 0.45, 'rgba(142, 227, 239, 0.92)');

  // Optional personal travel note speech card beneath the card
  const cleanNote = options.note?.trim();
  if (cleanNote) {
    const noteY = cardY + drawH + 40;
    const noteW = 900;
    const noteX = (w - noteW) / 2;

    // Hard offset shadow
    ctx.fillStyle = '#181C20';
    ctx.beginPath();
    ctx.roundRect(noteX + 8, noteY + 8, noteW, 192, 24);
    ctx.fill();

    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = '#181C20';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(noteX, noteY, noteW, 192, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = options.accentColor ?? '#AF3019';
    ctx.font = 'bold 25px monospace';
    ctx.fillText('TRAVELER NOTE', w / 2, noteY + 42);

    ctx.fillStyle = '#181C20';
    ctx.font = 'italic bold 37px sans-serif';
    const lines = wrapCanvasText(ctx, `“${cleanNote}”`, noteW - 72);
    lines.forEach((line, idx) => {
      ctx.fillText(line, w / 2, noteY + 94 + idx * 44, noteW - 64);
    });
  }

  // Bottom Viral Loop CTA (safe above Instagram Story bottom reply bar)
  const ctaW = 840;
  const ctaH = 144;
  const ctaX = (w - ctaW) / 2;
  const ctaY = h - 285;

  ctx.fillStyle = '#181C20';
  ctx.beginPath();
  ctx.roundRect(ctaX + 8, ctaY + 8, ctaW, ctaH, 28);
  ctx.fill();

  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = '#181C20';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(ctaX, ctaY, ctaW, ctaH, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#005D90';
  ctx.font = 'bold 31px sans-serif';
  ctx.fillText('CLAIM YOURS FREE AT', w / 2, ctaY + 54);

  ctx.fillStyle = '#AF3019';
  fitCanvasFont(ctx, getSiteHost(), ctaW - 64, 42, 22, (px) => `bold ${px}px monospace`);
  ctx.fillText(getSiteHost(), w / 2, ctaY + 110);

  // Subtle hashtag line at very bottom
  ctx.fillStyle = '#181C20';
  ctx.font = 'bold 29px monospace';
  ctx.fillText(
    options.footerTag ?? 'TAG @BACKPACKERKUMAR · #BACKPACKERPASSPORT',
    w / 2,
    h - 86
  );
  ctx.textAlign = 'left';

  return story;
}
