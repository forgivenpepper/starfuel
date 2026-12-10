import React, { useState } from 'react';
import missionDataJson from './data/missions.json';
import { GalaxyConfig, GalaxyId, getGalaxyById } from './data/galaxies';
import { MissionConfig, MissionDatabase } from './types/game';
import { FuelBar } from './components/FuelBar';
import { GalaxyZoomTarget, SpaceBaseScreen } from './components/SpaceBaseScreen';
import { GalaxyLevelsView } from './components/GalaxyLevelsView';
import { WelcomeIntroScreen } from './components/WelcomeIntroScreen';
import { RoomCleanupMission } from './components/RoomCleanupMission';
import { GroceryMilkMission } from './components/GroceryMilkMission';
import { BreakfastPrepMission } from './components/BreakfastPrepMission';
import { LaundrySortMission } from './components/LaundrySortMission';
import { MemoryMatchMission } from './components/MemoryMatchMission';
import { SnackBuilderMission } from './components/SnackBuilderMission';
import { HealthyCatchMission } from './components/HealthyCatchMission';
import { DairyFarmMission } from './components/DairyFarmMission';
import { BedtimeLullabyMission } from './components/BedtimeLullabyMission';
import { RocketFlightMission } from './components/RocketFlightMission';
import { BalloonPopCelebration } from './components/BalloonPopCelebration';
import { CustomSceneMission } from './components/CustomSceneMission';
import { PortalTransition } from './components/PortalTransition';
import { StarJourneyMap } from './components/StarJourneyMap';
import { LevelDesignStudio } from './components/LevelDesignStudio';
import { EditableSceneId, sceneLayoutStore } from './utils/sceneLayoutStore';
import {
  StickerDefinition,
  playerRewardsStore,
} from './utils/playerRewardsStore';
import {
  PaperTextureOverlay,
  WatercolorFilters,
} from './components/illustrations/WatercolorFilters';
import { soundEngine } from './utils/soundEngine';

const missionDB = missionDataJson as MissionDatabase;

type ScreenState = 'space-base' | 'galaxy-levels' | 'mission-room';

