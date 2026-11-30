import React, { useEffect, useRef, useState } from 'react';
import { DropZoneCategory, ItemIconId, MissionConfig, RoomItemData } from '../types/game';
import {
  DropZoneIllustration,
  RoomItemIllustration,
} from './illustrations/RoomIllustrations';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  Bed3DIcon,
  Heart3DIcon,
  Rocket3DIcon,
  SparkleBrush3DIcon,
  Star3DIcon,
} from './illustrations/StorybookIcons';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { RoomStoryBookTrigger } from './RoomStoryBookletModal';
import { soundEngine } from '../utils/soundEngine';
import {
  getNodeVisualStyle,
  getSceneBackgroundStyle,
  useSceneLayout,
} from '../utils/sceneLayoutStore';
import {
  CustomScenePropsLayer,
  SceneEditorCanvasOverlay,
  playNodeSoundEffect,
} from './LevelDesignStudio';

interface RoomCleanupMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
  isEditMode?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
}

interface ActiveDragState {
  item: RoomItemData;
  pointerId: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

interface VisualHintState {
  itemIcon: ItemIconId;
  targetCategory: DropZoneCategory;
}

/**
 * 3D Perspective Floor & Rug Coordinates aligned directly onto `/assets/bedroom-3d.jpg`
 */
const FLOOR_3D_POSITIONS: Record<string, { x: number; y: number }> = {
  'item-sock': { x: 23, y: 50 },
  'item-book': { x: 46, y: 46 },
  'item-tshirt': { x: 74, y: 50 },
  'item-rocket': { x: 28, y: 61 },
  'item-banana': { x: 52, y: 59 },
  'item-teddy': { x: 76, y: 62 },
  'item-paper': { x: 35, y: 72 },
  'item-juice': { x: 64, y: 72 },
};

const DUST_SPOTS = [
  { id: 1, left: '39%', top: '65%' },
  { id: 2, left: '53%', top: '69%' },
  { id: 3, left: '47%', top: '54%' },
];

/**
 * Görev 1: 3 Aşamalı Gerçekçi Çocuk Kitabı Çocuk Odası Toplama Görevi
 * - AŞAMA 1: Yerdeki 8 Eşyayı Doğru Kutulara Ayır (Çamaşır Sepeti, Kitaplık, Çöp Kutusu)
 * - AŞAMA 2: Yatağı ve Köşeyi Düzenle (1. Yorganı Katla, 2. Bulut Yastığı Kabart, 3. Kediciğin Minderini Düzelt)
 * - AŞAMA 3: Odayı Parlat (Halıdaki 3 Yıldız Tozunu Süpür + Mantar Gece Lambasını Yak)
 */
export const RoomCleanupMission: React.FC<RoomCleanupMissionProps> = ({
  mission,
  onCompleteMission,
  isEditMode = false,
  selectedNodeId = null,
  onSelectNode,
}) => {
  const { getNode, sceneDef } = useSceneLayout(mission.id || 'room-cleanup');
  const bgVisual = getSceneBackgroundStyle(sceneDef.atmosphere);
  const atm = sceneDef.atmosphere;
  const catNode = getNode('cat');
  const lampNode = getNode('lamp');
  const madeBedNode = getNode('made-bed');
  const quiltBtnNode = getNode('quilt-btn');
  const pillowBtnNode = getNode('pillow-btn');
  const dropzoneBoxNode = getNode('dropzone-box');
  // Stage 1 State: 8 Floor Items
  const [placedItemIds, setPlacedItemIds] = useState<string[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const [hoveredZone, setHoveredZone] = useState<DropZoneCategory | null>(null);
  const [celebratingZone, setCelebratingZone] = useState<DropZoneCategory | null>(null);
  const [bouncingItemId, setBouncingItemId] = useState<string | null>(null);
  const [visualHint, setVisualHint] = useState<VisualHintState | null>(null);

  // Stage 2 State: Multi-step Bed & Cozy Corner Tidying (3 sub-steps)
  const [isQuiltFolded, setIsQuiltFolded] = useState<boolean>(false);
  const [isPillowFluffed, setIsPillowFluffed] = useState<boolean>(false);
  const [isCatCared, setIsCatCared] = useState<boolean>(false);
  const [isCatAwake, setIsCatAwake] = useState<boolean>(false);

  // Stage 3 State: 3 Carpet Dust Spots + Nightlight Lamp Check (4 sub-steps)
  const [cleanedDustIds, setCleanedDustIds] = useState<number[]>([]);
  const [isLampChecked, setIsLampChecked] = useState<boolean>(false);
  const [isLampOn, setIsLampOn] = useState<boolean>(true);

  const [showPraiseStar, setShowPraiseStar] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const dropZoneRefs = useRef<Record<DropZoneCategory, HTMLDivElement | null>>({
    laundry: null,
    bookshelf: null,
    trash: null,
  });

  const totalItems = mission.items.length; // 8
  const isStage1Done = placedItemIds.length === totalItems;
  const stage2DoneCount =
    (isQuiltFolded ? 1 : 0) + (isPillowFluffed ? 1 : 0) + (isCatCared ? 1 : 0);
  const isStage2Done = stage2DoneCount === 3;
  const stage3DoneCount = cleanedDustIds.length + (isLampChecked ? 1 : 0);
  const isStage3Done = stage3DoneCount === DUST_SPOTS.length + 1;

  const currentStage: 1 | 2 | 3 = !isStage1Done ? 1 : !isStage2Done ? 2 : 3;

  const totalRoomTasks = totalItems + 3 + (DUST_SPOTS.length + 1); // 8 + 3 + 4 = 15 detailed steps
  const completedRoomTasks = placedItemIds.length + stage2DoneCount + stage3DoneCount;

  const nextUnplacedItem = mission.items.find((it) => !placedItemIds.includes(it.id));

  useEffect(() => {
    soundEngine.speakTurkish(
      'Odamızı üç aşamada pırıl pırıl yapalım! Birinci aşama: yerdeki kıyafetleri, oyuncakları ve çöpleri doğru kutulara sürükleyelim!'
    );
  }, []);

  const triggerPraise = () => {
    setShowPraiseStar(true);
    setTimeout(() => setShowPraiseStar(false), 750);
  };

  const evaluateRoomProgress = (
    nextPlacedCount: number,
    nextQuilt: boolean,
    nextPillow: boolean,
    nextCat: boolean,
    nextDustCount: number,
    nextLamp: boolean
  ) => {
    const s1 = nextPlacedCount === totalItems;
    const s2 = nextQuilt && nextPillow && nextCat;
    const s3 = nextDustCount === DUST_SPOTS.length && nextLamp;

    if (s1 && s2 && s3) {
      setTimeout(() => {
        soundEngine.playMissionComplete();
        soundEngine.speakTurkish(
          'Muhteşem! Her üç aşamayı da tamamladın! Odamız masal kitabı gibi tertemiz oldu ve kırk yıldız yakıtı kazandık!'
        );
        setShowVictoryModal(true);
      }, 550);
    }
  };

  const handleAskZumiRoomHint = () => {
    if (nextUnplacedItem) {
      setVisualHint({
        itemIcon: nextUnplacedItem.iconId,
        targetCategory: nextUnplacedItem.category,
      });
      soundEngine.speakTurkish(nextUnplacedItem.gentleHint);
    } else if (!isQuiltFolded) {
      soundEngine.speakTurkish(
        'İkinci aşamadayız! Sağdaki yatağın üzerindeki birinci parlayan düğmeye dokunarak renkli yorganı düzeltelim!'
      );
    } else if (!isPillowFluffed) {
      soundEngine.speakTurkish(
        'Şimdi yatağın başucundaki bulut yastık düğmesine dokunup yastığımızı kabartalım!'
      );
    } else if (!isCatCared) {
      soundEngine.speakTurkish(
        'Pencere önündeki minderinde uyuyan turuncu kediciğe dokunup onu sevelim!'
      );
    } else if (cleanedDustIds.length < DUST_SPOTS.length) {
      soundEngine.speakTurkish(
        'Üçüncü aşamadayız! Halının üzerindeki parlayan fırça düğmelerine dokunarak yıldız tozlarını temizleyelim!'
      );
    } else if (!isLampChecked) {
      soundEngine.speakTurkish(
        'Son olarak sağdaki benekli mantar gece lambasına dokunup sıcak masal ışığını yakalım!'
      );
    } else {
      soundEngine.speakTurkish('Harikasın! Odamızın tüm aşamaları tamamlandı!');
    }
  };

  // Stage 2 Interactive Handlers
  const handleFoldQuilt = () => {
    if (isQuiltFolded) return;
    soundEngine.playSparkleAction();
    setIsQuiltFolded(true);
    triggerPraise();
    soundEngine.speakTurkish(
      'Harika! Renkli yorganımızı düzelttik. Şimdi başucundaki bulut yastığı kabartalım!'
    );
    evaluateRoomProgress(
      placedItemIds.length,
      true,
      isPillowFluffed,
      isCatCared,
      cleanedDustIds.length,
      isLampChecked
    );
  };

  const handleFluffPillow = () => {
    if (isPillowFluffed) return;
    soundEngine.playSparkleAction();
    setIsPillowFluffed(true);
    triggerPraise();
    if (!isCatCared) {
      soundEngine.speakTurkish(
        'Bulut yastığımız puf puf oldu! Şimdi minderindeki kediciğe dokunup onu sevelim!'
      );
    } else {
      soundEngine.speakTurkish('Yatağımız tertemiz oldu! Şimdi üçüncü aşamaya geçelim!');
    }
    evaluateRoomProgress(
      placedItemIds.length,
      isQuiltFolded,
      true,
      isCatCared,
      cleanedDustIds.length,
      isLampChecked
    );
  };

  const handleTapCat = () => {
    soundEngine.playCatMeow();
    setIsCatAwake(true);
    setTimeout(() => setIsCatAwake(false), 1800);

    if (!isCatCared) {
      setIsCatCared(true);
      triggerPraise();
      if (isQuiltFolded && isPillowFluffed) {
        soundEngine.speakTurkish(
          'Kediciğimiz çok mutlu oldu! İkinci aşama tamamlandı! Şimdi halıdaki yıldız tozlarını süpürüp gece lambasını kontrol edelim!'
        );
      } else {
        soundEngine.speakTurkish('Mırnav! Kediciğin minderini düzelttik!');
      }
      evaluateRoomProgress(
        placedItemIds.length,
        isQuiltFolded,
        isPillowFluffed,
        true,
        cleanedDustIds.length,
        isLampChecked
      );
    }
  };

  // Stage 3 Interactive Handlers
  const handleCleanDustSpot = (spotId: number) => {
    if (cleanedDustIds.includes(spotId)) return;
    soundEngine.playSparkleAction();
    const nextDust = [...cleanedDustIds, spotId];
    setCleanedDustIds(nextDust);
    triggerPraise();

    if (nextDust.length === DUST_SPOTS.length) {
      if (!isLampChecked) {
        soundEngine.speakTurkish(
          'Halımız pırıl pırıl oldu! Son olarak sağdaki benekli mantar gece lambasına dokun!'
        );
      } else {
        soundEngine.speakTurkish('Halımız pırıl pırıl parlıyor!');
      }
    }
    evaluateRoomProgress(
      placedItemIds.length,
      isQuiltFolded,
      isPillowFluffed,
      isCatCared,
      nextDust.length,
      isLampChecked
    );
  };

  const handleToggleLamp = () => {
    soundEngine.playSparkleAction();
    setIsLampOn(true);
    if (!isLampChecked) {
      setIsLampChecked(true);
      triggerPraise();
      soundEngine.speakTurkish('Mantar gece lambamız sıcacık parlıyor!');
      evaluateRoomProgress(
        placedItemIds.length,
        isQuiltFolded,
        isPillowFluffed,
        isCatCared,
        cleanedDustIds.length,
        true
      );
    } else {
      setIsLampOn((prev) => !prev);
    }
  };

  const findDropZoneAtPoint = (clientX: number, clientY: number): DropZoneCategory | null => {
    const categories: DropZoneCategory[] = ['laundry', 'bookshelf', 'trash'];
    const hitPadding = 22;

    for (const cat of categories) {
      const el = dropZoneRefs.current[cat];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left - hitPadding &&
        clientX <= rect.right + hitPadding &&
        clientY >= rect.top - hitPadding &&
        clientY <= rect.bottom + hitPadding
      ) {
        return cat;
      }
    }
    return null;
  };

  const attemptPlaceItem = (item: RoomItemData, targetCategory: DropZoneCategory) => {
    if (item.category === targetCategory) {
      const nextPlaced = [...placedItemIds, item.id];
      setPlacedItemIds(nextPlaced);
      setSelectedItemId(null);
      setVisualHint(null);
      setCelebratingZone(targetCategory);
      triggerPraise();
      soundEngine.playCorrectDrop(nextPlaced.length);

      setTimeout(() => {
        setCelebratingZone((prev) => (prev === targetCategory ? null : prev));
      }, 750);

      if (nextPlaced.length === totalItems) {
        soundEngine.speakTurkish(
          'Yaşasın! Birinci aşama tamamlandı, yerdeki tüm eşyaları topladın! Şimdi ikinci aşamadayız: yatağın üzerindeki yorgana, bulut yastığa ve kediciğe dokun!'
        );
      }

      evaluateRoomProgress(
        nextPlaced.length,
        isQuiltFolded,
        isPillowFluffed,
        isCatCared,
        cleanedDustIds.length,
        isLampChecked
      );
    } else {
      soundEngine.playGentleBounce();
      setBouncingItemId(item.id);
      setVisualHint({
        itemIcon: item.iconId,
        targetCategory: item.category,
      });
      soundEngine.speakTurkish(item.gentleHint);

      setTimeout(() => {
        setBouncingItemId((prev) => (prev === item.id ? null : prev));
      }, 650);
    }
  };

  const handlePointerDownItem = (e: React.PointerEvent<HTMLButtonElement>, item: RoomItemData) => {
    if (placedItemIds.includes(item.id)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    soundEngine.playPickup();
    setSelectedItemId(item.id);
    setDragState({
      item,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
    });
  };

  const handlePointerMoveItem = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    e.preventDefault();

    const zone = findDropZoneAtPoint(e.clientX, e.clientY);
    setHoveredZone(zone);
    setDragState((prev) =>
      prev
        ? {
            ...prev,
            currentX: e.clientX,
            currentY: e.clientY,
          }
        : null
    );
  };

  const handlePointerUpItem = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    e.preventDefault();

    const movedDistance = Math.hypot(
      e.clientX - dragState.startX,
      e.clientY - dragState.startY
    );
    const targetZone = findDropZoneAtPoint(e.clientX, e.clientY);

    setHoveredZone(null);
    const droppedItem = dragState.item;
    setDragState(null);

    if (targetZone) {
      attemptPlaceItem(droppedItem, targetZone);
    } else if (movedDistance > 25) {
      soundEngine.playGentleBounce();
    }
  };

