import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { RotateCw } from 'lucide-react';

interface FlipPreviewCardProps {
  front: React.ReactNode;
  back: React.ReactNode;
  flipped: boolean;
  onToggleFlip: () => void;
  containerClassName?: string;
  hintLabel?: string;
}

/**
 * Tactile 3D Tilted + Flip Card inspired by React Bits Flip/Tilted Card.
 * Tracks cursor tilt with spring physics on desktop and flips smoothly on click.
 */
export const FlipPreviewCard: React.FC<FlipPreviewCardProps> = ({
  front,
  back,
  flipped,
  onToggleFlip,
  containerClassName = '',
  hintLabel = 'Click card to flip',
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const tiltX = useSpring(useTransform(rawY, [-0.5, 0.5], [7, -7]), {
    stiffness: 240,
    damping: 22,
  });
  const tiltY = useSpring(useTransform(rawX, [-0.5, 0.5], [-7, 7]), {
    stiffness: 240,
    damping: 22,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(nx);
    rawY.set(ny);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div className="w-full flex flex-col items-center gap-2">
      <div
        ref={cardRef}
        onMouseEnter={() => setHovered(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ perspective: 1200 }}
        className={`relative select-none ${containerClassName}`}
      >
        <motion.div
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={flipped ? 'Show front of card' : 'Flip card to see back'}
          onClick={onToggleFlip}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggleFlip();
            }
          }}
          style={{
            transformStyle: 'preserve-3d',
            rotateX: prefersReducedMotion ? 0 : tiltX,
            rotateY: prefersReducedMotion ? 0 : tiltY,
          }}
          animate={{
            scale: hovered && !prefersReducedMotion ? 1.012 : 1,
          }}
          transition={{ duration: 0.18 }}
          className="relative w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-xl"
        >
          <motion.div
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 220, damping: 24, mass: 0.9 }
            }
            style={{ transformStyle: 'preserve-3d' }}
            className="relative w-full h-full"
          >
            {/* Front face */}
            <div
              style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
              className="w-full h-full"
            >
              {front}
            </div>

            {/* Back face */}
            <div
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
              className="absolute inset-0 w-full h-full"
            >
              {back}
            </div>
          </motion.div>
        </motion.div>
      </div>

      <button
        type="button"
        onClick={onToggleFlip}
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-on-surface/40 font-label text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-on-surface hover:text-light-on-surface cursor-pointer transition-colors"
      >
        <RotateCw className="w-3 h-3" />
        <span>{flipped ? 'Show Front' : hintLabel}</span>
      </button>
    </div>
  );
};
