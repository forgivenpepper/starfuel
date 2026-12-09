import React, { useState } from 'react';
import { GALAXIES, GalaxyConfig, GalaxyId } from '../data/galaxies';
import { GalaxyPortal } from './GalaxyPortal';
import { AlienCharacter, ZumiPose } from './illustrations/SpaceIllustrations';
import {
  Rocket3DIcon,
  Star3DIcon,
  Storybook3DIcon,
} from './illustrations/StorybookIcons';
import { RoomStoryBookTrigger } from './RoomStoryBookletModal';
import { soundEngine } from '../utils/soundEngine';
import {
  getSceneBackgroundStyle,
  sceneLayoutStore,
  useSceneLayout,
} from '../utils/sceneLayoutStore';
import {
  CustomScenePropsLayer,
  SceneEditorCanvasOverlay,
} from './LevelDesignStudio';

export interface GalaxyZoomTarget {
  id: GalaxyId;
  x: number;
  y: number;
  glow: string;
  primary: string;
}

interface SpaceBaseScreenProps {
  alienName: string;
  shipName: string;
  fuel: number;
  maxFuel: number;
  completedMissionIds: string[];
  isCharging: boolean;
  lastAddedFuel: number;
  zoomingGalaxy?: GalaxyZoomTarget | null;
  zoomOutState?: { x: number; y: number; active: boolean } | null;
  onSelectGalaxy: (galaxy: GalaxyConfig, origin: { x: number; y: number }) => void;
  onOpenMap: (tab?: 'map' | 'story') => void;
  onResetGame: () => void;
  isEditMode?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
}

