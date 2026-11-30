import React from 'react';

interface AlienProps {
  mood?: 'normal' | 'excited' | 'cheering';
  className?: string;
}

/**
 * Classic Realistic Children's Picture-Book Illustration: "Uzaylı Zumi"
 * Hand-painted watercolor, gouache, and fine colored-pencil storybook art.
 */
export const AlienCharacter: React.FC<AlienProps> = ({
  mood = 'normal',
  className = 'w-28 h-28',
}) => {
  const isCheering = mood === 'cheering' || mood === 'excited';
  const spriteSrc = isCheering
    ? '/assets/sprites/zumi-cheering.png'
    : '/assets/sprites/zumi-normal.png';

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      {/* Warm Storybook Star-Lantern Ambient Glow Behind Zumi's Antenna */}
      <div
        className={`pointer-events-none absolute top-[4%] left-1/2 -translate-x-1/2 w-[38%] h-[28%] rounded-full bg-[#FFE28A]/55 blur-md ${
          isCheering ? 'animate-ping' : 'animate-pulse'
        }`}
      />
      <img
        src={spriteSrc}
        alt={isCheering ? 'Sevinen Uzaylı Zumi' : 'Uzaylı Zumi'}
        draggable={false}
        className={`w-full h-full object-contain drop-shadow-[0_10px_14px_rgba(32,20,14,0.38)] transition-transform duration-300 ${
          isCheering ? 'scale-105' : ''
        }`}
      />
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
