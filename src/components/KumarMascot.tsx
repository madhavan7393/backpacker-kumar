import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export type MascotMood = 'idle' | 'walk' | 'stamp' | 'celebrate' | 'bus';

interface KumarMascotProps {
  mood: MascotMood;
  hidden?: boolean;
  onTap?: () => void;
}

const MASCOT_SRCS: Record<MascotMood, string> = {
  idle: '/mascot/kumar-idle.webp',
  walk: '/mascot/kumar-walk.webp',
  stamp: '/mascot/kumar-stamp.webp',
  celebrate: '/mascot/kumar-celebrate.webp',
  bus: '/mascot/chicken-bus.webp',
};

const CHICKEN_SRC = '/mascot/chicken-idle.webp';
const STATIC_FALLBACK = '/mascot/kumar-static.png';

/**
 * Interactive Backpacker Kumar companion perched directly above the bottom dock.
 * Uses transparent animated WebPs keyed from custom 2D vector art so it renders
 * smoothly at 60fps across desktop and iOS Safari with zero autoplay quirks.
 */
export const KumarMascot: React.FC<KumarMascotProps> = ({
  mood,
  hidden = false,
  onTap,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [tapBurst, setTapBurst] = useState(0);

  // Lazily preload the secondary state animations after first paint so mood swaps are instant.
  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = window.setTimeout(() => {
      Object.values(MASCOT_SRCS)
        .concat([CHICKEN_SRC])
        .forEach((src) => {
          const img = new Image();
          img.src = src;
        });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  if (hidden) return null;

  const isBus = mood === 'bus';
  const isCelebrating = mood === 'celebrate';
  const showChicken = !isBus && (isCelebrating || mood === 'idle');
  const src = prefersReducedMotion ? STATIC_FALLBACK : MASCOT_SRCS[mood];

  return (
    <div
      className="pointer-events-none select-none absolute bottom-full right-0 sm:right-2 lg:left-3 lg:right-auto -mb-3 sm:-mb-4 z-40 flex items-end"
      aria-hidden={false}
    >
      <div className="flex items-end">
        {/* Kumar himself (or riding in the Chicken Bus!) — clickable Easter egg */}
        <motion.button
          type="button"
          onClick={() => {
            setTapBurst((n) => n + 1);
            onTap?.();
          }}
          aria-label="Backpacker Kumar mascot — tap to celebrate or ride the chicken bus"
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
            className={`w-full h-full object-contain object-bottom drop-shadow-[0_6px_10px_rgba(0,0,0,0.42)] drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)] origin-bottom ${
              isCelebrating ? 'scale-[1.20]' : ''
            }`}
          />
        </motion.button>

        {/* Country chicken sidekick: stays anchored in place beside Kumar, hops vertically when celebrating! */}
        <AnimatePresence>
          {showChicken && !prefersReducedMotion && (
            <motion.div
              key="chicken-sidekick"
              initial={{ opacity: 0, scale: 0.7, x: 0, y: 2 }}
              animate={
                isCelebrating
                  ? {
                      opacity: 1,
                      scale: 1,
                      x: 0,
                      y: [2, -12, 2, -6, 2],
                    }
                  : { opacity: 1, scale: 1, x: 0, y: 2 }
              }
              exit={{ opacity: 0, scale: 0.7, x: 0 }}
              transition={
                isCelebrating
                  ? { duration: 0.85, ease: 'easeOut' }
                  : { type: 'spring', stiffness: 320, damping: 22 }
              }
              className="pointer-events-none -ml-11 sm:-ml-12 lg:-ml-10 w-[68px] h-[68px] sm:w-[82px] sm:h-[82px] lg:w-[96px] lg:h-[96px]"
            >
              <img
                src={CHICKEN_SRC}
                alt=""
                aria-hidden="true"
                draggable={false}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-contain object-bottom drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)] drop-shadow-[0_2px_2px_rgba(0,0,0,0.28)]"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
