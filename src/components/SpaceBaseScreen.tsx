import React, { useState } from 'react';
import { MissionConfig } from '../types/game';
import { BlackHolePortal } from './BlackHolePortal';
import { AlienCharacter, SpaceshipIllustration } from './illustrations/SpaceIllustrations';
import {
  Heart3DIcon,
  HomePlanet3DIcon,
  Map3DIcon,
  Rocket3DIcon,
  Star3DIcon,
  Storybook3DIcon,
} from './illustrations/StorybookIcons';
import { RoomItemIllustration } from './illustrations/RoomIllustrations';
import { WatercolorWashCanvas } from './illustrations/WatercolorFilters';
import { soundEngine } from '../utils/soundEngine';

interface SpaceBaseScreenProps {
  alienName: string;
  shipName: string;
  fuel: number;
  maxFuel: number;
  missions: MissionConfig[];
  completedMissionIds: string[];
  isCharging: boolean;
  lastAddedFuel: number;
  onSelectMission: (mission: MissionConfig) => void;
  onOpenMap: (tab?: 'map' | 'story') => void;
  onResetGame: () => void;
}

const GOUACHE_STARS = [
  { id: 1, cx: 42, cy: 82, r: 2.5, delay: '0s', fourPoint: true },
  { id: 2, cx: 348, cy: 96, r: 3.0, delay: '0.6s', fourPoint: true },
  { id: 3, cx: 74, cy: 168, r: 2.2, delay: '1.3s', fourPoint: false },
  { id: 4, cx: 325, cy: 152, r: 2.6, delay: '2.1s', fourPoint: false },
  { id: 5, cx: 32, cy: 288, r: 2.5, delay: '0.9s', fourPoint: true },
  { id: 6, cx: 368, cy: 272, r: 2.8, delay: '1.7s', fourPoint: true },
  { id: 7, cx: 198, cy: 336, r: 2.1, delay: '0.3s', fourPoint: false },
];

const FUEL_PARTICLES = [
  { id: 1, startX: '-80px', startY: '220px', delay: '0s' },
  { id: 2, startX: '65px', startY: '240px', delay: '0.12s' },
  { id: 3, startX: '-35px', startY: '260px', delay: '0.24s' },
  { id: 4, startX: '45px', startY: '200px', delay: '0.36s' },
  { id: 5, startX: '0px', startY: '230px', delay: '0.48s' },
  { id: 6, startX: '-60px', startY: '190px', delay: '0.6s' },
];

/**
 * Ultra-Detailed 3D Volumetric Space Base Screen for 5-7 Year Olds
 * Includes:
 * - Interactive 3D Sky-Journey Bridge at the top of the sky showing Zumi's Rocket advancing
 *   across the 5 Star Stepping-Stones toward Zumi's Mushroom-House Home Planet & Family!
 * - Interactive Story Book (`📖`) & Voice Narration when tapping Zumi!
 */
