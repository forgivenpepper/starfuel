import React, { useEffect } from 'react';
import { GALAXIES, GalaxyConfig, GalaxyId } from '../data/galaxies';
import {
  CustomSceneDefinition,
  sceneLayoutStore,
  useSceneLayout,
} from '../utils/sceneLayoutStore';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  Speaker3DIcon,
  Star3DIcon,
  StarSlotEmptyIcon,
} from './illustrations/StorybookIcons';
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
 * Clean, breathable S-curve coordinates (x%, y%) in natural 1 -> 2 -> 3 reading order!
 */
const PLANET_SLOTS: { x: number; y: number }[] = [
  { x: 30, y: 26 }, // 1. Bölüm (Üst-Sol)
  { x: 70, y: 47 }, // 2. Bölüm (Orta-Sağ)
  { x: 34, y: 68 }, // 3. Bölüm (Alt-Sol)
  { x: 72, y: 26 }, // 4. Bölüm (Ekstra Özel Sahne)
  { x: 50, y: 56 }, // 5. Bölüm (Ekstra Özel Sahne)
  { x: 28, y: 46 }, // 6. Bölüm (Ekstra Özel Sahne)
];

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
      {/* Pure Pale-Yellowish Fibrous Sketch Paper Map Inside the Chosen Galaxy */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          backgroundColor: '#F2EAD4',
          backgroundImage: `url('/assets/sketch-paper-tile.jpg')`,
          backgroundSize: '340px 340px',
        }}
      >
        {/* Subtle Hand-Drawn Notebook Frame, Compass Rose, Paper Airplane & Bottom Meadow Strip */}
        <svg
          viewBox="0 0 440 820"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 w-full h-full"
          fill="none"
        >
          <rect
            x="14"
            y="14"
            width="412"
            height="792"
            rx="16"
            stroke="#9E927D"
            strokeWidth="1.2"
            strokeDasharray="6 6"
            opacity="0.52"
          />
          <circle cx="220" cy="400" r="185" stroke="#A69A83" strokeWidth="1" strokeDasharray="4 6" opacity="0.38" />

          {/* Tiny Hand-Drawn Graphite Compass Rose in Top-Right Margin */}
          <g transform="translate(382, 168)" stroke="#8E816C" strokeWidth="1.4" opacity="0.55">
            <circle cx="0" cy="0" r="16" strokeDasharray="3 3" />
            <path d="M0 -21 L0 21 M-21 0 L21 0" />
            <path d="M0 -13 L3.5 -3.5 L13 0 L3.5 3.5 L0 13 L-3.5 3.5 L-13 0 L-3.5 -3.5 Z" fill="#F2EAD4" />
          </g>

          {/* Cute Hand-Drawn Paper Airplane Doodled Along the Map */}
          <g transform="translate(364, 578) rotate(-22)" stroke="#2B241D" strokeWidth="1.8" strokeLinejoin="round" opacity="0.72">
            <path d="M-16 6 L18 -6 L-4 14 L-6 5 Z" fill="#FFFDF7" />
            <path d="M18 -6 L-6 5 L-16 6" />
          </g>
          <path
            d="M322 618 Q340 604 348 590"
            stroke="#8E816C"
            strokeWidth="1.4"
            strokeDasharray="4 4"
            opacity="0.55"
          />

          {/* Soft Grounded Hand-Inked Meadow Curve at Bottom Under Zumi & Dock */}
          <path
            d="M-10 756 Q130 726 248 746 T450 738 L450 830 L-10 830 Z"
            fill="#C7D4A6"
            stroke="#2B241D"
            strokeWidth="2.4"
          />
          {/* Subtle pencil cross-hatching on grass edge */}
          <g stroke="#54663B" strokeWidth="1.2" opacity="0.4">
            <path d="M32 764 L48 780 M66 758 L82 774 M104 754 L120 770 M340 758 L356 774 M376 754 L392 770" />
          </g>
        </svg>
      </div>

      {/* Hand-Drawn Dashed Ink Treasure-Map Trail Connecting Floating Level Stamps */}
      <svg
        viewBox="0 0 400 680"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      >
        {starTrailD && (
          <g>
            {/* Warm dry-marker highlight under-stroke */}
            <path
              d={starTrailD}
              stroke="#E6C987"
              strokeWidth="11"
              strokeLinecap="round"
              opacity="0.55"
              fill="none"
            />
            {/* Hand-drawn dashed charcoal ink route */}
            <path
              d={starTrailD}
              stroke="#2B241D"
              strokeWidth="3.2"
              strokeDasharray="8 9"
              strokeLinecap="round"
              opacity="0.82"
              fill="none"
              className="animate-star-flow"
            />
          </g>
        )}
      </svg>

      {/* ============================================================
          TOP SKETCHBOOK GALAXY HEADER BAR (Zero Raw Emojis!)
         ============================================================ */}
      <div className="relative z-30 flex items-center justify-between gap-2 pt-1 px-0.5">
        <div className="flex-1 rounded-full bg-[#FFFDF7] border-[2.5px] border-[#2B241D] shadow-[3px_3px_0_#2B241D] px-3.5 py-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={galaxy.vignetteSprites.main}
              alt=""
              draggable={false}
              className="w-7 h-7 object-contain shrink-0"
            />
            <span className="font-storybook text-[17px] font-extrabold text-[#2B241D] truncate">
              {galaxy.title}
            </span>
          </div>

          {/* Hand-Inked Progress Stars for This Galaxy */}
          <div className="flex items-center gap-1 shrink-0">
            {levels.map((lvl) => {
              const done = completedMissionIds.includes(lvl.id);
              return done ? (
                <Star3DIcon key={lvl.id} className="w-5 h-5" />
              ) : (
                <StarSlotEmptyIcon key={lvl.id} className="w-4.5 h-4.5" />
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
          className="w-11 h-11 rounded-full bg-[#FFFDF7] border-[2.5px] border-[#2B241D] shadow-[2.5px_3px_0_#2B241D] active:translate-y-0.5 flex items-center justify-center shrink-0 transition"
          title="Zumi'yi Dinle"
        >
          <Speaker3DIcon className="w-5 h-5" />
        </button>
      </div>

      {/* ============================================================
          CLEAN, BOLD, HAND-INKED SKETCHBOOK LEVEL TOKENS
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
              style={{ animationDelay: `${idx * -1.4}s` }}
              className="galaxy-orb-drift"
            >
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPickup();
                  onSelectLevel(level.id);
                }}
                style={{ animationDelay: `${80 + idx * 95}ms` }}
                className="group relative flex flex-col items-center focus:outline-none hover:scale-105 active:scale-96 transition-transform duration-200 ease-out cursor-pointer animate-galaxy-card-pop"
                aria-label={level.title}
              >
              {/* Clean, Bold, Child-Friendly Round Sketchbook Cutout Token */}
              <div className="relative flex items-center justify-center">
                {/* Charming Kraft Masking Tape Strip Pinning the Circle to the Sketchbook Page */}
                <div
                  className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-40 w-12 h-4 rounded-[3px] border-[1.5px] border-[#2B241D]/60 shadow-sm"
                  style={{
                    backgroundColor: 'rgba(232, 206, 148, 0.85)',
                    transform: `translateX(-50%) rotate(${idx % 2 === 0 ? '-5deg' : '5deg'})`,
                  }}
                />

                {/* Pulsing Dashed Terracotta Ring ONLY on Next Recommended Mission */}
                {isNextUp && !isCompleted && (
                  <div className="pointer-events-none absolute -inset-3 rounded-full border-[3px] border-dashed border-[#B94331] animate-pulse-ring" />
                )}

                {/* BIG, CLEAN, HIGH-CONTRAST ROUND SKETCHBOOK TOKEN */}
                <div
                  className={`relative rounded-full flex items-center justify-center border-[4px] border-[#2B241D] transition-transform duration-200 group-active:translate-y-1 ${
                    isNextUp
                      ? 'w-[162px] h-[162px] sm:w-[170px] sm:h-[170px]'
                      : 'w-[148px] h-[148px] sm:w-[156px] sm:h-[156px]'
                  }`}
                  style={{
                    backgroundColor: '#FFFDF7',
                    boxShadow: isCompleted
                      ? 'inset 0 0 0 8px #D7E8C5, 4px 8px 0 #2B241D'
                      : isNextUp
                        ? 'inset 0 0 0 8px #F7E19C, 4px 9px 0 #2B241D'
                        : 'inset 0 0 0 7px #F3EAD3, 4px 8px 0 #2B241D',
                  }}
                >
                  {/* Single Huge, Crystal-Clear Mission Drawing */}
                  <img
                    src={sprite}
                    alt={level.title}
                    draggable={false}
                    className="relative z-10 w-[106px] h-[106px] sm:w-[114px] sm:h-[114px] object-contain drop-shadow-[2px_3px_0_rgba(43,36,29,0.2)] group-hover:scale-106 transition-transform duration-200"
                  />
                </div>

                {/* Bold Number / Check Stamp (Top-Left) */}
                <div
                  className={`absolute -top-1 -left-1 z-30 w-11 h-11 rounded-full border-[3px] border-[#2B241D] shadow-[2px_3px_0_#2B241D] flex items-center justify-center text-[18px] font-extrabold ${
                    isCompleted
                      ? 'bg-[#6D8B4E] text-[#FFFDF7]'
                      : isNextUp
                        ? 'bg-[#B94331] text-[#FFFDF7]'
                        : 'bg-[#ECC15C] text-[#2B241D]'
                  }`}
                >
                  {isCompleted ? '✓' : idx + 1}
                </div>
              </div>

              {/* Clean, Big, High-Contrast Title Pill Right Below Circle */}
              <div
                className={`mt-2.5 z-30 px-5 py-1.5 rounded-full border-[3px] border-[#2B241D] shadow-[0_4px_0_#2B241D] flex items-center gap-2 ${
                  isCompleted
                    ? 'bg-[#DFECD0] text-[#2B241D]'
                    : isNextUp
                      ? 'bg-[#ECC15C] text-[#2B241D]'
                      : 'bg-[#FFFDF7] text-[#2B241D]'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0">
                  <path d="M7 5.5v13l11-6.5-11-6.5z" />
                </svg>
                <span className="font-storybook text-[16px] font-extrabold whitespace-nowrap max-w-[195px] truncate">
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
          BOTTOM SCENIC ROW: Grounded Zumi + Clean Sketchbook Galaxy Switcher Dock
         ============================================================ */}
      <div className="relative z-30 flex items-end justify-between gap-2 pb-1 px-1 pointer-events-none">
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            soundEngine.speakTurkish(galaxy.introVoice);
          }}
          className="pointer-events-auto relative w-28 h-28 -mb-1 -ml-1 flex items-center justify-center focus:outline-none cursor-pointer transition-transform duration-300 ease-out hover:scale-105 active:scale-95"
          title="Zumi'yi Dinle"
        >
          <div className="pointer-events-none absolute bottom-2 w-18 h-3.5 rounded-full bg-[#2B241D]/16 blur-[2px]" />
          <AlienCharacter
            mood={isCharging || allDone ? 'cheering' : 'normal'}
            pose={isCharging || allDone ? 'hop' : 'float'}
            className="w-full h-full relative z-10"
          />
        </button>

        {/* Clean Hand-Inked Neighboring Galaxy Switcher Dock (Zero Neon Gradients or Raw Emojis!) */}
        <div className="pointer-events-auto rounded-full bg-[#FFFDF7] border-[2.5px] border-[#2B241D] shadow-[3px_4px_0_#2B241D] px-2.5 py-1.5 mb-1 flex items-center gap-2">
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
                className={`relative rounded-full border-[2.5px] border-[#2B241D] flex items-center justify-center transition-all cursor-pointer ${
                  isCurrent
                    ? 'w-12 h-12 bg-[#ECC15C] shadow-[2px_2px_0_#2B241D] scale-105'
                    : gComplete
                      ? 'w-10 h-10 bg-[#DFECD0] hover:scale-108 active:scale-95'
                      : 'w-10 h-10 bg-[#FAF4E4] hover:bg-[#FFFBF0] hover:scale-108 active:scale-95'
                }`}
              >
                <img
                  src={g.vignetteSprites.main}
                  alt={g.shortTitle}
                  draggable={false}
                  className={isCurrent ? 'w-8 h-8 object-contain' : 'w-7 h-7 object-contain'}
                />
                {gComplete && (
                  <span className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-[#6D8B4E] border-[1.5px] border-[#2B241D] text-[10px] font-bold text-[#FFFDF7] flex items-center justify-center">
                    ✓
                  </span>
                )}
              </button>
            );
          })}

          <div className="w-[2px] h-7 bg-[#2B241D]/20 mx-0.5 rounded-full" />

          {/* Hand-Inked Return to Main Map Button */}
          <button
            type="button"
            onClick={onBackToBase}
            aria-label="Ana Haritaya Dön"
            title="Tüm Galaksilere Dön"
            className="w-10 h-10 rounded-full bg-[#F3EAD3] hover:bg-[#ECC15C] border-[2.5px] border-[#2B241D] text-[#2B241D] flex items-center justify-center transition active:scale-95"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 11l9-7 9 7" />
              <path d="M5 10v10h14V10" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};
