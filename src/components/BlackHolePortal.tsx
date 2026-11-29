import React from 'react';
import { MissionConfig } from '../types/game';
import { Padlock3DIcon, Star3DIcon } from './illustrations/StorybookIcons';

interface BlackHolePortalProps {
  mission: MissionConfig;
  isCompleted: boolean;
  onSelect: (mission: MissionConfig) => void;
}

/**
 * 3D Volumetric Miniature Diorama Vignette inside each 3D Portal Sphere
 * Designed for 5-7 year olds: big, recognizable 3D toys/objects with zero text clutter!
 */
const Portal3DVignette: React.FC<{ type: MissionConfig['type'] }> = ({ type }) => {
  const ink = '#3E3242';

  if (type === 'sorting-room') {
    // Big 3D Teddy Bear, Toy Blocks & Star inside the Active Portal Sphere
    return (
      <svg viewBox="0 0 80 80" className="w-18 h-18 sm:w-20 sm:h-20" fill="none">
        <defs>
          <radialGradient id="vignetteBear3D" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFE3BA" />
            <stop offset="55%" stopColor="#DFA168" />
            <stop offset="100%" stopColor="#9E6232" />
          </radialGradient>
          <linearGradient id="vignetteBook3D" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9ED4F8" />
            <stop offset="100%" stopColor="#4B82BA" />
          </linearGradient>
        </defs>

        {/* Soft Golden Back Glow */}
        <circle cx="40" cy="42" r="28" fill="#FAD47B" fillOpacity="0.28" />

        {/* 3D Tilted Storybook on Left */}
        <g transform="rotate(-14 24 48)">
          <rect x="12" y="34" width="22" height="27" rx="4" fill="#FFF9EB" stroke={ink} strokeWidth="2" />
          <rect x="12" y="32" width="20" height="26" rx="3.5" fill="url(#vignetteBook3D)" stroke={ink} strokeWidth="2" />
          <circle cx="22" cy="45" r="4" fill="#FAD47B" />
        </g>

        {/* 3D Chubby Teddy Bear Head on Right */}
        <g>
          <circle cx="37" cy="30" r="6.5" fill="url(#vignetteBear3D)" stroke={ink} strokeWidth="2" />
          <circle cx="61" cy="30" r="6.5" fill="url(#vignetteBear3D)" stroke={ink} strokeWidth="2" />
          <circle cx="49" cy="42" r="14.5" fill="url(#vignetteBear3D)" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="49" cy="45" rx="6.5" ry="5" fill="#FFF6E6" stroke={ink} strokeWidth="1.5" />
          <circle cx="49" cy="43.5" r="2.2" fill={ink} />
          <circle cx="43" cy="39" r="2.2" fill={ink} />
          <circle cx="55" cy="39" r="2.2" fill={ink} />
          <circle cx="39" cy="44" r="3" fill="#F294A6" opacity="0.75" />
          <circle cx="59" cy="44" r="3" fill="#F294A6" opacity="0.75" />
        </g>

        {/* Big Floating 3D Star at Top */}
        <path
          d="M32 10 L35 17.5 L43 18.5 L37 23.8 L38.8 31.5 L32 27.3 L25.2 31.5 L27 23.8 L21 18.5 L29 17.5 Z"
          fill="#FFE07D"
          stroke={ink}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === 'grocery-milk') {
    // 3D Glass Milk Bottle & Red Apple
    return (
      <svg viewBox="0 0 70 70" className="w-12 h-12 opacity-90" fill="none">
        <path
          d="M24 16 L38 16 L37 24 L42 30 L42 52 C42 55, 39 57, 36 57 L26 57 C23 57, 20 55, 20 52 L20 30 L25 24 Z"
          fill="#F5FAFF"
          stroke={ink}
          strokeWidth="2.2"
        />
        <rect x="22" y="34" width="18" height="14" rx="2" fill="#94C5ED" />
        <rect x="22" y="13" width="18" height="5" rx="2.5" fill="#F08C9E" stroke={ink} strokeWidth="1.8" />
        {/* 3D Red Apple beside bottle */}
        <circle cx="46" cy="48" r="9" fill="#E87484" stroke={ink} strokeWidth="2" />
        <circle cx="43.5" cy="45.5" r="2.2" fill="#FFFDF7" opacity="0.8" />
      </svg>
    );
  }

  // 3D Sunny Breakfast Plate & Cup
  return (
    <svg viewBox="0 0 70 70" className="w-12 h-12 opacity-90" fill="none">
      <ellipse cx="35" cy="40" rx="21" ry="14" fill="#FFFDF7" stroke={ink} strokeWidth="2.2" />
      <ellipse cx="35" cy="40" rx="15" ry="9.5" fill="#F7E4C2" />
      <circle cx="34" cy="39" r="6.5" fill="#F7B84B" stroke={ink} strokeWidth="1.6" />
      <circle cx="32" cy="37.2" r="2" fill="#FFFDF7" />
    </svg>
  );
};

/**
 * 3D Volumetric Planetoid / Black-Hole Portal with 3D Wrapping Orbital Rings
 * Designed for 5-7 age group: pure visual iconography, tactile 3D glass sphere lighting,
 * and a clear 3D Play/Star or Lock badge.
 */
export const BlackHolePortal: React.FC<BlackHolePortalProps> = ({
  mission,
  isCompleted,
  onSelect,
}) => {
  const isUnlocked = mission.unlocked;

  return (
    <button
      type="button"
      onClick={() => onSelect(mission)}
      className={`group relative flex flex-col items-center focus:outline-none transition-all duration-300 ${
        isUnlocked
          ? 'hover:scale-105 active:scale-95 cursor-pointer'
          : 'opacity-85 hover:opacity-100 active:scale-95 cursor-pointer'
      }`}
      aria-label={mission.title}
    >
      {/* 3D Portal Sphere + 3D Wrapping Saturn Accretion Ring */}
      <div
        className={`relative flex items-center justify-center ${
          isUnlocked ? 'w-44 h-38 sm:w-48 sm:h-40' : 'w-28 h-24 sm:w-32 sm:h-28'
        }`}
      >
        {/* Soft Volumetric Outer Halo */}
        <div
          className={`absolute rounded-full blur-2xl transition-opacity duration-500 ${
            isUnlocked ? 'w-36 h-36 opacity-85 animate-pulse-ring' : 'w-20 h-20 opacity-35'
          }`}
          style={{ background: mission.portalTheme.glow }}
        />

        {/* LAYER 1: BACK HALF of the 3D Tilted Orbital Ring (Passes behind the sphere) */}
        <svg
          viewBox="0 0 200 160"
          className="absolute inset-0 w-full h-full pointer-events-none"
          fill="none"
        >
          <g transform="rotate(-16 100 80)" filter="url(#wc-paint)">
            <path
              d="M 14 80 A 86 28 0 0 1 186 80"
              stroke={mission.portalTheme.primary}
              strokeWidth={isUnlocked ? '14' : '10'}
              strokeLinecap="round"
              opacity="0.7"
            />
            <path
              d="M 22 80 A 78 22 0 0 1 178 80"
              stroke={mission.portalTheme.secondary}
              strokeWidth={isUnlocked ? '6' : '4'}
              strokeDasharray="16 10"
              strokeLinecap="round"
              opacity="0.85"
            />
          </g>
        </svg>

        {/* LAYER 2: 3D VOLUMETRIC WATERCOLOR PORTAL SPHERE */}
        <div
          className={`relative rounded-full flex items-center justify-center overflow-hidden transition-transform duration-500 ${
            isUnlocked ? 'w-28 h-28 sm:w-32 sm:h-32' : 'w-18 h-18 sm:w-20 sm:h-20'
          }`}
          style={{
            background: isUnlocked
              ? 'radial-gradient(circle at 32% 28%, #4F4282 0%, #2B2352 52%, #171230 92%)'
              : 'radial-gradient(circle at 32% 28%, #3D3860 0%, #24203D 60%, #151226 95%)',
            boxShadow: isUnlocked
              ? `0 14px 28px rgba(12, 9, 28, 0.65),
                 inset -8px -10px 18px rgba(15, 10, 35, 0.8),
                 inset 6px 6px 14px rgba(255, 248, 225, 0.45),
                 0 0 0 3px #FCE29C`
              : `0 8px 18px rgba(12, 9, 28, 0.5),
                 inset -5px -6px 12px rgba(12, 9, 28, 0.75),
                 inset 4px 4px 10px rgba(255, 255, 255, 0.25),
                 0 0 0 2.5px rgba(195, 185, 232, 0.45)`,
          }}
        >
          {/* Internal Swirling Nebula Wash */}
          <div
            className={`absolute inset-1 rounded-full border-2 border-dashed ${
              isUnlocked
                ? 'border-[#FAD47B]/45 animate-spin-slow'
                : 'border-[#B9C6E8]/25'
            }`}
          />

          {/* 3D Miniature Vignette Artwork inside the Orb */}
          <div className="relative z-10">
            <Portal3DVignette type={mission.type} />
          </div>

          {/* 3D Glass Sphere Top-Left Specular Crescent Highlight */}
          <div
            className="pointer-events-none absolute top-1.5 left-2.5 w-10 h-5 rounded-full bg-white/35 -rotate-25 blur-[0.5px]"
            style={{ transform: 'rotate(-28deg)' }}
          />
        </div>

        {/* LAYER 3: FRONT HALF of the 3D Tilted Orbital Ring (Passes in front of the sphere!) */}
        <svg
          viewBox="0 0 200 160"
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
          fill="none"
        >
          <g transform="rotate(-16 100 80)" filter="url(#wc-paint)">
            <path
              d="M 186 80 A 86 28 0 0 1 14 80"
              stroke={mission.portalTheme.ringColor}
              strokeWidth={isUnlocked ? '12' : '8'}
              strokeLinecap="round"
              opacity="0.82"
            />
            <path
              d="M 178 80 A 78 22 0 0 1 22 80"
              stroke="#FFFDF7"
              strokeWidth={isUnlocked ? '4.5' : '3'}
              strokeDasharray="18 12"
              strokeLinecap="round"
              opacity="0.9"
            />
            {/* Orbiting 3D Little Moonlet on Front Ring */}
            {isUnlocked && (
              <circle cx="145" cy="102" r="5" fill="#FFF9E6" stroke="#3E3242" strokeWidth="1.5" />
            )}
          </g>
        </svg>
      </div>

      {/* Tactile 3D Action Medallion under the Sphere (Icon-first for 5-7 Year Olds!) */}
      {isUnlocked ? (
        <div
          className={`-mt-2 z-30 px-3.5 py-1.5 soft-3d-pill border-2 flex items-center gap-1.5 transition-transform ${
            isCompleted
              ? 'bg-gradient-to-b from-[#E6FAEE] to-[#A6E3C3] border-[#3E3242] text-[#23523B]'
              : 'bg-gradient-to-b from-[#FFF6C8] via-[#FAD26B] to-[#E69D3A] border-[#3E3242] text-[#3E2C18] animate-bounce'
          }`}
        >
          {/* Play Triangle Icon */}
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
            <path d="M7 5.5v13l11-6.5-11-6.5z" />
          </svg>
          {/* 3 Custom 3D Watercolor Reward Stars */}
          <div className="flex items-center gap-0.5">
            <Star3DIcon className="w-4 h-4" />
            <Star3DIcon className="w-4 h-4" />
            <Star3DIcon className="w-4 h-4" />
          </div>
        </div>
      ) : (
        <div className="-mt-2 z-30 w-9 h-9 rounded-full bg-[#352F5B] border-2 border-[#9B90C9] shadow-md flex items-center justify-center">
          <Padlock3DIcon className="w-5 h-5" />
        </div>
      )}
    </button>
  );
};
