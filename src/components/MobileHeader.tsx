import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Compass, Gamepad2, Globe2, Moon, MoreHorizontal, Sun, Volume2, VolumeX, X } from 'lucide-react';
import { playClick } from '../utils/sound';

export type AtlasView = 'globe' | 'timeline' | 'continents';

interface MobileHeaderProps {
  activeView: AtlasView;
  onSelectView: (view: AtlasView) => void;
  hideTabs: boolean;
  soundMuted: boolean;
  onToggleSound: () => void;
  isNight: boolean;
  onToggleTheme: () => void;
  onOpenGames: () => void;
  onGoHome: () => void;
}

const TABS = [
  { id: 'globe', label: 'Everywhere', icon: Globe2 },
  { id: 'timeline', label: 'Seasons', icon: Calendar },
  { id: 'continents', label: 'Continents', icon: Compass },
] as const;

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  activeView,
  onSelectView,
  hideTabs,
  soundMuted,
  onToggleSound,
  isNight,
  onToggleTheme,
  onOpenGames,
  onGoHome,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  return (
    <div ref={containerRef} className="md:hidden shrink-0 relative z-40 px-3 pt-2.5 pb-1">
      <div className="flex items-center justify-between gap-2">
        {/* Left: Circular Logo (tap -> Everywhere) */}
        <button
          type="button"
          onClick={() => {
            playClick();
            onGoHome();
            setMenuOpen(false);
          }}
          aria-label="Go to Everywhere globe"
          className="pointer-events-auto interactive-lift w-10 h-10 shrink-0 rounded-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow p-0.5 flex items-center justify-center cursor-pointer"
        >
          <img
            src="/logo.jpg"
            alt="Backpacker Kumar"
            className="w-full h-full rounded-full object-cover"
          />
        </button>

        {/* Center: Active-Tab Text + Icon-Only Inactive Tabs */}
        {!hideTabs && (
          <nav
            aria-label="Mobile sections"
            className="pointer-events-auto flex items-center gap-1 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface rounded-full p-1 sticker-shadow-sm"
          >
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectView(id)}
                  aria-label={label}
                  className={`interactive-lift inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full font-label text-xs font-bold cursor-pointer whitespace-nowrap transition-all duration-200 ${
                    active
                      ? 'px-3 bg-light-primary text-light-on-primary'
                      : 'px-2.5 text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {active && <span>{label}</span>}
                </button>
              );
            })}
          </nav>
        )}

        {/* Right: More (⋯) Trigger */}
        <button
          type="button"
          onClick={() => {
            playClick();
            setMenuOpen((o) => !o);
          }}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          className="pointer-events-auto interactive-lift w-10 h-10 shrink-0 rounded-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow flex items-center justify-center text-light-on-surface dark:text-dark-on-surface cursor-pointer"
        >
          {menuOpen ? <X className="w-4 h-4" /> : <MoreHorizontal className="w-4 h-4" />}
        </button>
      </div>

      {/* Dropdown Menu Drawer (anchored right) */}
      {menuOpen && (
        <div className="pointer-events-auto animate-sheet-up absolute right-3 top-full mt-1.5 w-60 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface sticker-shadow-lg p-3 flex flex-col gap-2 z-50">
          {/* Brand Row */}
          <button
            type="button"
            onClick={() => {
              playClick();
              onGoHome();
              setMenuOpen(false);
            }}
            className="interactive-lift w-full flex items-center gap-2.5 p-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface text-left cursor-pointer"
          >
            <img
              src="/logo.jpg"
              alt="Backpacker Kumar"
              className="w-9 h-9 rounded-full object-cover border-2 border-light-on-surface shrink-0"
            />
            <div className="min-w-0">
              <p className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                Backpacker Kumar
              </p>
              <p className="font-label text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Raw and Real Content
              </p>
            </div>
          </button>

          {/* Games */}
          <button
            type="button"
            onClick={() => {
              playClick();
              setMenuOpen(false);
              onOpenGames();
            }}
            className="interactive-lift w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-sand-gold text-on-sand-gold border-2 border-light-on-surface font-label text-sm font-bold cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Gamepad2 className="w-4 h-4" />
              <span>Games &amp; Quiz</span>
            </span>
          </button>

          {/* Sound + Theme Row */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onToggleSound();
              }}
              className="interactive-lift flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs font-semibold cursor-pointer"
            >
              {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{soundMuted ? 'Muted' : 'Sound On'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                onToggleTheme();
              }}
              className="interactive-lift flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs font-semibold cursor-pointer"
            >
              {isNight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{isNight ? 'Day Mode' : 'Night Mode'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
