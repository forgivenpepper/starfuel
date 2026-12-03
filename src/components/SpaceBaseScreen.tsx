import React from 'react';
import { GALAXIES, GalaxyConfig, GalaxyId } from '../data/galaxies';
import { GalaxyPortal } from './GalaxyPortal';
import { AlienCharacter, SpaceshipIllustration } from './illustrations/SpaceIllustrations';
import {
  Heart3DIcon,
  HomePlanet3DIcon,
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

  const handleTapZumiVoice = () => {
    soundEngine.playPickup();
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
        className="relative flex-1 flex flex-col justify-between px-3.5 pb-3 pt-1 overflow-hidden"
      >
      {/* High-Resolution 3D Watercolor-Gouache Floating Asteroid & Nebula Cosmos Painting */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={sceneDef.backgroundUrl || '/assets/space-base-3d.jpg'}
          alt={sceneDef.title}
          style={bgVisual.imgStyle}
          className="w-full h-full object-bottom scale-[1.02] transition-all duration-300"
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
        <div className="absolute inset-0 bg-gradient-to-b from-[#131129]/45 via-transparent to-[#141028]/35" />

        {/* Animated Twinkling Starfield & Gentle Shooting Star */}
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
            className="absolute rounded-full bg-[#FFF8CE] shadow-[0_0_8px_#FFE07D] animate-twinkle"
          />
        ))}
        <div
          style={{ left: '16%', top: '14%', animationDelay: '1.8s' }}
          className="absolute w-16 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#FFF7C8] to-white animate-shooting-star"
        />
      </div>

      {/* Winding Golden Constellation Paths Connecting the 4 Galaxies */}
      <svg
        viewBox="0 0 400 680"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      >
        <g opacity="0.62">
          <path
            d="M 112 180 C 165 142, 235 142, 288 180"
            stroke="#FFE07D"
            strokeWidth="3"
            strokeDasharray="6 10"
            strokeLinecap="round"
            fill="none"
            className="animate-star-flow"
          />
          <path
            d="M 108 335 C 165 305, 235 305, 292 335"
            stroke="#B9D8F2"
            strokeWidth="2.6"
            strokeDasharray="6 10"
            strokeLinecap="round"
            fill="none"
            className="animate-star-flow"
          />
          <path
            d="M 112 195 C 98 250, 98 290, 108 330"
            stroke="#D6C4FF"
            strokeWidth="2.4"
            strokeDasharray="5 9"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 288 195 C 302 250, 302 290, 292 330"
            stroke="#FAD47B"
            strokeWidth="2.4"
            strokeDasharray="5 9"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 200 540 C 200 450, 155 400, 115 350"
            stroke="#FFE07D"
            strokeWidth="2.2"
            strokeDasharray="5 9"
            strokeLinecap="round"
            opacity="0.65"
            fill="none"
          />
          <path
            d="M 200 540 C 200 450, 245 400, 285 350"
            stroke="#FFE07D"
            strokeWidth="2.2"
            strokeDasharray="5 9"
            strokeLinecap="round"
            opacity="0.65"
            fill="none"
          />
        </g>
      </svg>

      {/* ============================================================
          TOP INTERACTIVE SKY-JOURNEY BRIDGE (Solid White Storybook Pill)
         ============================================================ */}
      <div className="relative z-20 flex items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onOpenMap('map');
          }}
          className="flex-1 soft-3d-pill bg-white hover:bg-[#FFFDF7] active:scale-[0.99] border-2 border-[#E8C882] px-3 py-1.5 flex items-center justify-between gap-1.5 transition"
          title="Zumi'nin Ev Yolculuğu Haritasını Aç"
        >
          <div className="flex items-center gap-1 shrink-0">
            <Rocket3DIcon className="w-6 h-6" />
          </div>

          <div className="flex-1 flex items-center justify-evenly px-1 relative">
            <div className="absolute inset-x-2 h-0.5 border-b-2 border-dashed border-[#E5B85C]/70" />
            {Array.from({ length: totalBridgeStars }).map((_, idx) => {
              const isLit = idx < litBridgeStars;
              const isCurrentShipNode = idx === litBridgeStars - 1;
              return (
                <div
                  key={idx}
                  className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-500 ${
                    isCurrentShipNode
                      ? 'bg-[#FFE07D] border-2 border-[#3E3242] scale-120 shadow-[0_0_10px_rgba(250,208,102,0.85)]'
                      : isLit
                      ? 'bg-[#FFF0B8] border border-[#D49A3A]'
                      : 'bg-[#F3EFE6] border border-[#DDD3C1]'
                  }`}
                >
                  {isLit ? (
                    <Star3DIcon className="w-4 h-4" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C7B9A5]" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="relative flex items-center gap-1 bg-[#E6FAEE] border-2 border-[#68C496] rounded-full px-2 py-0.5 shrink-0 shadow-sm">
            <HomePlanet3DIcon className="w-7 h-7" />
            <Heart3DIcon className="w-4 h-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onOpenMap('story');
          }}
          aria-label="Zumi'nin Hikâyesini İzle ve Dinle"
          className="w-11 h-11 soft-3d-pill bg-white hover:bg-[#FFF9ED] active:scale-90 border-2 border-[#E8C882] flex items-center justify-center shadow-md shrink-0 transition"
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

      {/* Alien Zumi Positioned via SceneLayoutStore */}
      <button
        type="button"
        onClick={handleTapZumiVoice}
        style={{
          left: `${zumiNode.x}%`,
          top: `${zumiNode.y}%`,
          width: `${zumiNode.size}px`,
          height: `${zumiNode.size}px`,
          transform: `translate(-50%, -50%) rotate(${zumiNode.rotation}deg)`,
        }}
        className={`absolute z-20 flex flex-col items-center justify-center focus:outline-none cursor-pointer ${
          isCharging || fuelPercent >= 100 ? 'animate-bounce' : ' hover:scale-105 transition'
        }`}
        title="Zumi'yi Dinle"
      >
        <div className="pointer-events-none absolute bottom-1 w-[75%] h-4 rounded-full bg-[#120C28]/55 blur-[3px]" />
        <AlienCharacter
          mood={
            isCharging || fuelPercent >= 100
              ? 'cheering'
              : completedMissionIds.length > 0
              ? 'excited'
              : 'normal'
          }
          className="w-full h-full drop-shadow-[0_12px_10px_rgba(18,12,38,0.6)] relative z-10"
        />
      </button>

      {/* Pırıltı-7 Spaceship Positioned via SceneLayoutStore */}
      <div
        style={{
          left: `${shipNode.x}%`,
          top: `${shipNode.y}%`,
          width: `${shipNode.size}px`,
          height: `${shipNode.size}px`,
          transform: `translate(-50%, -50%) rotate(${shipNode.rotation}deg)`,
        }}
        className="absolute z-20 flex flex-col items-center justify-center"
      >
        <div className="pointer-events-none absolute bottom-1.5 w-[80%] h-5 rounded-full bg-[#120C28]/60 blur-[4px]" />
        <SpaceshipIllustration
          fuelPercent={fuelPercent}
          isCharging={isCharging}
          className="w-full h-full drop-shadow-[0_14px_12px_rgba(18,12,38,0.65)] relative z-10"
        />
        {fuelPercent > 20 && (
          <button
            type="button"
            onClick={onResetGame}
            aria-label="Yeniden Başlat"
            className="absolute -bottom-1 right-1 z-20 w-7 h-7 rounded-full bg-white hover:bg-[#FFF9ED] border-2 border-[#E8C882] shadow flex items-center justify-center text-xs text-[#5A465C] active:scale-90 transition"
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
