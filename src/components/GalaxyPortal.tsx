import React from 'react';
import { GalaxyConfig, GalaxyId } from '../data/galaxies';
import { Star3DIcon } from './illustrations/StorybookIcons';

interface GalaxyPortalProps {
  galaxy: GalaxyConfig;
  completedCount: number;
  totalCount: number;
  floatDelay?: string;
  onSelect: (galaxy: GalaxyConfig) => void;
}

const GALAXY_SPHERE_GRADIENTS: Record<GalaxyId, string> = {
  'ev-isleri':
    'radial-gradient(circle at 32% 24%, #DFD4FF 0%, #9F8CF2 48%, #6B56D6 94%)',
  'el-lezzeti':
    'radial-gradient(circle at 32% 24%, #FFF1BA 0%, #FFB864 48%, #E97E3B 94%)',
  'carsi-saglik':
    'radial-gradient(circle at 32% 24%, #D2F8FF 0%, #5AC8F5 48%, #2E95CF 94%)',
  'masal-gece':
    'radial-gradient(circle at 32% 24%, #F8D4FF 0%, #C684F8 48%, #854AD6 94%)',
};

const GALAXY_RING_COLORS: Record<GalaxyId, { main: string; highlight: string }> = {
  'ev-isleri': { main: '#FFD970', highlight: '#FFF9DE' },
  'el-lezzeti': { main: '#FFF0A8', highlight: '#FFFFFF' },
  'carsi-saglik': { main: '#9DF0C8', highlight: '#FFFFFF' },
  'masal-gece': { main: '#FFD584', highlight: '#FFFDF0' },
};

/**
 * Bright, Glossy 2.5D Illustrated Kids-App Galaxy Portal Orb
 * Matches our Welcome Splash aesthetic: smooth lineless pastel spheres,
 * crisp white rim, clean glowing orbital ring, focal sprite & minimal pill title.
 */
export const GalaxyPortal: React.FC<GalaxyPortalProps> = ({
  galaxy,
  completedCount,
  totalCount,
  floatDelay = '0s',
  onSelect,
}) => {
  const isAllDone = totalCount > 0 && completedCount >= totalCount;
  const sphereGradient =
    GALAXY_SPHERE_GRADIENTS[galaxy.id] || GALAXY_SPHERE_GRADIENTS['ev-isleri'];
  const ringColors =
    GALAXY_RING_COLORS[galaxy.id] || GALAXY_RING_COLORS['ev-isleri'];

  return (
    <button
      type="button"
      onClick={() => onSelect(galaxy)}
      style={{ animationDelay: floatDelay }}
      className="group relative flex flex-col items-center focus:outline-none transition-transform duration-300 ease-out hover:scale-108 active:scale-95 cursor-pointer animate-zero-g-float"
      aria-label={galaxy.title}
    >
      {/* 2.5D Glossy Candy Planet Sphere + Smooth Tilted Orbital Ring (Enlarged & Grounded!) */}
      <div className="relative flex items-center justify-center w-42 h-32 sm:w-46 sm:h-34">
        {/* Soft Luminous Pastel Halo */}
        <div
          className="absolute w-32 h-32 rounded-full blur-2xl opacity-75 animate-pulse-ring transition-opacity"
          style={{ background: isAllDone ? 'rgba(116, 232, 168, 0.72)' : galaxy.portalTheme.glow }}
        />

        {/* BACK HALF of Smooth 2.5D Tilted Ring */}
        <svg
          viewBox="0 0 200 150"
          className="absolute inset-0 w-full h-full pointer-events-none"
          fill="none"
        >
          <g transform="rotate(-14 100 75)">
            <path
              d="M 12 75 A 88 25 0 0 1 188 75"
              stroke={ringColors.main}
              strokeWidth="11"
              strokeLinecap="round"
              opacity="0.74"
            />
          </g>
        </svg>

        {/* GLOSSY 2.5D PASTEL PLANET SPHERE */}
        <div
          className="relative w-[112px] h-[112px] sm:w-[118px] sm:h-[118px] rounded-full flex items-center justify-center overflow-hidden transition-transform duration-300"
          style={{
            background: sphereGradient,
            boxShadow: `0 16px 30px rgba(52, 42, 118, 0.36),
              inset -6px -10px 16px rgba(42, 30, 96, 0.24),
              inset 5px 6px 14px rgba(255, 255, 255, 0.56),
              0 0 0 3.5px ${isAllDone ? '#7CE5AF' : '#FFFFFF'}`,
          }}
        >
          {/* Soft Inner Specular Highlight */}
          <div
            className="pointer-events-none absolute top-2 left-3 w-11 h-4.5 rounded-full bg-white/55 blur-[0.5px]"
            style={{ transform: 'rotate(-26deg)' }}
          />
          <div className="pointer-events-none absolute top-7 left-3.5 w-2.5 h-2.5 rounded-full bg-white/55" />

          {/* Large Clear Focal Storybook Sprite */}
          <img
            src={galaxy.vignetteSprites.main}
            alt={galaxy.title}
            draggable={false}
            className="relative z-10 w-[74px] h-[74px] object-contain drop-shadow-[0_8px_12px_rgba(40,28,90,0.32)] group-hover:scale-108 transition-transform duration-300"
          />
        </div>

        {/* FRONT HALF of Smooth 2.5D Tilted Ring */}
        <svg
          viewBox="0 0 200 150"
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
          fill="none"
        >
          <g transform="rotate(-14 100 75)">
            <path
              d="M 186 75 A 86 24 0 0 1 14 75"
              stroke={ringColors.main}
              strokeWidth="9"
              strokeLinecap="round"
              opacity="0.92"
            />
            <path
              d="M 176 76 A 76 19 0 0 1 26 76"
              stroke={ringColors.highlight}
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.88"
            />
            <circle cx="156" cy="92" r="4.5" fill="#FFFFFF" />
          </g>
        </svg>

        {/* Clean Top-Right Star Counter Pill */}
        <div
          className={`absolute top-0 right-1 z-30 px-2.5 py-0.5 rounded-full border shadow-sm flex items-center gap-1 text-[11px] font-bold ${
            isAllDone
              ? 'bg-[#E8FAF0] border-[#6BC496] text-[#154A30]'
              : 'bg-white/96 border-[#EAE4F8] text-[#3B3066]'
          }`}
        >
          <span>{isAllDone ? 'Tamam' : `${completedCount}/${totalCount}`}</span>
          <Star3DIcon className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Grounded Pill Ribbon Under Orb */}
      <div
        className={`-mt-2.5 z-30 px-4 py-1.5 flex items-center gap-1.5 transition-transform shadow-md ${
          isAllDone ? 'scene-action-pill-mint' : 'scene-action-pill'
        }`}
      >
        <span className="text-sm leading-none">{galaxy.emoji}</span>
        <span className="font-storybook text-[13.5px] font-bold whitespace-nowrap">
          {galaxy.shortTitle}
        </span>
      </div>
    </button>
  );
};
