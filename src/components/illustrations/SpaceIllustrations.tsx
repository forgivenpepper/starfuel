import React from 'react';
import { ZumiAccessoryId, usePlayerRewards } from '../../utils/playerRewardsStore';

export type ZumiPose = 'auto' | 'wave' | 'hop' | 'peek' | 'float' | 'giggle' | 'hero';

const ZumiAccessoryOverlay: React.FC<{ accessory: ZumiAccessoryId }> = ({ accessory }) => {
  if (accessory === 'none') return null;
  if (accessory === 'star-crown') {
    return (
      <svg
        viewBox="0 0 80 42"
        className="pointer-events-none absolute top-[11%] left-1/2 -translate-x-1/2 w-[44%] z-20 drop-shadow-[0_3px_5px_rgba(148,92,16,0.35)]"
        fill="none"
      >
        <path
          d="M12 34 L8 14 L25 22 L40 6 L55 22 L72 14 L68 34 Z"
          fill="#FFD858"
          stroke="#C97E12"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="40" cy="23" r="4.5" fill="#FF7EA8" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="24" cy="26" r="3" fill="#7DE8C4" />
        <circle cx="56" cy="26" r="3" fill="#7DD3FC" />
      </svg>
    );
  }
  if (accessory === 'chef-hat') {
    return (
      <svg
        viewBox="0 0 86 54"
        className="pointer-events-none absolute top-[4%] left-1/2 -translate-x-1/2 w-[50%] z-20 drop-shadow-[0_4px_6px_rgba(62,42,92,0.28)]"
        fill="none"
      >
        <path
          d="M22 38 C11 36 8 20 20 15 C22 4 40 2 46 11 C55 3 72 8 68 20 C78 24 74 37 64 38 Z"
          fill="#FFFFFF"
          stroke="#D4C8E8"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <rect
          x="20"
          y="36"
          width="46"
          height="11"
          rx="4"
          fill="#FFF4D4"
          stroke="#DFB354"
          strokeWidth="2.4"
        />
      </svg>
    );
  }
  if (accessory === 'space-goggles') {
    return (
      <svg
        viewBox="0 0 90 36"
        className="pointer-events-none absolute top-[21%] left-1/2 -translate-x-1/2 w-[50%] z-20 drop-shadow-[0_3px_5px_rgba(32,58,108,0.32)]"
        fill="none"
      >
        <path d="M6 18 H84" stroke="#5E4A9E" strokeWidth="5" strokeLinecap="round" />
        <rect x="14" y="6" width="26" height="22" rx="11" fill="#7CE4FF" fillOpacity="0.58" stroke="#3689B8" strokeWidth="3.2" />
        <rect x="50" y="6" width="26" height="22" rx="11" fill="#7CE4FF" fillOpacity="0.58" stroke="#3689B8" strokeWidth="3.2" />
        <path d="M20 13 L28 11" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M56 13 L64 11" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }
  // sleep-cap
  return (
    <svg
      viewBox="0 0 90 56"
      className="pointer-events-none absolute top-[5%] left-[52%] -translate-x-1/2 w-[52%] z-20 drop-shadow-[0_4px_6px_rgba(68,42,118,0.3)]"
      fill="none"
    >
      <path
        d="M16 38 C20 12 52 4 74 20 C62 24 58 32 62 38 Z"
        fill="#A982F2"
        stroke="#6B48B8"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <rect x="12" y="34" width="52" height="11" rx="5.5" fill="#FFFDF8" stroke="#D5C8EE" strokeWidth="2.2" />
      <circle cx="76" cy="22" r="7" fill="#FFE68C" stroke="#D89E28" strokeWidth="2" />
    </svg>
  );
};

interface AlienProps {
  mood?: 'normal' | 'excited' | 'cheering';
  pose?: ZumiPose;
  /** Mirror Zumi horizontally so Zumi faces naturally toward the rocket, planet, or speech bubble */
  flip?: boolean;
  className?: string;
}

/**
 * Canonical 2.5D Illustrated "Uzaylı Zumi" with continuous, zero-snap 60fps harmonic motion!
 * Eliminates jerky timer-based class switching so breathing, hovering, and joyful hops stay
 * silky smooth across every screen.
 */
export const AlienCharacter: React.FC<AlienProps> = ({
  mood = 'normal',
  pose = 'auto',
  flip = false,
  className = 'w-28 h-28',
}) => {
  const { equippedAccessory } = usePlayerRewards();
  const isCheering = mood === 'cheering';
  const isExcited = mood === 'excited';

  const resolvedPose: Exclude<ZumiPose, 'auto'> =
    pose !== 'auto'
      ? pose
      : isCheering
      ? 'hop'
      : isExcited
      ? 'giggle'
      : 'wave';

  const showSparkles = isCheering || resolvedPose === 'hop';

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      {/* Soft Warm Starlight Halo Behind Zumi's Star Antenna */}
      <div
        className={`pointer-events-none absolute top-[4%] left-1/2 -translate-x-1/2 w-[34%] h-[24%] rounded-full bg-[#FFE28A]/50 blur-md transition-opacity duration-500 ${
          isCheering ? 'opacity-95 animate-pulse' : 'opacity-65'
        }`}
      />

      {/* Gentle Floating Sparkles During Joyful Celebrations */}
      {showSparkles && (
        <>
          <span
            className="storybook-star-spark -top-1 right-[10%] w-3.5 h-3.5"
            style={{ animationDelay: '0s' }}
          />
          <span
            className="storybook-star-spark top-[22%] left-[4%] w-3 h-3"
            style={{ animationDelay: '0.7s' }}
          />
        </>
      )}

      {/* Clean Intentional Facing Wrapper */}
      <div
        className="w-full h-full flex items-center justify-center transition-transform duration-500 ease-out"
        style={{ transform: flip ? 'scaleX(-1)' : 'scaleX(1)' }}
      >
        {/* Continuous Silky-Smooth 60fps Harmonic Motion Wrapper */}
        <div className={`relative w-full h-full flex items-center justify-center zumi-pose-${resolvedPose}`}>
          <img
            src="/assets/sprites/welcome-zumi-2d.png?v=4"
            alt={isCheering ? 'Sevinen Uzaylı Zumi' : 'Uzaylı Zumi'}
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_10px_14px_rgba(32,20,44,0.3)]"
          />
          <ZumiAccessoryOverlay accessory={equippedAccessory} />
        </div>
      </div>
    </div>
  );
};