export const App: React.FC = () => {
  const [showWelcomeIntro, setShowWelcomeIntro] = useState<boolean>(true);
  const [fuel, setFuel] = useState<number>(missionDB.initialFuel);
  const [currentScreen, setCurrentScreen] = useState<ScreenState>('space-base');
  const [activeGalaxyId, setActiveGalaxyId] = useState<GalaxyId>('ev-isleri');

  // Simultaneous Layered Crossfade States for Butter-Smooth 60fps Galaxy Zoom-In / Zoom-Out
  const [zoomingGalaxy, setZoomingGalaxy] = useState<GalaxyZoomTarget | null>(null);
  const [showGalaxyCrossfadeOverlay, setShowGalaxyCrossfadeOverlay] = useState<boolean>(false);
  const [isExitingGalaxy, setIsExitingGalaxy] = useState<boolean>(false);
  const [zoomOutState, setZoomOutState] = useState<{
    x: number;
    y: number;
    active: boolean;
  } | null>(null);

  const [activeMission, setActiveMission] = useState<MissionConfig>(missionDB.missions[0]);
  const [completedMissionIds, setCompletedMissionIds] = useState<string[]>([]);
  const [portalTransition, setPortalTransition] = useState<{
    active: boolean;
    direction: 'entering' | 'returning';
  } | null>(null);
  const [isCharging, setIsCharging] = useState<boolean>(false);
  const [lastAddedFuel, setLastAddedFuel] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);
  const [mapInitialTab, setMapInitialTab] = useState<'map' | 'story'>('map');
  const [pendingCelebration, setPendingCelebration] = useState<{
    earnedFuel: number;
    sticker: StickerDefinition;
  } | null>(null);

  // Level & Scene Design Studio State
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const activeGalaxy = getGalaxyById(activeGalaxyId);

  const activeSceneId: EditableSceneId =
    currentScreen === 'mission-room' ? activeMission.id : 'space-base';

  const resolveMissionById = (sceneId: string): MissionConfig => {
    const builtInMission = missionDB.missions.find((m) => m.id === sceneId);
    return builtInMission || sceneLayoutStore.toMissionConfig(sceneId);
  };

  const handleSelectSceneInStudio = (sceneId: EditableSceneId) => {
    setSelectedNodeId(null);
    if (sceneId === 'space-base') {
      setCurrentScreen('space-base');
    } else {
      const def = sceneLayoutStore.getSceneDefinition(sceneId);
      if (def.galaxyId) {
        setActiveGalaxyId(def.galaxyId);
      }
      setActiveMission(resolveMissionById(sceneId));
      setCurrentScreen('mission-room');
    }
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setMuted(next);
  };

  const handleOpenMap = (tab: 'map' | 'story' = 'map') => {
    setMapInitialTab(tab);
    setIsMapOpen(true);
  };

  /**
   * Butter-Smooth Layered Spatial Zoom-In into the Clicked Galaxy:
   * - Space Base smoothly flies straight into the clicked galaxy's (x%, y%)
   * - At 230ms, GalaxyLevelsView begins emerging right on top so the two cosmos layers blend with ZERO pop!
   */
  const handleSelectGalaxy = (galaxy: GalaxyConfig, origin: { x: number; y: number }) => {
    if (zoomingGalaxy || isExitingGalaxy) return;
    soundEngine.playSparkleAction();
    setZoomOutState(null);
    setActiveGalaxyId(galaxy.id);
    setZoomingGalaxy({
      id: galaxy.id,
      x: origin.x,
      y: origin.y,
      glow: galaxy.portalTheme.glow,
      primary: galaxy.portalTheme.primary,
    });

    setTimeout(() => {
      setShowGalaxyCrossfadeOverlay(true);
    }, 230);

    setTimeout(() => {
      setCurrentScreen('galaxy-levels');
      setShowGalaxyCrossfadeOverlay(false);
      setZoomingGalaxy(null);
    }, 760);
  };

  /**
   * Butter-Smooth Layered Zoom-Out back to Space Base:
   * - Space Base mounts underneath centered on the galaxy and smoothly glides back to scale(1)
   * - GalaxyLevelsView shrinks & dissolves smoothly on top!
   */
  const handleReturnFromGalaxyToBase = () => {
    if (isExitingGalaxy || zoomingGalaxy) return;
    soundEngine.playPickup();
    const gNode = sceneLayoutStore.getNode('space-base', `portal-galaxy-${activeGalaxyId}`);
    setIsExitingGalaxy(true);
    setZoomOutState({ x: gNode.x, y: gNode.y, active: false });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setZoomOutState({ x: gNode.x, y: gNode.y, active: true });
      });
    });

    setTimeout(() => {
      setCurrentScreen('space-base');
      setIsExitingGalaxy(false);
      setTimeout(() => setZoomOutState(null), 120);
    }, 440);
  };

  /** Trigger smooth Black Hole vortex pull animation into the selected mission */
  const handleSelectMission = (mission: MissionConfig) => {
    const def = sceneLayoutStore.getSceneDefinition(mission.id);
    if (def.galaxyId) {
      setActiveGalaxyId(def.galaxyId);
    }

    if (isEditMode) {
      setActiveMission(mission);
      setCurrentScreen('mission-room');
      return;
    }
    soundEngine.playPortalWarp();
    setActiveMission(mission);
    setPortalTransition({
      active: true,
      direction: 'entering',
    });

    setTimeout(() => {
      setCurrentScreen('mission-room');
      setPortalTransition(null);
    }, 950);
  };

  const handleSelectLevelById = (sceneId: string) => {
    handleSelectMission(resolveMissionById(sceneId));
  };

  /** Context-aware Back navigation: Mission -> Galaxy Levels -> Space Base */
  const handleBackNavigation = () => {
    if (currentScreen === 'galaxy-levels') {
      handleReturnFromGalaxyToBase();
      return;
    }

    if (isEditMode) {
      setCurrentScreen('galaxy-levels');
      return;
    }

    soundEngine.playPortalWarp();
    setPortalTransition({
      active: true,
      direction: 'returning',
    });

    setTimeout(() => {
      setCurrentScreen('galaxy-levels');
      setPortalTransition(null);
    }, 820);
  };

  /** Show joyful Balloon-Pop & Surprise Sticker Reveal before warping back to charge Star Fuel */
  const handleCompleteMission = (earnedFuel: number) => {
    const sticker = playerRewardsStore.unlockRandomNewSticker();
    setPendingCelebration({ earnedFuel, sticker });
  };

  /** Finalize reward after Balloon-Pop celebration, warp back, and animate Star Fuel charging */
  const finalizeMissionReward = (extraBonusStars: number) => {
    if (!pendingCelebration) return;
    const { earnedFuel } = pendingCelebration;
    if (extraBonusStars > 0) {
      playerRewardsStore.addBonusStars(extraBonusStars);
    }
    setPendingCelebration(null);

    soundEngine.playPortalWarp();
    setPortalTransition({
      active: true,
      direction: 'returning',
    });

    const willReachFull = fuel + earnedFuel >= missionDB.maxFuel && fuel < missionDB.maxFuel;

    setTimeout(() => {
      setCurrentScreen('galaxy-levels');
      setPortalTransition(null);
      setCompletedMissionIds((prev) =>
        prev.includes(activeMission.id) ? prev : [...prev, activeMission.id]
      );

      setLastAddedFuel(earnedFuel);
      setIsCharging(true);

      const steps = 8;
      const increment = earnedFuel / steps;
      let currentStep = 0;

      const interval = setInterval(() => {
        currentStep += 1;
        soundEngine.playFuelChargeTick(currentStep);
        setFuel((prev) => Math.min(missionDB.maxFuel, Math.round(prev + increment)));

        if (currentStep >= steps) {
          clearInterval(interval);
          setTimeout(() => {
            setIsCharging(false);
            if (willReachFull) {
              setMapInitialTab('map');
              setIsMapOpen(true);
            }
          }, 800);
        }
      }, 200);
    }, 900);
  };

  const handleResetGame = () => {
    setFuel(missionDB.initialFuel);
    setCompletedMissionIds([]);
    setIsCharging(false);
    setIsMapOpen(false);
    setCurrentScreen('space-base');
    setShowWelcomeIntro(true);
  };

  const isLayeredCosmosActive =
    currentScreen === 'space-base' || currentScreen === 'galaxy-levels';

  return (
    <div
      style={{
        backgroundColor: '#DDD4C2',
        backgroundImage: `radial-gradient(ellipse at 50% 35%, rgba(255, 250, 238, 0.35) 0%, rgba(186, 173, 150, 0.42) 100%), url('/assets/sketch-paper-tile.jpg')`,
        backgroundSize: 'cover, 420px 420px',
      }}
      className="min-h-screen w-full flex flex-col lg:flex-row items-center justify-center lg:gap-4 sm:p-4 relative overflow-hidden"
    >
      {/* Subtle Pencil-Notebook Desk Shadow Behind the Sketchbook Page */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[360px] rounded-full bg-[#EEDBA8]/25 blur-3xl" />
      </div>

      {/* Global SVG Watercolor & Ink Filters */}
      <WatercolorFilters />

      {/* Hand-Drawn Children's Sketchbook Page Frame */}
      <main
        className={`relative w-full ${
          isEditMode ? 'h-[50dvh] lg:h-[92dvh]' : 'h-[100dvh] sm:h-[92dvh]'
        } sm:max-h-[860px] sm:max-w-[445px] bg-[#EAE4D6] sm:rounded-[26px] sm:border-[3.5px] sm:border-[#2B241D] sm:shadow-[8px_10px_0_rgba(43,36,29,0.24),0_26px_54px_rgba(43,36,29,0.22)] flex flex-col overflow-hidden transition-all`}
      >
        {/* Fibrous Oatmeal Sketch Paper Grain Overlay Across Every Screen */}
        <PaperTextureOverlay />

        {/* Visual Icon-First Star Fuel Bar (Floats cleanly over bright sky on Space Base / Galaxies!) */}
        <div className={isLayeredCosmosActive ? 'absolute inset-x-0 top-0 z-30' : 'relative z-30'}>
          <FuelBar
            fuel={fuel}
            maxFuel={missionDB.maxFuel}
            isCharging={isCharging}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onOpenMap={() => {
              soundEngine.playPickup();
              handleOpenMap('map');
            }}
            showHomeButton={currentScreen !== 'space-base' && !isExitingGalaxy}
            onBackToBase={handleBackNavigation}
            isEditMode={isEditMode}
            onToggleEditMode={() => {
              setShowWelcomeIntro(false);
              setIsEditMode((prev) => {
                const next = !prev;
                if (next && currentScreen === 'galaxy-levels') {
                  setCurrentScreen('space-base');
                }
                return next;
              });
            }}
          />
        </div>

        {/* Active Screen Stage */}
        {isLayeredCosmosActive ? (
          <div className="relative flex-1 flex flex-col overflow-hidden">
            {/* LAYER A: Space Base (Shown when idle, zooming in, or pulling back during zoom-out!) */}
            {(currentScreen === 'space-base' || isExitingGalaxy) && (
              <div className="absolute inset-0 flex flex-col">
                <SpaceBaseScreen
                  alienName={missionDB.alienName}
                  shipName={missionDB.shipName}
                  fuel={fuel}
                  maxFuel={missionDB.maxFuel}
                  completedMissionIds={completedMissionIds}
                  isCharging={isCharging}
                  lastAddedFuel={lastAddedFuel}
                  zoomingGalaxy={zoomingGalaxy}
                  zoomOutState={zoomOutState}
                  onSelectGalaxy={handleSelectGalaxy}
                  onOpenMap={handleOpenMap}
                  onLaunchFinaleFlight={() => handleSelectLevelById('level-rocket-prep')}
                  onResetGame={handleResetGame}
                  isEditMode={isEditMode}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={(id) => setSelectedNodeId(id)}
                />
              </div>
            )}

            {/* LAYER B: Galaxy Symbolic Planet Constellation (Crossfades smoothly on top during zoom!) */}
            {(currentScreen === 'galaxy-levels' || showGalaxyCrossfadeOverlay) && (
              <div className="absolute inset-0 flex flex-col z-20">
                <GalaxyLevelsView
                  galaxy={activeGalaxy}
                  completedMissionIds={completedMissionIds}
                  isCharging={isCharging}
                  isExiting={isExitingGalaxy}
                  onSelectLevel={handleSelectLevelById}
                  onSwitchGalaxy={(gId) => setActiveGalaxyId(gId)}
                  onBackToBase={handleReturnFromGalaxyToBase}
                />
              </div>
            )}
          </div>
        ) : activeMission.id === 'room-cleanup' ? (
          <RoomCleanupMission
            mission={activeMission}
            onCompleteMission={handleCompleteMission}
            isEditMode={isEditMode}
            selectedNodeId={selectedNodeId}
            onSelectNode={(id) => setSelectedNodeId(id)}
          />
        ) : activeMission.id === 'grocery-milk' ? (
          <GroceryMilkMission
            mission={activeMission}
            onCompleteMission={handleCompleteMission}
            isEditMode={isEditMode}
            selectedNodeId={selectedNodeId}
            onSelectNode={(id) => setSelectedNodeId(id)}
          />
        ) : activeMission.id === 'breakfast-prep' ? (
          <BreakfastPrepMission
            mission={activeMission}
            onCompleteMission={handleCompleteMission}
            isEditMode={isEditMode}
            selectedNodeId={selectedNodeId}
            onSelectNode={(id) => setSelectedNodeId(id)}
          />
        ) : activeMission.id === 'level-laundry-sort' ? (
          <LaundrySortMission
            mission={activeMission}
            onCompleteMission={handleCompleteMission}
            isEditMode={isEditMode}
          />
        ) : activeMission.id === 'level-toy-corner' ||
          activeMission.id === 'level-story-library' ? (
          <MemoryMatchMission
            mission={activeMission}
            onCompleteMission={handleCompleteMission}
          />
        ) : activeMission.id === 'level-healthy-snack' ||
          activeMission.id === 'level-star-picnic' ? (
          <SnackBuilderMission
            mission={activeMission}
            onCompleteMission={handleCompleteMission}
          />
        ) : activeMission.id === 'level-dairy-farm' ? (
          <DairyFarmMission
            mission={activeMission}
            onCompleteMission={handleCompleteMission}
          />
        ) : activeMission.id === 'level-bakery-produce' ? (
          <HealthyCatchMission
            mission={activeMission}
            onCompleteMission={handleCompleteMission}
          />
        ) : activeMission.id === 'level-bedtime-routine' ? (
          <BedtimeLullabyMission
            mission={activeMission}
            onCompleteMission={handleCompleteMission}
          />
        ) : activeMission.id === 'level-rocket-prep' ? (
          <RocketFlightMission
            mission={activeMission}
            onCompleteMission={handleCompleteMission}
          />
        ) : (
          <CustomSceneMission
            sceneId={activeMission.id}
            onCompleteMission={handleCompleteMission}
            isEditMode={isEditMode}
            selectedNodeId={selectedNodeId}
            onSelectNode={(id) => setSelectedNodeId(id)}
          />
        )}

        {/* Mission-End Balloon Pop & Surprise Sticker Celebration */}
        {pendingCelebration && (
          <BalloonPopCelebration
            earnedFuel={pendingCelebration.earnedFuel}
            rewardedSticker={pendingCelebration.sticker}
            onFinish={finalizeMissionReward}
          />
        )}

        {/* Opening Storybook Welcome Screen: Zumi explains why we need Star Fuel to fly home! */}
        {showWelcomeIntro && !isEditMode && (
          <WelcomeIntroScreen onFinishIntro={() => setShowWelcomeIntro(false)} />
        )}

        {/* Interactive 3D Watercolor Star-Journey Map & Picture-Story Modal */}
        {isMapOpen && (
          <StarJourneyMap
            fuel={fuel}
            maxFuel={missionDB.maxFuel}
            missions={missionDB.missions}
            completedMissionIds={completedMissionIds}
            initialTab={mapInitialTab}
            onSelectMission={handleSelectMission}
            onClose={() => setIsMapOpen(false)}
          />
        )}

        {/* Portal Vortex Transition Overlay */}
        {portalTransition?.active && (
          <PortalTransition direction={portalTransition.direction} />
        )}
      </main>

      {/* LEVEL & SCENE DESIGN STUDIO PANEL (Shown when "🛠️ Tasarla" is toggled ON) */}
      {isEditMode && (
        <LevelDesignStudio
          activeSceneId={activeSceneId}
          selectedNodeId={selectedNodeId}
          onSelectScene={handleSelectSceneInStudio}
          onSelectNode={setSelectedNodeId}
          onCloseStudio={() => setIsEditMode(false)}
        />
      )}
    </div>
  );
};

export default App;
