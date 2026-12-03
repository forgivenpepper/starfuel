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
    'radial-gradient(circle at 30% 25%, #8D7AE0 0%, #48378E 52%, #1C1442 94%)',
  'el-lezzeti':
    'radial-gradient(circle at 30% 25%, #F2A85C 0%, #9E5026 52%, #33171B 94%)',
  'carsi-saglik':
    'radial-gradient(circle at 30% 25%, #6DC2E3 0%, #2B7091 52%, #122E47 94%)',
  'masal-gece':
    'radial-gradient(circle at 30% 25%, #AA74ED 0%, #522E8F 52%, #1B113D 94%)',
};

/**
 * 3D Volumetric Watercolor Galaxy Portal Sphere with Bespoke Nebula Palette,
 * Wrapping Orbital Rings, Zero-Gravity Floating Motion & Storybook Ribbon!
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

  return (
    <button
      type="button"
      onClick={() => onSelect(galaxy)}
      style={{ animationDelay: floatDelay }}
      className="group relative flex flex-col items-center focus:outline-none transition-transform duration-300 ease-out hover:scale-108 active:scale-95 cursor-pointer animate-zero-g-float"
      aria-label={galaxy.title}
    >
      {/* 3D Galaxy Sphere + Wrapping Saturn Accretion Ring */}
      <div className="relative flex items-center justify-center w-36 h-28 sm:w-40 sm:h-30">
        {/* Volumetric Outer Nebula Halo */}
        <div
          className="absolute w-30 h-30 rounded-full blur-2xl opacity-80 animate-pulse-ring transition-opacity"
          style={{ background: galaxy.portalTheme.glow }}
        />

        {/* BACK HALF of 3D Tilted Orbital Ring */}
        <svg
          viewBox="0 0 200 150"
          className="absolute inset-0 w-full h-full pointer-events-none"
          fill="none"
        >
          <g transform="rotate(-15 100 75)" filter="url(#wc-paint)">
            <path
              d="M 12 75 A 88 26 0 0 1 188 75"
              stroke={galaxy.portalTheme.primary}
              strokeWidth="12"
              strokeLinecap="round"
              opacity="0.72"
            />
            <path
              d="M 20 75 A 80 20 0 0 1 180 75"
              stroke={galaxy.portalTheme.secondary}
              strokeWidth="5"
              strokeDasharray="14 10"
              strokeLinecap="round"
              opacity="0.9"
            />
          </g>
        </svg>

        {/* 3D VOLUMETRIC WATERCOLOR GALAXY SPHERE */}
        <div
          className="relative w-24 h-24 sm:w-26 sm:h-26 rounded-full flex items-center justify-center overflow-hidden transition-transform duration-500"
          style={{
            background: sphereGradient,
            boxShadow: `0 16px 30px rgba(8, 5, 24, 0.78),
              inset -7px -10px 18px rgba(10, 6, 28, 0.72),
              inset 6px 6px 14px rgba(255, 250, 232, 0.52),
              0 0 24px ${galaxy.portalTheme.glow},
              0 0 0 3px ${isAllDone ? '#7ED9A6' : '#FCE4A2'}`,
          }}
        >
          {/* Swirling Inner Starlight Ring */}
          <div className="absolute inset-1.5 rounded-full border border-dashed border-[#FFF7D6]/45 animate-spin-slow" />

          {/* Composite Hand-Painted Storybook Vignette */}
          <div className="relative z-10 w-20 h-20 flex items-center justify-center">
            <img
              src={galaxy.vignetteSprites.left}
              alt=""
              draggable={false}
              className="absolute -left-1 bottom-2 w-10 h-10 object-contain -rotate-12 drop-shadow-md"
            />
            <img
              src={galaxy.vignetteSprites.right}
              alt=""
              draggable={false}
              className="absolute -right-1 top-1.5 w-10 h-10 object-contain rotate-12 drop-shadow-md"
            />
            <img
              src={galaxy.vignetteSprites.main}
              alt={galaxy.title}
              draggable={false}
              className="relative z-10 w-13 h-13 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.52)]"
            />
          </div>

          {/* 3D Glass Sphere Top-Left Specular Crescent Highlight */}
          <div
            className="pointer-events-none absolute top-1.5 left-2.5 w-9 h-4 rounded-full bg-white/42 blur-[0.5px]"
            style={{ transform: 'rotate(-28deg)' }}
          />
        </div>

        {/* FRONT HALF of 3D Tilted Orbital Ring */}
        <svg
          viewBox="0 0 200 150"
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
          fill="none"
        >
          <g transform="rotate(-15 100 75)" filter="url(#wc-paint)">
            <path
              d="M 188 75 A 88 26 0 0 1 12 75"
              stroke={galaxy.portalTheme.ringColor}
              strokeWidth="10"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M 180 75 A 80 20 0 0 1 20 75"
              stroke="#FFFDF7"
              strokeWidth="3.5"
              strokeDasharray="16 12"
              strokeLinecap="round"
              opacity="0.95"
            />
            <circle cx="152" cy="95" r="4.5" fill="#FFF9E6" stroke="#3E3242" strokeWidth="1.5" />
          </g>
        </svg>

        {/* Top-Right Level Star Counter Badge */}
        <div
          className={`absolute top-0 right-1 z-30 px-2 py-0.5 rounded-full border-2 border-[#3E3242] shadow-md flex items-center gap-0.5 text-[10px] font-black ${
            isAllDone
              ? 'bg-gradient-to-b from-[#DDF7E8] to-[#7ED9A6] text-[#174A31]'
              : 'bg-[#FFFDF7] text-[#5C3D1E]'
          }`}
        >
          <span>{isAllDone ? '👑' : `${completedCount}/${totalCount}`}</span>
          <Star3DIcon className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Crisp Storybook Galaxy Name Ribbon */}
      <div
        className={`-mt-2 z-30 px-3.5 py-1 soft-3d-pill border-2 border-[#3E3242] shadow-lg flex items-center gap-1.5 transition-transform ${
          isAllDone
            ? 'bg-gradient-to-b from-[#ECFCF3] to-[#A3E3C1] text-[#184B32]'
            : 'bg-gradient-to-b from-[#FFFDF7] via-[#FFF3D1] to-[#F7D184] text-[#3E2812]'
        }`}
      >
        <span className="text-xs leading-none">{galaxy.emoji}</span>
        <span className="font-storybook text-[12px] font-bold whitespace-nowrap tracking-tight">
          {galaxy.shortTitle}
        </span>
      </div>
    </button>
  );
};