const COSMOS_TWINKLES = [
  { x: 11, y: 14, size: 3, delay: '0s', dur: '2.8s' },
  { x: 48, y: 12, size: 2.5, delay: '0.9s', dur: '3.2s' },
  { x: 89, y: 16, size: 3.2, delay: '0.4s', dur: '2.5s' },
  { x: 8, y: 38, size: 2.2, delay: '1.3s', dur: '3.4s' },
  { x: 52, y: 37, size: 2.8, delay: '0.6s', dur: '2.9s' },
  { x: 92, y: 40, size: 2.4, delay: '1.6s', dur: '3.1s' },
  { x: 48, y: 60, size: 2.6, delay: '0.2s', dur: '2.7s' },
  { x: 86, y: 63, size: 2.2, delay: '1.1s', dur: '3.5s' },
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
 * 3D Watercolor-Gouache Space Base Screen
 * Presents the 4 Swirling Storybook Galaxies (Ev İşleri, El Lezzeti, Çarşı & Sağlık, Masal & Gece)
 * floating above Zumi & Pırıltı-7 on the asteroid landing pad!
 */
export const SpaceBaseScreen: React.FC<SpaceBaseScreenProps> = ({
  fuel,
  maxFuel,
  completedMissionIds,
  isCharging,
  zoomingGalaxy = null,
  zoomOutState = null,
  onSelectGalaxy,
  onOpenMap,
  onResetGame,
  isEditMode = false,
  selectedNodeId = null,
  onSelectNode,
}) => {
  const fuelPercent = Math.min(100, Math.round((fuel / maxFuel) * 100));
  const { getNode, sceneDef } = useSceneLayout('space-base');
  const bgVisual = getSceneBackgroundStyle(sceneDef.atmosphere);
  const zumiNode = getNode('zumi-base');
  const shipNode = getNode('ship-base');
  const [tapPose, setTapPose] = useState<ZumiPose | null>(null);

  const handleTapZumiVoice = () => {
    soundEngine.playPickup();
    const playfulPoses: ZumiPose[] = ['hop', 'giggle', 'hero', 'peek'];
    setTapPose(playfulPoses[Math.floor(Math.random() * playfulPoses.length)]);
    setTimeout(() => setTapPose(null), 2400);
    if (fuelPercent >= 100) {
      soundEngine.speakTurkish(
        'Yaşasın! Yakıtımız doldu! Haritaya dokun, Ev Gezegenime uçalım!'
      );
    } else {
      soundEngine.speakTurkish(
        'Merhaba! Ben Zumi! Ev İşleri, El Lezzeti, Çarşı ve Sağlık ya da Masal Galaksilerinden birine dokun, içindeki eğlenceli görevlerle yıldız yakıtı toplayalım!'
      );
    }
  };

  const totalBridgeStars = 5;
  const litBridgeStars = Math.max(1, Math.round((fuelPercent / 100) * totalBridgeStars));

  const cameraOrigin = zoomingGalaxy
    ? `${zoomingGalaxy.x}% ${zoomingGalaxy.y}%`
    : zoomOutState
    ? `${zoomOutState.x}% ${zoomOutState.y}%`
    : '50% 42%';

  const cameraTransform = zoomingGalaxy
    ? 'translate3d(0,0,0) scale(2.85)'
    : zoomOutState && !zoomOutState.active
    ? 'translate3d(0,0,0) scale(1.78)'
    : 'translate3d(0,0,0) scale(1)';

  const cameraOpacity = zoomingGalaxy
    ? 0
    : zoomOutState && !zoomOutState.active
    ? 0
    : 1;

  const cameraTransition = zoomingGalaxy
    ? 'transform 720ms cubic-bezier(0.22, 1, 0.36, 1), opacity 480ms ease-in 180ms'
    : zoomOutState && !zoomOutState.active
    ? 'none'
    : 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease-out';

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden select-none">
      {/* GPU-Accelerated Camera Rig Layer: Silky zoom-in & zoom-out with zero stutter */}
      <div
        style={{
          transformOrigin: cameraOrigin,
          transform: cameraTransform,
          opacity: cameraOpacity,
          transition: cameraTransition,
          willChange: 'transform, opacity',
        }}
        className="relative flex-1 flex flex-col justify-between px-3.5 pb-3 pt-[60px] overflow-hidden"
      >
      {/* Full-Bleed Bright 2.5D Pastel Illustrated Cosmos Backdrop + Floating Meadow Landing Island */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#8D9BF6]">
        <img
          src={
            sceneDef.backgroundUrl && sceneDef.backgroundUrl !== '/assets/space-base-3d.jpg'
              ? sceneDef.backgroundUrl
              : '/assets/welcome-story-backdrop.jpg?v=2'
          }
          alt={sceneDef.title}
          style={bgVisual.imgStyle}
          className="w-full h-full object-cover object-center transition-all duration-300"
        />
        {bgVisual.tintOpacity > 0 && (
          <div
            style={{
              backgroundColor: bgVisual.tintColor,
              opacity: bgVisual.tintOpacity,
            }}
            className="absolute inset-0 pointer-events-none transition-all duration-300"
          />
        )}

        {/* Lush 2.5D Lineless Floating Cloud-Meadow Landing Island for Zumi & Pırıltı-7 */}
        <svg
          viewBox="0 0 440 270"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[36%]"
          fill="none"
        >
          <defs>
            <linearGradient id="hubGrassGrad" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stopColor="#B8F07A" />
              <stop offset="52%" stopColor="#7AD66A" />
              <stop offset="100%" stopColor="#4CAF65" />
            </linearGradient>
            <linearGradient id="hubPadGrad" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stopColor="#FFF7DC" />
              <stop offset="100%" stopColor="#F2D79B" />
            </linearGradient>
            <linearGradient id="hubCloudGrad" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E6DEFA" />
            </linearGradient>
            <linearGradient id="hubCrystalGrad" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#D6FFFF" />
              <stop offset="55%" stopColor="#6CE5D8" />
              <stop offset="100%" stopColor="#3BB3B8" />
            </linearGradient>
          </defs>

          {/* Soft under-island shadow */}
          <ellipse cx="220" cy="238" rx="188" ry="26" fill="#7D72B8" opacity="0.24" />

          {/* Main Lush Rounded Meadow Island Hilltop */}
          <ellipse cx="220" cy="182" rx="194" ry="74" fill="url(#hubGrassGrad)" />
          <ellipse cx="220" cy="170" rx="164" ry="48" fill="#C9F58E" opacity="0.45" />

          {/* Warm Sandstone Circular Landing Pad Centered Directly Under Pırıltı-7 */}
          <ellipse cx="282" cy="184" rx="88" ry="28" fill="#D5B274" opacity="0.48" />
          <ellipse cx="282" cy="180" rx="84" ry="26" fill="url(#hubPadGrad)" />
          <ellipse
            cx="282"
            cy="180"
            rx="64"
            ry="18"
            stroke="#E5C072"
            strokeWidth="2.5"
            strokeDasharray="8 6"
            opacity="0.7"
          />

          {/* Glowing Aqua Star Crystals on Left */}
          <g transform="translate(52, 134)">
            <polygon points="14,0 24,18 20,38 6,38 2,18" fill="url(#hubCrystalGrad)" />
            <polygon points="14,0 24,18 14,38" fill="#FFFFFF" opacity="0.28" />
            <polygon points="28,12 36,24 33,40 22,40 20,24" fill="url(#hubCrystalGrad)" />
          </g>

          {/* Cute Pink & Yellow Wildflowers */}
          <g>
            <circle cx="98" cy="166" r="5" fill="#FF94B8" />
            <circle cx="98" cy="166" r="2" fill="#FFF3A8" />
            <circle cx="116" cy="192" r="4.5" fill="#FFE07D" />
            <circle cx="116" cy="192" r="1.8" fill="#FFFFFF" />
            <circle cx="354" cy="164" r="5" fill="#FF94B8" />
            <circle cx="354" cy="164" r="2" fill="#FFF3A8" />
            <circle cx="332" cy="194" r="4.5" fill="#FFE07D" />
            <circle cx="332" cy="194" r="1.8" fill="#FFFFFF" />
          </g>

          {/* Cozy Golden Star Lantern on Right */}
          <g transform="translate(362, 114)">
            <rect x="8" y="20" width="5" height="44" rx="2.5" fill="#D99B3A" />
            <path d="M10.5 22 C10.5 10, 26 10, 26 20" stroke="#D99B3A" strokeWidth="4" strokeLinecap="round" fill="none" />
            <circle cx="26" cy="27" r="11" fill="#FFE88A" opacity="0.45" />
            <rect x="20" y="20" width="12" height="14" rx="5" fill="#FFF4B8" stroke="#D99B3A" strokeWidth="2" />
          </g>

          {/* Fluffy Pastel Lavender-Cream Clouds Framing Bottom Corners */}
          <circle cx="36" cy="242" r="54" fill="url(#hubCloudGrad)" />
          <circle cx="102" cy="256" r="46" fill="url(#hubCloudGrad)" />
          <circle cx="342" cy="258" r="48" fill="url(#hubCloudGrad)" />
          <circle cx="408" cy="240" r="56" fill="url(#hubCloudGrad)" />
          <ellipse cx="220" cy="268" rx="150" ry="34" fill="url(#hubCloudGrad)" />
        </svg>

        {/* Gentle Sparkle Stars & Subtle Shooting Star */}
        {COSMOS_TWINKLES.map((st, idx) => (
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
            className="absolute rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)] animate-twinkle"
          />
        ))}
        <div
          style={{ left: '16%', top: '16%', animationDelay: '1.8s' }}
          className="absolute w-16 h-[2px] rounded-full bg-gradient-to-r from-transparent via-white to-white animate-shooting-star"
        />
      </div>

      {/* Delicate Luminous Dotted Sky Trails Connecting the 4 Floating Galaxies */}
      <svg
        viewBox="0 0 400 680"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      >
        <g opacity="0.58">
          <path
            d="M 112 205 C 165 170, 235 170, 288 205"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeDasharray="6 10"
            strokeLinecap="round"
            fill="none"
            className="animate-star-flow"
          />
          <path
            d="M 108 355 C 165 326, 235 326, 292 355"
            stroke="#FFF4BD"
            strokeWidth="2.8"
            strokeDasharray="6 10"
            strokeLinecap="round"
            fill="none"
            className="animate-star-flow"
          />
          <path
            d="M 112 218 C 98 272, 98 310, 108 350"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeDasharray="5 9"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 288 218 C 302 272, 302 310, 292 350"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeDasharray="5 9"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </svg>

      {/* ============================================================
          CLEAN MINIMAL JOURNEY STRIP (Frosted White Pill + Story Trigger)
         ============================================================ */}
      <div className="relative z-20 flex items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onOpenMap('map');
          }}
          className="flex-1 soft-3d-pill bg-white/95 hover:bg-white active:scale-[0.99] border border-[#EAE4F8] px-3 py-1.5 flex items-center justify-between gap-2 transition"
          title="Zumi'nin Ev Yolculuğu Haritasını Aç"
        >
          <div className="flex items-center gap-1 shrink-0">
            <Rocket3DIcon className="w-5 h-5" />
          </div>

          <div className="flex-1 flex items-center justify-evenly px-1 relative">
            <div className="absolute inset-x-2 h-0.5 border-b-2 border-dashed border-[#DFD6F2]" />
            {Array.from({ length: totalBridgeStars }).map((_, idx) => {
              const isLit = idx < litBridgeStars;
              const isCurrentShipNode = idx === litBridgeStars - 1;
              return (
                <div
                  key={idx}
                  className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-500 ${
                    isCurrentShipNode
                      ? 'bg-[#FFE58A] border-2 border-[#E59D2C] scale-115 shadow-[0_0_10px_rgba(255,214,96,0.75)]'
                      : isLit
                      ? 'bg-[#FFF5CC] border border-[#EBC76E]'
                      : 'bg-[#F4F1FA] border border-[#E2DCF0]'
                  }`}
                >
                  {isLit ? (
                    <Star3DIcon className="w-3.5 h-3.5" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C8C0DB]" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="relative flex items-center gap-1 bg-[#EBFBF2] border border-[#ADE8C9] rounded-full px-2 py-0.5 shrink-0">
            <img
              src="/assets/sprites/welcome-planet-2d.png"
              alt="Ev Gezegeni"
              draggable={false}
              className="w-6 h-6 object-contain"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onOpenMap('story');
          }}
          aria-label="Zumi'nin Hikâyesini İzle ve Dinle"
          className="w-10 h-10 storybook-secondary-btn flex items-center justify-center shrink-0"
          title="Zumi'nin Hikâyesi"
        >
          <Storybook3DIcon className="w-5 h-5" />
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
              <Star3DIcon className="w-8 h-8" />
            </div>
          ))}
        </div>
      )}

      {/* ============================================================
          4 SWIRLING 3D WATERCOLOR GALAXY PORTALS
          (Ev İşleri, El Lezzeti, Çarşı & Sağlık, Masal & Gece)
         ============================================================ */}
      {GALAXIES.map((galaxy, gIdx) => {
        const gNode = getNode(`portal-galaxy-${galaxy.id}`);
        const galaxyLevels = sceneLayoutStore.getScenesForGalaxy(galaxy.id);
        const completedCount = galaxyLevels.filter((lvl) =>
          completedMissionIds.includes(lvl.id)
        ).length;
        const isTargetZooming = zoomingGalaxy?.id === galaxy.id;
        const isOtherWhileZooming = Boolean(zoomingGalaxy && zoomingGalaxy.id !== galaxy.id);

        return (
          <div
            key={galaxy.id}
            style={{
              left: `${gNode.x}%`,
              top: `${gNode.y}%`,
              transform: `translate(-50%, -50%) rotate(${gNode.rotation}deg) scale(${
                (gNode.size / 94) * (isTargetZooming ? 1.15 : 1)
              })`,
              opacity: isOtherWhileZooming ? 0.08 : 1,
              transition:
                'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 340ms ease-out',
            }}
            className={`absolute ${isTargetZooming ? 'z-30' : 'z-20'}`}
          >
            <GalaxyPortal
              galaxy={galaxy}
              completedCount={completedCount}
              totalCount={galaxyLevels.length}
              floatDelay={`${gIdx * 0.75}s`}
              onSelect={(g) => {
                if (isEditMode || zoomingGalaxy) return;
                onSelectGalaxy(g, { x: gNode.x, y: gNode.y });
              }}
            />
          </div>
        );
      })}

      <div className="flex-1" />

      {/* Canonical Zumi Grounded Cleanly on Meadow Grass Beside Pırıltı-7 */}
      <button
        type="button"
        onClick={handleTapZumiVoice}
        style={{
          left: `${zumiNode.x}%`,
          top: `${zumiNode.y}%`,
          width: `${Math.round(zumiNode.size * 1.12)}px`,
          height: `${Math.round(zumiNode.size * 1.12)}px`,
          transform: `translate(-50%, -50%) rotate(${zumiNode.rotation}deg)`,
        }}
        className="absolute z-20 flex flex-col items-center justify-center focus:outline-none cursor-pointer hover:scale-105 active:scale-96 transition-transform duration-300 ease-out"
        title="Zumi'yi Dinle"
      >
        {/* Grounded Warm Contact Shadow Directly Under Boots */}
        <div className="pointer-events-none absolute bottom-2 w-[62%] h-4 rounded-full bg-[#2A5834]/34 blur-[4px]" />
        <AlienCharacter
          mood={
            isCharging || fuelPercent >= 100
              ? 'cheering'
              : completedMissionIds.length > 0
              ? 'excited'
              : 'normal'
          }
          pose={tapPose ?? (isCharging || fuelPercent >= 100 ? 'hop' : 'wave')}
          className="w-full h-full relative z-10"
        />
      </button>

      {/* Ultra-Detailed 2.5D Illustrated Pırıltı-7 Rocket Grounded on Sandstone Pad */}
      <div
        style={{
          left: `${shipNode.x}%`,
          top: `${shipNode.y}%`,
          width: `${Math.round(shipNode.size * 1.08)}px`,
          height: `${Math.round(shipNode.size * 1.08)}px`,
          transform: `translate(-50%, -50%) rotate(${shipNode.rotation}deg)`,
        }}
        className="absolute z-20 flex flex-col items-center justify-center"
      >
        {isCharging && (
          <div className="pointer-events-none absolute inset-0 rounded-full bg-[#FFE28A]/55 blur-2xl animate-pulse" />
        )}
        <div className="pointer-events-none absolute bottom-2.5 w-[68%] h-4 rounded-full bg-[#684C24]/28 blur-[4px]" />
        <img
          src="/assets/sprites/welcome-rocket-2d.png?v=2"
          alt="Pırıltı-7 Uzay Gemisi"
          draggable={false}
          className={`w-full h-full object-contain drop-shadow-[0_12px_16px_rgba(44,36,102,0.26)] relative z-10 ${
            isCharging ? 'zumi-pose-float' : 'animate-zero-g-float'
          }`}
        />
        {fuelPercent > 20 && (
          <button
            type="button"
            onClick={onResetGame}
            aria-label="Yeniden Başlat"
            className="absolute -bottom-1 right-1 z-20 w-8 h-8 storybook-secondary-btn flex items-center justify-center text-xs"
            title="Baştan Oyna"
          >
            🔄
          </button>
        )}
      </div>

      {/* Interactive Space Base Fairy-Tale Book */}
      <RoomStoryBookTrigger sceneId="space-base" isEditMode={isEditMode} />

      {/* Extra Custom Storybook Props Added in Level Editor */}
      <CustomScenePropsLayer sceneId="space-base" isEditMode={isEditMode} />

      {/* Direct Canvas Drag & Resize Overlay when Edit Mode is Active */}
      {isEditMode && onSelectNode && (
        <SceneEditorCanvasOverlay
          sceneId="space-base"
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
      )}
      </div>

      {/* Luminous Starlight Warp Ring & Nebula Glow Overlay during Galaxy Zoom-In */}
      {zoomingGalaxy && (
        <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          <div
            style={{
              left: `${zoomingGalaxy.x}%`,
              top: `${zoomingGalaxy.y}%`,
              background: `radial-gradient(circle, #FFFDF7 0%, ${zoomingGalaxy.primary} 35%, ${zoomingGalaxy.glow} 65%, transparent 100%)`,
            }}
            className="absolute w-44 h-44 rounded-full animate-galaxy-warp-flash"
          />
          <div
            style={{
              left: `${zoomingGalaxy.x}%`,
              top: `${zoomingGalaxy.y}%`,
              borderColor: zoomingGalaxy.primary,
            }}
            className="absolute w-48 h-48 rounded-full border-[5px] border-dashed animate-galaxy-star-ring"
          />
        </div>
      )}
    </div>
  );
};