export const SpaceBaseScreen: React.FC<SpaceBaseScreenProps> = ({
  fuel,
  maxFuel,
  missions,
  completedMissionIds,
  isCharging,
  onSelectMission,
  onOpenMap,
  onResetGame,
}) => {
  const [lockedNotice, setLockedNotice] = useState<boolean>(false);
  const fuelPercent = Math.min(100, Math.round((fuel / maxFuel) * 100));

  const handlePortalClick = (mission: MissionConfig) => {
    if (!mission.unlocked) {
      soundEngine.playLockedTap();
      soundEngine.speakTurkish(
        'Bu gezegen yakında açılacak! Şimdi ortadaki parlak Oyuncak Gezegenine dokunalım!'
      );
      setLockedNotice(true);
      setTimeout(() => setLockedNotice(false), 2400);
      return;
    }
    setLockedNotice(false);
    onSelectMission(mission);
  };

  const handleTapZumiVoice = () => {
    soundEngine.playPickup();
    if (fuelPercent >= 100) {
      soundEngine.speakTurkish(
        'Yaşasın! Yakıtımız doldu! Haritaya dokun, Ev Gezegenime uçalım!'
      );
    } else {
      soundEngine.speakTurkish(
        'Merhaba! Ben Zumi! Ev Gezegenimdeki aileme kavuşmam için ortadaki Oyuncak Gezegenine dokunup yıldız yakıtı toplar mısın?'
      );
    }
  };

  const centerMission = missions[0];
  const sideMissions = missions.slice(1);

  // 5 Star Stepping Stones on the Sky Bridge
  const totalBridgeStars = 5;
  const litBridgeStars = Math.max(1, Math.round((fuelPercent / 100) * totalBridgeStars));

  return (
    <div className="relative flex-1 flex flex-col justify-between px-3.5 pb-3 pt-1 overflow-hidden select-none">
      {/* Procedural HTML5 Canvas Wet-on-Wet Watercolor Night Sky */}
      <WatercolorWashCanvas variant="space-night" />

      {/* 3D Floating Asteroid Planetoid, Sky Star-Map Route & Lantern Post SVG */}
      <svg
        viewBox="0 0 400 680"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <defs>
          <radialGradient id="asteroid3DGrad" cx="42%" cy="22%" r="75%">
            <stop offset="0%" stopColor="#9484CF" />
            <stop offset="38%" stopColor="#5E5098" />
            <stop offset="75%" stopColor="#382D66" />
            <stop offset="100%" stopColor="#1E173B" />
          </radialGradient>

          <linearGradient id="landingPad3D" x1="150" y1="560" x2="350" y2="620" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C8B9F0" />
            <stop offset="50%" stopColor="#8E7FBF" />
            <stop offset="100%" stopColor="#5E508C" />
          </linearGradient>

          <linearGradient id="crater3D" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#20193F" />
            <stop offset="100%" stopColor="#4F4280" />
          </linearGradient>

          <radialGradient id="spaceLanternGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7C2" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#FAD47B" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#FAD47B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Distant 3D Ringed Gas Giant on Upper Left */}
        <g filter="url(#wc-paint)">
          <circle cx="48" cy="128" r="16" fill="#E8A5B8" fillOpacity="0.45" />
          <ellipse
            cx="48"
            cy="128"
            rx="29"
            ry="6.5"
            transform="rotate(-22 48 128)"
            stroke="#FAD47B"
            strokeWidth="2.2"
            strokeOpacity="0.5"
            fill="none"
          />
        </g>

        {/* WINDING GOLDEN STAR-MAP ROUTE ACROSS THE SKY */}
        <g opacity="0.68">
          <path
            d="M 270 575 C 255 460, 200 320, 200 185 C 200 115, 250 75, 295 45"
            stroke="#FAD47B"
            strokeWidth="3.5"
            strokeDasharray="7 9"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 200 225 C 145 250, 95 280, 84 320"
            stroke="#B9D8F2"
            strokeWidth="2.2"
            strokeDasharray="5 7"
            strokeLinecap="round"
            opacity="0.6"
            fill="none"
          />
          <path
            d="M 200 225 C 255 250, 305 280, 316 320"
            stroke="#F5D096"
            strokeWidth="2.2"
            strokeDasharray="5 7"
            strokeLinecap="round"
            opacity="0.6"
            fill="none"
          />
        </g>

        {/* Gouache Stars */}
        {GOUACHE_STARS.map((star) => (
          <g key={star.id} className="animate-twinkle" style={{ animationDelay: star.delay }}>
            <circle cx={star.cx} cy={star.cy} r={star.r * 2.5} fill="#FAD47B" fillOpacity="0.22" />
            {star.fourPoint ? (
              <path
                d={`M ${star.cx} ${star.cy - star.r * 2.1} Q ${star.cx} ${star.cy} ${
                  star.cx + star.r * 2.1
                } ${star.cy} Q ${star.cx} ${star.cy} ${star.cx} ${
                  star.cy + star.r * 2.1
                } Q ${star.cx} ${star.cy} ${star.cx - star.r * 2.1} ${
                  star.cy
                } Q ${star.cx} ${star.cy} ${star.cx} ${star.cy - star.r * 2.1} Z`}
                fill="#FFFDF7"
              />
            ) : (
              <circle cx={star.cx} cy={star.cy} r={star.r} fill="#FFFDF7" />
            )}
          </g>
        ))}

        {/* 3D FLOATING STAR STEPPING-STONES */}
        <g filter="url(#wc-soft)" opacity="0.82">
          <ellipse cx="145" cy="496" rx="15" ry="6" fill="#C98A3A" stroke="#3E3242" strokeWidth="1.4" />
          <ellipse cx="145" cy="494" rx="15" ry="5.5" fill="#FAD47B" stroke="#3E3242" strokeWidth="1.4" />

          <ellipse cx="168" cy="436" rx="12.5" ry="5" fill="#C98A3A" stroke="#3E3242" strokeWidth="1.3" />
          <ellipse cx="168" cy="434" rx="12.5" ry="4.5" fill="#FCE59E" stroke="#3E3242" strokeWidth="1.3" />

          <ellipse cx="186" cy="376" rx="10" ry="4.2" fill="#C98A3A" stroke="#3E3242" strokeWidth="1.2" />
          <ellipse cx="186" cy="374.5" rx="10" ry="3.8" fill="#FFF2C2" stroke="#3E3242" strokeWidth="1.2" />
        </g>

        {/* 3D VOLUMETRIC FLOATING ASTEROID ISLAND AT BOTTOM */}
        <g filter="url(#wc-soft)">
          <g>
            <ellipse cx="28" cy="542" rx="12" ry="7.5" fill="#63549C" stroke="#3E3242" strokeWidth="1.6" />
            <polygon points="24,536 28,524 33,536" fill="#8CE8D8" stroke="#3E3242" strokeWidth="1.2" />
            <ellipse cx="372" cy="550" rx="10" ry="6.5" fill="#524487" stroke="#3E3242" strokeWidth="1.6" />
            <polygon points="369,545 374,535 377,546" fill="#F29CA8" stroke="#3E3242" strokeWidth="1.2" />
          </g>

          <ellipse cx="200" cy="645" rx="255" ry="138" fill="#B5A4F5" fillOpacity="0.22" />

          <ellipse
            cx="200"
            cy="665"
            rx="265"
            ry="150"
            fill="url(#asteroid3DGrad)"
            stroke="#3E3242"
            strokeWidth="2.5"
          />

          <g>
            <polygon points="352,582 362,556 369,584" fill="#7CE8D8" stroke="#3E3242" strokeWidth="1.5" />
            <polygon points="364,585 375,564 380,587" fill="#A6F5E8" stroke="#3E3242" strokeWidth="1.5" />
            <polygon points="344,585 349,568 356,586" fill="#F29CA8" stroke="#3E3242" strokeWidth="1.4" />
          </g>

          <g>
            <circle cx="192" cy="508" r="42" fill="url(#spaceLanternGlow)" />
            <path
              d="M174 585 L174 522 C174 504, 194 500, 194 512"
              stroke="#D99B38"
              strokeWidth="4.8"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M174 585 L174 522 C174 504, 194 500, 194 512"
              stroke="#3E3242"
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
            />
            <polygon
              points="162,542 186,536 192,541 186,548 162,552"
              fill="#DFAC76"
              stroke="#3E3242"
              strokeWidth="1.5"
            />
            <circle cx="194" cy="516" r="8" fill="#FFF7C2" stroke="#3E3242" strokeWidth="1.6" />
            <circle cx="194" cy="516" r="4.2" fill="#FFFFFF" />
          </g>

          <g>
            <ellipse cx="68" cy="618" rx="28" ry="11" fill="#6F60A6" stroke="#3E3242" strokeWidth="1.5" />
            <ellipse cx="68" cy="620" rx="22" ry="7.5" fill="url(#crater3D)" />

            <ellipse cx="338" cy="628" rx="26" ry="10" fill="#6F60A6" stroke="#3E3242" strokeWidth="1.5" />
            <ellipse cx="338" cy="630" rx="20" ry="6.5" fill="url(#crater3D)" />

            <ellipse cx="188" cy="656" rx="20" ry="7" fill="#5E4F94" />
            <ellipse cx="188" cy="657" rx="15" ry="4.5" fill="url(#crater3D)" />
          </g>

          <g>
            <path
              d="M180 612 C205 622, 230 618, 248 606"
              stroke="#E5B25D"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M180 612 C205 622, 230 618, 248 606"
              stroke="#3E3242"
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
            />

            <ellipse cx="270" cy="602" rx="74" ry="20" fill="#3B3166" stroke="#3E3242" strokeWidth="2" />
            <ellipse cx="270" cy="595" rx="72" ry="18" fill="url(#landingPad3D)" stroke="#3E3242" strokeWidth="2" />
            <ellipse
              cx="270"
              cy="595"
              rx="54"
              ry="12"
              stroke="#FAD47B"
              strokeWidth="2"
              strokeDasharray="10 6"
              fill="none"
              opacity="0.78"
            />
          </g>

          <g>
            <path d="M36 588 Q38 574 34 568" stroke="#8CD1B0" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <ellipse cx="34" cy="566" rx="8.5" ry="5.5" fill="#F29CA8" stroke="#3E3242" strokeWidth="1.5" />
            <circle cx="31.5" cy="565" r="1.6" fill="#FFFDF7" />
            <circle cx="36.5" cy="566" r="1.2" fill="#FFFDF7" />

            <path d="M48 594 Q51 583 49 578" stroke="#8CD1B0" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <ellipse cx="49" cy="577" rx="6" ry="4" fill="#FAD47B" stroke="#3E3242" strokeWidth="1.4" />
          </g>
        </g>
      </svg>

      {/* ============================================================
          TOP INTERACTIVE SKY-JOURNEY BRIDGE (Presents Zumi's Journey Home Clearly!)
         ============================================================ */}
      <div className="relative z-20 flex items-center justify-between gap-2 pt-0.5">
        {/* Visual Sky Bridge: [Zumi Rocket] -> ⭐ -> ⭐ -> ⭐ -> [Zumi's Mushroom House & Family!] */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onOpenMap('map');
          }}
          className="flex-1 bg-[#25204A]/85 hover:bg-[#2F285C]/90 active:scale-[0.99] border-2 border-[#B5A4E8]/55 rounded-full px-3 py-1.5 flex items-center justify-between gap-1.5 shadow-lg transition"
          title="Zumi'nin Ev Yolculuğu Haritasını Aç"
        >
          {/* Start: Asteroid & Custom 3D Rocket */}
          <div className="flex items-center gap-1 shrink-0">
            <Rocket3DIcon className="w-6 h-6" />
          </div>

          {/* 5 Stepping-Stone Stars Connecting to Zumi's Home Planet */}
          <div className="flex-1 flex items-center justify-evenly px-1 relative">
            <div className="absolute inset-x-2 h-0.5 border-b-2 border-dashed border-[#FAD47B]/45" />
            {Array.from({ length: totalBridgeStars }).map((_, idx) => {
              const isLit = idx < litBridgeStars;
              const isCurrentShipNode = idx === litBridgeStars - 1;
              return (
                <div
                  key={idx}
                  className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-500 ${
                    isCurrentShipNode
                      ? 'bg-[#FFE07D] border-2 border-[#FFFDF7] scale-125 shadow-[0_0_10px_#FFE07D]'
                      : isLit
                      ? 'bg-[#FAD47B]/90 border border-[#3E3242]'
                      : 'bg-[#383062] border border-[#7E72B5]/50 opacity-50'
                  }`}
                >
                  {isLit ? (
                    <Star3DIcon className="w-4 h-4" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FFFDF7]/60" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Destination: Zumi's 3D Home Planet with Mushroom House & Heart! */}
          <div className="relative flex items-center gap-1 bg-[#DDF7E8] border-2 border-[#68C496] rounded-full px-2 py-0.5 shrink-0 shadow-sm">
            <HomePlanet3DIcon className="w-7 h-7" />
            <Heart3DIcon className="w-4 h-4" />
          </div>
        </button>

        {/* Picture-Storybook Button to View/Listen to the 3-Scene Story! */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onOpenMap('story');
          }}
          aria-label="Zumi'nin Hikâyesini İzle ve Dinle"
          className="w-11 h-11 soft-3d-pill bg-[#FFF9ED] hover:bg-[#FFF0D4] active:scale-90 border-2 border-[#E2C285] flex items-center justify-center shadow-md shrink-0 transition"
          title="Zumi'nin Hikâyesi"
        >
          <Storybook3DIcon className="w-6 h-6" />
        </button>
      </div>

      {/* Flying Star Fuel Particles Animation when Charging */}
      {isCharging && (
        <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex justify-center">
          {FUEL_PARTICLES.map((p) => (
            <div
              key={p.id}
              className="w-9 h-9 flex items-center justify-center"
              style={
                {
                  '--start-x': p.startX,
                  '--start-y': p.startY,
                  animation: `fuel-particle 1.2s ease-in-out ${p.delay} infinite`,
                } as React.CSSProperties
              }
            >
              <svg viewBox="0 0 32 32" className="w-9 h-9" filter="url(#wc-soft)">
                <path
                  d="M16 2 L20 11 L30 12 L22.5 18.5 L24.5 28.5 L16 23.5 L7.5 28.5 L9.5 18.5 L2 12 L12 11 Z"
                  fill="#FAD47B"
                  stroke="#3E3242"
                  strokeWidth="1.6"
                />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* MIDDLE SECTION: Spacious 3D Orbital Portals (All 3 Interactive Missions!) */}
      <section className="relative z-10 flex flex-col items-center justify-center flex-1 py-0.5">
        {centerMission && (
          <div className="mb-0.5">
            <BlackHolePortal
              mission={centerMission}
              isCompleted={completedMissionIds.includes(centerMission.id)}
              onSelect={handlePortalClick}
            />
          </div>
        )}

        <div className="w-full flex items-center justify-between px-2 sm:px-4 -mt-4">
          {sideMissions.map((mission) => (
            <div key={mission.id} className="scale-90">
              <BlackHolePortal
                mission={mission}
                isCompleted={completedMissionIds.includes(mission.id)}
                onSelect={handlePortalClick}
              />
            </div>
          ))}
        </div>
      </section>

      {/* BOTTOM SECTION: Visual Thought Bubble + 3D Alien Zumi & 3D Spaceship on Asteroid */}
      <section className="relative z-10 flex flex-col items-center pb-1">
        <div className="self-start ml-3 sm:ml-6 mb-1 relative flex flex-col items-center">
          <button
            type="button"
            onClick={() => {
              soundEngine.playPickup();
              onOpenMap('map');
            }}
            className="soft-3d-pill bg-[#FFF9ED] hover:bg-[#FFF3D6] active:scale-95 border-2 border-[#E2C285] px-3.5 py-1.5 flex items-center gap-2 shadow-lg transition"
            title="Haritayı Aç"
          >
            {isCharging ? (
              <>
                <Star3DIcon className="w-6 h-6 animate-spin" />
                <span className="text-[#3A8E6B] font-black">➜</span>
                <Rocket3DIcon className="w-7 h-7 animate-bounce" />
                <HomePlanet3DIcon className="w-7 h-7" />
              </>
            ) : fuelPercent >= 100 ? (
              <>
                <Rocket3DIcon className="w-7 h-7 animate-bounce" />
                <span className="text-[#3A8E6B] font-black">➜</span>
                <HomePlanet3DIcon className="w-7 h-7" />
                <Heart3DIcon className="w-6 h-6 animate-pulse" />
              </>
            ) : (
              <>
                <RoomItemIllustration iconId="teddy-bear" className="w-7 h-7 animate-pulse" />
                <span className="text-[#C27A32] font-black">➜</span>
                <Star3DIcon className="w-6 h-6 animate-bounce" />
                <span className="text-[#C27A32] font-black">➜</span>
                <HomePlanet3DIcon className="w-7 h-7" />
                <Map3DIcon className="w-5 h-5 ml-0.5" />
              </>
            )}
          </button>
          <div className="flex flex-col items-center -mt-0.5 mr-6">
            <div className="w-3.5 h-3.5 rounded-full bg-[#FFF9ED] border-2 border-[#E2C285] shadow-sm" />
            <div className="w-2.5 h-2.5 rounded-full bg-[#FFF9ED] border-2 border-[#E2C285] shadow-sm -mt-0.5 ml-2" />
          </div>
        </div>

        {/* 3D Alien Zumi (Tap Zumi to hear voice!) & 3D Spaceship Pırıltı-7 */}
        <div className="w-full flex items-end justify-around px-2 relative">
          <button
            type="button"
            onClick={handleTapZumiVoice}
            className={`relative flex flex-col items-center focus:outline-none cursor-pointer transition-transform duration-500 ${
              isCharging || fuelPercent >= 100
                ? 'animate-bounce'
                : 'animate-float-slow hover:scale-105'
            }`}
            title="Zumi'yi Dinle"
          >
            <AlienCharacter
              mood={
                isCharging || fuelPercent >= 100
                  ? 'cheering'
                  : completedMissionIds.length > 0
                  ? 'excited'
                  : 'normal'
              }
              className="w-32 h-32 sm:w-36 sm:h-36 drop-shadow-[0_14px_12px_rgba(18,12,38,0.55)]"
            />
          </button>

          <div
            className={`relative flex flex-col items-center transition-transform duration-500 ${
              isCharging ? 'scale-105 animate-float-fast' : ''
            }`}
          >
            <SpaceshipIllustration
              fuelPercent={fuelPercent}
              isCharging={isCharging}
              className="w-42 h-42 sm:w-44 sm:h-44 drop-shadow-[0_16px_14px_rgba(18,12,38,0.6)]"
            />
            {fuelPercent > 20 && (
              <button
                type="button"
                onClick={onResetGame}
                aria-label="Yeniden Başlat"
                className="absolute -bottom-1 right-2 w-8 h-8 rounded-full bg-[#FFF9ED]/90 hover:bg-white border-2 border-[#E2C285] shadow flex items-center justify-center text-xs text-[#5A465C] active:scale-90 transition"
                title="Baştan Oyna"
              >
                🔄
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