interface SpaceshipProps {
  fuelPercent?: number;
  fuelPercentage?: number;
  isCharging?: boolean;
  className?: string;
}

/**
 * Classic Realistic Children's Picture-Book Illustration: "Pırıltı-7 Uzay Gemisi"
 * Hand-painted cream porcelain, hammered copper, and tarnished brass storybook rocket.
 */
export const SpaceshipIllustration: React.FC<SpaceshipProps> = ({
  fuelPercent,
  fuelPercentage,
  isCharging = false,
  className = 'w-44 h-44',
}) => {
  const pct = fuelPercent ?? fuelPercentage ?? 20;
  const isReady = pct >= 100 || isCharging;
  const isHalfCharged = pct >= 50;

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      {/* Dynamic Watercolor Thruster Flame Glow underneath Pırıltı-7 */}
      <div
        className={`pointer-events-none absolute bottom-[6%] left-[22%] w-[42%] h-[36%] rounded-full blur-xl transition-all duration-500 ${
          isReady
            ? 'bg-[#FFB84D]/80 scale-125 animate-pulse'
            : isHalfCharged
            ? 'bg-[#FFD27D]/55 scale-105 animate-pulse'
            : 'bg-[#FFE4A0]/30 scale-90'
        }`}
      />
      <img
        src="/assets/sprites/pirilti-spaceship.png"
        alt="Pırıltı-7 Uzay Gemisi"
        draggable={false}
        className={`w-full h-full object-contain drop-shadow-[0_14px_20px_rgba(24,16,38,0.48)] transition-transform duration-500 ${
          isReady ? 'scale-105' : ''
        }`}
      />
    </div>
  );
};

interface HomePlanetProps {
  className?: string;
}

/**
 * Classic Realistic Children's Picture-Book Illustration: "Zumi-Yuvası Gezegeni"
 * Hand-painted ringed planet with emerald hills, mushroom cottages, waterfall & star-trees.
 */
export const HomePlanetIllustration: React.FC<HomePlanetProps> = ({
  className = 'w-32 h-32',
}) => (
  <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
    <div className="pointer-events-none absolute inset-2 rounded-full bg-[#A8F0C6]/35 blur-xl animate-pulse" />
    <img
      src="/assets/sprites/zumi-home-planet.png"
      alt="Zumi-Yuvası Gezegeni"
      draggable={false}
      className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(20,38,28,0.45)]"
    />
  </div>
);
