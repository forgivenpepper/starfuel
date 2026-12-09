import React, { useEffect } from 'react';
import { GALAXIES, GalaxyConfig, GalaxyId } from '../data/galaxies';
import {
  CustomSceneDefinition,
  sceneLayoutStore,
  useSceneLayout,
} from '../utils/sceneLayoutStore';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { Speaker3DIcon, Star3DIcon } from './illustrations/StorybookIcons';
import { soundEngine } from '../utils/soundEngine';

interface GalaxyLevelsViewProps {
  galaxy: GalaxyConfig;
  completedMissionIds: string[];
  isCharging: boolean;
  isExiting?: boolean;
  onSelectLevel: (sceneId: string) => void;
  onSwitchGalaxy: (galaxyId: GalaxyId) => void;
  onBackToBase: () => void;
}

/**
 * Constellation coordinates (x%, y%) for floating 3D level planets inside a Galaxy!
 * Arranged along a winding upward starry S-curve so every level is a tactile floating orb.
 */
const PLANET_SLOTS: { x: number; y: number }[] = [
  { x: 32, y: 68 }, // 1. Bölüm (Alt-Sol)
  { x: 69, y: 47 }, // 2. Bölüm (Orta-Sağ)
  { x: 35, y: 26 }, // 3. Bölüm (Üst-Sol)
  { x: 73, y: 25 }, // 4. Bölüm (Ekstra Özel Sahne)
  { x: 52, y: 56 }, // 5. Bölüm (Ekstra Özel Sahne)
  { x: 26, y: 44 }, // 6. Bölüm (Ekstra Özel Sahne)
];

const GALAXY_RING_PALETTES: Record<GalaxyId, { main: string; highlight: string }> = {
  'ev-isleri': { main: '#FFD970', highlight: '#FFF9DE' },
  'el-lezzeti': { main: '#FFF0A8', highlight: '#FFFFFF' },
  'carsi-saglik': { main: '#9DF0C8', highlight: '#FFFFFF' },
  'masal-gece': { main: '#FFD584', highlight: '#FFFDF0' },
};

const GALAXY_PLANET_SPHERES: Record<GalaxyId, string> = {
  'ev-isleri':
    'radial-gradient(circle at 32% 24%, #DFD4FF 0%, #9F8CF2 48%, #6B56D6 94%)',
  'el-lezzeti':
    'radial-gradient(circle at 32% 24%, #FFF1BA 0%, #FFB864 48%, #E97E3B 94%)',
  'carsi-saglik':
    'radial-gradient(circle at 32% 24%, #D2F8FF 0%, #5AC8F5 48%, #2E95CF 94%)',
  'masal-gece':
    'radial-gradient(circle at 32% 24%, #F8D4FF 0%, #C684F8 48%, #854AD6 94%)',
};

const LEVEL_FALLBACK_SPRITES: Record<string, string> = {
  'room-cleanup': '/assets/sprites/teddy-bear.png',
  'level-laundry-sort': '/assets/sprites/laundry.png',
  'level-toy-corner': '/assets/sprites/bookshelf.png',
  'breakfast-prep': '/assets/sprites/skillet-egg.png',
  'level-healthy-snack': '/assets/sprites/tomato-cucumber.png',
  'level-star-picnic': '/assets/sprites/shopping-basket.png',
  'grocery-milk': '/assets/sprites/milk-1.png',
  'level-dairy-farm': '/assets/sprites/cheese.png',
  'level-bakery-produce': '/assets/sprites/bread.png',
  'level-bedtime-routine': '/assets/sprites/mushroom-lamp.png',
  'level-story-library': '/assets/sprites/storybook.png',
  'level-rocket-prep': '/assets/sprites/pirilti-spaceship.png',
};

/**
 * Purely Symbolic 3D Watercolor Constellation View Inside a Chosen Galaxy!
 * Instead of a flat text list, every level floats as a glowing 3D storybook planet orb
 * connected by a golden starlight path, with Zumi floating below and neighboring galaxies
 * visible as tiny symbolic glowing orbs in the distance.
 */
