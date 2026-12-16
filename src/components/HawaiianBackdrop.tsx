import React from 'react';
import { BIOME_OPTIONS } from '../data/expeditions';
import type { BiomeId } from '../types/atlas';

interface HawaiianBackdropProps {
  activeBiome: BiomeId;
  isNight: boolean;
}

export const HawaiianBackdrop: React.FC<HawaiianBackdropProps> = ({
  activeBiome,
  isNight,
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#7DD8EB] dark:bg-[#0B1622]"
    >
      {BIOME_OPTIONS.map((scene) => {
        const isCurrent = scene.id === activeBiome;
        return (
          <img
            key={scene.id}
            src={scene.image}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
              isCurrent ? 'opacity-100' : 'opacity-0'
            }`}
          />
        );
      })}

      {/* Soft atmosphere tint & Tiki Night moonlit overlay */}
      <div
        className={`absolute inset-0 transition-colors duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          isNight
            ? 'bg-gradient-to-b from-[#07131E]/65 via-[#0B2233]/40 to-[#050E17]/70'
            : 'bg-gradient-to-b from-white/10 via-transparent to-black/5'
        }`}
      />
    </div>
  );
};
