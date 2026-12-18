import React, { useEffect, useRef } from 'react';

export interface StampEvent {
  id: number;
  title: string;
  subtitle: string;
}

interface StampConfettiOverlayProps {
  event: StampEvent | null;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vRot: number;
  life: number;
}

const COLORS = ['#FFD166', '#FE694C', '#8EE3EF', '#058163', '#FFFFFF'];

export const StampConfettiOverlay: React.FC<StampConfettiOverlayProps> = ({ event }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!event) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);

    const particles: Particle[] = Array.from({ length: 58 }, () => ({
      x: w * (0.32 + Math.random() * 0.36),
      y: h * 0.42,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 11 - 4,
      size: 6 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      life: 1,
    }));

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const p of particles) {
        if (p.life <= 0) continue;
        alive = true;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.38;
        p.rot += p.vRot;
        p.life -= 0.017;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#181C20';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
      if (alive) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [event]);

  if (!event) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] flex items-start justify-center pt-16">
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full" />
      <div
        key={event.id}
        className="animate-stamp-pop relative px-5 py-2.5 rounded-xl bg-light-surface-container-lowest border-[3px] border-light-secondary text-light-secondary sticker-shadow-lg flex flex-col items-center text-center"
      >
        <span className="font-headline text-xl tracking-wider uppercase">
          {event.title}
        </span>
        <span className="font-mono text-[11px] font-bold text-light-on-surface uppercase">
          {event.subtitle}
        </span>
      </div>
    </div>
  );
};