  const handleTapDropZone = (category: DropZoneCategory) => {
    if (!selectedItemId) return;
    const item = mission.items.find((it) => it.id === selectedItemId);
    if (!item || placedItemIds.includes(item.id)) return;
    attemptPlaceItem(item, category);
  };

  return (
    <div className="relative flex-1 flex flex-col px-3 pb-3 pt-1 overflow-hidden select-none">
      {/* FULL-SCREEN STORYBOOK CHILDREN'S BEDROOM DIORAMA */}
      <div className="relative flex-1 soft-3d-card border-[4px] border-[#FFFDF8] overflow-hidden bg-[#5C4435] flex flex-col justify-between">
        {/* High-Resolution 3D Isometric Watercolor Bedroom Painting (or User Custom Background) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={sceneDef.backgroundUrl || '/assets/bedroom-3d.jpg'}
            alt={sceneDef.title}
            style={bgVisual.imgStyle}
            className={`w-full h-full object-center transition-all duration-500 ${
              isLampOn ? 'brightness-105' : 'brightness-90'
            }`}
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
          {/* Dynamic Warm Mushroom-Lamp Glow Halo when Lamp is Toggled On */}
          {isLampOn && (
            <div
              style={{ left: `${lampNode.x}%`, top: `${lampNode.y - 3}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full bg-[#FFE07D]/40 blur-2xl pointer-events-none animate-pulse"
            />
          )}
          {/* Step-by-Step Bed Tidying Visual Layer (Quilt Folded + Cloud Pillow Fluffed, or visible in Edit Mode) */}
          {(isQuiltFolded || isPillowFluffed || isEditMode) && (
            <div
              style={{
                left: `${madeBedNode.x}%`,
                top: `${madeBedNode.y}%`,
                transform: `translate(-50%, -50%) rotate(${madeBedNode.rotation}deg)`,
              }}
              className="absolute z-10 pointer-events-none flex flex-col items-center"
            >
              <img
                src="/assets/sprites/pillow-blanket.png"
                alt="Düzenlenmiş Yatak"
                draggable={false}
                style={{ width: `${madeBedNode.size}px`, height: `${madeBedNode.size}px` }}
                className={`object-contain drop-shadow-[0_4px_8px_rgba(38,24,14,0.38)] transition-all duration-500 ${
                  isQuiltFolded && isPillowFluffed ? 'scale-105' : 'opacity-75'
                }`}
              />
              {isQuiltFolded && isPillowFluffed && (
                <Star3DIcon className="w-4 h-4 -mt-1.5 animate-bounce" />
              )}
            </div>
          )}
        </div>

        {/* TOP IN-MISSION ZUMI COMPANION + 3-STAGE VISUAL PROGRESS RIBBON */}
        <div className="relative z-30 flex flex-col gap-1">
          <ZumiMissionGuide
            mood={showPraiseStar ? 'cheering' : 'normal'}
            progressLabel={`${completedRoomTasks}/${totalRoomTasks}`}
            voiceText="Odamızı 3 aşamada toplayalım: önce eşyalar, sonra yatak ve kedicik, en son halı ve gece lambası!"
            onAskHint={handleAskZumiRoomHint}
            visualBubble={
              visualHint ? (
                <div className="flex items-center gap-1.5">
                  <RoomItemIllustration iconId={visualHint.itemIcon} className="w-8 h-8" />
                  <span className="text-base font-black text-[#C27A32]">➜</span>
                  <DropZoneIllustration
                    category={visualHint.targetCategory}
                    isHighlighted
                    className="w-9 h-9"
                  />
                </div>
              ) : showPraiseStar ? (
                <div className="flex items-center gap-1.5">
                  <Star3DIcon className="w-6 h-6 animate-bounce" />
                  <Star3DIcon className="w-7 h-7 animate-pulse" />
                  <Star3DIcon className="w-6 h-6 animate-bounce" />
                </div>
              ) : nextUnplacedItem ? (
                <div className="flex items-center gap-1.5">
                  <RoomItemIllustration iconId={nextUnplacedItem.iconId} className="w-8 h-8" />
                  <span className="text-sm font-black text-[#C27A32]">➜</span>
                  <DropZoneIllustration
                    category={nextUnplacedItem.category}
                    isHighlighted
                    className="w-8 h-8"
                  />
                </div>
              ) : !isStage2Done ? (
                <div className="flex items-center gap-1.5">
                  <Bed3DIcon className="w-7 h-7" />
                  <span className="text-xs font-black text-[#5C3D1E]">{stage2DoneCount}/3</span>
                  <Star3DIcon className="w-5 h-5 animate-spin" />
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <SparkleBrush3DIcon className="w-7 h-7" />
                  <span className="text-xs font-black text-[#5C3D1E]">{stage3DoneCount}/4</span>
                  <Star3DIcon className="w-5 h-5 animate-spin" />
                </div>
              )
            }
          />

          {/* 3-STAGE STORYBOOK PROGRESS BAR (Aşama 1 ➜ Aşama 2 ➜ Aşama 3) */}
          <div className="mx-2.5 px-2.5 py-1 rounded-full bg-[#FFF9ED]/92 backdrop-blur-sm border-2 border-[#E2C285] shadow-md flex items-center justify-between gap-1.5">
            {/* Stage 1 Pill: Sort Items */}
            <div
              className={`flex-1 py-0.5 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-black transition-all ${
                isStage1Done
                  ? 'bg-[#DDF7E8] text-[#236B48] border border-[#68C496]'
                  : currentStage === 1
                  ? 'bg-[#FFF0C2] text-[#5C3D1E] border-2 border-[#E5A232] scale-105 shadow-sm'
                  : 'bg-[#F2EAE0] text-[#8C7A6B]'
              }`}
            >
              <RoomItemIllustration iconId="teddy-bear" className="w-4 h-4" />
              <span>{placedItemIds.length}/{totalItems}</span>
              {isStage1Done && <span>✓</span>}
            </div>

            <span className="text-xs font-black text-[#C27A32]">➜</span>

            {/* Stage 2 Pill: Bed & Corner */}
            <div
              className={`flex-1 py-0.5 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-black transition-all ${
                isStage2Done
                  ? 'bg-[#DDF7E8] text-[#236B48] border border-[#68C496]'
                  : currentStage === 2
                  ? 'bg-[#FFF0C2] text-[#5C3D1E] border-2 border-[#E5A232] scale-105 shadow-sm'
                  : 'bg-[#F2EAE0] text-[#8C7A6B]'
              }`}
            >
              <Bed3DIcon className="w-4 h-4" />
              <span>{stage2DoneCount}/3</span>
              {isStage2Done && <span>✓</span>}
            </div>

            <span className="text-xs font-black text-[#C27A32]">➜</span>

            {/* Stage 3 Pill: Rug & Lamp */}
            <div
              className={`flex-1 py-0.5 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-black transition-all ${
                isStage3Done
                  ? 'bg-[#DDF7E8] text-[#236B48] border border-[#68C496]'
                  : currentStage === 3
                  ? 'bg-[#FFF0C2] text-[#5C3D1E] border-2 border-[#E5A232] scale-105 shadow-sm'
                  : 'bg-[#F2EAE0] text-[#8C7A6B]'
              }`}
            >
              <SparkleBrush3DIcon className="w-4 h-4" />
              <span>{stage3DoneCount}/4</span>
              {isStage3Done && <span>✓</span>}
            </div>
          </div>
        </div>

        {/* ============================================================
            STAGE 2 & 3 INTERACTIVE ROOM HOTSPOTS WITH STORYBOOK SPRITES
           ============================================================ */}
        {/* Interactive Fairy-Tale Book Trigger in the Room */}
        <RoomStoryBookTrigger sceneId={mission.id || 'room-cleanup'} isEditMode={isEditMode} />

        {/* Stage 2 Step 3: Sleeping Ginger Cat on Cushion */}
        <button
          type="button"
          onClick={handleTapCat}
          style={{
            left: `${catNode.x}%`,
            top: `${catNode.y}%`,
            transform: `translate(-50%, -50%) rotate(${catNode.rotation}deg)`,
          }}
          className={`absolute rounded-full z-15 flex flex-col items-center justify-center focus:outline-none cursor-pointer hover:scale-105 active:scale-95 transition p-1 ${
            currentStage === 2 && !isCatCared
              ? 'ring-3 ring-[#FAD47B] bg-[#FFFDF7]/60 animate-bounce'
              : ''
          }`}
          aria-label="Uyuyan Kediye Dokun"
          title="Kediye Dokun"
        >
          {(isCatAwake || isCatCared) && (
            <div className="-mt-2 animate-bounce">
              <Heart3DIcon className="w-4 h-4" />
            </div>
          )}
          <img
            src="/assets/sprites/ginger-cat.png"
            alt="Uyuyan Tekir Kedi"
            draggable={false}
            style={{ width: `${catNode.size}px`, height: `${catNode.size}px` }}
            className="object-contain drop-shadow-[0_4px_6px_rgba(38,24,14,0.4)]"
          />
        </button>

        {/* Stage 3 Step 4: Mushroom Nightstand Lamp */}
        <button
          type="button"
          onClick={handleToggleLamp}
          style={{
            left: `${lampNode.x}%`,
            top: `${lampNode.y}%`,
            transform: `translate(-50%, -50%) rotate(${lampNode.rotation}deg)`,
          }}
          className={`absolute rounded-full z-15 flex flex-col items-center justify-center focus:outline-none cursor-pointer hover:scale-105 active:scale-95 transition p-1 ${
            currentStage === 3 && !isLampChecked
              ? 'ring-3 ring-[#FAD47B] bg-[#FFFDF7]/70 animate-bounce'
              : ''
          }`}
          aria-label="Gece Lambasını Yak"
          title="Mantar Gece Lambası"
        >
          <img
            src="/assets/sprites/mushroom-lamp.png"
            alt="Mantar Gece Lambası"
            draggable={false}
            style={{ width: `${lampNode.size}px`, height: `${lampNode.size}px` }}
            className={`object-contain transition-all duration-300 ${
              isLampOn
                ? 'brightness-110 drop-shadow-[0_0_10px_rgba(255,224,125,0.95)]'
                : 'brightness-75 opacity-85'
            }`}
          />
          {!isLampChecked && currentStage === 3 && (
            <Star3DIcon className="w-3.5 h-3.5 -mt-1.5 animate-spin" />
          )}
        </button>

        {/* Stage 2 Step 1: Fold Patchwork Quilt on Bed */}
        {(!isQuiltFolded || isEditMode) && (
          <button
            type="button"
            onClick={handleFoldQuilt}
            style={{
              left: `${quiltBtnNode.x}%`,
              top: `${quiltBtnNode.y}%`,
              transform: `translate(-50%, -50%) rotate(${quiltBtnNode.rotation}deg)`,
            }}
            className={`absolute z-20 soft-3d-pill bg-[#FFF9ED]/95 hover:bg-[#FFF0C8] active:scale-90 border-2 border-[#E5B85C] px-2 py-1 flex items-center gap-1 shadow-lg ${
              currentStage === 2 ? 'animate-bounce ring-3 ring-[#FAD47B]' : 'animate-pulse'
            }`}
            aria-label="Yorganı Düzelt"
          >
            <img
              src="/assets/sprites/pillow-blanket.png"
              alt=""
              style={{
                width: `${Math.max(18, quiltBtnNode.size * 0.65)}px`,
                height: `${Math.max(18, quiltBtnNode.size * 0.65)}px`,
              }}
              className="object-contain"
            />
            <span className="text-[10px] font-black text-[#5C3D1E]">1</span>
          </button>
        )}

        {/* Stage 2 Step 2: Fluff Cloud Pillow on Headboard */}
        {(!isPillowFluffed || isEditMode) && (
          <button
            type="button"
            onClick={handleFluffPillow}
            style={{
              left: `${pillowBtnNode.x}%`,
              top: `${pillowBtnNode.y}%`,
              transform: `translate(-50%, -50%) rotate(${pillowBtnNode.rotation}deg)`,
            }}
            className={`absolute z-20 soft-3d-pill bg-[#FFF9ED]/95 hover:bg-[#FFF0C8] active:scale-90 border-2 border-[#E5B85C] px-2 py-1 flex items-center gap-1 shadow-lg ${
              currentStage === 2 && isQuiltFolded
                ? 'animate-bounce ring-3 ring-[#FAD47B]'
                : 'animate-pulse'
            }`}
            aria-label="Bulut Yastığı Kabart"
          >
            <img
              src="/assets/sprites/pillow-blanket.png"
              alt=""
              style={{
                width: `${Math.max(18, pillowBtnNode.size * 0.65)}px`,
                height: `${Math.max(18, pillowBtnNode.size * 0.65)}px`,
              }}
              className="object-contain"
            />
            <span className="text-[10px] font-black text-[#5C3D1E]">2</span>
          </button>
        )}

        {/* Stage 3 Steps 1-3: 3 Dust Spots on the Braided Rug */}
        {DUST_SPOTS.map((spot) => {
          if (cleanedDustIds.includes(spot.id) && !isEditMode) return null;
          const dustNode = getNode(`dust-${spot.id}`);
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => handleCleanDustSpot(spot.id)}
              style={{
                left: `${dustNode.x}%`,
                top: `${dustNode.y}%`,
                width: `${dustNode.size}px`,
                height: `${dustNode.size}px`,
                transform: `translate(-50%, -50%) rotate(${dustNode.rotation}deg)`,
              }}
              className={`absolute z-15 rounded-full bg-[#FFF9ED]/92 hover:bg-[#FFF9ED] active:scale-75 border-2 border-dashed border-[#C99B42] flex items-center justify-center shadow-md transition ${
                currentStage === 3 ? 'animate-bounce ring-3 ring-[#FAD47B]' : 'animate-pulse'
              }`}
              aria-label="Halıdaki Tozu Temizle"
            >
              <SparkleBrush3DIcon className="w-[65%] h-[65%]" />
            </button>
          );
        })}

        {/* STAGE 1: 8 STORYBOOK TOYS/ITEMS ON THE WOODEN FLOOR & RUG */}
        {mission.items.map((item) => {
          const isPlaced = placedItemIds.includes(item.id);
          if (isPlaced && !isEditMode) return null;

          const isDraggingThis = dragState?.item.id === item.id;
          const isSelected = selectedItemId === item.id;
          const isBouncing = bouncingItemId === item.id;
          const itemNode = getNode(item.id);

          const deltaX = isDraggingThis ? dragState.currentX - dragState.startX : 0;
          const deltaY = isDraggingThis ? dragState.currentY - dragState.startY : 0;
          const { style: nodeStyle, animClass } = getNodeVisualStyle(itemNode);

          return (
            <button
              key={item.id}
              type="button"
              onPointerDown={(e) => handlePointerDownItem(e, item)}
              onPointerMove={handlePointerMoveItem}
              onPointerUp={handlePointerUpItem}
              onPointerCancel={handlePointerUpItem}
              style={{
                ...nodeStyle,
                width: `${itemNode.size + 8}px`,
                height: `${itemNode.size + 8}px`,
                transform: isDraggingThis
                  ? `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(1.22)`
                  : nodeStyle.transform,
                touchAction: 'none',
              }}
              className={`absolute flex flex-col items-center justify-center rounded-full cursor-grab active:cursor-grabbing focus:outline-none ${
                isDraggingThis
                  ? 'z-40 toy-3d-dragging'
                  : isSelected
                  ? 'z-20 bg-[#FFFDF7]/65 ring-4 ring-[#FAD47B] toy-3d-shadow scale-110 transition-all duration-200'
                  : 'z-10 hover:scale-110 toy-3d-shadow transition-all duration-200'
              } ${isBouncing ? 'animate-wiggle' : animClass}`}
              aria-label={item.name}
            >
              {!isDraggingThis && (
                <div className="pointer-events-none absolute bottom-0.5 w-[75%] h-2.5 rounded-full bg-[#3A2214]/45 blur-[2px]" />
              )}
              <div
                style={{ width: `${itemNode.size}px`, height: `${itemNode.size}px` }}
                className="relative z-10 flex items-center justify-center"
              >
                <img
                  src={itemNode.sprite}
                  alt={itemNode.label}
                  draggable={false}
                  className="w-full h-full object-contain"
                />
              </div>
              {itemNode.badgeText && (
                <span className="-mt-1 px-1.5 py-0.2 rounded-full bg-[#FFF9ED] border border-[#C27A32] text-[9px] font-black text-[#5C3D1E] shadow-sm whitespace-nowrap z-20">
                  {itemNode.badgeText}
                </span>
              )}
            </button>
          );
        })}

        {/* FOREGROUND STORYBOOK FURNITURE TARGET PODS */}
        <div className="relative z-20 grid grid-cols-3 gap-2 sm:gap-2.5 px-2.5 pb-2 pt-1.5 bg-gradient-to-t from-[#2B1D14]/75 via-[#4A3222]/30 to-transparent">
          {mission.dropZones.map((zone) => {
            const isHovered = hoveredZone === zone.id;
            const isCelebrating = celebratingZone === zone.id;
            const itemsForZone = mission.items.filter((it) => it.category === zone.id);
            const placedItemsInZone = itemsForZone.filter((it) => placedItemIds.includes(it.id));
            const placedCount = placedItemsInZone.length;
            const totalForZone = itemsForZone.length;

            const categorySampleIcon: ItemIconId =
              zone.id === 'laundry'
                ? 'space-tshirt'
                : zone.id === 'bookshelf'
                ? 'teddy-bear'
                : 'banana-peel';

            return (
              <div
                key={zone.id}
                ref={(el) => {
                  dropZoneRefs.current[zone.id] = el;
                }}
                onClick={() => handleTapDropZone(zone.id)}
                className={`relative rounded-[24px] pt-1 pb-1.5 px-1.5 border-2 bg-gradient-to-b ${
                  zone.bgGradient
                }/92 backdrop-blur-[3px] flex flex-col items-center justify-between transition-all duration-200 cursor-pointer ${
                  isHovered
                    ? 'scale-105 -translate-y-2 shadow-[0_14px_26px_rgba(245,204,126,0.9)]'
                    : isCelebrating
                    ? 'scale-105 shadow-[0_14px_26px_rgba(138,209,176,0.95)]'
                    : 'hover:scale-[1.02] shadow-[0_10px_20px_rgba(25,15,10,0.45)]'
                }`}
                style={{
                  borderColor: isHovered || isCelebrating ? '#3E3242' : zone.borderColor,
                }}
              >
                <div
                  className="absolute -top-2 -right-1 w-7 h-7 rounded-full bg-[#FFFDF8] border-2 shadow-sm flex items-center justify-center z-20"
                  style={{ borderColor: zone.borderColor }}
                >
                  <RoomItemIllustration iconId={categorySampleIcon} className="w-4 h-4" />
                </div>

                {isCelebrating && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-30">
                    <div className="w-20 h-20 rounded-full bg-[#FAD47B]/65 animate-star-burst flex items-center justify-center">
                      <Star3DIcon className="w-8 h-8" />
                    </div>
                  </div>
                )}

                <div className="relative flex flex-col items-center">
                  <div
                    style={{
                      width: `${dropzoneBoxNode.size}px`,
                      height: `${dropzoneBoxNode.size}px`,
                    }}
                  >
                    <DropZoneIllustration
                      category={zone.id}
                      isHighlighted={isHovered || isCelebrating}
                      placedCount={placedCount}
                      className="w-full h-full relative z-10"
                    />
                  </div>
                  {/* Miniature Storybook Cutouts of Placed Items Tucked Around Container */}
                  {placedItemsInZone.length > 0 && (
                    <div className="flex items-center justify-center -mt-2 z-20 bg-[#FFFDF8]/90 px-1.5 py-0.5 rounded-full border border-[#D9C8B2] shadow-sm">
                      {placedItemsInZone.map((pItem) => (
                        <RoomItemIllustration
                          key={pItem.id}
                          iconId={pItem.iconId}
                          className="w-4 h-4 -ml-1 first:ml-0"
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-0.5 bg-[#FFFDF8]/95 px-2 py-0.5 mt-0.5 rounded-full border border-[#D9C8B2] shadow-inner">
                  {Array.from({ length: totalForZone }).map((_, idx) => {
                    const isFilled = idx < placedCount;
                    return (
                      <div
                        key={idx}
                        className={`transition-transform duration-300 ${
                          isFilled ? 'scale-110' : 'opacity-25 grayscale'
                        }`}
                      >
                        <Star3DIcon className="w-3.5 h-3.5" />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Extra Custom Storybook Props Added in Level Editor */}
        <CustomScenePropsLayer sceneId={mission.id || 'room-cleanup'} isEditMode={isEditMode} />

        {/* Direct Canvas Drag & Resize Overlay when Edit Mode is Active */}
        {isEditMode && onSelectNode && (
          <SceneEditorCanvasOverlay
            sceneId={mission.id || 'room-cleanup'}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
          />
        )}
      </div>

      {/* CHILD-FRIENDLY VISUAL CELEBRATION MODAL */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-[#FFF9ED] border-4 border-[#E5C278] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
            <div className="pointer-events-none absolute -top-10 -left-10 w-36 h-36 rounded-full bg-[#FAD47B]/35 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 -right-10 w-36 h-36 rounded-full bg-[#A9E5C3]/40 blur-2xl" />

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
              onClick={() => onCompleteMission(mission.fuelReward)}
              aria-label="Yakıtı Gemiye Gönder"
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
