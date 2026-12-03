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
  { x: 29, y: 66 }, // 1. Bölüm (Alt-Sol)
  { x: 72, y: 47 }, // 2. Bölüm (Orta-Sağ)
  { x: 35, y: 27 }, // 3. Bölüm (Üst-Sol)
  { x: 74, y: 24 }, // 4. Bölüm (Ekstra Özel Sahne)
  { x: 52, y: 56 }, // 5. Bölüm (Ekstra Özel Sahne)
  { x: 26, y: 44 }, // 6. Bölüm (Ekstra Özel Sahne)
];

const GALAXY_PLANET_SPHERES: Record<GalaxyId, string> = {
  'ev-isleri':
    'radial-gradient(circle at 30% 25%, #8D7AE0 0%, #48378E 52%, #1C1442 94%)',
  'el-lezzeti':
    'radial-gradient(circle at 30% 25%, #F2A85C 0%, #9E5026 52%, #33171B 94%)',
  'carsi-saglik':
    'radial-gradient(circle at 30% 25%, #6DC2E3 0%, #2B7091 52%, #122E47 94%)',
  'masal-gece':
    'radial-gradient(circle at 30% 25%, #AA74ED 0%, #522E8F 52%, #1B113D 94%)',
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
      className={`relative flex-1 flex flex-col justify-between px-3 pb-3 pt-1 overflow-hidden select-none ${
        isExiting ? 'animate-galaxy-levels-exit' : 'animate-galaxy-levels-enter'
      }`}
    >
      {/* Seamless Deep-Space Nebula Backdrop Inside the Chosen Galaxy */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/assets/space-base-3d.jpg"
          alt={galaxy.title}
          className="w-full h-full object-cover scale-125 brightness-[0.82] transition-all duration-500"
        />
        {/* Soft Galaxy-Colored Nebula Wash */}
        <div
          className={`absolute inset-0 bg-gradient-to-b ${galaxy.accentGradient} opacity-45 mix-blend-screen`}
        />
        <div
          style={{
            background: `radial-gradient(circle at 50% 44%, ${galaxy.portalTheme.glow} 0%, rgba(18,14,40,0.45) 65%, rgba(12,9,28,0.78) 100%)`,
          }}
          className="absolute inset-0"
        />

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
          TOP COMPACT SYMBOLIC GALAXY RIBBON (Solid Pure White!)
         ============================================================ */}
      <div className="relative z-30 flex items-center justify-between gap-2 pt-0.5 px-0.5">
        <div
          style={{ borderColor: galaxy.borderColor }}
          className="flex-1 soft-3d-pill bg-white border-2 px-3.5 py-1.5 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-lg leading-none shrink-0">{galaxy.emoji}</span>
            <span className="font-storybook text-sm font-bold text-[#3E2812] truncate tracking-wide">
              {galaxy.title}
            </span>
          </div>

          {/* Symbolic Glowing Star Dots for This Galaxy */}
          <div className="flex items-center gap-0.5 shrink-0">
            {levels.map((lvl) => {
              const done = completedMissionIds.includes(lvl.id);
              return (
                <div
                  key={lvl.id}
                  className={`transition-transform duration-300 ${
                    done ? 'scale-110' : 'opacity-30 grayscale'
                  }`}
                >
                  <Star3DIcon className="w-4 h-4" />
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
          className="w-10 h-10 soft-3d-pill bg-white hover:bg-[#FFF9ED] active:scale-90 border-2 border-[#E8C882] flex items-center justify-center shrink-0 shadow-lg transition"
          title="Zumi'yi Dinle"
        >
          <Speaker3DIcon className="w-5 h-5" />
        </button>
      </div>

      {/* ============================================================
          FLOATING 3D SYMBOLIC PLANET ORBS FOR EACH LEVEL IN THIS GALAXY
         ============================================================ */}
      {levels.map((level, idx) => {
        const pos = planetPositions[idx];
        const isCompleted = completedMissionIds.includes(level.id);
        const isNextUp = level.id === nextRecommendedId && !isCompleted;
        const sprite =
          LEVEL_FALLBACK_SPRITES[level.id] ||
          level.storyBook?.coverIllustration ||
          galaxy.vignetteSprites.main;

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
                className="group relative flex flex-col items-center focus:outline-none hover:scale-108 active:scale-95 transition-transform duration-300 ease-out cursor-pointer animate-galaxy-card-pop"
                aria-label={level.title}
              >
              {/* 3D Planet Sphere + Wrapping Saturn Ring */}
              <div className="relative flex items-center justify-center w-36 h-28 sm:w-40 sm:h-30">
                {/* Radiant Nebula Halo */}
                <div
                  className={`absolute rounded-full blur-2xl transition-opacity ${
                    isNextUp
                      ? 'w-32 h-32 opacity-95 animate-pulse-ring'
                      : 'w-24 h-24 opacity-65'
                  }`}
                  style={{
                    background: isCompleted
                      ? 'rgba(126, 217, 166, 0.7)'
                      : level.portalTheme?.glow || galaxy.portalTheme.glow,
                  }}
                />

                {/* BACK HALF of Tilted Orbital Ring */}
                <svg
                  viewBox="0 0 200 150"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  fill="none"
                >
                  <g transform="rotate(-14 100 75)" filter="url(#wc-paint)">
                    <path
                      d="M 14 75 A 86 25 0 0 1 186 75"
                      stroke={level.portalTheme?.primary || galaxy.portalTheme.primary}
                      strokeWidth={isNextUp ? '13' : '10'}
                      strokeLinecap="round"
                      opacity="0.78"
                    />
                    <path
                      d="M 22 75 A 78 19 0 0 1 178 75"
                      stroke={level.portalTheme?.secondary || galaxy.portalTheme.secondary}
                      strokeWidth="5"
                      strokeDasharray="13 9"
                      strokeLinecap="round"
                      opacity="0.88"
                    />
                  </g>
                </svg>

                {/* 3D VOLUMETRIC LEVEL PLANET SPHERE */}
                <div
                  className={`relative rounded-full flex items-center justify-center overflow-hidden ${
                    isNextUp ? 'w-26 h-26 sm:w-28 sm:h-28' : 'w-23 h-23 sm:w-24 sm:h-24'
                  }`}
                  style={{
                    background:
                      GALAXY_PLANET_SPHERES[galaxy.id] || GALAXY_PLANET_SPHERES['ev-isleri'],
                    boxShadow: `0 16px 30px rgba(10, 7, 26, 0.76),
                      inset -7px -9px 16px rgba(15, 10, 35, 0.74),
                      inset 5px 5px 14px rgba(255, 250, 232, 0.52),
                      0 0 22px ${galaxy.portalTheme.glow},
                      0 0 0 3px ${isCompleted ? '#7ED9A6' : isNextUp ? '#FFE07D' : '#FFFFFF'}`,
                  }}
                >
                  {/* Subtle room artwork peeking inside the crystal orb */}
                  <img
                    src={level.backgroundUrl || galaxy.backdropUrl}
                    alt=""
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover opacity-35"
                  />

                  {/* Swirling dashed star-ring */}
                  <div className="absolute inset-1 rounded-full border-2 border-dashed border-[#FAD47B]/45 animate-spin-slow" />

                  {/* Main Storybook Symbolic Sprite */}
                  <img
                    src={sprite}
                    alt={level.title}
                    draggable={false}
                    className="relative z-10 w-15 h-15 sm:w-16 sm:h-16 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.55)]"
                  />

                  {/* Glass Specular Highlight */}
                  <div
                    className="pointer-events-none absolute top-1.5 left-2.5 w-9 h-4 rounded-full bg-white/40 blur-[0.5px]"
                    style={{ transform: 'rotate(-28deg)' }}
                  />
                </div>

                {/* FRONT HALF of Tilted Orbital Ring */}
                <svg
                  viewBox="0 0 200 150"
                  className="absolute inset-0 w-full h-full pointer-events-none z-20"
                  fill="none"
                >
                  <g transform="rotate(-14 100 75)" filter="url(#wc-paint)">
                    <path
                      d="M 186 75 A 86 25 0 0 1 14 75"
                      stroke={level.portalTheme?.ringColor || galaxy.portalTheme.ringColor}
                      strokeWidth={isNextUp ? '11' : '8.5'}
                      strokeLinecap="round"
                      opacity="0.88"
                    />
                    <path
                      d="M 178 75 A 78 19 0 0 1 22 75"
                      stroke="#FFFDF7"
                      strokeWidth="3.5"
                      strokeDasharray="15 11"
                      strokeLinecap="round"
                      opacity="0.92"
                    />
                  </g>
                </svg>

                {/* Top-Left Level Number / Check Medallion */}
                <div
                  className={`absolute top-1 left-2 z-30 w-7 h-7 rounded-full border-2 border-[#3E3242] shadow-md flex items-center justify-center text-xs font-black ${
                    isCompleted
                      ? 'bg-gradient-to-b from-[#B8F5D0] to-[#52B882] text-[#14472C]'
                      : 'bg-gradient-to-b from-[#FFF6C8] to-[#F5C156] text-[#3E2812]'
                  }`}
                >
                  {isCompleted ? '✓' : idx + 1}
                </div>

                {/* Top-Right Star Reward Pill */}
                <div className="absolute top-1 right-1 z-30 px-1.5 py-0.5 rounded-full bg-white border-2 border-[#3E3242] shadow flex items-center gap-0.5 text-[9px] font-black text-[#6B4012]">
                  <span>+{level.fuelReward}</span>
                  <Star3DIcon className="w-3 h-3" />
                </div>
              </div>

              {/* Compact Tactile Play + Short Title Ribbon Under the Orb */}
              <div
                className={`-mt-2 z-30 px-3.5 py-1 soft-3d-pill border-2 border-[#3E3242] shadow-lg flex items-center gap-1.5 ${
                  isCompleted
                    ? 'bg-gradient-to-b from-[#ECFCF3] to-[#A3E3C1] text-[#184B32]'
                    : isNextUp
                    ? 'bg-gradient-to-b from-[#FFF8D2] via-[#FAD472] to-[#E69E3B] text-[#3E2C18] animate-gentle-bob'
                    : 'bg-white text-[#4A3219]'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0">
                  <path d="M7 5.5v13l11-6.5-11-6.5z" />
                </svg>
                <span className="font-storybook text-[11.5px] font-bold whitespace-nowrap max-w-[125px] truncate">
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
          BOTTOM SCENIC ROW: Floating Zumi + Symbolic Neighboring Galaxy Mini-Orbs
         ============================================================ */}
      <div className="relative z-30 flex items-end justify-between gap-2 pb-1 px-1 pointer-events-none">
        {/* Zumi Floating Cheerfully at Bottom-Left (Enlarged Hero Size) */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            soundEngine.speakTurkish(galaxy.introVoice);
          }}
          className={`pointer-events-auto relative w-28 h-28 flex items-center justify-center focus:outline-none cursor-pointer transition hover:scale-105 active:scale-95 ${
            isCharging || allDone ? 'animate-gentle-bob' : 'animate-zero-g-float'
          }`}
          title="Zumi'yi Dinle"
        >
          <div className="pointer-events-none absolute bottom-1 w-20 h-4 rounded-full bg-[#120C28]/55 blur-[3px]" />
          <AlienCharacter
            mood={isCharging || allDone ? 'cheering' : 'excited'}
            className="w-full h-full drop-shadow-[0_10px_10px_rgba(18,12,38,0.65)] relative z-10"
          />
        </button>

        {/* Symbolic Floating Mini-Orbs Inside a Crisp Solid Pure White Dock */}
        <div className="pointer-events-auto soft-3d-pill bg-white border-2 border-[#E8C882] px-2.5 py-1.5 mb-1 flex items-center gap-2">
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
                  boxShadow: isCurrent
                    ? `0 0 14px ${g.portalTheme.glow}, 0 0 0 2.5px #E59838`
                    : `0 4px 10px rgba(18, 12, 38, 0.2), 0 0 0 2px ${
                        gComplete ? '#68C496' : '#E8DEC8'
                      }`,
                }}
                className={`relative rounded-full bg-gradient-to-b from-[#554494] via-[#2E2459] to-[#1A1338] flex items-center justify-center transition-all cursor-pointer ${
                  isCurrent
                    ? 'w-11 h-11 scale-110'
                    : 'w-9 h-9 opacity-85 hover:opacity-100 hover:scale-110 active:scale-95'
                }`}
              >
                <img
                  src={g.vignetteSprites.main}
                  alt={g.shortTitle}
                  draggable={false}
                  className={isCurrent ? 'w-7 h-7 object-contain drop-shadow-md' : 'w-6 h-6 object-contain drop-shadow-md'}
                />
                {gComplete && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#7ED9A6] border border-[#3E3242] text-[8px] flex items-center justify-center">
                    👑
                  </span>
                )}
              </button>
            );
          })}

          <div className="w-[1.5px] h-6 bg-[#E6D8BE] mx-0.5" />

          {/* Symbolic Space Base Return Orb */}
          <button
            type="button"
            onClick={onBackToBase}
            aria-label="Uzay Üssüne Uzaklaş"
            title="Tüm Galaksilere Dön"
            className="w-9 h-9 rounded-full bg-[#FFF7DF] hover:bg-[#FFEDC0] border-2 border-[#E2B857] shadow-sm flex items-center justify-center text-base active:scale-90 transition"
          >
            🌌
          </button>
        </div>
      </div>
    </div>
  );
};
