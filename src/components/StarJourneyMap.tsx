import React, { useEffect, useState } from 'react';
import { MissionConfig } from '../types/game';
import { AlienCharacter, SpaceshipIllustration } from './illustrations/SpaceIllustrations';
import { RoomItemIllustration, DropZoneIllustration } from './illustrations/RoomIllustrations';
import {
  Bell3DIcon,
  Heart3DIcon,
  HomePlanet3DIcon,
  Map3DIcon,
  Plate3DIcon,
  Rocket3DIcon,
  Speaker3DIcon,
  Star3DIcon,
  Storybook3DIcon,
  Telescope3DIcon,
} from './illustrations/StorybookIcons';
import { WatercolorWashCanvas } from './illustrations/WatercolorFilters';
import { soundEngine } from '../utils/soundEngine';

interface StarJourneyMapProps {
  fuel: number;
  maxFuel: number;
  missions: MissionConfig[];
  completedMissionIds: string[];
  initialTab?: 'map' | 'story';
  onSelectMission: (mission: MissionConfig) => void;
  onClose: () => void;
}

type MapStopId = 'base-asteroid' | 'room-cleanup' | 'grocery-milk' | 'breakfast-prep' | 'home-planet';

/**
 * Smoothly interpolates the 3D spaceship coordinates along the 5-stop winding star trail
 * for any fuel percentage from 0 to 100.
 */
const WAYPOINTS = [
  { pct: 0, x: 88, y: 525, angle: -20 },
  { pct: 20, x: 135, y: 512, angle: -25 },
  { pct: 45, x: 282, y: 432, angle: -15 },
  { pct: 60, x: 215, y: 375, angle: -38 },
  { pct: 75, x: 108, y: 312, angle: 25 },
  { pct: 90, x: 288, y: 212, angle: -35 },
  { pct: 100, x: 195, y: 102, angle: 0 },
];

const getInterpolatedShipTransform = (pct: number) => {
  const clamped = Math.max(0, Math.min(100, pct));
  for (let i = 0; i < WAYPOINTS.length - 1; i++) {
    const a = WAYPOINTS[i];
    const b = WAYPOINTS[i + 1];
    if (clamped >= a.pct && clamped <= b.pct) {
      const t = (clamped - a.pct) / Math.max(1, b.pct - a.pct);
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        angle: a.angle + (b.angle - a.angle) * t,
      };
    }
  }
  return WAYPOINTS[WAYPOINTS.length - 1];
};

const STOP_VOICE_LINES: Record<MapStopId, string> = {
  'base-asteroid':
    'Burası başlangıç asteroidi! Gemimizin yakıtı bittiği için buraya indik.',
  'room-cleanup':
    'Birinci durak: Oyuncak ve Oda Gezegeni! Odayı toplayarak kırk yıldız yakıtı kazanabiliriz. Oynamak için yeşil düğmeye dokun!',
  'grocery-milk':
    'İkinci durak: Bulutlu Süt Çiftliği! Süt dolabını açıp sağlıklı yiyecekleri sepete koyarak otuz yıldız yakıtı kazanabiliriz!',
  'breakfast-prep':
    'Üçüncü durak: Güneşli Kahvaltı Adası! Ekmek kızartıp yumurta pişirerek neşeli bir kahvaltı tepsisi hazırlayabiliriz!',
  'home-planet':
    'İşte benim Ev Gezegenim! Mantar evimizde annem, babam ve kardeşim teleskopla beni bekliyor. Yıldız taşlarını doldurup eve uçalım!',
};

const STORY_SCENES = [
  {
    id: 0,
    voice:
      'Küçük uzaylı Zumi uzayda gezerken gemisi Pırıltı Yedi nin yıldız yakıtı bitti ve küçük mor bir asteroide indi.',
    emojis: ['🚀', '⛽❌', '🥺'],
  },
  {
    id: 1,
    voice:
      'Çok uzaktaki yemyeşil Ev Gezegeninde, Zumi nin ailesi mantar evlerinin önünde teleskopla yolunu gözlüyor.',
    emojis: ['🪐🏡', '🔭', '💚'],
  },
  {
    id: 2,
    voice:
      'Sen odadaki eşyaları doğru kutulara topladıkça Yıldız Yakıtı kazanacaksın. Gemimiz haritada yıldız taşlarını geçerek Zumi yi evine ulaştıracak!',
    emojis: ['🧸✨', '⭐⛽', '🚀🏡'],
  },
];

/**
 * Rich, Child-Centered 3D Watercolor Star-Journey Map & Interactive Visual Storyboard
 * Presents Zumi's journey home in vivid detail for 5-7 year olds:
 * - Animated 3D Spaceship flying along the 10-star stepping-stone trail
 * - Interactive Planet Zoom Drawer: tap any planet (especially Zumi's Home Planet!) to see a close-up 3D diorama & hear Zumi explain it in Turkish
 * - 3-Scene Illustrated Picture-Book Story Mode with Turkish voice narration
 */
