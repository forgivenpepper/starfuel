import React, { useEffect, useState } from 'react';
import {
  EditableSceneId,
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
 * Playable Mission Engine for Any User-Created Custom Scene (4th, 5th, 6th... Level!)
 * Supports full atmosphere lighting, background zoom/pan/blur, 3-stage progression,
 * custom object animations, flip, opacity, sound effects, and Zumi voice lines!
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
  const [showPraise, setShowPraise] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const atm = sceneDef.atmosphere;
  const bgVisual = getSceneBackgroundStyle(atm);

  // All interactive task items in this custom scene
  const taskNodes = Object.values(nodes).filter(
    (n) =>
      n.id !== 'story-book-prop' &&
      n.visible !== false &&
      (n.isInteractiveTask || n.isCustomProp)
  );
  const totalTasks = Math.max(1, taskNodes.length);
  const doneCount = completedTaskIds.filter((id) =>
    taskNodes.some((n) => n.id === id)
  ).length;

  useEffect(() => {
    setCompletedTaskIds([]);
    setShowVictoryModal(false);
    soundEngine.speakTurkish(
      sceneDef.introVoice ||
        `${sceneDef.title} bölümüne hoş geldin! Odadaki masal kitabına dokunup masalı dinleyebilir, parlayan eşyalara dokunarak yıldız yakıtı kazanabilirsin!`
    );
  }, [sceneId, sceneDef.title, sceneDef.introVoice]);

  const handleTapTaskNode = (
    nodeId: string,
    label: string,
    voiceHint?: string,
    sfx?: Parameters<typeof playNodeSoundEffect>[0]
  ) => {
    if (isEditMode) return;
    if (completedTaskIds.includes(nodeId)) return;

    const next = [...completedTaskIds, nodeId];
    setCompletedTaskIds(next);
    setShowPraise(true);
    playNodeSoundEffect(sfx || 'drop');
    soundEngine.speakTurkish(voiceHint || `Harika! ${label} tamamlandı!`);

    setTimeout(() => setShowPraise(false), 700);

    if (next.length >= taskNodes.length && taskNodes.length > 0) {
      setTimeout(() => {
        soundEngine.playMissionComplete();
        soundEngine.speakTurkish(
          sceneDef.victoryVoice ||
            `Yaşasın! ${sceneDef.title} görevini başarıyla tamamladın ve ${sceneDef.fuelReward} yıldız yakıtı kazandık!`
        );
        setShowVictoryModal(true);
      }, 550);
    }
  };

  const nextTask = taskNodes.find((n) => !completedTaskIds.includes(n.id));

  return (
    <div className="relative flex-1 flex flex-col px-3 pb-3 pt-1 overflow-hidden select-none">
      <div className="relative flex-1 soft-3d-card border-[4px] border-[#FFFDF8] overflow-hidden bg-[#3B2E4A] flex flex-col justify-between">
        {/* Custom Scene Background Image with Camera Zoom/Pan/Filter & Ambient Lighting */}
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

        {/* Top Zumi Guide & Progress Bar */}
        {atm?.showZumiGuide !== false ? (
          <div className="relative z-30 flex flex-col gap-1">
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
                    nextTask.voiceHint ||
                      `Şimdi sahnedeki ${nextTask.label.replace(' (Görev)', '')} çizimine dokunalım!`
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
          </div>
        ) : (
          <div />
        )}

        {/* Interactive Fairy-Tale Book Trigger in the Room */}
        <RoomStoryBookTrigger sceneId={sceneId} isEditMode={isEditMode} />

        {/* Interactive Task Objects in the Custom Scene */}
        {taskNodes.map((node) => {
          const isDone = completedTaskIds.includes(node.id);
          if (isDone && !isEditMode) return null;
          const { style, animClass } = getNodeVisualStyle(node);

          return (
            <button
              key={node.id}
              type="button"
              onClick={() =>
                handleTapTaskNode(node.id, node.label, node.voiceHint, node.soundEffect)
              }
              style={{
                ...style,
                width: `${node.size + 8}px`,
                height: `${node.size + 8}px`,
              }}
              className="absolute rounded-full flex flex-col items-center justify-center hover:scale-110 active:scale-90 toy-3d-shadow cursor-pointer transition"
              aria-label={node.label}
            >
              <img
                src={node.sprite}
                alt={node.label}
                draggable={false}
                style={{ width: `${node.size}px`, height: `${node.size}px` }}
                className={`object-contain ${animClass}`}
              />
              {node.badgeText ? (
                <div className="-mt-1.5 px-1.5 py-0.5 rounded-full bg-[#FFF9ED] border border-[#E5A232] shadow-sm text-[9px] font-black text-[#5C3D1E] whitespace-nowrap">
                  {node.badgeText}
                </div>
              ) : (
                <div className="-mt-1.5 px-1.5 py-0.5 rounded-full bg-[#FFF9ED] border border-[#E5A232] shadow-sm flex items-center gap-0.5 animate-bounce">
                  <Star3DIcon className="w-3 h-3" />
                </div>
              )}
            </button>
          );
        })}

        {/* Non-task decorative custom props */}
        <CustomScenePropsLayer sceneId={sceneId} isEditMode={isEditMode} />

        {/* Bottom Progress Strip */}
        {atm?.showBottomBar !== false ? (
          <div className="relative z-20 px-3 pb-2.5 pt-1.5 bg-gradient-to-t from-[#1F162B]/75 to-transparent flex items-center justify-center">
            <div className="soft-3d-pill bg-[#FFF9ED]/95 border-2 border-[#E2C285] px-4 py-1.5 flex items-center gap-2 shadow-lg">
              <span className="text-xs font-black text-[#5C3D1E]">{sceneDef.title}</span>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalTasks }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`transition-transform ${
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

      {/* VICTORY MODAL */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-[#FFF9ED] border-4 border-[#E5C278] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
            <div className="flex items-center justify-center gap-3 mb-1 z-10">
              <Star3DIcon className="w-10 h-10 animate-bounce" />
              <Star3DIcon className="w-13 h-13 animate-pulse" />
              <Star3DIcon className="w-10 h-10 animate-bounce" />
            </div>
            <div className="my-2 z-10">
              <AlienCharacter mood="cheering" className="w-32 h-32" />
            </div>
            <div className="w-full soft-3d-pill bg-[#E8F8EF] border-2 border-[#8AD1B0] px-4 py-2.5 mb-5 z-10 flex items-center justify-center gap-3">
              <Star3DIcon className="w-8 h-8 animate-spin" />
              <span className="text-xl font-black text-[#2A5C45]">➜</span>
              <Rocket3DIcon className="w-9 h-9 animate-bounce" />
            </div>
            <button
              type="button"
              onClick={() => onCompleteMission(sceneDef.fuelReward)}
              className="z-10 w-full py-4 px-6 soft-3d-pill bg-gradient-to-b from-[#FFF3B0] via-[#FAD066] to-[#E59838] border-[3px] border-[#3E3242] text-[#3E2C18] font-black text-2xl flex items-center justify-center gap-3 hover:brightness-105 active:scale-95 transition"
            >
              <Rocket3DIcon className="w-8 h-8" />
              <Star3DIcon className="w-8 h-8" />
              <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                <path d="M7 5.5v13l11-6.5-11-6.5z" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
