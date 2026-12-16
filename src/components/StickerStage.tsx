import React, { useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';

export interface StickerArtworkProps {
  id: StickerKey;
  size?: number;
}

export type StickerKey =
  | 'boarding-pass'
  | 'vintage-camera'
  | 'coconut-drink'
  | 'tiki-mask'
  | 'polaroid'
  | 'passport-stamp';

export const STICKER_ITEMS: {
  id: StickerKey;
  label: string;
  initialPos: { x: number; y: number };
  rotate: number;
}[] = [
  { id: 'boarding-pass', label: 'Boarding Pass', initialPos: { x: 24, y: 120 }, rotate: -6 },
  { id: 'vintage-camera', label: 'Vlog Camera', initialPos: { x: 26, y: 215 }, rotate: 5 },
  { id: 'coconut-drink', label: 'Coconut Drink', initialPos: { x: 18, y: 310 }, rotate: -4 },
  { id: 'tiki-mask', label: 'Tiki Mask', initialPos: { x: 22, y: 405 }, rotate: 7 },
  { id: 'polaroid', label: 'Polaroid Snap', initialPos: { x: 110, y: 410 }, rotate: -5 },
  { id: 'passport-stamp', label: 'Passport Stamp', initialPos: { x: 108, y: 130 }, rotate: 6 },
];

export const StickerArtwork: React.FC<StickerArtworkProps> = ({ id, size = 64 }) => {
  switch (id) {
    case 'boarding-pass':
      return (
        <svg width={size * 1.45} height={size * 0.78} viewBox="0 0 116 62" fill="none">
          <rect x="3" y="3" width="110" height="56" rx="10" fill="#FFD166" stroke="#181C20" strokeWidth="3" />
          <line x1="78" y1="6" x2="78" y2="56" stroke="#181C20" strokeWidth="2.5" strokeDasharray="4 4" />
          <text x="14" y="25" fill="#181C20" fontSize="11" fontWeight="800" fontFamily="monospace">MAA</text>
          <path d="M44 21h18m-5-5 6 5-6 5" stroke="#AF3019" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="14" y="45" fill="#181C20" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">WORLD TOUR</text>
          <text x="86" y="35" fill="#AF3019" fontSize="10" fontWeight="800" fontFamily="monospace">BPK</text>
        </svg>
      );
    case 'vintage-camera':
      return (
        <svg width={size} height={size * 0.85} viewBox="0 0 74 62" fill="none">
          <rect x="6" y="14" width="62" height="42" rx="10" fill="#FE694C" stroke="#181C20" strokeWidth="3" />
          <rect x="22" y="6" width="20" height="10" rx="3" fill="#FFD166" stroke="#181C20" strokeWidth="2.5" />
          <circle cx="37" cy="35" r="13" fill="#8EE3EF" stroke="#181C20" strokeWidth="3" />
          <circle cx="37" cy="35" r="6.5" fill="#005D90" stroke="#181C20" strokeWidth="2" />
          <circle cx="56" cy="24" r="3" fill="#FFFFFF" />
        </svg>
      );
    case 'coconut-drink':
      return (
        <svg width={size * 0.9} height={size} viewBox="0 0 64 72" fill="none">
          <path d="M36 22 L48 6 L54 9" stroke="#FE694C" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="43" r="21" fill="#8C5327" stroke="#181C20" strokeWidth="3" />
          <ellipse cx="32" cy="27" rx="16" ry="7" fill="#FFFFFF" stroke="#181C20" strokeWidth="2.5" />
          <path d="M16 32 Q32 39 48 32" stroke="#058163" strokeWidth="3" fill="none" />
          <circle cx="45" cy="23" r="6" fill="#FFD166" stroke="#181C20" strokeWidth="2" />
        </svg>
      );
    case 'tiki-mask':
      return (
        <svg width={size * 0.85} height={size} viewBox="0 0 62 72" fill="none">
          <rect x="10" y="6" width="42" height="60" rx="12" fill="#B56537" stroke="#181C20" strokeWidth="3" />
          <path d="M15 20 L27 25 L15 29 Z" fill="#FFD166" stroke="#181C20" strokeWidth="2" />
          <path d="M47 20 L35 25 L47 29 Z" fill="#FFD166" stroke="#181C20" strokeWidth="2" />
          <rect x="17" y="42" width="28" height="14" rx="5" fill="#FFFFFF" stroke="#181C20" strokeWidth="2.5" />
          <line x1="25" y1="42" x2="25" y2="56" stroke="#181C20" strokeWidth="2" />
          <line x1="31" y1="42" x2="31" y2="56" stroke="#181C20" strokeWidth="2" />
          <line x1="37" y1="42" x2="37" y2="56" stroke="#181C20" strokeWidth="2" />
        </svg>
      );
    case 'polaroid':
      return (
        <svg width={size * 0.92} height={size} viewBox="0 0 66 74" fill="none">
          <rect x="4" y="4" width="58" height="66" rx="6" fill="#FFFFFF" stroke="#181C20" strokeWidth="3" />
          <rect x="10" y="10" width="46" height="40" rx="3" fill="#8EE3EF" stroke="#181C20" strokeWidth="2" />
          <path d="M10 42 L26 26 L38 36 L47 28 L56 42 V50 H10 Z" fill="#058163" />
          <circle cx="44" cy="20" r="5" fill="#FFD166" />
          <text x="15" y="62" fill="#181C20" fontSize="8.5" fontWeight="700" fontFamily="sans-serif">ALOHA!</text>
        </svg>
      );
    case 'passport-stamp':
      return (
        <svg width={size} height={size} viewBox="0 0 70 70" fill="none">
          <circle cx="35" cy="35" r="30" fill="#DEFFEF" stroke="#058163" strokeWidth="3" strokeDasharray="5 3" />
          <circle cx="35" cy="35" r="22" stroke="#058163" strokeWidth="2" />
          <text x="35" y="33" textAnchor="middle" fill="#058163" fontSize="9" fontWeight="800" fontFamily="monospace">VISITED</text>
          <text x="35" y="45" textAnchor="middle" fill="#AF3019" fontSize="10" fontWeight="800" fontFamily="monospace">67/195</text>
        </svg>
      );
  }
};

interface StickerStageProps {
  visible: boolean;
  onToggleVisible: () => void;
  onStickerClick?: (id: StickerKey) => void;
}

export const StickerStage: React.FC<StickerStageProps> = ({
  visible,
  onToggleVisible,
  onStickerClick,
}) => {
  const [positions, setPositions] = useState<Record<StickerKey, { x: number; y: number }>>(() => {
    const init = {} as Record<StickerKey, { x: number; y: number }>;
    for (const s of STICKER_ITEMS) init[s.id] = s.initialPos;
    return init;
  });
  const [draggingId, setDraggingId] = useState<StickerKey | null>(null);
  const dragRef = useRef<{
    id: StickerKey;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const handleReset = () => {
    const init = {} as Record<StickerKey, { x: number; y: number }>;
    for (const s of STICKER_ITEMS) init[s.id] = s.initialPos;
    setPositions(init);
  };

  return (
    <>
      {/* Sticker Drawer Control Pill */}
      <div className="hidden lg:flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleVisible}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-semibold cursor-pointer transition-colors duration-150 ${
            visible
              ? 'bg-sand-gold text-on-sand-gold'
              : 'bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{visible ? 'Hide Desk Stickers' : 'Desk Stickers (Drag Me)'}</span>
        </button>

        {visible && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset sticker positions"
            title="Reset sticker positions"
            className="w-8 h-8 rounded-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow-sm flex items-center justify-center hover:bg-lagoon-sky hover:text-on-lagoon-sky cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Draggable Floating Stickers on Desktop Canvas */}
      {visible && (
        <div className="hidden lg:block fixed inset-0 pointer-events-none z-30">
          {STICKER_ITEMS.map((item) => {
            const pos = positions[item.id];
            const isDragging = draggingId === item.id;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                title={`${item.label}: Drag anywhere!`}
                style={{
                  transform: `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${
                    isDragging ? 0 : item.rotate
                  }deg) scale(${isDragging ? 1.08 : 1})`,
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDraggingId(item.id);
                  dragRef.current = {
                    id: item.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: pos.x,
                    origY: pos.y,
                    moved: false,
                  };
                }}
                onPointerMove={(e) => {
                  const d = dragRef.current;
                  if (!d || d.id !== item.id) return;
                  const dx = e.clientX - d.startX;
                  const dy = e.clientY - d.startY;
                  if (Math.hypot(dx, dy) > 4) d.moved = true;
                  setPositions((prev) => ({
                    ...prev,
                    [item.id]: {
                      x: Math.max(8, Math.min(window.innerWidth - 110, d.origX + dx)),
                      y: Math.max(72, Math.min(window.innerHeight - 130, d.origY + dy)),
                    },
                  }));
                }}
                onPointerUp={() => {
                  const d = dragRef.current;
                  if (d && d.id === item.id && !d.moved && onStickerClick) {
                    onStickerClick(item.id);
                  }
                  setDraggingId(null);
                  dragRef.current = null;
                }}
                className="pointer-events-auto absolute top-0 left-0 cursor-grab active:cursor-grabbing select-none drop-shadow-[0_4px_0_rgba(24,28,32,0.45)] hover:drop-shadow-[0_7px_0_rgba(24,28,32,0.5)] transition-transform duration-100"
              >
                <div className="p-1 rounded-xl bg-white/95 border-2 border-light-on-surface">
                  <StickerArtwork id={item.id} size={52} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};