export const StarJourneyMap: React.FC<StarJourneyMapProps> = ({
  fuel,
  maxFuel,
  missions,
  completedMissionIds,
  initialTab = 'map',
  onSelectMission,
  onClose,
}) => {
  const targetPercent = Math.min(100, Math.max(0, Math.round((fuel / maxFuel) * 100)));
  const [animatedPercent, setAnimatedPercent] = useState<number>(Math.max(15, targetPercent - 35));
  const [activeTab, setActiveTab] = useState<'map' | 'story'>(initialTab);
  const [selectedStop, setSelectedStop] = useState<MapStopId>(
    targetPercent >= 100 ? 'home-planet' : 'home-planet'
  );
  const [storyStep, setStoryStep] = useState<number>(0);

  const ink = '#3A2E3F';
  const roomMission = missions.find((m) => m.id === 'room-cleanup') || missions[0];
  const isHomeReached = targetPercent >= 100;

  // Smoothly animate the spaceship flying up to the current fuel level when map opens
  useEffect(() => {
    const start = Math.max(10, targetPercent - 30);
    setAnimatedPercent(start);
    const timer = setTimeout(() => {
      setAnimatedPercent(targetPercent);
    }, 180);

    // Narrate welcome or homecoming
    if (initialTab === 'story') {
      soundEngine.speakTurkish(STORY_SCENES[0].voice);
    } else if (targetPercent >= 100) {
      soundEngine.speakTurkish(
        'Yaşasın! Yakıtımız tamamen doldu ve Zumi Ev Gezegenindeki ailesine kavuştu!'
      );
    } else {
      soundEngine.speakTurkish(STOP_VOICE_LINES['home-planet']);
    }

    return () => clearTimeout(timer);
  }, [targetPercent, initialTab]);

  const handleSelectStop = (stopId: MapStopId) => {
    soundEngine.playPickup();
    setSelectedStop(stopId);
    soundEngine.speakTurkish(STOP_VOICE_LINES[stopId]);
  };

  const handleChangeStoryStep = (nextStep: number) => {
    soundEngine.playPickup();
    setStoryStep(nextStep);
    soundEngine.speakTurkish(STORY_SCENES[nextStep].voice);
  };

  const handleLaunchMissionById = (missionId: string) => {
    const target = missions.find((m) => m.id === missionId) || roomMission;
    soundEngine.playPortalWarp();
    onClose();
    onSelectMission(target);
  };

  const shipPos = getInterpolatedShipTransform(animatedPercent);

  // 5 visual star stepping-stones between base and home planet (20%, 40%, 60%, 80%, 100%)
  const totalSteppingStars = 5;
  const litSteppingStars = Math.max(1, Math.round((targetPercent / 100) * totalSteppingStars));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#100E20]/88 backdrop-blur-md p-2 sm:p-4 select-none">
      {/* Main 3D Storybook Frame */}
      <div className="relative w-full h-[96dvh] max-h-[850px] max-w-[440px] soft-3d-card border-[5px] border-[#FFF8E8] bg-gradient-to-b from-[#171530] via-[#221F46] to-[#2C2554] overflow-hidden flex flex-col justify-between shadow-[0_25px_70px_rgba(0,0,0,0.88)]">
        {/* Wet Watercolor Sky Underpainting */}
        <WatercolorWashCanvas variant="space-night" />

        {/* ============================================================
            TOP NAVIGATION BAR: [🗺️ Harita] | [📖 Hikâye] | [🔊 Ses] | [✕ Kapat]
           ============================================================ */}
        <div className="relative z-30 flex items-center justify-between gap-2 px-3 pt-2.5 pb-1">
          {/* Mode Switcher Tabs (Custom 3D Watercolor Icons for 5-7 Year Olds!) */}
          <div className="flex items-center gap-1.5 bg-[#1E1A3A]/85 p-1 rounded-full border-2 border-[#7E72B5]/45">
            <button
              type="button"
              onClick={() => {
                soundEngine.playPickup();
                setActiveTab('map');
                soundEngine.speakTurkish(STOP_VOICE_LINES[selectedStop]);
              }}
              className={`px-3.5 py-1.5 rounded-full flex items-center gap-1.5 font-black text-xs transition-all ${
                activeTab === 'map'
                  ? 'bg-[#FFF9ED] text-[#3E2C18] shadow-md scale-105'
                  : 'text-[#D6CEF2] hover:text-white'
              }`}
            >
              <Map3DIcon className="w-6 h-6" />
              <HomePlanet3DIcon className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playPickup();
                setActiveTab('story');
                soundEngine.speakTurkish(STORY_SCENES[storyStep].voice);
              }}
              className={`px-3.5 py-1.5 rounded-full flex items-center gap-1.5 font-black text-xs transition-all ${
                activeTab === 'story'
                  ? 'bg-[#FFF9ED] text-[#3E2C18] shadow-md scale-105'
                  : 'text-[#D6CEF2] hover:text-white'
              }`}
            >
              <Storybook3DIcon className="w-6 h-6" />
              <Rocket3DIcon className="w-6 h-6" />
            </button>
          </div>

          {/* Right Controls: Replay Voice & Close Button */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playPickup();
                if (activeTab === 'story') {
                  soundEngine.speakTurkish(STORY_SCENES[storyStep].voice);
                } else {
                  soundEngine.speakTurkish(STOP_VOICE_LINES[selectedStop]);
                }
              }}
              aria-label="Sesli Anlatımı Dinle"
              className="w-11 h-11 soft-3d-pill bg-[#FFF4C8] hover:bg-[#FFE89E] active:scale-90 border-2 border-[#E2B857] flex items-center justify-center shadow-md transition"
              title="Sesli Dinle"
            >
              <Speaker3DIcon className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playPickup();
                onClose();
              }}
              aria-label="Haritayı Kapat"
              className="w-11 h-11 soft-3d-pill bg-[#FFF9ED] hover:bg-[#FFF0D4] active:scale-90 border-2 border-[#E2C285] flex items-center justify-center text-[#4A3A4E] text-lg font-black shadow-md transition"
            >
              ✕
            </button>
          </div>
        </div>

        {/* ============================================================
            TAB 1: INTERACTIVE 3D STAR-JOURNEY MAP + PLANET ZOOM DRAWER
           ============================================================ */}
        {activeTab === 'map' ? (
          <>
            {/* Interactive 3D Star-Chart SVG (Tap any planet to inspect it!) */}
            <div className="relative flex-1 w-full overflow-hidden">
              <svg
                viewBox="0 0 400 560"
                preserveAspectRatio="xMidYMid meet"
                className="w-full h-full"
              >
                <defs>
                  <radialGradient id="homePlanet3D" cx="35%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#F2FFF6" />
                    <stop offset="30%" stopColor="#B8F2D0" />
                    <stop offset="68%" stopColor="#68C496" />
                    <stop offset="92%" stopColor="#3B8C68" />
                    <stop offset="100%" stopColor="#266348" />
                  </radialGradient>

                  <radialGradient id="homeAuraGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#A9F5CC" stopOpacity="0.65" />
                    <stop offset="55%" stopColor="#FAD47B" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#FAD47B" stopOpacity="0" />
                  </radialGradient>

                  <radialGradient id="stop1Planet3D" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#F5E8FF" />
                    <stop offset="45%" stopColor="#B89EE8" />
                    <stop offset="100%" stopColor="#6A4FA8" />
                  </radialGradient>

                  <radialGradient id="stop2Planet3D" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#F0F8FF" />
                    <stop offset="50%" stopColor="#94C5ED" />
                    <stop offset="100%" stopColor="#4A7EB3" />
                  </radialGradient>

                  <radialGradient id="stop3Planet3D" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#FFF6D6" />
                    <stop offset="50%" stopColor="#F5B86E" />
                    <stop offset="100%" stopColor="#C27432" />
                  </radialGradient>

                  <radialGradient id="stop0Asteroid3D" cx="38%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#B5A4E8" />
                    <stop offset="55%" stopColor="#6B5B9E" />
                    <stop offset="100%" stopColor="#3B3063" />
                  </radialGradient>

                  <linearGradient id="goldenTrailGrad" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="#FFE28A" />
                    <stop offset="50%" stopColor="#7ED9A6" />
                    <stop offset="100%" stopColor="#FFF6C8" />
                  </linearGradient>
                </defs>

                {/* Antique Compass Rose */}
                <g transform="translate(48, 185)" opacity="0.5" filter="url(#wc-soft)">
                  <circle cx="0" cy="0" r="24" stroke="#FAD47B" strokeWidth="1.2" strokeDasharray="3 3" fill="none" />
                  <polygon points="0,-26 5,-5 26,0 5,5 0,26 -5,5 -26,0 -5,-5" fill="#FAD47B" fillOpacity="0.4" stroke="#FAD47B" strokeWidth="1.2" />
                  <circle cx="0" cy="0" r="3" fill="#FFFDF7" />
                </g>

                {/* Winding Unlit Background Star-Path */}
                <path
                  d="M 88 515 C 165 515, 282 490, 282 432 C 282 365, 108 375, 108 312 C 108 245, 288 272, 288 212 C 288 155, 235 130, 195 92"
                  stroke="#FFFDF7"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="2 18"
                  opacity="0.28"
                  fill="none"
                />

                {/* Active Lit Golden Watercolor Trail (Grows dynamically with animatedPercent!) */}
                <path
                  d="M 88 515 C 165 515, 282 490, 282 432 C 282 365, 108 375, 108 312 C 108 245, 288 272, 288 212 C 288 155, 235 130, 195 92"
                  stroke="url(#goldenTrailGrad)"
                  strokeWidth="14"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={100}
                  strokeDashoffset={100 - animatedPercent}
                  opacity="0.42"
                  filter="url(#wc-paint)"
                  fill="none"
                />
                <path
                  d="M 88 515 C 165 515, 282 490, 282 432 C 282 365, 108 375, 108 312 C 108 245, 288 272, 288 212 C 288 155, 235 130, 195 92"
                  stroke="url(#goldenTrailGrad)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={100}
                  strokeDashoffset={100 - animatedPercent}
                  fill="none"
                />

                {/* Stepping-Stone Stars Along the Winding Path */}
                {[
                  { cx: 145, cy: 508, req: 15 },
                  { cx: 215, cy: 482, req: 30 },
                  { cx: 245, cy: 382, req: 50 },
                  { cx: 165, cy: 356, req: 60 },
                  { cx: 165, cy: 266, req: 75 },
                  { cx: 242, cy: 246, req: 85 },
                  { cx: 256, cy: 150, req: 95 },
                ].map((stone, i) => {
                  const lit = animatedPercent >= stone.req;
                  return (
                    <g key={i} filter="url(#wc-soft)">
                      <circle
                        cx={stone.cx}
                        cy={stone.cy}
                        r={lit ? '7.5' : '5'}
                        fill={lit ? '#FFE07D' : '#4E4475'}
                        stroke={ink}
                        strokeWidth="1.5"
                      />
                      {lit && <circle cx={stone.cx - 1.5} cy={stone.cy - 1.5} r="2" fill="#FFFFFF" />}
                    </g>
                  );
                })}

                {/* STOP 0: BASE ASTEROID */}
                <g
                  transform="translate(88, 515)"
                  onClick={() => handleSelectStop('base-asteroid')}
                  className="cursor-pointer"
                  filter="url(#wc-soft)"
                >
                  {selectedStop === 'base-asteroid' && (
                    <circle cx="0" cy="0" r="50" fill="none" stroke="#FFE07D" strokeWidth="3" strokeDasharray="6 4" />
                  )}
                  <ellipse cx="0" cy="6" rx="42" ry="20" fill="#231B42" />
                  <ellipse cx="0" cy="0" rx="42" ry="20" fill="url(#stop0Asteroid3D)" stroke={ink} strokeWidth="2.2" />
                  <ellipse cx="-16" cy="4" rx="8" ry="3" fill="#463973" />
                  <ellipse cx="12" cy="-2" rx="16" ry="5.5" fill="#C4B5EB" stroke={ink} strokeWidth="1.4" />
                  <path d="M-22 -6 L-22 -22 C-22 -28, -12 -28, -12 -21" stroke="#FAD47B" strokeWidth="2.4" fill="none" />
                  <circle cx="-12" cy="-19" r="3.8" fill="#FFF7C2" />
                </g>

                {/* STOP 1: TOY & ROOM PLANETOID */}
                <g
                  transform="translate(282, 432)"
                  onClick={() => handleSelectStop('room-cleanup')}
                  className="cursor-pointer"
                >
                  {selectedStop === 'room-cleanup' && (
                    <circle cx="0" cy="0" r="54" fill="none" stroke="#FFE07D" strokeWidth="3.5" strokeDasharray="7 5" />
                  )}
                  <circle cx="0" cy="0" r="48" fill="#FAD47B" fillOpacity="0.22" className="animate-pulse-ring" />
                  <path d="M -50 8 A 50 15 0 0 1 50 -8" stroke="#FAD47B" strokeWidth="6.5" strokeLinecap="round" opacity="0.7" fill="none" />
                  <circle cx="0" cy="0" r="34" fill="url(#stop1Planet3D)" stroke={ink} strokeWidth="2.4" />
                  {/* Miniature 3D Teddy & Book on Planet */}
                  <circle cx="-6" cy="-2" r="10.5" fill="#DFA068" stroke={ink} strokeWidth="1.8" />
                  <circle cx="-13" cy="-9" r="4" fill="#DFA068" stroke={ink} strokeWidth="1.5" />
                  <circle cx="1" cy="-9" r="4" fill="#DFA068" stroke={ink} strokeWidth="1.5" />
                  <ellipse cx="-6" cy="0" rx="4.5" ry="3.5" fill="#FFF6E5" />
                  <circle cx="-6" cy="-1" r="1.5" fill={ink} />
                  <circle cx="-9.5" cy="-4" r="1.5" fill={ink} />
                  <circle cx="-2.5" cy="-4" r="1.5" fill={ink} />
                  <rect x="7" y="-6" width="12" height="15" rx="2" transform="rotate(12 7 -6)" fill="#78B6E0" stroke={ink} strokeWidth="1.5" />
                  <path d="M 50 -8 A 50 15 0 0 1 -50 8" stroke="#FFFDF7" strokeWidth="4" strokeDasharray="10 8" strokeLinecap="round" fill="none" />
                  <circle
                    cx="24"
                    cy="22"
                    r="12"
                    fill={completedMissionIds.includes('room-cleanup') ? '#7ED9A6' : '#FFE07D'}
                    stroke={ink}
                    strokeWidth="2"
                  />
                  <text x="24" y="26.5" textAnchor="middle" fontSize="12">
                    {completedMissionIds.includes('room-cleanup') ? '⭐' : '▶'}
                  </text>
                </g>

                {/* STOP 2: MILK & CLOUD FARM PLANETOID */}
                <g
                  transform="translate(108, 312)"
                  onClick={() => handleSelectStop('grocery-milk')}
                  className="cursor-pointer"
                  filter="url(#wc-soft)"
                >
                  {selectedStop === 'grocery-milk' && (
                    <circle cx="0" cy="0" r="44" fill="none" stroke="#FFE07D" strokeWidth="3" strokeDasharray="6 4" />
                  )}
                  <circle cx="0" cy="0" r="29" fill="url(#stop2Planet3D)" stroke={ink} strokeWidth="2.2" />
                  <path
                    d="M-26 16 C-32 16, -34 26, -22 27 C-16 31, 16 31, 22 27 C34 26, 32 16, 26 16 Z"
                    fill="#FFFDF8"
                    stroke={ink}
                    strokeWidth="1.8"
                  />
                  <path
                    d="M-7 -14 L5 -14 L4 -8 L8 -3 L8 11 L-10 11 L-10 -3 L-6 -8 Z"
                    fill="#FFFFFF"
                    stroke={ink}
                    strokeWidth="1.6"
                  />
                  <rect x="-8.5" y="-1" width="15" height="8" fill="#8CC2EB" />
                  <rect x="-8.5" y="-16" width="15" height="3.5" rx="1.5" fill="#F08C9E" stroke={ink} strokeWidth="1.3" />
                  <circle cx="11" cy="6" r="5.5" fill="#E87484" stroke={ink} strokeWidth="1.5" />
                  <circle
                    cx="20"
                    cy="-18"
                    r="11"
                    fill={completedMissionIds.includes('grocery-milk') ? '#7ED9A6' : '#FFE07D'}
                    stroke={ink}
                    strokeWidth="1.8"
                  />
                  <text x="20" y="-14" textAnchor="middle" fontSize="11">
                    {completedMissionIds.includes('grocery-milk') ? '⭐' : '▶'}
                  </text>
                </g>

                {/* STOP 3: BREAKFAST ISLAND PLANETOID */}
                <g
                  transform="translate(288, 212)"
                  onClick={() => handleSelectStop('breakfast-prep')}
                  className="cursor-pointer"
                  filter="url(#wc-soft)"
                >
                  {selectedStop === 'breakfast-prep' && (
                    <circle cx="0" cy="0" r="44" fill="none" stroke="#FFE07D" strokeWidth="3" strokeDasharray="6 4" />
                  )}
                  <circle cx="0" cy="0" r="28" fill="url(#stop3Planet3D)" stroke={ink} strokeWidth="2.2" />
                  <ellipse cx="0" cy="3" rx="15" ry="9.5" fill="#FFFDF7" stroke={ink} strokeWidth="1.7" />
                  <circle cx="-1" cy="2" r="5" fill="#F5B042" stroke={ink} strokeWidth="1.3" />
                  <circle cx="-2.5" cy="0.5" r="1.5" fill="#FFFFFF" />
                  <circle
                    cx="-20"
                    cy="-18"
                    r="11"
                    fill={completedMissionIds.includes('breakfast-prep') ? '#7ED9A6' : '#FFE07D'}
                    stroke={ink}
                    strokeWidth="1.8"
                  />
                  <text x="-20" y="-14" textAnchor="middle" fontSize="11">
                    {completedMissionIds.includes('breakfast-prep') ? '⭐' : '▶'}
                  </text>
                </g>

                {/* STOP 4 (TOP HERO): ZUMİ'NİN EV GEZEGENİ ("ZUMİ-YUVASI") */}
                <g
                  transform="translate(195, 86)"
                  onClick={() => handleSelectStop('home-planet')}
                  className="cursor-pointer"
                >
                  <circle cx="0" cy="0" r="78" fill="url(#homeAuraGrad)" className="animate-pulse-ring" />
                  {selectedStop === 'home-planet' && (
                    <circle cx="0" cy="0" r="66" fill="none" stroke="#FFE07D" strokeWidth="3.5" strokeDasharray="8 5" />
                  )}

                  {/* Back Half of 3D Rainbow Crystal Ring */}
                  <g transform="rotate(-12)">
                    <path d="M -70 6 A 70 20 0 0 1 70 6" stroke="#F29CA8" strokeWidth="7.5" strokeLinecap="round" opacity="0.65" fill="none" />
                    <path d="M -64 6 A 64 16 0 0 1 64 6" stroke="#FAD47B" strokeWidth="4.5" strokeLinecap="round" opacity="0.75" fill="none" />
                  </g>

                  <g filter="url(#wc-soft)">
                    <circle cx="0" cy="0" r="45" fill="url(#homePlanet3D)" stroke={ink} strokeWidth="2.6" />
                    <path d="M-36 13 Q-10 4 12 17 Q28 26 40 11" stroke="#8CE8D8" strokeWidth="5.5" strokeLinecap="round" opacity="0.68" fill="none" />

                    {/* Zumi's 3D Spotted Mushroom Cottage */}
                    <g transform="translate(0, -32)">
                      <path d="M13 -15 L17 -26 L24 -24 L20 -13 Z" fill="#E59866" stroke={ink} strokeWidth="1.5" />
                      <circle cx="22" cy="-31" r="3" fill="#FFFDF7" opacity="0.85" />
                      <circle cx="27" cy="-37" r="4" fill="#FFFDF7" opacity="0.7" />

                      <path d="M-19 11 L-17 -6 L17 -6 L19 11 C9 14, -9 14, -19 11 Z" fill="#FFF8EB" stroke={ink} strokeWidth="2" />
                      <path d="M-5.5 12 L-5.5 1 C-5.5 -3, 5.5 -3, 5.5 1 L5.5 12 Z" fill="#D4884A" stroke={ink} strokeWidth="1.5" />
                      <circle cx="-11" cy="4" r="3.2" fill="#FFE28A" stroke={ink} strokeWidth="1.3" />
                      <circle cx="11" cy="4" r="3.2" fill="#FFE28A" stroke={ink} strokeWidth="1.3" />

                      <path d="M-24 -4 C-24 -22, 24 -22, 24 -4 C11 -1, -11 -1, -24 -4 Z" fill="#E87A90" stroke={ink} strokeWidth="2.1" />
                      <circle cx="-10" cy="-11" r="3.2" fill="#FFFDF7" opacity="0.9" />
                      <circle cx="4" cy="-14" r="3.8" fill="#FFFDF7" opacity="0.9" />
                      <circle cx="14" cy="-9" r="2.8" fill="#FFFDF7" opacity="0.9" />
                    </g>

                    {/* Zumi's Family Waving with Telescope Outside Cottage */}
                    <g transform="translate(26, -13)">
                      <line x1="0" y1="-9" x2="0" y2="-15" stroke="#6EB897" strokeWidth="2" />
                      <circle cx="0" cy="-16" r="2.2" fill="#FFE07D" />
                      <ellipse cx="0" cy="0" rx="7.5" ry="9.5" fill="#9EDBB8" stroke={ink} strokeWidth="1.5" />
                      <circle cx="-2.8" cy="-2" r="1.8" fill={ink} />
                      <circle cx="2.8" cy="-2" r="1.8" fill={ink} />
                    </g>
                    <g transform="translate(-26, -11)">
                      <line x1="0" y1="-8" x2="0" y2="-13" stroke="#6EB897" strokeWidth="1.8" />
                      <circle cx="0" cy="-14" r="2" fill="#F29CA8" />
                      <ellipse cx="0" cy="0" rx="6.5" ry="8" fill="#B8F2D0" stroke={ink} strokeWidth="1.5" />
                      <circle cx="-2.2" cy="-1.5" r="1.6" fill={ink} />
                      <circle cx="2.2" cy="-1.5" r="1.6" fill={ink} />
                    </g>
                  </g>

                  {/* Front Half of 3D Rainbow Crystal Ring */}
                  <g transform="rotate(-12)">
                    <path d="M 70 6 A 70 20 0 0 1 -70 6" stroke="#8CE8D8" strokeWidth="6.5" strokeLinecap="round" opacity="0.82" fill="none" />
                    <path d="M 64 6 A 64 16 0 0 1 -64 6" stroke="#FFFDF7" strokeWidth="3" strokeDasharray="11 8" strokeLinecap="round" opacity="0.9" fill="none" />
                  </g>
                </g>

                {/* TRAVELLING 3D PIRILTI-7 SPACESHIP ALONG THE PATH */}
                <g
                  transform={`translate(${shipPos.x}, ${shipPos.y}) rotate(${shipPos.angle})`}
                  className="transition-all duration-1000 ease-out"
                >
                  <circle cx="0" cy="0" r="30" fill="#FFE07D" fillOpacity="0.35" className="animate-pulse" />
                  <g transform="translate(-30, -32) scale(0.26)">
                    <SpaceshipIllustration fuelPercent={targetPercent} isCharging={true} />
                  </g>
                </g>
              </svg>
            </div>

            {/* ============================================================
                BOTTOM INTERACTIVE 3D PLANET CLOSE-UP DIORAMA CARD
                (Shows detailed visual preview of whichever planet is tapped!)
               ============================================================ */}
            <div className="relative z-30 mx-3 mb-3 soft-3d-card bg-[#FFF9ED] border-[3px] border-[#E5C278] p-3 shadow-2xl">
              {selectedStop === 'home-planet' && (
                <div className="flex flex-col items-center">
                  {/* Visual Close-Up Diorama of Zumi's Family Waiting at the Mushroom House */}
                  <div className="w-full flex items-center justify-between gap-2 bg-gradient-to-r from-[#E2F7EC] via-[#F2FCF6] to-[#E2F7EC] rounded-2xl p-2.5 border-2 border-[#8AD1B0] mb-2">
                    {/* Left: Zumi in Rocket */}
                    <div className="flex items-center gap-1">
                      <div className="w-12 h-12">
                        <AlienCharacter mood={isHomeReached ? 'cheering' : 'excited'} className="w-12 h-12" />
                      </div>
                    </div>

                    {/* Center: 5 Visual Star-Stepping-Stones Bridge to Family! */}
                    <div className="flex-1 flex items-center justify-center gap-1 px-1">
                      {Array.from({ length: totalSteppingStars }).map((_, idx) => {
                        const isLit = idx < litSteppingStars;
                        return (
                          <div
                            key={idx}
                            className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
                              isLit
                                ? 'bg-[#FFE07D] border-[#3E3242] scale-105 shadow-sm'
                                : 'bg-[#D6E8DF] border-[#9AB8A8] opacity-40'
                            }`}
                          >
                            {isLit ? (
                              <Star3DIcon className="w-4 h-4" />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#3E3242]/50" />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Right: Zumi's Mushroom House & Waving Family */}
                    <div className="relative flex items-center justify-center w-14 h-12 shrink-0">
                      <svg viewBox="0 0 70 60" className="w-14 h-12" fill="none">
                        {/* Mini Mushroom Cottage & Waving Mom/Dad Alien */}
                        <path d="M12 52 L14 28 L44 28 L46 52 Z" fill="#FFF8EB" stroke={ink} strokeWidth="2" />
                        <path d="M23 52 L23 37 C23 33, 35 33, 35 37 L35 52 Z" fill="#D4884A" stroke={ink} strokeWidth="1.6" />
                        <path d="M6 30 C6 10, 52 10, 52 30 Z" fill="#E87A90" stroke={ink} strokeWidth="2" />
                        <circle cx="20" cy="21" r="3" fill="#FFFDF7" />
                        <circle cx="34" cy="18" r="3.5" fill="#FFFDF7" />
                        {/* Little Waving Family Alien with Custom 3D Heart */}
                        <ellipse cx="56" cy="42" rx="8" ry="10" fill="#8CD6B0" stroke={ink} strokeWidth="1.6" />
                        <circle cx="53.5" cy="40" r="1.8" fill={ink} />
                        <circle cx="58.5" cy="40" r="1.8" fill={ink} />
                        <path
                          d="M56 26 C56 26, 49 20, 49 16 C49 13.5, 51.5 12, 53.5 12 C55 12, 56 13, 56 14 C56 13, 57 12, 58.5 12 C60.5 12, 63 13.5, 63 16 C63 20, 56 26, 56 26 Z"
                          fill="#7ED9A6"
                          stroke={ink}
                          strokeWidth="1.4"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Direct Action Button */}
                  {isHomeReached ? (
                    <div className="w-full py-2.5 px-4 soft-3d-pill bg-[#DDF7E8] border-2 border-[#52AD82] flex items-center justify-center gap-3">
                      <Star3DIcon className="w-7 h-7 animate-bounce" />
                      <Rocket3DIcon className="w-7 h-7" />
                      <HomePlanet3DIcon className="w-8 h-8" />
                      <Heart3DIcon className="w-7 h-7 animate-bounce" />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleLaunchMissionById('room-cleanup')}
                      className="w-full py-2.5 px-5 soft-3d-pill bg-gradient-to-b from-[#FFF4B8] via-[#FAD066] to-[#E59838] border-[2.5px] border-[#3E3242] text-[#3E2C18] flex items-center justify-center gap-3 shadow-md hover:brightness-105 active:scale-95 transition"
                    >
                      <RoomItemIllustration iconId="teddy-bear" className="w-7 h-7 animate-bounce" />
                      <span className="text-base font-black">➜</span>
                      <Star3DIcon className="w-6 h-6 animate-spin" />
                      <span className="text-base font-black">➜</span>
                      <HomePlanet3DIcon className="w-7 h-7" />
                      <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current ml-1">
                        <path d="M7 5.5v13l11-6.5-11-6.5z" />
                      </svg>
                    </button>
                  )}
                </div>
              )}

              {selectedStop === 'room-cleanup' && (
                <div className="flex items-center justify-between gap-3">
                  {/* Visual Mini Preview: Messy Toys -> Containers -> +Stars */}
                  <div className="flex items-center gap-1.5 bg-[#F6EEFC] px-3 py-2 rounded-2xl border-2 border-[#C5B3EE] flex-1 justify-center">
                    <div className="w-9 h-9">
                      <RoomItemIllustration iconId="teddy-bear" className="w-9 h-9" />
                    </div>
                    <div className="w-9 h-9">
                      <RoomItemIllustration iconId="space-tshirt" className="w-9 h-9" />
                    </div>
                    <span className="text-base font-black text-[#7C64C2]">➜</span>
                    <div className="w-10 h-10">
                      <DropZoneIllustration category="bookshelf" isHighlighted className="w-10 h-10" />
                    </div>
                    <span className="text-base font-black text-[#C27A32]">➜</span>
                    <div className="flex items-center animate-bounce">
                      <Star3DIcon className="w-6 h-6" />
                      <Star3DIcon className="w-6 h-6 -ml-1.5" />
                    </div>
                  </div>

                  {/* Big Green Play Button */}
                  <button
                    type="button"
                    onClick={() => handleLaunchMissionById('room-cleanup')}
                    className="w-16 h-14 soft-3d-pill bg-gradient-to-b from-[#B8F5D0] to-[#52B882] border-[2.5px] border-[#3E3242] text-[#1E4A32] flex items-center justify-center shadow-lg hover:brightness-105 active:scale-90 transition shrink-0"
                  >
                    <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                      <path d="M7 5.5v13l11-6.5-11-6.5z" />
                    </svg>
                  </button>
                </div>
              )}

              {(selectedStop === 'grocery-milk' ||
                selectedStop === 'breakfast-prep' ||
                selectedStop === 'base-asteroid') && (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 bg-[#F2F6FC] px-3 py-2 rounded-2xl border-2 border-[#B8CEE8] flex-1 justify-center">
                    {selectedStop === 'grocery-milk' ? (
                      <>
                        <RoomItemIllustration iconId="juice-box" className="w-8 h-8" />
                        <span className="text-base font-black text-[#7A6A8C]">➜</span>
                        <Bell3DIcon isRinging className="w-8 h-8" />
                        <Star3DIcon className="w-6 h-6 animate-bounce" />
                      </>
                    ) : selectedStop === 'breakfast-prep' ? (
                      <>
                        <Plate3DIcon className="w-8 h-8" />
                        <span className="text-base font-black text-[#7A6A8C]">➜</span>
                        <Star3DIcon className="w-6 h-6 animate-bounce" />
                        <Rocket3DIcon className="w-7 h-7" />
                      </>
                    ) : (
                      <>
                        <Rocket3DIcon className="w-8 h-8" />
                        <span className="text-base font-black text-[#7A6A8C]">➜</span>
                        <RoomItemIllustration iconId="teddy-bear" className="w-8 h-8 animate-bounce" />
                        <Star3DIcon className="w-6 h-6" />
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleLaunchMissionById(
                        selectedStop === 'base-asteroid' ? 'room-cleanup' : selectedStop
                      )
                    }
                    className="w-16 h-14 soft-3d-pill bg-gradient-to-b from-[#B8F5D0] to-[#52B882] border-[2.5px] border-[#3E3242] text-[#1E4A32] flex items-center justify-center shadow-lg hover:brightness-105 active:scale-90 transition shrink-0"
                  >
                    <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                      <path d="M7 5.5v13l11-6.5-11-6.5z" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          /* ============================================================
             TAB 2: 3-SCENE VISUAL PICTURE-BOOK STORYBOARD (WITH VOICE!)
             ============================================================ */
          <div className="relative z-20 flex-1 flex flex-col justify-between p-3.5">
            {/* Large 3D Watercolor Illustrated Storyboard Canvas */}
            <div className="relative flex-1 soft-3d-card bg-[#FFF9ED] border-4 border-[#E5C278] overflow-hidden flex flex-col items-center justify-center p-4 shadow-xl">
              {/* Scene Progress Dots at Top */}
              <div className="absolute top-3 inset-x-0 flex items-center justify-center gap-2.5">
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleChangeStoryStep(idx)}
                    className={`h-3.5 rounded-full transition-all ${
                      storyStep === idx
                        ? 'w-10 bg-[#E59838] border-2 border-[#3E3242]'
                        : 'w-3.5 bg-[#D9C8B2]'
                    }`}
                  />
                ))}
              </div>

              {/* SCENE 1 ILLUSTRATION: Zumi's Ship Out of Fuel on the Asteroid */}
              {storyStep === 0 && (
                <div className="flex flex-col items-center justify-center gap-3 mt-4">
                  <div className="relative flex items-center justify-center gap-2">
                    <SpaceshipIllustration fuelPercent={10} isCharging={false} className="w-36 h-36" />
                    {/* Custom 3D Empty Fuel Gauge Warning Bubble */}
                    <div className="soft-3d-pill bg-[#FCE4E8] border-2 border-[#E2889E] px-3 py-1.5 flex items-center gap-1.5 animate-bounce">
                      <Star3DIcon className="w-6 h-6 opacity-35 grayscale" />
                      <span className="text-sm font-black text-[#B8324F]">%0</span>
                    </div>
                  </div>
                  <AlienCharacter mood="normal" className="w-28 h-28" />
                </div>
              )}

              {/* SCENE 2 ILLUSTRATION: Zumi's Family Waiting on the Green Home Planet */}
              {storyStep === 1 && (
                <div className="flex flex-col items-center justify-center gap-3 mt-4">
                  <svg viewBox="0 0 220 180" className="w-56 h-48" fill="none" filter="url(#wc-soft)">
                    <circle cx="110" cy="115" r="65" fill="#74C99C" stroke={ink} strokeWidth="3" />
                    {/* Mushroom Cottage */}
                    <path d="M78 88 L82 48 L138 48 L142 88 Z" fill="#FFF8EB" stroke={ink} strokeWidth="2.5" />
                    <path d="M100 88 L100 64 C100 56, 120 56, 120 64 L120 88 Z" fill="#D4884A" stroke={ink} strokeWidth="2" />
                    <path d="M64 52 C64 16, 156 16, 156 52 Z" fill="#E87A90" stroke={ink} strokeWidth="2.5" />
                    <circle cx="92" cy="36" r="5" fill="#FFFDF7" />
                    <circle cx="116" cy="31" r="6" fill="#FFFDF7" />
                    <circle cx="136" cy="40" r="4.5" fill="#FFFDF7" />
                    {/* Waving Mom & Dad Aliens */}
                    <ellipse cx="55" cy="86" rx="14" ry="17" fill="#9EDBB8" stroke={ink} strokeWidth="2.2" />
                    <circle cx="50" cy="82" r="3" fill={ink} />
                    <circle cx="60" cy="82" r="3" fill={ink} />
                    <path d="M50 90 Q55 95 60 90" stroke={ink} strokeWidth="2" fill="none" />

                    <ellipse cx="165" cy="86" rx="14" ry="17" fill="#B8F2D0" stroke={ink} strokeWidth="2.2" />
                    <circle cx="160" cy="82" r="3" fill={ink} />
                    <circle cx="170" cy="82" r="3" fill={ink} />
                    <path d="M160 90 Q165 95 170 90" stroke={ink} strokeWidth="2" fill="none" />
                  </svg>
                  <div className="soft-3d-pill bg-[#E6FAEE] border-2 border-[#7ED9A6] px-4 py-1.5 flex items-center gap-3">
                    <HomePlanet3DIcon className="w-8 h-8" />
                    <Telescope3DIcon className="w-8 h-8 animate-pulse" />
                    <Heart3DIcon className="w-7 h-7 animate-bounce" />
                  </div>
                </div>
              )}

              {/* SCENE 3 ILLUSTRATION: Clean Room -> Earn Star Fuel -> Fly Home! */}
              {storyStep === 2 && (
                <div className="flex flex-col items-center justify-center gap-4 mt-4">
                  <div className="flex items-center justify-center gap-2 bg-[#F6EEFC] p-3 rounded-3xl border-2 border-[#C5B3EE]">
                    <RoomItemIllustration iconId="teddy-bear" className="w-14 h-14" />
                    <span className="text-xl font-black text-[#7C64C2]">➜</span>
                    <DropZoneIllustration category="bookshelf" isHighlighted className="w-16 h-16" />
                    <span className="text-xl font-black text-[#C27A32]">➜</span>
                    <Star3DIcon className="w-10 h-10 animate-spin" />
                  </div>

                  <div className="flex items-center justify-center gap-3 bg-[#E6FAEE] px-5 py-2.5 rounded-3xl border-2 border-[#7ED9A6]">
                    <SpaceshipIllustration fuelPercent={100} isCharging={true} className="w-24 h-24" />
                    <span className="text-2xl font-black text-[#2A5C45]">➜</span>
                    <HomePlanet3DIcon className="w-14 h-14 animate-bounce" />
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Story Navigation Buttons (Prev / Next / Play!) */}
            <div className="flex items-center justify-between gap-3 mt-3">
              <button
                type="button"
                onClick={() => handleChangeStoryStep(Math.max(0, storyStep - 1))}
                disabled={storyStep === 0}
                className={`w-14 h-14 soft-3d-pill border-2 border-[#3E3242] flex items-center justify-center transition ${
                  storyStep === 0
                    ? 'bg-[#D9C8B2]/40 text-[#8C7A6B] opacity-40'
                    : 'bg-[#FFF9ED] text-[#3E2C18] active:scale-90'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-7 h-7 fill-current rotate-180">
                  <path d="M7 5.5v13l11-6.5-11-6.5z" />
                </svg>
              </button>

              {storyStep < 2 ? (
                <button
                  type="button"
                  onClick={() => handleChangeStoryStep(storyStep + 1)}
                  className="flex-1 h-14 soft-3d-pill bg-gradient-to-b from-[#FFF4B8] via-[#FAD066] to-[#E59838] border-[2.5px] border-[#3E3242] text-[#3E2C18] font-black text-2xl flex items-center justify-center gap-2 shadow-lg active:scale-95 transition"
                >
                  <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                    <path d="M7 5.5v13l11-6.5-11-6.5z" />
                  </svg>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPickup();
                    setActiveTab('map');
                    soundEngine.speakTurkish(STOP_VOICE_LINES['home-planet']);
                  }}
                  className="flex-1 h-14 soft-3d-pill bg-gradient-to-b from-[#B8F5D0] to-[#52B882] border-[2.5px] border-[#3E3242] text-[#1E4A32] font-black text-2xl flex items-center justify-center gap-2.5 shadow-lg active:scale-95 transition"
                >
                  <Map3DIcon className="w-7 h-7" />
                  <Rocket3DIcon className="w-7 h-7" />
                  <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                    <path d="M7 5.5v13l11-6.5-11-6.5z" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
