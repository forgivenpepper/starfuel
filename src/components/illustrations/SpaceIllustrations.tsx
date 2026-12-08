import React, { useEffect, useState } from 'react';

export type ZumiPose = 'auto' | 'wave' | 'hop' | 'peek' | 'float' | 'giggle' | 'hero';

interface AlienProps {
  mood?: 'normal' | 'excited' | 'cheering';
  pose?: ZumiPose;
  /** Mirror Zumi horizontally so Zumi can face left or right naturally */
  flip?: boolean;
  className?: string;
}

const AUTO_IDLE_SEQUENCE: Array<{ pose: Exclude<ZumiPose, 'auto'>; flip: boolean }> = [
  { pose: 'wave', flip: false },
  { pose: 'peek', flip: false },
  { pose: 'hop', flip: false },
  { pose: 'wave', flip: true },
  { pose: 'giggle', flip: false },
  { pose: 'hero', flip: true },
];

/**
 * Canonical 2.5D Illustrated "Uzaylı Zumi" with lively multi-pose choreography!
 * Uses the exact canonical Zumi character everywhere while dynamically varying
 * squash-and-stretch poses, curious leans, celebratory hops, and facing direction
 * so Zumi always feels playful and alive rather than static.
 */
export const AlienCharacter: React.FC<AlienProps> = ({
  mood = 'normal',
  pose = 'auto',
  flip,
  className = 'w-28 h-28',
}) => {
  const isCheering = mood === 'cheering';
  const isExcited = mood === 'excited';
  const [autoIdx, setAutoIdx] = useState<number>(0);

  // Periodically vary Zumi's idle pose & facing direction when pose === 'auto'
  useEffect(() => {
    if (pose !== 'auto') return;
    const interval = setInterval(() => {
      setAutoIdx((prev) => (prev + 1) % AUTO_IDLE_SEQUENCE.length);
    }, 4600);
    return () => clearInterval(interval);
  }, [pose]);

  const currentAuto = AUTO_IDLE_SEQUENCE[autoIdx];
  const resolvedPose: Exclude<ZumiPose, 'auto'> =
    pose !== 'auto'
      ? pose
      : isCheering
      ? 'hop'
      : isExcited
      ? 'giggle'
      : currentAuto.pose;

  const isFlipped = flip !== undefined ? flip : pose === 'auto' && !isCheering && !isExcited ? currentAuto.flip : false;
  const showSparkles = isCheering || resolvedPose === 'hop' || resolvedPose === 'giggle' || resolvedPose === 'hero';

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      {/* Warm Starlight Glow Behind Zumi's Star Antenna */}
      <div
        className={`pointer-events-none absolute top-[3%] left-1/2 -translate-x-1/2 w-[36%] h-[26%] rounded-full bg-[#FFE28A]/55 blur-md ${
          isCheering || resolvedPose === 'hop' ? 'animate-ping' : 'animate-pulse'
        }`}
      />

      {/* Playful Floating Sparkles on Expressive Poses */}
      {showSparkles && (
        <>
          <span
            className="storybook-star-spark -top-1 right-[10%] w-3.5 h-3.5"
            style={{ animationDelay: '0s' }}
          />
          <span
            className="storybook-star-spark top-[22%] left-[4%] w-3 h-3"
            style={{ animationDelay: '0.65s' }}
          />
        </>
      )}

      {/* Horizontal Facing Wrapper (Smooth flip so Zumi looks left/right naturally) */}
      <div
        className="w-full h-full flex items-center justify-center transition-transform duration-500 ease-out"
        style={{ transform: isFlipped ? 'scaleX(-1)' : 'scaleX(1)' }}
      >
        {/* Dynamic Squash-and-Stretch Pose Animation Wrapper */}
        <div className={`w-full h-full flex items-center justify-center zumi-pose-${resolvedPose}`}>
          <img
            src="/assets/sprites/welcome-zumi-2d.png?v=3"
            alt={isCheering ? 'Sevinen Uzaylı Zumi' : 'Uzaylı Zumi'}
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_10px_14px_rgba(32,20,44,0.34)]"
          />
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
