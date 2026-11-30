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
  isEditMode?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
}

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
 * Layers the high-resolution hand-painted 3D asteroid island & nebula cosmos backdrop (`/assets/space-base-3d.jpg`)
 * with interactive 3D orbital portals, animated sky-journey bridge, and 3D Zumi & Pırıltı-7 on the stone landing pad.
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
  isEditMode = false,
  selectedNodeId = null,
  onSelectNode,
}) => {
  const [lockedNotice, setLockedNotice] = useState<boolean>(false);
  const fuelPercent = Math.min(100, Math.round((fuel / maxFuel) * 100));
  const { getNode, sceneDef, allScenes } = useSceneLayout('space-base');
  const bgVisual = getSceneBackgroundStyle(sceneDef.atmosphere);
  const portalRoomNode = getNode('portal-room');
  const portalMarketNode = getNode('portal-market');
  const portalKitchenNode = getNode('portal-kitchen');
  const zumiNode = getNode('zumi-base');
  const shipNode = getNode('ship-base');
  const customExtraScenes = allScenes.filter(
    (s) => !s.isBuiltIn && s.id !== 'space-base'
  );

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
        'Merhaba! Ben Zumi! Ev Gezegenimdeki aileme kavuşmam için gezegen görevlerine dokunup yıldız yakıtı toplar mısın?'
      );
    }
  };

  const centerMission = missions[0];
  const sideMissions = missions.slice(1);

  const totalBridgeStars = 5;
  const litBridgeStars = Math.max(1, Math.round((fuelPercent / 100) * totalBridgeStars));

  return (
    <div className="relative flex-1 flex flex-col justify-between px-3.5 pb-3 pt-1 overflow-hidden select-none">
      {/* High-Resolution 3D Watercolor-Gouache Floating Asteroid & Nebula Cosmos Painting (or Custom Background) */}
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
        {/* Subtle depth vignette so foreground 3D portals & characters pop */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#131129]/45 via-transparent to-[#141028]/35" />
      </div>

      {/* Winding Golden Star-Route Overlay in Sky */}
      <svg
        viewBox="0 0 400 680"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      >
        <g opacity="0.65">
          <path
            d="M 240 570 C 235 450, 200 320, 200 185 C 200 115, 250 75, 295 45"
            stroke="#FFE07D"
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
            opacity="0.7"
            fill="none"
          />
          <path
            d="M 200 225 C 255 250, 305 280, 316 320"
            stroke="#F5D096"
            strokeWidth="2.2"
            strokeDasharray="5 7"
            strokeLinecap="round"
            opacity="0.7"
            fill="none"
          />
        </g>
      </svg>

      {/* ============================================================
          TOP INTERACTIVE SKY-JOURNEY BRIDGE (Presents Zumi's Journey Home Clearly!)
         ============================================================ */}
      <div className="relative z-20 flex items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onOpenMap('map');
          }}
          className="flex-1 bg-[#1E1A3D]/85 hover:bg-[#2A2452]/90 backdrop-blur-sm active:scale-[0.99] border-2 border-[#D4C5F5]/60 rounded-full px-3 py-1.5 flex items-center justify-between gap-1.5 shadow-xl transition"
          title="Zumi'nin Ev Yolculuğu Haritasını Aç"
        >
          <div className="flex items-center gap-1 shrink-0">
            <Rocket3DIcon className="w-6 h-6" />
          </div>

          <div className="flex-1 flex items-center justify-evenly px-1 relative">
            <div className="absolute inset-x-2 h-0.5 border-b-2 border-dashed border-[#FAD47B]/55" />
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

          <div className="relative flex items-center gap-1 bg-[#DDF7E8] border-2 border-[#68C496] rounded-full px-2 py-0.5 shrink-0 shadow-sm">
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
              <Star3DIcon className="w-8 h-8" />
            </div>
          ))}
        </div>
      )}

      {/* MIDDLE & BOTTOM INTERACTIVE SCENE ELEMENTS POSITIONED BY SCENE LAYOUT STORE */}
      {centerMission && (
        <div
          style={{
            left: `${portalRoomNode.x}%`,
            top: `${portalRoomNode.y}%`,
            transform: `translate(-50%, -50%) rotate(${portalRoomNode.rotation}deg) scale(${
              portalRoomNode.size / 108
            })`,
          }}
          className="absolute z-20"
        >
          <BlackHolePortal
            mission={centerMission}
            isCompleted={completedMissionIds.includes(centerMission.id)}
            onSelect={handlePortalClick}
          />
        </div>
      )}

      {sideMissions[0] && (
        <div
          style={{
            left: `${portalMarketNode.x}%`,
            top: `${portalMarketNode.y}%`,
            transform: `translate(-50%, -50%) rotate(${portalMarketNode.rotation}deg) scale(${
              portalMarketNode.size / 95
            })`,
          }}
          className="absolute z-20"
        >
          <BlackHolePortal
            mission={sideMissions[0]}
            isCompleted={completedMissionIds.includes(sideMissions[0].id)}
            onSelect={handlePortalClick}
          />
        </div>
      )}

      {sideMissions[1] && (
        <div
          style={{
            left: `${portalKitchenNode.x}%`,
            top: `${portalKitchenNode.y}%`,
            transform: `translate(-50%, -50%) rotate(${portalKitchenNode.rotation}deg) scale(${
              portalKitchenNode.size / 95
            })`,
          }}
          className="absolute z-20"
        >
          <BlackHolePortal
            mission={sideMissions[1]}
            isCompleted={completedMissionIds.includes(sideMissions[1].id)}
            onSelect={handlePortalClick}
          />
        </div>
      )}

      {/* Dynamic Portals for User-Created 4th, 5th, 6th... Custom Scenes! */}
      {customExtraScenes.map((cScene) => {
        const pNode = getNode(`portal-${cScene.id}`);
        const cMission = sceneLayoutStore.toMissionConfig(cScene.id);
        return (
          <div
            key={cScene.id}
            style={{
              left: `${pNode.x}%`,
              top: `${pNode.y}%`,
              transform: `translate(-50%, -50%) rotate(${pNode.rotation}deg) scale(${
                pNode.size / 95
              })`,
            }}
            className="absolute z-20"
          >
            <BlackHolePortal
              mission={cMission}
              isCompleted={completedMissionIds.includes(cScene.id)}
              onSelect={() => handlePortalClick(cMission)}
            />
          </div>
        );
      })}

      <div className="flex-1" />

      {/* BOTTOM SECTION: Visual Thought Bubble + Zumi & Spaceship */}
      <section className="relative z-20 flex flex-col items-center pb-1 pointer-events-none">
        <div
          style={{
            left: `${zumiNode.x}%`,
            top: `${Math.max(12, zumiNode.y - 18)}%`,
            transform: 'translate(-50%, -50%)',
          }}
          className="fixed sm:absolute pointer-events-auto flex flex-col items-center z-25"
        >
          <button
            type="button"
            onClick={() => {
              soundEngine.playPickup();
              onOpenMap('map');
            }}
            className="soft-3d-pill bg-[#FFF9ED]/95 hover:bg-[#FFF3D6] active:scale-95 border-2 border-[#E2C285] px-3 py-1 flex items-center gap-1.5 shadow-xl transition"
            title="Haritayı Aç"
          >
            {lockedNotice ? (
              <>
                <Star3DIcon className="w-5 h-5" />
                <span className="text-[#8C7A6B] font-black">➜</span>
                <RoomItemIllustration iconId="teddy-bear" className="w-6 h-6 animate-bounce" />
              </>
            ) : isCharging ? (
              <>
                <Star3DIcon className="w-5 h-5 animate-spin" />
                <span className="text-[#3A8E6B] font-black">➜</span>
                <Rocket3DIcon className="w-6 h-6 animate-bounce" />
                <HomePlanet3DIcon className="w-6 h-6" />
              </>
            ) : fuelPercent >= 100 ? (
              <>
                <Rocket3DIcon className="w-6 h-6 animate-bounce" />
                <span className="text-[#3A8E6B] font-black">➜</span>
                <HomePlanet3DIcon className="w-6 h-6" />
                <Heart3DIcon className="w-5 h-5 animate-pulse" />
              </>
            ) : (
              <>
                <RoomItemIllustration iconId="teddy-bear" className="w-6 h-6 animate-pulse" />
                <span className="text-[#C27A32] font-black">➜</span>
                <Star3DIcon className="w-5 h-5 animate-bounce" />
                <span className="text-[#C27A32] font-black">➜</span>
                <HomePlanet3DIcon className="w-6 h-6" />
              </>
            )}
          </button>
        </div>
      </section>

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
            className="absolute -bottom-1 right-1 z-20 w-7 h-7 rounded-full bg-[#FFF9ED]/95 hover:bg-white border-2 border-[#E2C285] shadow flex items-center justify-center text-xs text-[#5A465C] active:scale-90 transition"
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
  );
};
