import React, { useEffect, useMemo, useState } from 'react';
import {
  EditableSceneId,
  SceneNodeConfig,
  getNodeVisualStyle,
  getSceneBackgroundStyle,
  useSceneLayout,
} from '../utils/sceneLayoutStore';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { Rocket3DIcon, Star3DIcon } from './illustrations/StorybookIcons';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { RoomStoryBookTrigger } from './RoomStoryBookletModal';
import {
  CustomScenePropsLayer,
  SceneEditorCanvasOverlay,
  playNodeSoundEffect,
} from './LevelDesignStudio';
import { soundEngine } from '../utils/soundEngine';

interface CustomSceneMissionProps {
  sceneId: EditableSceneId;
  onCompleteMission: (earnedFuel: number) => void;
  isEditMode?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
}

/**
 * Rich 3-Stage Playable Mission Engine for Galaxy Levels & User-Created Custom Scenes!
 * Supports:
 * - Automatic 3-Stage Progression Ribbon (Stage 1 -> Stage 2 -> Stage 3)
 * - Healthy-choice / Decoy item gentle feedback (wiggle + Zumi voice hint)
 * - Sparkle burst animations & collected-items bottom mission tray
 * - Full atmosphere lighting, background framing, Zumi narration & room storybook!
 */
export const CustomSceneMission: React.FC<CustomSceneMissionProps> = ({
  sceneId,
  onCompleteMission,
  isEditMode = false,
  selectedNodeId = null,
  onSelectNode,
}) => {
  const { nodes, sceneDef } = useSceneLayout(sceneId);
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([]);
  const [currentStage, setCurrentStage] = useState<1 | 2 | 3>(1);
  const [stageBanner, setStageBanner] = useState<string | null>(null);
  const [shakingNodeId, setShakingNodeId] = useState<string | null>(null);
  const [sparkleBurst, setSparkleBurst] = useState<{ id: number; x: number; y: number } | null>(null);
  const [showPraise, setShowPraise] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const atm = sceneDef.atmosphere;
  const bgVisual = getSceneBackgroundStyle(atm);

  // Separate real required tasks vs optional decoy items
  const allInteractiveNodes = useMemo(
    () =>
      Object.values(nodes).filter(
        (n) =>
          n.id !== 'story-book-prop' &&
          n.visible !== false &&
          (n.isInteractiveTask || (n.isCustomProp && n.isInteractiveTask !== false))
      ),
    [nodes]
  );

  const requiredTaskNodes = useMemo(
    () => allInteractiveNodes.filter((n) => !n.isDecoy),
    [allInteractiveNodes]
  );

  // Determine which stages exist in this scene
  const distinctStages = useMemo(() => {
    const stageSet = new Set<1 | 2 | 3>();
    requiredTaskNodes.forEach((n) => {
      stageSet.add((n.stage as 1 | 2 | 3) || 1);
    });
    const sorted = Array.from(stageSet).sort((a, b) => a - b);
    return sorted.length > 0 ? sorted : ([1] as (1 | 2 | 3)[]);
  }, [requiredTaskNodes]);

  const hasMultiStage = distinctStages.length > 1;

  const totalTasks = Math.max(1, requiredTaskNodes.length);
  const doneCount = completedTaskIds.filter((id) =>
    requiredTaskNodes.some((n) => n.id === id)
  ).length;

  // Reset state whenever sceneId changes
  useEffect(() => {
    setCompletedTaskIds([]);
    setCurrentStage(distinctStages[0] || 1);
    setStageBanner(null);
    setShakingNodeId(null);
    setShowVictoryModal(false);
    soundEngine.speakTurkish(
      sceneDef.introVoice ||
        `${sceneDef.title} bölümüne hoş geldin! Parlayan eşyalara dokunarak yıldız yakıtı kazanabilirsin!`
    );
    return () => {
      soundEngine.stopNarration();
    };
  }, [sceneId]);

  const stageLabelFor = (s: 1 | 2 | 3) => {
    if (s === 1) return sceneDef.stage1Label || '1. Aşama';
    if (s === 2) return sceneDef.stage2Label || '2. Aşama';
    return sceneDef.stage3Label || '3. Aşama';
  };

  // Nodes currently visible on canvas
  const visibleInteractiveNodes = useMemo(() => {
    if (isEditMode) return allInteractiveNodes;
    if (!hasMultiStage) return allInteractiveNodes;
    return allInteractiveNodes.filter((n) => ((n.stage as 1 | 2 | 3) || 1) === currentStage);
  }, [allInteractiveNodes, isEditMode, hasMultiStage, currentStage]);

  const activeStageRequiredNodes = useMemo(
    () =>
      requiredTaskNodes.filter((n) =>
        hasMultiStage ? ((n.stage as 1 | 2 | 3) || 1) === currentStage : true
      ),
    [requiredTaskNodes, hasMultiStage, currentStage]
  );

  const nextTask =
    activeStageRequiredNodes.find((n) => !completedTaskIds.includes(n.id)) ||
    requiredTaskNodes.find((n) => !completedTaskIds.includes(n.id));

  const collectedNodes = useMemo(
    () =>
      completedTaskIds
        .map((id) => requiredTaskNodes.find((n) => n.id === id))
        .filter((n): n is SceneNodeConfig => Boolean(n)),
    [completedTaskIds, requiredTaskNodes]
  );

  const handleTapTaskNode = (node: SceneNodeConfig) => {
    if (isEditMode) return;

    // Gentle educational feedback for decoy items (e.g., sugary soda/lollipop)
    if (node.isDecoy) {
      playNodeSoundEffect('bounce');
      setShakingNodeId(node.id);
      setTimeout(() => setShakingNodeId(null), 650);
      soundEngine.speakTurkish(
        node.voiceHint || 'Bu bugün listemizde yok, parlayan sağlıklı eşyalara dokunalım!'
      );
      return;
    }

    if (completedTaskIds.includes(node.id)) return;

    const next = [...completedTaskIds, node.id];
    setCompletedTaskIds(next);
    setShowPraise(true);
    setSparkleBurst({ id: Date.now(), x: node.x, y: node.y });
    playNodeSoundEffect(node.soundEffect || 'drop');
    soundEngine.speakTurkish(node.voiceHint || `Harika! ${node.label} tamamlandı!`);

    setTimeout(() => setShowPraise(false), 750);
    setTimeout(() => setSparkleBurst(null), 700);

    // Check if the entire mission is done
    const allRequiredDone = requiredTaskNodes.every((n) => next.includes(n.id));
    if (allRequiredDone && requiredTaskNodes.length > 0) {
      setTimeout(() => {
        soundEngine.playMissionComplete();
        soundEngine.speakTurkish(
          sceneDef.victoryVoice ||
            `Yaşasın! ${sceneDef.title} görevini başarıyla tamamladın ve ${sceneDef.fuelReward} yıldız yakıtı kazandık!`
        );
        setShowVictoryModal(true);
      }, 600);
      return;
    }

    // Check if current stage is complete and advance to next stage
    if (hasMultiStage) {
      const stageDone = activeStageRequiredNodes.every((n) => next.includes(n.id));
      if (stageDone) {
        const curIdx = distinctStages.indexOf(currentStage);
        const nextStage = distinctStages[curIdx + 1];
        if (nextStage) {
          setTimeout(() => {
            soundEngine.playSparkleAction();
            setCurrentStage(nextStage);
            const label = stageLabelFor(nextStage);
            setStageBanner(`✨ ${label}`);
            setTimeout(() => setStageBanner(null), 1900);
          }, 650);
        }
      }
    }
  };

  return (
    <div className="relative flex-1 flex flex-col px-3 pb-3 pt-1 overflow-hidden select-none">
      <div className="relative flex-1 soft-3d-card border-[4px] border-[#FFFDF8] overflow-hidden bg-[#3B2E4A] flex flex-col justify-between">
        {/* Scene Background Image with Camera Zoom/Pan/Filter & Ambient Lighting */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={sceneDef.backgroundUrl || '/assets/bedroom-3d.jpg'}
            alt={sceneDef.title}
            style={bgVisual.imgStyle}
            className="w-full h-full object-center transition-all duration-300"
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
        </div>

        {/* Top Zumi Guide + 3-Stage Progress Ribbon */}
        <div className="relative z-30 flex flex-col gap-1">
          {atm?.showZumiGuide !== false && (
            <ZumiMissionGuide
              mood={showPraise ? 'cheering' : 'normal'}
              progressLabel={`${doneCount}/${totalTasks}`}
              voiceText={
                sceneDef.introVoice ||
                `${sceneDef.title} içindeki eşyalara dokunarak yıldız yakıtı toplayalım!`
              }
              onAskHint={() => {
                if (nextTask) {
                  soundEngine.speakTurkish(
                    nextTask.voiceHint
                      ? `Şimdi ${nextTask.label} çizimine dokunalım!`
                      : `Şimdi sahnedeki ${nextTask.label.replace(' (Görev)', '')} çizimine dokunalım!`
                  );
                } else {
                  soundEngine.speakTurkish('Harikasın! Tüm görevleri tamamladın!');
                }
              }}
              visualBubble={
                nextTask ? (
                  <div className="flex items-center gap-1.5">
                    <img
                      src={nextTask.sprite}
                      alt={nextTask.label}
                      className="w-7 h-7 object-contain"
                    />
                    <span className="text-xs font-black text-[#C27A32]">➜</span>
                    <Star3DIcon className="w-5 h-5 animate-spin" />
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <Star3DIcon className="w-6 h-6 animate-bounce" />
                    <Star3DIcon className="w-7 h-7 animate-pulse" />
                  </div>
                )
              }
            />
          )}

          {/* 3-Stage Ribbon Bar (Solid White) */}
          {hasMultiStage && atm?.showStageBar !== false && (
            <div className="mx-2.5 flex items-center justify-center gap-1 bg-white border-2 border-[#E8C882] rounded-full px-2 py-1 shadow-md">
              {distinctStages.map((s, idx) => {
                const isActive = s === currentStage;
                const isPast = distinctStages.indexOf(currentStage) > idx || showVictoryModal;
                return (
                  <React.Fragment key={s}>
                    <div
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black transition-all flex items-center gap-1 ${
                        isPast
                          ? 'bg-[#DDF7E8] text-[#235C40] border border-[#68C496]'
                          : isActive
                          ? 'bg-gradient-to-b from-[#FFF3B0] to-[#F5C156] text-[#4A2E10] border border-[#C98A28] scale-105 shadow-sm'
                          : 'bg-[#EFE6D5] text-[#8E7B68] opacity-75'
                      }`}
                    >
                      <span>{isPast ? '✓' : `${idx + 1}.`}</span>
                      <span className="truncate max-w-[78px]">
                        {stageLabelFor(s).replace(/^\d+\.\s*/, '')}
                      </span>
                    </div>
                    {idx < distinctStages.length - 1 && (
                      <span className="text-[10px] font-black text-[#C29C63]">➜</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>

        {/* Stage Transition Celebration Banner */}
        {stageBanner && (
          <div className="pointer-events-none absolute inset-x-0 top-28 z-40 flex justify-center animate-bounce">
            <div className="soft-3d-pill bg-gradient-to-b from-[#FFF6C8] to-[#FAD066] border-[3px] border-[#3E3242] px-5 py-2 shadow-2xl flex items-center gap-2">
              <Star3DIcon className="w-6 h-6 animate-spin" />
              <span className="text-sm font-black text-[#3E2C18]">{stageBanner}</span>
            </div>
          </div>
        )}

        {/* Sparkle Burst Feedback at Tapped Coordinates */}
        {sparkleBurst && (
          <div
            key={sparkleBurst.id}
            style={{
              left: `${sparkleBurst.x}%`,
              top: `${sparkleBurst.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute z-40 flex items-center justify-center"
          >
            <div className="w-16 h-16 rounded-full bg-[#FFE07D]/55 blur-md animate-ping" />
            <Star3DIcon className="absolute w-10 h-10 animate-bounce" />
          </div>
        )}

        {/* Interactive Fairy-Tale Book Trigger in the Room */}
        <RoomStoryBookTrigger sceneId={sceneId} isEditMode={isEditMode} />

        {/* Interactive Task Objects (and optional Decoys) in the Active Stage */}
        {visibleInteractiveNodes.map((node) => {
          const isDone = completedTaskIds.includes(node.id);
          if (isDone && !isEditMode) return null;
          const { style, animClass } = getNodeVisualStyle(node);
          const isShaking = shakingNodeId === node.id;

          return (
            <button
              key={node.id}
              type="button"
              onClick={() => handleTapTaskNode(node)}
              style={{
                ...style,
                width: `${node.size + 12}px`,
                height: `${node.size + 12}px`,
              }}
              className={`absolute rounded-full flex flex-col items-center justify-center hover:scale-110 active:scale-90 toy-3d-shadow cursor-pointer transition ${
                isShaking ? 'animate-wiggle' : ''
              }`}
              aria-label={node.label}
            >
              {/* Soft golden beckoning halo for real task items */}
              {!node.isDecoy && (
                <div className="pointer-events-none absolute inset-0 rounded-full bg-[#FFE07D]/30 blur-sm animate-pulse" />
              )}

              <img
                src={node.sprite}
                alt={node.label}
                draggable={false}
                style={{ width: `${node.size}px`, height: `${node.size}px` }}
                className={`relative z-10 object-contain ${animClass}`}
              />
              {node.badgeText ? (
                <div
                  className={`relative z-10 -mt-1.5 px-2 py-0.5 rounded-full border shadow-sm text-[9px] font-black whitespace-nowrap ${
                    node.isDecoy
                      ? 'bg-[#FCE7F3] border-[#F472B6] text-[#831843]'
                      : 'bg-[#FFF9ED] border-[#E5A232] text-[#5C3D1E]'
                  }`}
                >
                  {node.badgeText}
                </div>
              ) : (
                <div className="relative z-10 -mt-1.5 px-1.5 py-0.5 rounded-full bg-[#FFF9ED] border border-[#E5A232] shadow-sm flex items-center gap-0.5 animate-bounce">
                  <Star3DIcon className="w-3 h-3" />
                </div>
              )}
            </button>
          );
        })}

        {/* Non-task decorative custom props */}
        <CustomScenePropsLayer sceneId={sceneId} isEditMode={isEditMode} />

        {/* Bottom Collected Tray & Star Progress Strip */}
        {atm?.showBottomBar !== false ? (
          <div className="relative z-20 px-3 pb-2.5 pt-1.5 bg-gradient-to-t from-[#1F162B]/80 via-[#1F162B]/40 to-transparent flex flex-col items-center gap-1.5">
            {collectedNodes.length > 0 && (
              <div className="flex items-center justify-center gap-1 bg-white border-2 border-[#E8C882] rounded-2xl px-2.5 py-1 shadow-md max-w-full overflow-x-auto">
                {collectedNodes.map((item) => (
                  <div
                    key={item.id}
                    className="w-8 h-8 rounded-xl bg-[#E8F8EF] border border-[#8AD1B0] flex items-center justify-center shrink-0 animate-pop-in"
                    title={item.label}
                  >
                    <img
                      src={item.sprite}
                      alt={item.label}
                      className="w-6 h-6 object-contain"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="soft-3d-pill bg-white border-2 border-[#E8C882] px-4 py-1.5 flex items-center gap-2 shadow-lg">
              <span className="text-xs font-black text-[#5C3D1E] max-w-[165px] truncate">
                {sceneDef.title}
              </span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: totalTasks }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`transition-transform duration-300 ${
                      idx < doneCount ? 'scale-110' : 'opacity-25 grayscale'
                    }`}
                  >
                    <Star3DIcon className="w-4 h-4" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div />
        )}

        {/* Direct Canvas Drag & Resize Overlay when Edit Mode is Active */}
        {isEditMode && onSelectNode && (
          <SceneEditorCanvasOverlay
            sceneId={sceneId}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
          />
        )}
      </div>

      {/* VICTORY MODAL (Solid Pure White Card) */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-white border-4 border-[#F0C869] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
            <div className="flex items-center justify-center gap-3 mb-1 z-10">
              <Star3DIcon className="w-10 h-10 animate-bounce" />
              <Star3DIcon className="w-13 h-13 animate-pulse" />
              <Star3DIcon className="w-10 h-10 animate-bounce" />
            </div>
            <h3 className="z-10 text-lg font-black text-[#4A3219] mt-1">{sceneDef.title}</h3>
            <div className="my-2 z-10">
              <AlienCharacter mood="cheering" className="w-32 h-32" />
            </div>
            <div className="w-full soft-3d-pill bg-[#E8F8EF] border-2 border-[#8AD1B0] px-4 py-2.5 mb-5 z-10 flex items-center justify-center gap-3">
              <Star3DIcon className="w-8 h-8 animate-spin" />
              <span className="text-lg font-black text-[#2A5C45]">+{sceneDef.fuelReward}</span>
              <span className="text-xl font-black text-[#2A5C45]">➜</span>
              <Rocket3DIcon className="w-9 h-9 animate-bounce" />
            </div>
            <button
              type="button"
              onClick={() => onCompleteMission(sceneDef.fuelReward)}
              className="z-10 w-full py-4 px-6 soft-3d-pill bg-gradient-to-b from-[#FFF3B0] via-[#FAD066] to-[#E59838] border-[3px] border-[#3E3242] text-[#3E2C18] font-black text-xl flex items-center justify-center gap-3 hover:brightness-105 active:scale-95 transition"
            >
              <Rocket3DIcon className="w-8 h-8" />
              <span>Devam Et</span>
              <svg viewBox="0 0 24 24" className="w-7 h-7 fill-current">
                <path d="M7 5.5v13l11-6.5-11-6.5z" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
