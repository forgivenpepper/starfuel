import React, { useState } from 'react';
import missionDataJson from './data/missions.json';
import { MissionConfig, MissionDatabase } from './types/game';
import { FuelBar } from './components/FuelBar';
import { SpaceBaseScreen } from './components/SpaceBaseScreen';
import { RoomCleanupMission } from './components/RoomCleanupMission';
import { GroceryMilkMission } from './components/GroceryMilkMission';
import { BreakfastPrepMission } from './components/BreakfastPrepMission';
import { CustomSceneMission } from './components/CustomSceneMission';
import { PortalTransition } from './components/PortalTransition';
import { StarJourneyMap } from './components/StarJourneyMap';
import { LevelDesignStudio } from './components/LevelDesignStudio';
import { EditableSceneId, sceneLayoutStore } from './utils/sceneLayoutStore';
import {
  PaperTextureOverlay,
  WatercolorFilters,
} from './components/illustrations/WatercolorFilters';
import { soundEngine } from './utils/soundEngine';

const missionDB = missionDataJson as MissionDatabase;

type ScreenState = 'space-base' | 'mission-room';

export const App: React.FC = () => {
  const [fuel, setFuel] = useState<number>(missionDB.initialFuel);
  const [currentScreen, setCurrentScreen] = useState<ScreenState>('space-base');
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

  // Level & Scene Design Studio State
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const activeSceneId: EditableSceneId =
    currentScreen === 'space-base' ? 'space-base' : activeMission.id;

  const handleSelectSceneInStudio = (sceneId: EditableSceneId) => {
    setSelectedNodeId(null);
    if (sceneId === 'space-base') {
      setCurrentScreen('space-base');
    } else {
      const builtInMission = missionDB.missions.find((m) => m.id === sceneId);
      const targetMission = builtInMission || sceneLayoutStore.toMissionConfig(sceneId);
      setActiveMission(targetMission);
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

  /** Trigger smooth Black Hole vortex pull animation into the selected mission */
  const handleSelectMission = (mission: MissionConfig) => {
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
    }, 1100);
  };

  /** Return to Space Base without completing */
  const handleBackToBase = () => {
    if (isEditMode) {
      setCurrentScreen('space-base');
      return;
    }
    soundEngine.playPortalWarp();
    setPortalTransition({
      active: true,
      direction: 'returning',
    });

    setTimeout(() => {
      setCurrentScreen('space-base');
      setPortalTransition(null);
    }, 900);
  };

  /** Complete mission, warp back to Space Base, and animate Star Fuel pouring into the ship */
  const handleCompleteMission = (earnedFuel: number) => {
    soundEngine.playPortalWarp();
    setPortalTransition({
      active: true,
      direction: 'returning',
    });

    setTimeout(() => {
      setCurrentScreen('space-base');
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
            setMapInitialTab('map');
            setIsMapOpen(true);
          }, 900);
        }
      }, 220);
    }, 1000);
  };

  const handleResetGame = () => {
    setFuel(missionDB.initialFuel);
    setCompletedMissionIds([]);
    setIsCharging(false);
    setIsMapOpen(false);
  };

  return (
    <div className="min-h-screen w-full bg-[#131527] flex flex-col lg:flex-row items-center justify-center lg:gap-4 sm:p-4">
      {/* Global SVG Watercolor & Pencil Filters */}
      <WatercolorFilters />

      {/* 3D Storybook Diorama Frame */}
      <main
        className={`relative w-full ${
          isEditMode ? 'h-[50dvh] lg:h-[92dvh]' : 'h-[100dvh] sm:h-[92dvh]'
        } sm:max-h-[860px] sm:max-w-[445px] bg-gradient-to-b from-[#1A1833] via-[#222042] to-[#2B264D] sm:rounded-[42px] sm:border-[6px] sm:border-[#FBF5E8]/85 sm:shadow-[0_24px_70px_rgba(8,6,20,0.85)] flex flex-col overflow-hidden transition-all`}
      >
        {/* Cold-Press Watercolor Paper Grain Overlay */}
        <PaperTextureOverlay />

        {/* Visual Icon-First 3D Star Fuel Bar (with Integrated Home, Map & Level Editor Toggle) */}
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
          showHomeButton={currentScreen === 'mission-room'}
          onBackToBase={handleBackToBase}
          isEditMode={isEditMode}
          onToggleEditMode={() => setIsEditMode((prev) => !prev)}
        />

        {/* Active Screen: Space Base, 3 Built-in Missions, or Unlimited Custom Scenes (4th, 5th, 6th...) */}
        {currentScreen === 'space-base' ? (
          <SpaceBaseScreen
            alienName={missionDB.alienName}
            shipName={missionDB.shipName}
            fuel={fuel}
            maxFuel={missionDB.maxFuel}
            missions={missionDB.missions}
            completedMissionIds={completedMissionIds}
            isCharging={isCharging}
            lastAddedFuel={lastAddedFuel}
            onSelectMission={handleSelectMission}
            onOpenMap={handleOpenMap}
            onResetGame={handleResetGame}
            isEditMode={isEditMode}
            selectedNodeId={selectedNodeId}
            onSelectNode={(id) => setSelectedNodeId(id)}
          />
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
        ) : (
          <CustomSceneMission
            sceneId={activeMission.id}
            onCompleteMission={handleCompleteMission}
            isEditMode={isEditMode}
            selectedNodeId={selectedNodeId}
            onSelectNode={(id) => setSelectedNodeId(id)}
          />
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
