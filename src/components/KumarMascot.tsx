import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export type MascotMood =
  | 'idle'
  | 'walk'
  | 'stamp'
  | 'celebrate'
  | 'bus'
  | 'eat'
  | 'sleep'
  | 'think'
  | 'oops'
  | 'cold'
  | 'beach'
  | 'desert'
  | 'rainforest'
  | 'safari';

interface KumarMascotProps {
  mood: MascotMood;
  message?: string | null;
  messageKey?: number;
  hidden?: boolean;
  onTap?: () => void;
}

const MASCOT_SRCS: Record<MascotMood, string> = {
  idle: '/mascot/kumar-idle.webp',
  walk: '/mascot/kumar-walk.webp',
  stamp: '/mascot/kumar-stamp.webp',
  celebrate: '/mascot/kumar-celebrate.webp',
  bus: '/mascot/chicken-bus.webp',
  eat: '/mascot/kumar-eat.webp',
  sleep: '/mascot/kumar-sleep.webp',
  think: '/mascot/kumar-think.webp',
  oops: '/mascot/kumar-oops.webp',
  cold: '/mascot/kumar-cold.webp',
  beach: '/mascot/kumar-beach.webp',
  desert: '/mascot/kumar-desert.webp',
  rainforest: '/mascot/kumar-rainforest.webp',
  safari: '/mascot/kumar-safari.webp',
};

const STATIC_FALLBACK = '/mascot/kumar-static.png';

/**
 * Interactive Backpacker Kumar companion perched above the bottom dock.
 * Desktop: always shows a crisp comic speech bubble above Kumar.
 * Mobile: shows a brief pop-and-fade 1-line micro-bubble only when an action fires.
 */
export const KumarMascot: React.FC<KumarMascotProps> = ({
  mood,
  message,
  messageKey = 0,
  hidden = false,
  onTap,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [tapBurst, setTapBurst] = useState(0);
  const [mobileBubbleVisible, setMobileBubbleVisible] = useState(false);

  // Lazily preload the secondary state animations after first paint so mood swaps are instant.
  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = window.setTimeout(() => {
      Object.values(MASCOT_SRCS).forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  // Brief pop-and-fade micro-bubble on mobile when message updates
  useEffect(() => {
    if (!message || messageKey === 0) return;
    setMobileBubbleVisible(true);
    const t = window.setTimeout(() => setMobileBubbleVisible(false), 2800);
    return () => window.clearTimeout(t);
  }, [message, messageKey]);

  if (hidden) return null;

  const isBus = mood === 'bus';
  const isCelebrating = mood === 'celebrate';
  const src = prefersReducedMotion ? STATIC_FALLBACK : MASCOT_SRCS[mood];

  return (
    <div
      className="pointer-events-none select-none absolute bottom-full -right-4 sm:-right-5 lg:left-3 lg:right-auto -mb-3 sm:-mb-4 z-40 flex flex-col items-end lg:items-start"
      aria-hidden={false}
    >
      {/* Comic Speech Bubble: always visible on desktop (lg+), brief pop on mobile when active */}
      {message && (
        <motion.div
          key={messageKey}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 420, damping: 24 }
          }
          className={`pointer-events-none relative mb-1 mr-4 lg:mr-0 lg:ml-4 max-w-[200px] sm:max-w-[230px] px-3 py-1.5 rounded-[16px] bg-white text-[#1c1917] border-2 border-[#1c1917] shadow-[2.5px_2.5px_0px_#1c1917] text-center transition-opacity duration-200 ${
            mobileBubbleVisible ? 'block opacity-100' : 'hidden lg:block lg:opacity-100'
          }`}
        >
          <p className="font-title text-[11px] sm:text-xs font-bold leading-snug tracking-tight">
            {message}
          </p>
          {/* Seamless comic tail pointing down at Kumar */}
          <svg
            viewBox="0 0 24 16"
            className="absolute right-6 lg:right-auto lg:left-8 -bottom-[13px] w-5 h-3.5 overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M2,-2 Q8,9 14,13 Q13,5 18,-2"
              fill="#ffffff"
              stroke="#1c1917"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="0" y="-5" width="22" height="5.5" fill="#ffffff" />
          </svg>
        </motion.div>
      )}

      <div className="flex items-end">
        {/* Kumar himself (or riding in the Chicken Bus!) — clickable Easter egg */}
        <motion.button
          type="button"
          onClick={() => {
            setTapBurst((n) => n + 1);
            onTap?.();
          }}
          aria-label="Backpacker Kumar mascot — tap to switch moods"
          title="Tap Kumar!"
          whileHover={prefersReducedMotion ? undefined : { scale: 1.05, y: -2 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.95, y: 2 }}
          animate={
            prefersReducedMotion
              ? undefined
              : mood === 'walk'
                ? { x: [0, 18, 0] }
                : { x: 0 }
          }
          transition={
            mood === 'walk'
              ? { duration: 1.6, ease: 'easeInOut', repeat: Infinity }
              : { type: 'spring', stiffness: 420, damping: 24 }
          }
          className={`pointer-events-auto relative bg-transparent border-0 p-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sand-gold ${
            isBus
              ? 'w-[260px] h-[124px] sm:w-[320px] sm:h-[152px] lg:w-[390px] lg:h-[185px] rounded-2xl'
              : 'w-[138px] h-[138px] sm:w-[168px] sm:h-[168px] lg:w-[200px] lg:h-[200px] rounded-full'
          }`}
        >
          <img
            key={`${src}-${tapBurst > 0 && (isCelebrating || isBus) ? tapBurst : 'base'}`}
            src={src}
            alt={isBus ? 'Backpacker Kumar vlogging from a Central American chicken bus' : 'Backpacker Kumar animated mascot'}
            draggable={false}
            decoding="async"
            style={{
              filter:
                'drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(0 8px 14px rgba(0,0,0,0.48))',
            }}
            className={`w-full h-full object-contain object-bottom origin-bottom ${
              isCelebrating ? 'scale-[1.20]' : mood === 'rainforest' ? 'scale-[1.14]' : ''
            }`}
          />
        </motion.button>
      </div>
    </div>
  );
};
