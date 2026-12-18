import {
  drawTravelStoryBackdrop,
  fitCanvasFont,
  getSiteHost,
  type StoryComposeOptions,
} from './storyCanvas';

export interface VideoExportResult {
  blob: Blob;
  mimeType: string;
  extension: 'mp4' | 'webm';
}

export interface VideoExportOptions extends StoryComposeOptions {
  backLines: string[];
  stampLabel: string;
  onProgress?: (progress: number) => void;
}

function pickSupportedVideoMimeType(withAudio: boolean): { mimeType: string; extension: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates: Array<{ mimeType: string; extension: 'mp4' | 'webm' }> = withAudio
    ? [
        { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
        { mimeType: 'video/mp4', extension: 'mp4' },
        { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
        { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
        { mimeType: 'video/webm', extension: 'webm' },
      ]
    : [
        { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' },
        { mimeType: 'video/mp4', extension: 'mp4' },
        { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
        { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
        { mimeType: 'video/webm', extension: 'webm' },
      ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return null;
}

async function createBgMusicAudioTrack(durationSeconds: number): Promise<{
  tracks: MediaStreamTrack[];
  cleanup: () => void;
}> {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return { tracks: [], cleanup: () => {} };

    const res = await fetch('/bg-music.mp3');
    if (!res.ok) return { tracks: [], cleanup: () => {} };
    const buf = await res.arrayBuffer();

    const audioCtx = new AudioCtx();
    const audioBuffer = await audioCtx.decodeAudioData(buf);
    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.loop = true;

    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.75, now + 0.5);
    gain.gain.setValueAtTime(0.75, Math.max(now + 0.5, now + durationSeconds - 0.8));
    gain.gain.linearRampToValueAtTime(0.01, now + durationSeconds);

    const dest = audioCtx.createMediaStreamDestination();
    source.connect(gain);
    gain.connect(dest);
    source.start(0);

    return {
      tracks: dest.stream.getAudioTracks(),
      cleanup: () => {
        try {
          source.stop();
        } catch {
          // ignore
        }
        audioCtx.close().catch(() => {});
      },
    };
  } catch {
    return { tracks: [], cleanup: () => {} };
  }
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function wrapBackText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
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
  return lines.slice(0, maxLines);
}

function drawCardBackFace(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  options: VideoExportOptions
) {
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(0, 0, w, h);

  // Outer ink border
  ctx.strokeStyle = '#181C20';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Alternating red/blue Air Mail inner trim
  ctx.save();
  ctx.setLineDash([16, 10]);
  ctx.strokeStyle = '#AF3019';
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, w - 60, h - 60);
  ctx.restore();

  const isLandscape = w >= h;

  if (isLandscape) {
    // Classic 2-column Postcard / Passport Back (matches modal's Air Mail back!)
    const padX = 64;
    const padY = 64;
    const splitX = w * 0.56;

    // Top-left Air Mail header
    ctx.textAlign = 'left';
    ctx.fillStyle = '#AF3019';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(`AIR MAIL · ${options.badgeLabel.toUpperCase()}`, padX, padY + 28, splitX - padX - 24);

    ctx.fillStyle = '#181C20';
    ctx.font = 'bold 50px sans-serif';
    ctx.fillText(options.headline, padX, padY + 86, splitX - padX - 24);

    // Horizontal dashed rule
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#707881';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(padX, padY + 114);
    ctx.lineTo(w - padX, padY + 114);
    ctx.stroke();

    // Vertical postcard divider
    ctx.beginPath();
    ctx.moveTo(splitX, padY + 134);
    ctx.lineTo(splitX, h - padY - 78);
    ctx.stroke();
    ctx.restore();

    // Left column: Personal Message (properly word-wrapped!)
    const message = options.backLines[0] || options.headline;
    ctx.fillStyle = '#404850';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('PERSONAL MESSAGE', padX, padY + 162);

    ctx.fillStyle = '#181C20';
    ctx.font = 'italic bold 34px sans-serif';
    const msgLines = wrapBackText(ctx, `“${message}”`, splitX - padX - 36, 4);
    msgLines.forEach((line, i) => {
      ctx.fillText(line, padX, padY + 214 + i * 44);
    });

    if (options.backLines[1]) {
      ctx.fillStyle = '#005D90';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(`— ${options.backLines[1]}`, padX, padY + 230 + msgLines.length * 44, splitX - padX - 36);
    }

    // Right column: Postage Stamp + Address Lines
    const stampW = 168;
    const stampH = 96;
    const stampX = w - padX - stampW;
    const stampY = padY + 4;
    ctx.save();
    ctx.translate(stampX + stampW / 2, stampY + stampH / 2);
    ctx.rotate(0.06);
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = '#AF3019';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-stampW / 2, -stampH / 2, stampW, stampH, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#AF3019';
    ctx.font = 'bold 23px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(options.stampLabel.toUpperCase(), 0, -4, stampW - 18);
    ctx.font = 'bold 17px monospace';
    ctx.fillText('OFFICIAL', 0, 24, stampW - 18);
    ctx.restore();

    const rightX = splitX + 34;
    const rightW = w - padX - rightX;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#404850';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('TO:', rightX, padY + 162);
    ctx.fillStyle = '#181C20';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('@BackpackerKumar', rightX, padY + 202, rightW);

    if (options.backLines[2]) {
      ctx.fillStyle = '#404850';
      ctx.font = 'bold 21px monospace';
      ctx.fillText('DESTINATION:', rightX, padY + 260);
      ctx.fillStyle = '#058163';
      ctx.font = 'bold 27px monospace';
      ctx.fillText(options.backLines[2], rightX, padY + 300, rightW);
    }

    // Bottom footer dashed rule + banner strip + URL
    if (options.bannerImage) {
      const stripH = 44;
      const stripY = h - padY - 52;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(padX, stripY, w - padX * 2, stripH, 10);
      ctx.clip();
      ctx.globalAlpha = 0.25;
      const bScale = Math.max((w - padX * 2) / options.bannerImage.width, stripH / options.bannerImage.height);
      const bsw = (w - padX * 2) / bScale;
      const bsh = stripH / bScale;
      ctx.drawImage(
        options.bannerImage,
        (options.bannerImage.width - bsw) / 2,
        (options.bannerImage.height - bsh) / 2,
        bsw,
        bsh,
        padX,
        stripY,
        w - padX * 2,
        stripH
      );
      ctx.restore();
    }

    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#707881';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(padX, h - padY - 56);
    ctx.lineTo(w - padX, h - padY - 56);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#404850';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('COLLECTIBLE EDITION', padX, h - padY - 18);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#005D90';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(getSiteHost(), w - padX, h - padY - 18);
    ctx.textAlign = 'left';
  } else {
    // Portrait VIP Pass Back
    ctx.fillStyle = '#005D90';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(options.badgeLabel.toUpperCase(), w / 2, h * 0.2, w - 90);

    ctx.fillStyle = '#181C20';
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText(options.headline, w / 2, h * 0.31, w - 90);

    ctx.fillStyle = '#404850';
    ctx.font = 'bold 24px sans-serif';
    options.backLines.slice(0, 3).forEach((line, idx) => {
      ctx.fillText(line, w / 2, h * 0.48 + idx * 44, w - 100);
    });

    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = '#181C20';
    ctx.lineWidth = 4;
    const pillW = Math.min(w - 100, 440);
    const pillX = (w - pillW) / 2;
    const pillY = h * 0.76;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, 56, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#181C20';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(getSiteHost(), w / 2, pillY + 36, pillW - 28);
    ctx.textAlign = 'left';
  }
}

/**
 * Renders a 10-second 1080x1920 (9:16 Full HD) animated Flip + Shine + Stamp Reveal
 * video completely client-side using Canvas + MediaRecorder (zero backend cost).
 */
export async function exportAnimatedReelVideo(
  sourceCanvas: HTMLCanvasElement,
  options: VideoExportOptions
): Promise<VideoExportResult> {
  const durationMs = 10000;
  const audioSetup = await createBgMusicAudioTrack(durationMs / 1000);
  const hasAudio = audioSetup.tracks.length > 0;
  const format = pickSupportedVideoMimeType(hasAudio) ?? pickSupportedVideoMimeType(false);
  if (!format) {
    audioSetup.cleanup();
    throw new Error('This browser does not support in-browser video recording.');
  }

  const w = 1080;
  const h = 1920;
  const stage = document.createElement('canvas');
  stage.width = w;
  stage.height = h;
  const ctx = stage.getContext('2d');
  if (!ctx) {
    audioSetup.cleanup();
    throw new Error('Could not initialize animation canvas.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Pre-render the card back onto an offscreen canvas for crisp flipping
  const backCanvas = document.createElement('canvas');
  backCanvas.width = sourceCanvas.width;
  backCanvas.height = sourceCanvas.height;
  const backCtx = backCanvas.getContext('2d');
  if (backCtx) {
    backCtx.imageSmoothingEnabled = true;
    backCtx.imageSmoothingQuality = 'high';
    drawCardBackFace(backCtx, backCanvas.width, backCanvas.height, options);
  }

  const videoStream = stage.captureStream(30);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...audioSetup.tracks,
  ]);
  const recorder = new MediaRecorder(combinedStream, {
    mimeType: format.mimeType,
    videoBitsPerSecond: 10_000_000,
    audioBitsPerSecond: hasAudio ? 128_000 : undefined,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise<VideoExportResult>((resolve, reject) => {
    recorder.onerror = () => {
      audioSetup.cleanup();
      reject(new Error('Video recording failed.'));
    };
    recorder.onstop = () => {
      combinedStream.getTracks().forEach((t) => t.stop());
      audioSetup.cleanup();
      resolve({
        blob: new Blob(chunks, { type: format.mimeType }),
        mimeType: format.mimeType,
        extension: format.extension,
      });
    };

    const startTime = performance.now();
    recorder.start(150);

    const drawFrame = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      options.onProgress?.(Math.round(progress * 100));

      // Shared Aloha Atlas travel-journal backdrop (confetti + die-cut stickers + Backpacker Kumar medallion + banner)
      drawTravelStoryBackdrop(
        ctx,
        w,
        h,
        options.logoImage,
        options.userAvatarImage,
        options.bannerImage
      );

      // Top Header Pill (generous spacing below banner + medallion and above card)
      const introT = Math.min(1, elapsed / 700);
      ctx.save();
      ctx.globalAlpha = introT;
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

      ctx.fillStyle = '#181C20';
      ctx.font = 'bold 62px sans-serif';
      ctx.fillText(options.headline, w / 2, options.bannerImage ? 506 : options.logoImage ? 404 : 348, w - 100);
      ctx.restore();

      // Card geometry (Full HD proportions matching 9:16 Story)
      const maxCardW = 960;
      const maxCardH = 900;
      const baseScale = Math.min(maxCardW / sourceCanvas.width, maxCardH / sourceCanvas.height);
      const cardW = sourceCanvas.width * baseScale;
      const cardH = sourceCanvas.height * baseScale;
      const centerX = w / 2;
      const centerY = 1015;

      // 10s Editorial Choreography:
      // 0.0–0.9s: Smooth pop-in
      // 0.9–3.4s: Gentle Ken Burns zoom (1.0 -> 1.035) + diagonal shine sweep on Front
      // 3.4–4.2s: Weightless 0.8s flip to Back (with slight upward lift)
      // 4.2–6.8s: Razor-sharp hold on Air Mail Back
      // 6.8–7.6s: Clean 0.8s flip back to Front
      // 7.6–8.3s: Stamp slam + micro-bounce
      // 8.3–10.0s: Final hero hold + pulsing CTA
      let popScale = elapsed < 900 ? 0.82 + 0.18 * easeOutBack(elapsed / 900) : 1;
      if (elapsed >= 900 && elapsed < 3400) {
        popScale = 1 + 0.032 * easeInOutCubic((elapsed - 900) / 2500);
      }

      let flipAngle = 0;
      let flipLiftY = 0;
      if (elapsed >= 3400 && elapsed < 4200) {
        const t = (elapsed - 3400) / 800;
        flipAngle = easeInOutCubic(t) * Math.PI;
        flipLiftY = -Math.sin(t * Math.PI) * 26;
      } else if (elapsed >= 4200 && elapsed < 6800) {
        flipAngle = Math.PI;
      } else if (elapsed >= 6800 && elapsed < 7600) {
        const t = (elapsed - 6800) / 800;
        flipAngle = Math.PI + easeInOutCubic(t) * Math.PI;
        flipLiftY = -Math.sin(t * Math.PI) * 26;
      }

      const cosA = Math.cos(flipAngle);
      const scaleX = Math.max(0.035, Math.abs(cosA)) * popScale;
      const showBack = cosA < 0;

      // Subtle micro-shake when stamp slams at 7.75s
      let shakeX = 0;
      let shakeY = 0;
      if (elapsed >= 7750 && elapsed <= 8000) {
        const decay = 1 - (elapsed - 7750) / 250;
        shakeX = Math.sin((elapsed - 7750) * 0.14) * 7 * decay;
        shakeY = Math.cos((elapsed - 7750) * 0.18) * 4 * decay;
      }

      ctx.save();
      ctx.translate(centerX + shakeX, centerY + flipLiftY + shakeY);
      ctx.scale(scaleX, popScale);

      // Sticker shadow
      ctx.fillStyle = '#181C20';
      ctx.beginPath();
      ctx.roundRect(-cardW / 2 + 14, -cardH / 2 + 14, cardW, cardH, 30);
      ctx.fill();

      // Active face
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 30);
      ctx.clip();
      ctx.drawImage(showBack ? backCanvas : sourceCanvas, -cardW / 2, -cardH / 2, cardW, cardH);

      // Specular shine sweep across the front card (1.4s..2.6s and 8.2s..9.4s)
      const drawShine = (t: number) => {
        const sx = -cardW * 0.8 + t * cardW * 1.6;
        const shineGrad = ctx.createLinearGradient(sx - 120, -cardH / 2, sx + 120, cardH / 2);
        shineGrad.addColorStop(0, 'rgba(255,255,255,0)');
        shineGrad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
        shineGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = shineGrad;
        ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
      };
      if (elapsed >= 1400 && elapsed <= 2600) {
        drawShine((elapsed - 1400) / 1200);
      } else if (elapsed >= 8200 && elapsed <= 9400) {
        drawShine((elapsed - 8200) / 1200);
      }
      ctx.restore();

      ctx.strokeStyle = '#181C20';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 30);
      ctx.stroke();
      ctx.restore();

      // Official Stamp Slam onto corner (7.6s+)
      if (elapsed >= 7600) {
        const stampT = Math.min(1, (elapsed - 7600) / 260);
        const stampScale = 1.9 - 0.9 * easeOutBack(stampT);
        ctx.save();
        ctx.translate(centerX + cardW * 0.28 + shakeX, centerY - cardH * 0.34 + shakeY);
        ctx.rotate(-0.22);
        ctx.scale(stampScale, stampScale);
        ctx.globalAlpha = Math.min(1, stampT * 1.4);

        ctx.fillStyle = 'rgba(255, 253, 247, 0.96)';
        ctx.strokeStyle = '#AF3019';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(-145, -46, 290, 92, 18);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#AF3019';
        ctx.font = 'bold 28px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(options.stampLabel.toUpperCase(), 0, 10, 260);
        ctx.restore();
      }

      // Bottom Viral Loop CTA (gentle pulse in final phase)
      const pulse =
        elapsed >= 8000 ? 1 + 0.022 * Math.sin(((elapsed - 8000) / 1000) * Math.PI * 2) : 1;
      ctx.save();
      ctx.translate(w / 2, h - 208);
      ctx.scale(pulse, pulse);

      const ctaW = 840;
      const ctaH = 144;
      ctx.fillStyle = '#181C20';
      ctx.beginPath();
      ctx.roundRect(-ctaW / 2 + 8, -ctaH / 2 + 8, ctaW, ctaH, 28);
      ctx.fill();

      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = '#181C20';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-ctaW / 2, -ctaH / 2, ctaW, ctaH, 28);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#005D90';
      ctx.font = 'bold 31px sans-serif';
      ctx.fillText('CLAIM YOURS FREE AT', 0, -18);

      ctx.fillStyle = '#AF3019';
      fitCanvasFont(ctx, getSiteHost(), ctaW - 64, 42, 22, (px) => `bold ${px}px monospace`);
      ctx.fillText(getSiteHost(), 0, 36);
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#181C20';
      ctx.font = 'bold 29px monospace';
      ctx.fillText(
        options.footerTag ?? 'TAG @BACKPACKERKUMAR · #BACKPACKERPASSPORT',
        w / 2,
        h - 82
      );
      ctx.textAlign = 'left';

      if (elapsed < durationMs) {
        requestAnimationFrame(drawFrame);
      } else {
        options.onProgress?.(100);
        recorder.stop();
      }
    };

    requestAnimationFrame(drawFrame);
  });
}
