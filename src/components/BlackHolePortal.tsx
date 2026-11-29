import React from 'react';
import { MissionConfig } from '../types/game';
import { Padlock3DIcon, Star3DIcon } from './illustrations/StorybookIcons';

interface BlackHolePortalProps {
  mission: MissionConfig;
  isCompleted: boolean;
  onSelect: (mission: MissionConfig) => void;
}

/**
 * 3D Volumetric Snow-Globe Diorama Vignette inside each 3D Portal Sphere
 * Each of the 3 missions displays a rich miniature 3D cutaway world inside its crystal orb!
 */
const Portal3DVignette: React.FC<{ type: MissionConfig['type'] }> = ({ type }) => {
  const ink = '#3A2E3F';

  if (type === 'sorting-room') {
    // 1. Toy & Bedroom Diorama Sphere: 3D Teddy Bear, Tilted Storybook, Toy Rocket & Star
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
    // 2. Boutique Farm Market Diorama Sphere: Striped Awning, 3D Glass Milk Bottle, Cheese Wedge & Glossy Red Apple!
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16 sm:w-18 sm:h-18" fill="none">
        <circle cx="40" cy="42" r="26" fill="#94C5ED" fillOpacity="0.28" />

        {/* Mini Striped Market Awning at Top of Globe */}
        <path d="M16 16 L64 16 L68 25 L12 25 Z" fill="#FFF9EB" stroke={ink} strokeWidth="1.8" />
        <polygon points="16,16 26,16 24,25 12,25" fill="#E87488" />
        <polygon points="35,16 45,16 45,25 35,25" fill="#E87488" />
        <polygon points="54,16 64,16 68,25 56,25" fill="#E87488" />

        {/* 3D Glass Milk Bottle */}
        <path
          d="M22 28 L36 28 L35 35 L40 41 L40 62 C40 65, 37 67, 34 67 L24 67 C21 67, 18 65, 18 62 L18 41 L23 35 Z"
          fill="#FFFFFF"
          stroke={ink}
          strokeWidth="2.1"
        />
        <rect x="20" y="44" width="18" height="19" rx="2.5" fill="#B5DCF8" />
        <line x1="23" y1="33" x2="23" y2="61" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="20" y="25" width="18" height="4.5" rx="2.2" fill="#F08298" stroke={ink} strokeWidth="1.6" />

        {/* 3D Cheese Wedge in Foreground */}
        <polygon points="36,65 50,50 64,58 64,67 36,67" fill="#FFE680" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="48" cy="61" r="2.5" fill="#D48E1C" />

        {/* 3D Glossy Red Apple */}
        <circle cx="52" cy="45" r="10.5" fill="#E85A70" stroke={ink} strokeWidth="2" />
        <path d="M52 34 C55 30, 61 31, 58 36 Z" fill="#74C490" stroke={ink} strokeWidth="1.4" />
        <circle cx="48.5" cy="41.5" r="2.4" fill="#FFFFFF" opacity="0.85" />
      </svg>
    );
  }

  // 3. Sunny Kitchen Breakfast Diorama Sphere: 3D Pastel Toaster with Popping Toast, Skillet with Sunny Egg & Morning Sun!
  return (
    <svg viewBox="0 0 80 80" className="w-16 h-16 sm:w-18 sm:h-18" fill="none">
      <circle cx="40" cy="42" r="26" fill="#FAD47B" fillOpacity="0.3" />

      {/* 3D Pastel Mint Toaster + Popping Golden Toast on Left */}
      <path d="M18 18 C18 13, 38 13, 38 18 L37 32 L19 32 Z" fill="#E5A252" stroke={ink} strokeWidth="1.8" />
      <rect x="13" y="30" width="30" height="20" rx="6" fill="#74C498" stroke={ink} strokeWidth="2" />
      <line x1="18" y1="34" x2="18" y2="46" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />

      {/* 3D Sunny Breakfast Plate & Egg in Foreground Right */}
      <ellipse cx="46" cy="54" rx="21" ry="13" fill="#FFFDF8" stroke={ink} strokeWidth="2.1" />
      <ellipse cx="46" cy="54" rx="15" ry="9" fill="#F5E4C4" />
      <circle cx="45" cy="53" r="6.5" fill="#F5A623" stroke={ink} strokeWidth="1.6" />
      <circle cx="43" cy="51.2" r="2" fill="#FFFFFF" />
    </svg>
  );
};

/**
 * 3D Volumetric Planetoid / Black-Hole Portal with 3D Wrapping Orbital Rings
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
          mission.id === 'room-cleanup'
            ? 'w-44 h-36 sm:w-48 sm:h-38'
            : 'w-36 h-30 sm:w-40 sm:h-34'
        }`}
      >
        {/* Soft Volumetric Outer Halo */}
        <div
          className={`absolute rounded-full blur-2xl transition-opacity duration-500 ${
            isUnlocked ? 'w-32 h-32 opacity-85 animate-pulse-ring' : 'w-20 h-20 opacity-35'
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
              opacity="0.72"
            />
            <path
              d="M 22 80 A 78 22 0 0 1 178 80"
              stroke={mission.portalTheme.secondary}
              strokeWidth={isUnlocked ? '6' : '4'}
              strokeDasharray="16 10"
              strokeLinecap="round"
              opacity="0.88"
            />
          </g>
        </svg>

        {/* LAYER 2: 3D VOLUMETRIC WATERCOLOR PORTAL SPHERE */}
        <div
          className={`relative rounded-full flex items-center justify-center overflow-hidden transition-transform duration-500 ${
            mission.id === 'room-cleanup'
              ? 'w-28 h-28 sm:w-30 sm:h-30'
              : 'w-22 h-22 sm:w-24 sm:h-24'
          }`}
          style={{
            background: isUnlocked
              ? 'radial-gradient(circle at 32% 28%, #54468A 0%, #2C2454 52%, #171230 92%)'
              : 'radial-gradient(circle at 32% 28%, #3D3860 0%, #24203D 60%, #151226 95%)',
            boxShadow: isUnlocked
              ? `0 14px 28px rgba(12, 9, 28, 0.68),
                 inset -8px -10px 18px rgba(15, 10, 35, 0.82),
                 inset 6px 6px 14px rgba(255, 248, 225, 0.48),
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
            className="pointer-events-none absolute top-1.5 left-2.5 w-10 h-5 rounded-full bg-white/38 blur-[0.5px]"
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
              opacity="0.85"
            />
            <path
              d="M 178 80 A 78 22 0 0 1 22 80"
              stroke="#FFFDF7"
              strokeWidth={isUnlocked ? '4.5' : '3'}
              strokeDasharray="18 12"
              strokeLinecap="round"
              opacity="0.92"
            />
            {isUnlocked && (
              <circle cx="145" cy="102" r="5" fill="#FFF9E6" stroke="#3E3242" strokeWidth="1.5" />
            )}
          </g>
        </svg>
      </div>

      {/* Tactile 3D Action Medallion under the Sphere */}
      {isUnlocked ? (
        <div
          className={`-mt-2 z-30 px-3.5 py-1.5 soft-3d-pill border-2 flex items-center gap-1.5 transition-transform ${
            isCompleted
              ? 'bg-gradient-to-b from-[#E6FAEE] to-[#A6E3C3] border-[#3E3242] text-[#23523B]'
              : 'bg-gradient-to-b from-[#FFF6C8] via-[#FAD26B] to-[#E69D3A] border-[#3E3242] text-[#3E2C18] animate-bounce'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
            <path d="M7 5.5v13l11-6.5-11-6.5z" />
          </svg>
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
