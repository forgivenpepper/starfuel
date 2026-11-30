import React from 'react';
import { MissionConfig } from '../types/game';
import { Padlock3DIcon, Star3DIcon } from './illustrations/StorybookIcons';

interface BlackHolePortalProps {
  mission: MissionConfig;
  isCompleted: boolean;
  onSelect: (mission: MissionConfig) => void;
}

/**
 * Realistic Children's Picture-Book Diorama Vignette inside each Portal Sphere
 * Displays authentic hand-painted watercolor & colored-pencil storybook illustrations!
 */
const Portal3DVignette: React.FC<{ type: MissionConfig['type'] }> = ({ type }) => {
  if (type === 'sorting-room') {
    return (
      <div className="relative w-20 h-20 sm:w-22 sm:h-22 flex items-center justify-center">
        <img
          src="/assets/sprites/storybook.png"
          alt="Masal Kitabı"
          draggable={false}
          className="absolute -left-1 bottom-2 w-11 h-11 object-contain -rotate-12 drop-shadow-md"
        />
        <img
          src="/assets/sprites/toy-rocket.png"
          alt="Oyuncak Roket"
          draggable={false}
          className="absolute right-0 top-1 w-10 h-10 object-contain rotate-12 drop-shadow-md"
        />
        <img
          src="/assets/sprites/teddy-bear.png"
          alt="Peluş Ayıcık"
          draggable={false}
          className="relative z-10 w-14 h-14 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]"
        />
      </div>
    );
  }

  if (type === 'grocery-milk') {
    return (
      <div className="relative w-18 h-18 sm:w-20 sm:h-20 flex items-center justify-center">
        <img
          src="/assets/sprites/cheese.png"
          alt="Çiftlik Peyniri"
          draggable={false}
          className="absolute -left-1 bottom-1.5 w-10 h-10 object-contain -rotate-6 drop-shadow-md"
        />
        <img
          src="/assets/sprites/apple.png"
          alt="Kırmızı Elma"
          draggable={false}
          className="absolute -right-0.5 bottom-1.5 w-10 h-10 object-contain rotate-6 drop-shadow-md"
        />
        <img
          src="/assets/sprites/milk-1.png"
          alt="Çiftlik Sütü"
          draggable={false}
          className="relative z-10 w-13 h-14 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]"
        />
      </div>
    );
  }

  return (
    <div className="relative w-18 h-18 sm:w-20 sm:h-20 flex items-center justify-center">
      <img
        src="/assets/sprites/toaster-toast.png"
        alt="Ekmek Kızartma Makinesi"
        draggable={false}
        className="absolute -left-1 top-1.5 w-11 h-11 object-contain -rotate-6 drop-shadow-md"
      />
      <img
        src="/assets/sprites/skillet-egg.png"
        alt="Tavada Yumurta"
        draggable={false}
        className="relative z-10 w-13 h-13 object-contain translate-x-2 translate-y-1.5 drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]"
      />
    </div>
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

          {/* Realistic Storybook Vignette Artwork inside the Orb */}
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