export const GalaxyLevelsView: React.FC<GalaxyLevelsViewProps> = ({
  galaxy,
  completedMissionIds,
  isCharging,
  isExiting = false,
  onSelectLevel,
  onSwitchGalaxy,
  onBackToBase,
}) => {
  // Subscribe to store updates so user-created scenes appear immediately
  useSceneLayout('space-base');
  const levels: CustomSceneDefinition[] = sceneLayoutStore.getScenesForGalaxy(galaxy.id);
  const completedInGalaxy = levels.filter((l) => completedMissionIds.includes(l.id)).length;
  const allDone = levels.length > 0 && completedInGalaxy >= levels.length;

  const nextRecommendedId =
    levels.find((l) => !completedMissionIds.includes(l.id))?.id || levels[0]?.id;

  useEffect(() => {
    soundEngine.speakTurkish(galaxy.introVoice);
    return () => {
      soundEngine.stopNarration();
    };
  }, [galaxy.id, galaxy.introVoice]);

  const planetPositions = levels.map((_, idx) => {
    const slot = PLANET_SLOTS[idx % PLANET_SLOTS.length];
    return { x: slot.x, y: slot.y };
  });

  // Build smooth SVG quadratic bezier star-trail connecting all level planets
  const buildStarPath = () => {
    if (planetPositions.length < 2) return '';
    const toSvg = (p: { x: number; y: number }) => ({
      sx: p.x * 4,
      sy: p.y * 6.8,
    });
    const pts = planetPositions.map(toSvg);
    let d = `M ${pts[0].sx} ${pts[0].sy}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const midX = (prev.sx + curr.sx) / 2;
      const midY = (prev.sy + curr.sy) / 2;
      const ctrlX = i % 2 === 1 ? Math.min(370, midX + 55) : Math.max(30, midX - 55);
      d += ` Q ${ctrlX} ${midY}, ${curr.sx} ${curr.sy}`;
    }
    return d;
  };

  const starTrailD = buildStarPath();

  return (
    <div
      key={galaxy.id}
      className={`relative flex-1 flex flex-col justify-between px-3 pb-3 pt-[60px] overflow-hidden select-none ${
        isExiting ? 'animate-galaxy-levels-exit' : 'animate-galaxy-levels-enter'
      }`}
    >
      {/* Seamless Bright 2.5D Illustrated Sky Backdrop Inside the Chosen Galaxy */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#8D9BF6]">
        <img
          src="/assets/welcome-story-backdrop.jpg?v=2"
          alt={galaxy.title}
          className="w-full h-full object-cover scale-108 transition-all duration-500"
        />
        {/* Soft Galaxy-Colored Pastel Glow Wash */}
        <div
          style={{
            background: `radial-gradient(circle at 50% 42%, ${galaxy.portalTheme.glow} 0%, transparent 72%)`,
          }}
          className="absolute inset-0 opacity-45"
        />

        {/* Grounded Pastel Cloud Horizon Cushioning Bottom of Intermediate Galaxy View */}
        <svg
          viewBox="0 0 440 160"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[22%]"
          fill="none"
        >
          <defs>
            <linearGradient id="galaxyBottomCloud" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#E6DEFA" stopOpacity="0.98" />
            </linearGradient>
          </defs>
          <circle cx="42" cy="138" r="64" fill="url(#galaxyBottomCloud)" />
          <circle cx="132" cy="150" r="58" fill="url(#galaxyBottomCloud)" />
          <circle cx="228" cy="156" r="64" fill="url(#galaxyBottomCloud)" />
          <circle cx="326" cy="148" r="60" fill="url(#galaxyBottomCloud)" />
          <circle cx="406" cy="134" r="66" fill="url(#galaxyBottomCloud)" />
        </svg>

        {/* Twinkling Live Starfield + Shooting Star */}
        {[
          { x: 14, y: 18, size: 3, delay: '0s', dur: '2.7s' },
          { x: 84, y: 16, size: 3.2, delay: '0.7s', dur: '2.4s' },
          { x: 54, y: 24, size: 2.2, delay: '1.3s', dur: '3.2s' },
          { x: 18, y: 46, size: 2.6, delay: '0.4s', dur: '2.9s' },
          { x: 88, y: 58, size: 3, delay: '1.1s', dur: '2.6s' },
          { x: 54, y: 74, size: 2.4, delay: '0.8s', dur: '3.1s' },
        ].map((st, idx) => (
          <div
            key={idx}
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              width: `${st.size * 2}px`,
              height: `${st.size * 2}px`,
              animationDelay: st.delay,
              animationDuration: st.dur,
            }}
            className="absolute rounded-full bg-[#FFF7C8] shadow-[0_0_8px_#FFE07D] animate-twinkle"
          />
        ))}
        <div
          style={{ left: '22%', top: '16%', animationDelay: '0.9s' }}
          className="absolute w-20 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#FFF7C8] to-white animate-shooting-star"
        />
      </div>

      {/* Winding Golden Starlight Trail Connecting Floating Level Planets */}
      <svg
        viewBox="0 0 400 680"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      >
        {/* Subtle decorative twinkling cosmos stars */}
        {[
          { cx: 55, cy: 130, r: 2.2 },
          { cx: 340, cy: 110, r: 2.5 },
          { cx: 215, cy: 165, r: 1.8 },
          { cx: 88, cy: 315, r: 2.2 },
          { cx: 335, cy: 390, r: 2.4 },
          { cx: 210, cy: 485, r: 2 },
          { cx: 70, cy: 520, r: 1.8 },
          { cx: 310, cy: 555, r: 2.3 },
        ].map((st, idx) => (
          <circle
            key={idx}
            cx={st.cx}
            cy={st.cy}
            r={st.r}
            fill="#FFF7C8"
            opacity="0.7"
          />
        ))}

        {starTrailD && (
          <g>
            {/* Outer warm glow */}
            <path
              d={starTrailD}
              stroke={galaxy.portalTheme.primary}
              strokeWidth="12"
              strokeLinecap="round"
              opacity="0.28"
              fill="none"
            />
            {/* Flowing golden constellation route */}
            <path
              d={starTrailD}
              stroke="#FFE07D"
              strokeWidth="4.4"
              strokeDasharray="8 11"
              strokeLinecap="round"
              opacity="0.92"
              fill="none"
              className="animate-star-flow"
            />
          </g>
        )}
      </svg>

      {/* ============================================================
          TOP SUBSTANTIAL GALAXY HEADER BAR (Clean Pure White Pill)
         ============================================================ */}
      <div className="relative z-30 flex items-center justify-between gap-2 pt-1 px-0.5">
        <div
          style={{ borderColor: galaxy.borderColor }}
          className="flex-1 soft-3d-pill bg-white/98 border-2 px-4 py-2 flex items-center justify-between gap-2 shadow-md"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl leading-none shrink-0">{galaxy.emoji}</span>
            <span className="font-storybook text-[15.5px] font-bold text-[#2E224A] truncate">
              {galaxy.title}
            </span>
          </div>

          {/* Clear Glowing Star Dots for This Galaxy */}
          <div className="flex items-center gap-1 shrink-0">
            {levels.map((lvl) => {
              const done = completedMissionIds.includes(lvl.id);
              return (
                <div
                  key={lvl.id}
                  className={`transition-transform duration-300 ${
                    done ? 'scale-110' : 'opacity-30 grayscale'
                  }`}
                >
                  <Star3DIcon className="w-5 h-5" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Replay Galaxy Voice Button */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            soundEngine.speakTurkish(galaxy.introVoice);
          }}
          aria-label="Galaksi Anlatımını Dinle"
          className="w-11 h-11 storybook-secondary-btn flex items-center justify-center shrink-0"
          title="Zumi'yi Dinle"
        >
          <Speaker3DIcon className="w-5 h-5" />
        </button>
      </div>

      {/* ============================================================
          LARGE, GROUNDED 2.5D PLANET ORBS FOR EACH LEVEL IN THIS GALAXY
         ============================================================ */}
      {levels.map((level, idx) => {
        const pos = planetPositions[idx];
        const isCompleted = completedMissionIds.includes(level.id);
        const isNextUp = level.id === nextRecommendedId && !isCompleted;
        const sprite =
          LEVEL_FALLBACK_SPRITES[level.id] ||
          level.storyBook?.coverIllustration ||
          galaxy.vignetteSprites.main;
        const ringPalette =
          GALAXY_RING_PALETTES[galaxy.id] || GALAXY_RING_PALETTES['ev-isleri'];

        return (
          <div
            key={level.id}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute ${isNextUp ? 'z-30' : 'z-20'}`}
          >
            <div
              style={{ animationDelay: `${idx * 0.7}s` }}
              className="animate-zero-g-float"
            >
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPickup();
                  onSelectLevel(level.id);
                }}
                style={{ animationDelay: `${80 + idx * 95}ms` }}
                className="group relative flex flex-col items-center focus:outline-none hover:scale-106 active:scale-96 transition-transform duration-300 ease-out cursor-pointer animate-galaxy-card-pop"
                aria-label={level.title}
              >
              {/* Large Grounded 2.5D Planet Sphere + Smooth Wrapping Orbital Ring */}
              <div className="relative flex items-center justify-center w-48 h-36 sm:w-52 sm:h-40">
                {/* Soft Luminous Pastel Halo */}
                <div
                  className={`absolute rounded-full blur-2xl transition-opacity ${
                    isNextUp
                      ? 'w-40 h-40 opacity-90 animate-pulse-ring'
                      : 'w-32 h-32 opacity-70'
                  }`}
                  style={{
                    background: isCompleted
                      ? 'rgba(116, 232, 168, 0.72)'
                      : level.portalTheme?.glow || galaxy.portalTheme.glow,
                  }}
                />

                {/* BACK HALF of Smooth Tilted Orbital Ring */}
                <svg
                  viewBox="0 0 220 160"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  fill="none"
                >
                  <g transform="rotate(-13 110 80)">
                    <path
                      d="M 14 80 A 96 27 0 0 1 206 80"
                      stroke={ringPalette.main}
                      strokeWidth={isNextUp ? '12' : '10'}
                      strokeLinecap="round"
                      opacity="0.72"
                    />
                  </g>
                </svg>

                {/* SUBSTANTIAL 2.5D GLOSSY LEVEL PLANET SPHERE */}
                <div
                  className={`relative rounded-full flex items-center justify-center overflow-hidden transition-transform duration-300 ${
                    isNextUp
                      ? 'w-[132px] h-[132px] sm:w-[140px] sm:h-[140px]'
                      : 'w-[122px] h-[122px] sm:w-[128px] sm:h-[128px]'
                  }`}
                  style={{
                    background:
                      GALAXY_PLANET_SPHERES[galaxy.id] || GALAXY_PLANET_SPHERES['ev-isleri'],
                    boxShadow: `0 18px 32px rgba(48, 38, 112, 0.36),
                      inset -7px -11px 18px rgba(42, 30, 96, 0.24),
                      inset 6px 7px 16px rgba(255, 255, 255, 0.56),
                      0 0 0 4px ${isCompleted ? '#7CE5AF' : isNextUp ? '#FFE27A' : '#FFFFFF'}`,
                  }}
                >
                  {/* Subtle sunlit room preview peeking softly inside the crystal dome */}
                  <img
                    src={level.backgroundUrl || galaxy.backdropUrl}
                    alt=""
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover opacity-28"
                  />

                  {/* Crisp Glass Specular Highlight */}
                  <div
                    className="pointer-events-none absolute top-2.5 left-4 w-12 h-5 rounded-full bg-white/55 blur-[0.5px]"
                    style={{ transform: 'rotate(-26deg)' }}
                  />
                  <div className="pointer-events-none absolute top-8 left-4 w-3 h-3 rounded-full bg-white/55" />

                  {/* Large Focal Level Illustration Sprite */}
                  <img
                    src={sprite}
                    alt={level.title}
                    draggable={false}
                    className="relative z-10 w-[82px] h-[82px] sm:w-[88px] sm:h-[88px] object-contain drop-shadow-[0_8px_12px_rgba(38,28,88,0.34)] group-hover:scale-106 transition-transform duration-300"
                  />
                </div>

                {/* FRONT HALF of Smooth Tilted Orbital Ring */}
                <svg
                  viewBox="0 0 220 160"
                  className="absolute inset-0 w-full h-full pointer-events-none z-20"
                  fill="none"
                >
                  <g transform="rotate(-13 110 80)">
                    <path
                      d="M 206 80 A 96 27 0 0 1 14 80"
                      stroke={ringPalette.main}
                      strokeWidth={isNextUp ? '10.5' : '9'}
                      strokeLinecap="round"
                      opacity="0.92"
                    />
                    <path
                      d="M 194 81 A 84 21 0 0 1 28 81"
                      stroke={ringPalette.highlight}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      opacity="0.9"
                    />
                    <circle cx="174" cy="98" r="5" fill="#FFFFFF" />
                  </g>
                </svg>

                {/* Top-Left Level Number / Check Medallion */}
                <div
                  className={`absolute top-1 left-3 z-30 w-8 h-8 rounded-full border-2 shadow-md flex items-center justify-center text-[13px] font-bold ${
                    isCompleted
                      ? 'bg-[#E6FAF0] border-[#5BB889] text-[#154A30]'
                      : 'bg-[#FFF7DC] border-[#E5B856] text-[#4A2E10]'
                  }`}
                >
                  {isCompleted ? '✓' : idx + 1}
                </div>

                {/* Top-Right Star Reward Pill */}
                <div className="absolute top-1 right-2 z-30 px-2.5 py-0.5 rounded-full bg-white border border-[#E6D6BC] shadow-md flex items-center gap-1 text-[12px] font-bold text-[#5C3A16]">
                  <span>+{level.fuelReward}</span>
                  <Star3DIcon className="w-4 h-4" />
                </div>
              </div>

              {/* Grounded, Unclipped Play + Title Ribbon Under the Large Planet */}
              <div
                className={`-mt-2.5 z-30 px-4 py-1.5 flex items-center gap-1.5 shadow-md ${
                  isCompleted
                    ? 'scene-action-pill-mint'
                    : isNextUp
                    ? 'scene-action-pill-gold animate-gentle-bob'
                    : 'scene-action-pill'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0">
                  <path d="M7 5.5v13l11-6.5-11-6.5z" />
                </svg>
                <span className="font-storybook text-[13.5px] font-bold whitespace-nowrap max-w-[185px] truncate">
                  {level.title}
                </span>
              </div>
            </button>
            </div>
          </div>
        );
      })}

      <div className="flex-1" />

      {/* ============================================================
          BOTTOM SCENIC ROW: Grounded Zumi + Larger Pastel Neighboring Galaxy Dock
         ============================================================ */}
      <div className="relative z-30 flex items-end justify-between gap-2 pb-1 px-1 pointer-events-none">
        {/* Zumi Grounded Smoothly on Left Pastel Cloud Cushion (Zero Double-Animation!) */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            soundEngine.speakTurkish(galaxy.introVoice);
          }}
          className="pointer-events-auto relative w-32 h-32 -mb-1 -ml-1 flex items-center justify-center focus:outline-none cursor-pointer transition-transform duration-300 ease-out hover:scale-105 active:scale-95"
          title="Zumi'yi Dinle"
        >
          <div className="pointer-events-none absolute bottom-2 w-20 h-4 rounded-full bg-[#6458A8]/24 blur-[4px]" />
          <AlienCharacter
            mood={isCharging || allDone ? 'cheering' : 'normal'}
            pose={isCharging || allDone ? 'hop' : 'float'}
            className="w-full h-full relative z-10"
          />
        </button>

        {/* Larger Bright 2.5D Neighboring Galaxy Switcher Dock */}
        <div className="pointer-events-auto soft-3d-pill bg-white/98 border-2 border-[#EAE4F8] px-3 py-2 mb-1 flex items-center gap-2 shadow-lg">
          {GALAXIES.map((g) => {
            const isCurrent = g.id === galaxy.id;
            const gLevels = sceneLayoutStore.getScenesForGalaxy(g.id);
            const gDone = gLevels.filter((l) => completedMissionIds.includes(l.id)).length;
            const gComplete = gLevels.length > 0 && gDone >= gLevels.length;

            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  if (!isCurrent) {
                    soundEngine.playSparkleAction();
                    onSwitchGalaxy(g.id);
                  }
                }}
                title={g.title}
                aria-label={g.title}
                style={{
                  background: GALAXY_PLANET_SPHERES[g.id] || GALAXY_PLANET_SPHERES['ev-isleri'],
                  boxShadow: isCurrent
                    ? `0 0 14px ${g.portalTheme.glow}, 0 0 0 3px #F4BC43`
                    : `0 4px 10px rgba(48, 38, 112, 0.2), 0 0 0 2px ${
                        gComplete ? '#6BC496' : '#FFFFFF'
                      }`,
                }}
                className={`relative rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isCurrent
                    ? 'w-12 h-12 scale-108'
                    : 'w-10 h-10 opacity-90 hover:opacity-100 hover:scale-108 active:scale-95'
                }`}
              >
                <img
                  src={g.vignetteSprites.main}
                  alt={g.shortTitle}
                  draggable={false}
                  className={isCurrent ? 'w-8 h-8 object-contain drop-shadow-md' : 'w-7 h-7 object-contain drop-shadow-md'}
                />
                {gComplete && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#7CE5AF] border border-white text-[9px] font-bold text-[#154A30] flex items-center justify-center shadow-sm">
                    ✓
                  </span>
                )}
              </button>
            );
          })}

          <div className="w-[1.5px] h-7 bg-[#E6E0F4] mx-0.5" />

          {/* Symbolic Space Base Return Orb */}
          <button
            type="button"
            onClick={onBackToBase}
            aria-label="Uzay Üssüne Dön"
            title="Tüm Galaksilere Dön"
            className="w-10 h-10 storybook-secondary-btn flex items-center justify-center text-lg"
          >
            🌌
          </button>
        </div>
      </div>
    </div>
  );
};
