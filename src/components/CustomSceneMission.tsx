import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  SceneEditorCanvasOverlay,
  playNodeSoundEffect,
} from './LevelDesignStudio';
import { soundEngine } from '../utils/soundEngine';
import {
  computeDragTilt,
  flySpriteToTarget,
  spawnSparkleBurstAt,
} from '../utils/dragFlight';

interface CustomSceneMissionProps {
  sceneId: EditableSceneId;
  onCompleteMission: (earnedFuel: number) => void;
  isEditMode?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
}

interface CustomDragState {
  node: SceneNodeConfig;
  pointerId: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  lastX: number;
  tilt: number;
}

/**
 * Rich 3-Stage Playable Mission Engine for Galaxy Levels & User-Created Custom Scenes!
 * Supports:
 * - Full 60fps Pointer Drag-and-Drop onto BOTH scene containers (basket/bookshelf) & bottom drop tray!
 * - Smooth parabolic Bezier fly-to-target animation on tap or drop (child-friendly age 5-7)
 * - Uncropped 4:3 isometric room diorama framing for bedroom/market/kitchen levels
 * - Automatic 3-Stage Progression Ribbon (Stage 1 -> Stage 2 -> Stage 3)
 * - Healthy-choice / Decoy item gentle feedback (wiggle + Zumi voice hint)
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
  const [flyingTaskIds, setFlyingTaskIds] = useState<string[]>([]);
  const [currentStage, setCurrentStage] = useState<1 | 2 | 3>(1);
  const [stageBanner, setStageBanner] = useState<string | null>(null);
  const [shakingNodeId, setShakingNodeId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<CustomDragState | null>(null);
  const [hoveredTargetId, setHoveredTargetId] = useState<string | null>(null);
  const [celebratingTray, setCelebratingTray] = useState<boolean>(false);
  const [showPraise, setShowPraise] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const dropTrayRef = useRef<HTMLDivElement | null>(null);
  const decorTargetRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const nodeButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const atm = sceneDef.atmosphere;
  const bgVisual = getSceneBackgroundStyle(atm);
  const bgUrl = sceneDef.backgroundUrl || '/assets/bedroom-3d.jpg';

  // Separate real required tasks, optional decoys, and decorative container props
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

  const decorativeNodes = useMemo(
    () =>
      Object.values(nodes).filter(
        (n) =>
          n.id !== 'story-book-prop' &&
          n.visible !== false &&
          n.isCustomProp &&
          n.isInteractiveTask === false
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
    setFlyingTaskIds([]);
    setCurrentStage(distinctStages[0] || 1);
    setStageBanner(null);
    setShakingNodeId(null);
    setDragState(null);
    setHoveredTargetId(null);
    setCelebratingTray(false);
    setShowVictoryModal(false);
    soundEngine.speakTurkish(
      sceneDef.introVoice ||
        `${sceneDef.title} bölümüne hoş geldin! Parlayan eşyaları sepete sürükleyerek veya dokunarak yıldız yakıtı kazanabilirsin!`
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

  // Hit-test both decorative scene containers (basket/bookshelf) AND the bottom drop tray
  const findDropTargetAtPoint = (clientX: number, clientY: number): string | null => {
    const pad = 34;

    for (const decor of decorativeNodes) {
      const el = decorTargetRefs.current[decor.id];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      ) {
        return decor.id;
      }
    }

    const trayEl = dropTrayRef.current;
    if (trayEl) {
      const rect = trayEl.getBoundingClientRect();
      if (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      ) {
        return 'bottom-tray';
      }
    }

    return null;
  };

  const getTargetRectById = (targetId: string | null): DOMRect | null => {
    if (targetId && targetId !== 'bottom-tray') {
      const decorEl = decorTargetRefs.current[targetId];
      if (decorEl) return decorEl.getBoundingClientRect();
    }
    if (dropTrayRef.current) {
      return dropTrayRef.current.getBoundingClientRect();
    }
    if (decorativeNodes.length > 0) {
      const firstDecor = decorTargetRefs.current[decorativeNodes[0].id];
      if (firstDecor) return firstDecor.getBoundingClientRect();
    }
    return null;
  };

  const completeTaskNode = (
    node: SceneNodeConfig,
    sourceRect?: DOMRect | null,
    explicitTargetId?: string | null
  ) => {
    if (isEditMode) return;

    // Gentle educational feedback for decoy items (e.g., sugary soda/lollipop)
    if (node.isDecoy) {
      playNodeSoundEffect('bounce');
      setShakingNodeId(node.id);
      setTimeout(() => setShakingNodeId(null), 650);
      soundEngine.speakTurkish(
        node.voiceHint || 'Bu bugün listemizde yok, parlayan sağlıklı eşyaları seçelim!'
      );
      return;
    }

    if (completedTaskIds.includes(node.id) || flyingTaskIds.includes(node.id)) return;

    const fromRect = sourceRect || nodeButtonRefs.current[node.id]?.getBoundingClientRect() || null;
    // Prefer explicit drop target, otherwise first decorative container in scene, otherwise bottom tray
    const preferredTargetId =
      explicitTargetId || (decorativeNodes.length > 0 ? decorativeNodes[0].id : 'bottom-tray');
    const toRect = getTargetRectById(preferredTargetId);

    const finalize = () => {
      setFlyingTaskIds((prev) => prev.filter((id) => id !== node.id));
      setCompletedTaskIds((prev) => {
        if (prev.includes(node.id)) return prev;
        const next = [...prev, node.id];
        setShowPraise(true);
        setCelebratingTray(true);
        playNodeSoundEffect(node.soundEffect || 'drop');
        soundEngine.speakTurkish(node.voiceHint || `Harika! ${node.label} tamamlandı!`);

        setTimeout(() => setShowPraise(false), 750);
        setTimeout(() => setCelebratingTray(false), 620);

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
          }, 560);
          return next;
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
              }, 600);
            }
          }
        }

        return next;
      });
    };

    if (fromRect && toRect) {
      setFlyingTaskIds((prev) => [...prev, node.id]);
      flySpriteToTarget({
        spriteUrl: node.sprite,
        fromRect,
        toRect,
        size: Math.max(58, Math.round(node.size * 1.38)),
        durationMs: 390,
        onArrive: finalize,
      });
    } else {
      if (fromRect) {
        spawnSparkleBurstAt(fromRect.left + fromRect.width / 2, fromRect.top + fromRect.height / 2);
      }
      finalize();
    }
  };

  const handlePointerDownTask = (
    e: React.PointerEvent<HTMLButtonElement>,
    node: SceneNodeConfig
  ) => {
    if (isEditMode || completedTaskIds.includes(node.id) || flyingTaskIds.includes(node.id)) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if pointer capture unavailable
    }

    soundEngine.playPickup();
    setDragState({
      node,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      lastX: e.clientX,
      tilt: 0,
    });
  };

  const handlePointerMoveTask = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    e.preventDefault();

    const target = findDropTargetAtPoint(e.clientX, e.clientY);
    setHoveredTargetId(target);
    setDragState((prev) => {
      if (!prev) return null;
      const stepDx = e.clientX - prev.lastX;
      return {
        ...prev,
        currentX: e.clientX,
        currentY: e.clientY,
        lastX: e.clientX,
        tilt: computeDragTilt(stepDx, prev.tilt),
      };
    });
  };

  const handlePointerUpTask = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    e.preventDefault();

    const movedDistance = Math.hypot(
      e.clientX - dragState.startX,
      e.clientY - dragState.startY
    );
    const targetId = findDropTargetAtPoint(e.clientX, e.clientY);
    const releaseRect = e.currentTarget.getBoundingClientRect();
    const droppedNode = dragState.node;

    setHoveredTargetId(null);
    setDragState(null);

    if (targetId) {
      completeTaskNode(droppedNode, releaseRect, targetId);
    } else if (movedDistance < 18) {
      // Friendly tap-to-collect (flies smoothly into basket/shelf/tray!)
      completeTaskNode(droppedNode, releaseRect, null);
    } else {
      // Smooth spring back to origin with gentle audio cue
      soundEngine.playGentleBounce();
    }
  };

  const renderStageNodes = () => (
    <>
      {/* Interactive Fairy-Tale Book Trigger in the Room */}
      <RoomStoryBookTrigger sceneId={sceneId} isEditMode={isEditMode} />

      {/* Decorative Container Targets (e.g. Laundry Basket, Wooden Bookshelf, Picnic Basket — Enlarged!) */}
      {decorativeNodes.map((decor) => {
        const { style, animClass } = getNodeVisualStyle(decor);
        const isHovered = hoveredTargetId === decor.id;
        const decorSize = Math.round(decor.size * 1.65);
        return (
          <div
            key={decor.id}
            ref={(el) => {
              decorTargetRefs.current[decor.id] = el;
            }}
            style={{
              ...style,
              filter: undefined,
              zIndex: isHovered ? 28 : (style.zIndex ?? 15),
              width: `${decorSize}px`,
              height: `${decorSize}px`,
              transform: `${style.transform || 'translate(-50%, -50%)'}${
                isHovered ? ' scale(1.18)' : ''
              }`,
            }}
            className="absolute flex flex-col items-center justify-center select-none pointer-events-none transition-spring"
          >
            <img
              src={decor.sprite}
              alt={decor.label}
              draggable={false}
              className={`relative z-10 w-full h-full object-contain ${
                isHovered ? 'asset-sparkle-glow-active' : 'asset-sparkle-glow-soft'
              } ${animClass}`}
            />
          </div>
        );
      })}

      {/* Interactive Draggable + Tappable Task Objects (and optional Decoys) in the Active Stage */}
      {visibleInteractiveNodes.map((node) => {
        const isDone = completedTaskIds.includes(node.id);
        const isFlying = flyingTaskIds.includes(node.id);
        if ((isDone || isFlying) && !isEditMode) return null;

        const isDraggingThis = dragState?.node.id === node.id;
        const deltaX = isDraggingThis ? dragState.currentX - dragState.startX : 0;
        const deltaY = isDraggingThis ? dragState.currentY - dragState.startY : 0;
        const dragTilt = isDraggingThis ? dragState.tilt : 0;

        const { style, animClass } = getNodeVisualStyle(node);
        const isShaking = shakingNodeId === node.id;
        const isStoryBookSprite = node.sprite.includes('storybook');
        const spriteSize = Math.round(node.size * 1.38);

        return (
          <button
            key={node.id}
            ref={(el) => {
              nodeButtonRefs.current[node.id] = el;
            }}
            type="button"
            onPointerDown={(e) => handlePointerDownTask(e, node)}
            onPointerMove={handlePointerMoveTask}
            onPointerUp={handlePointerUpTask}
            onPointerCancel={handlePointerUpTask}
            style={{
              ...style,
              filter: undefined,
              zIndex: isDraggingThis ? 90 : (style.zIndex ?? 22),
              width: `${spriteSize + 12}px`,
              height: `${spriteSize + 12}px`,
              willChange: isDraggingThis ? 'transform' : undefined,
              transform: isDraggingThis
                ? `translate3d(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px), 0) scale(1.24) rotate(${dragTilt.toFixed(1)}deg)`
                : style.transform,
              touchAction: 'none',
            }}
            className={`absolute flex flex-col items-center justify-center focus:outline-none ${
              isDraggingThis
                ? 'cursor-grabbing transition-none'
                : 'cursor-grab hover:scale-110 active:scale-95 transition-spring'
            }`}
            aria-label={node.label}
          >
            {isStoryBookSprite && !isDraggingThis && <div className="storybook-fairy-aura" />}
            {!isDraggingThis && (
              <div className="pointer-events-none absolute bottom-1 w-[70%] h-2.5 rounded-full bg-[#2E1B10]/36 blur-[2px]" />
            )}
            {isStoryBookSprite && !isDraggingThis ? (
              <>
                <span
                  className="storybook-star-spark -top-1 -right-0.5"
                  style={{ animationDelay: '0s' }}
                />
                <span
                  className="storybook-star-spark top-2 -left-1.5 w-3 h-3"
                  style={{ animationDelay: '0.8s' }}
                />
                <span
                  className="storybook-star-spark bottom-0 right-0.5 w-3 h-3"
                  style={{ animationDelay: '1.5s' }}
                />
              </>
            ) : (
              !node.isDecoy &&
              !isDraggingThis && <span className="asset-twinkle-spark top-0.5 right-1" />
            )}

            <img
              src={node.sprite}
              alt={node.label}
              draggable={false}
              style={{ width: `${spriteSize}px`, height: `${spriteSize}px` }}
              className={`relative z-10 object-contain ${
                isDraggingThis
                  ? 'asset-sparkle-glow-active'
                  : isStoryBookSprite
                  ? 'storybook-magic-glow'
                  : node.isDecoy
                  ? 'asset-sparkle-glow-soft'
                  : 'asset-sparkle-glow'
              } ${isShaking ? 'animate-wiggle' : isDraggingThis ? '' : animClass}`}
            />
          </button>
        );
      })}

      {/* Direct Canvas Drag & Resize Overlay when Edit Mode is Active */}
      {isEditMode && onSelectNode && (
        <SceneEditorCanvasOverlay
          sceneId={sceneId}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
      )}
    </>
  );

  return (
    <div className="relative flex-1 flex flex-col px-3 pb-3 pt-1 overflow-hidden select-none">
      <div className="relative flex-1 soft-3d-card border-[4px] border-[#FFFDF8] overflow-hidden bg-[#3B2E4A] flex flex-col justify-between">
        {/* Full-Screen Vertical Scene Background with Camera Zoom/Pan/Filter & Ambient Lighting */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={bgUrl}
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
        </div>

        {/* Top Zumi Guide + 3-Stage Progress Ribbon */}
        <div className="relative z-20 flex flex-col gap-1 shrink-0">
          {atm?.showZumiGuide !== false && (
            <ZumiMissionGuide
              mood={showPraise ? 'cheering' : 'normal'}
              progressLabel={`${doneCount}/${totalTasks}`}
              voiceText={
                sceneDef.introVoice ||
                `${sceneDef.title} içindeki eşyaları sürükleyerek veya dokunarak yıldız yakıtı toplayalım!`
              }
              onAskHint={() => {
                if (nextTask) {
                  soundEngine.speakTurkish(
                    `Şimdi sahnedeki ${nextTask.label.replace(' (Görev)', '')} çizimini tutup sepete sürükleyelim ya da dokunalım!`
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

          {/* 3-Stage Ribbon Bar (Sculpted Storybook Ribbon) */}
          {hasMultiStage && atm?.showStageBar !== false && (
            <div className="mx-2.5 flex items-center justify-center gap-1 scene-stage-ribbon rounded-full px-2 py-1">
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

        {/* FULL-SCREEN INTERACTIVE STAGE NODES */}
        {renderStageNodes()}

        {/* Bottom Interactive Drop-Target Mission Basket & Star Progress Strip (Enlarged for Kids!) */}
        {atm?.showBottomBar !== false ? (
          <div className="relative z-20 shrink-0 px-2.5 pb-2.5 pt-2 bg-gradient-to-t from-[#1F162B]/80 via-[#1F162B]/40 to-transparent flex flex-col items-center gap-1.5">
            <div
              ref={dropTrayRef}
              className={`relative w-full min-h-[96px] rounded-[26px] bg-[#FFFDF8] border-[3px] px-3 py-2 flex items-center justify-between gap-2.5 transition-spring ${
                hoveredTargetId === 'bottom-tray'
                  ? 'scale-[1.04] -translate-y-1.5 border-[#7C4710] ring-4 ring-[#FAD47B] shadow-[0_14px_26px_rgba(250,212,123,0.85)]'
                  : celebratingTray
                  ? 'scale-[1.03] border-[#52AD82] shadow-[0_12px_22px_rgba(138,209,176,0.85)]'
                  : dragState
                  ? 'border-[#E5A232] ring-2 ring-[#FAD47B]/70'
                  : 'border-[#E5C278] scene-drop-pod'
              }`}
            >
              <div className="pointer-events-none absolute inset-1 rounded-[20px] border border-dashed border-[#EAD5AE]/80" />

              {/* Prominent Basket Illustration + Collected Items Strip */}
              <div className="relative z-10 flex items-center gap-2.5 min-w-0 flex-1 overflow-x-auto">
                <img
                  src={decorativeNodes[0]?.sprite || '/assets/sprites/shopping-basket.png'}
                  alt="Görev Sepeti"
                  draggable={false}
                  className="w-[74px] h-[74px] object-contain shrink-0 drop-shadow-[0_6px_10px_rgba(42,26,16,0.38)]"
                />
                {collectedNodes.length > 0 ? (
                  <div className="flex items-center flex-wrap gap-1.5">
                    {collectedNodes.map((item) => (
                      <div
                        key={item.id}
                        className="w-12 h-12 rounded-2xl bg-[#E8F8EF] border-2 border-[#8AD1B0] flex items-center justify-center shrink-0 animate-pop-in shadow-sm"
                        title={item.label}
                      >
                        <img
                          src={item.sprite}
                          alt={item.label}
                          className="w-10 h-10 object-contain"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="font-storybook text-[13.5px] font-extrabold text-[#5E3C1A] leading-snug">
                    {hoveredTargetId === 'bottom-tray'
                      ? 'Buraya Bırak! ✨'
                      : dragState
                      ? 'Sepete Sürükle! ✨'
                      : 'Sepete Sürükle veya Dokun ✨'}
                  </span>
                )}
              </div>

              {/* Star Progress Counter */}
              <div className="relative z-10 flex flex-wrap items-center justify-end gap-1 max-w-[92px] shrink-0 bg-[#FFF9ED] px-2.5 py-1.5 rounded-2xl border border-[#EAD4A5] shadow-inner">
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
            <h3 className="z-10 text-2xl font-extrabold text-[#4A2D12] mt-1">Harikasın! 🎉</h3>
            <p className="z-10 text-sm font-bold text-[#7A5632]">{sceneDef.title}</p>
            <div className="my-2 z-10">
              <AlienCharacter mood="cheering" className="w-32 h-32" />
            </div>
            <div className="w-full soft-3d-pill bg-[#E8F8EF] border-2 border-[#8AD1B0] px-4 py-2.5 mb-5 z-10 flex items-center justify-center gap-2.5">
              <Star3DIcon className="w-7 h-7 animate-spin" />
              <span className="font-storybook text-lg font-extrabold text-[#1E5C3E]">
                +{sceneDef.fuelReward} Yıldız Yakıtı!
              </span>
            </div>
            <button
              type="button"
              onClick={() => onCompleteMission(sceneDef.fuelReward)}
              className="z-10 w-full py-3.5 px-6 storybook-cta-btn scene-shimmer text-xl flex items-center justify-center gap-2.5"
            >
              <Rocket3DIcon className="w-7 h-7" />
              <span>Yakıtı Götür!</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
