import React, { useEffect, useRef, useState } from 'react';
import { MissionConfig } from '../types/game';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { Bell3DIcon, Rocket3DIcon, Star3DIcon } from './illustrations/StorybookIcons';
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
} from './LevelDesignStudio';

interface GroceryMilkMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
  isEditMode?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
}

type GroceryItemType =
  | 'milk-1'
  | 'milk-2'
  | 'cheese'
  | 'apple'
  | 'bread'
  | 'lollipop'
  | 'soda';

interface GroceryItem {
  id: GroceryItemType;
  name: string;
  isOnList: boolean;
  insideFridge: boolean;
  needsWeighing?: boolean;
  x: number;
  y: number;
  voiceHint: string;
}

const GROCERY_ITEMS: GroceryItem[] = [
  {
    id: 'milk-1',
    name: 'Taze Süt',
    isOnList: true,
    insideFridge: true,
    x: 32,
    y: 41,
    voiceHint: 'Harika! Pembe kapaklı taze çiftlik sütü kemiklerimizi güçlendirir!',
  },
  {
    id: 'milk-2',
    name: 'Çiftlik Sütü',
    isOnList: true,
    insideFridge: true,
    x: 42,
    y: 39,
    voiceHint: 'Yıldızlı ikinci süt şişesini de sepete koyduk!',
  },
  {
    id: 'cheese',
    name: 'Çiftlik Peyniri',
    isOnList: true,
    insideFridge: true,
    x: 37,
    y: 53,
    voiceHint: 'Nefis peynir de sepete girdi! Birinci aşama tamamlandı!',
  },
  {
    id: 'apple',
    name: 'Kırmızı Elma',
    isOnList: true,
    insideFridge: false,
    needsWeighing: true,
    x: 64,
    y: 42,
    voiceHint: 'Tarttığımız sulu kırmızı elma çok sağlıklı!',
  },
  {
    id: 'bread',
    name: 'Köy Ekmeği',
    isOnList: true,
    insideFridge: false,
    needsWeighing: true,
    x: 79,
    y: 44,
    voiceHint: 'Mis kokulu taze köy ekmeğini de aldık!',
  },
  {
    id: 'lollipop',
    name: 'Şekerleme',
    isOnList: false,
    insideFridge: false,
    x: 61,
    y: 59,
    voiceHint:
      'Şekerleme alışveriş listemizde yok! Yukarıdaki listedeki sağlıklı yiyecekleri seçelim.',
  },
  {
    id: 'soda',
    name: 'Gazoz',
    isOnList: false,
    insideFridge: false,
    x: 77,
    y: 61,
    voiceHint: 'Gazoz listemizde yok! Süt, peynir, elma ve ekmeği sepete koyalım.',
  },
];

const DAIRY_IDS: GroceryItemType[] = ['milk-1', 'milk-2', 'cheese'];
const PRODUCE_BAKERY_IDS: GroceryItemType[] = ['apple', 'bread'];
const LIST_REQUIRED_IDS: GroceryItemType[] = ['milk-1', 'milk-2', 'cheese', 'apple', 'bread'];

const GROCERY_SPRITE_MAP: Record<GroceryItemType, { src: string; alt: string }> = {
  'milk-1': { src: '/assets/sprites/milk-1.png', alt: 'Taze Çiftlik Sütü' },
  'milk-2': { src: '/assets/sprites/milk-2.png', alt: 'Yıldızlı Çiftlik Sütü' },
  cheese: { src: '/assets/sprites/cheese.png', alt: 'Çiftlik Peyniri' },
  apple: { src: '/assets/sprites/apple.png', alt: 'Kırmızı Elma' },
  bread: { src: '/assets/sprites/bread.png', alt: 'Köy Ekmeği' },
  lollipop: { src: '/assets/sprites/lollipop.png', alt: 'Renkli Lolipop' },
  soda: { src: '/assets/sprites/soda.png', alt: 'Pembe Gazoz' },
};

const GroceryItemSVG: React.FC<{ id: GroceryItemType; className?: string }> = ({
  id,
  className = 'w-14 h-14',
}) => {
  const sprite = GROCERY_SPRITE_MAP[id];
  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      <img
        src={sprite.src}
        alt={sprite.alt}
        draggable={false}
        className="w-full h-full object-contain drop-shadow-[0_6px_9px_rgba(38,24,14,0.42)]"
      />
    </div>
  );
};

/**
 * Görev 2: 3 Aşamalı Gerçekçi Çocuk Kitabı Market ve Süt Alışverişi Görevi
 * - AŞAMA 1: Süt Dolabını Aç ve 3 Süt Ürününü Seç (2 Süt Şişesi + 1 Peynir)
 * - AŞAMA 2: Manav Terazisinde Tartım Yap ve Elma ile Köy Ekmeğini Sepete Koy
 * - AŞAMA 3: Kasada Ürünleri Yıldız Okuyucuyla Kontrol Et ve Altın Kasa Ziline Bas
 */
export const GroceryMilkMission: React.FC<GroceryMilkMissionProps> = ({
  mission,
  onCompleteMission,
  isEditMode = false,
  selectedNodeId = null,
  onSelectNode,
}) => {
  const { getNode, sceneDef } = useSceneLayout(mission.id || 'grocery-milk');
  const bgVisual = getSceneBackgroundStyle(sceneDef.atmosphere);
  const fridgeDoorNode = getNode('fridge-door');
  const scaleNode = getNode('market-scale');
  const basketSizeNode = getNode('basket-size');
  // Stage 1: Fridge Door & Dairy Collection
  const [isFridgeOpen, setIsFridgeOpen] = useState<boolean>(false);
  const [collectedIds, setCollectedIds] = useState<GroceryItemType[]>([]);

  // Stage 2: Market Scale Weighing Interaction before Produce Collection
  const [isProduceWeighed, setIsProduceWeighed] = useState<boolean>(false);

  // Stage 3: Checkout Scanner Check & Golden Bell Ring
  const [isBasketScanned, setIsBasketScanned] = useState<boolean>(false);

  const [selectedId, setSelectedId] = useState<GroceryItemType | null>(null);
  const [bouncingId, setBouncingId] = useState<GroceryItemType | null>(null);
  const [dragState, setDragState] = useState<{
    item: GroceryItem;
    pointerId: number;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  } | null>(null);
  const [isBasketHovered, setIsBasketHovered] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);
  const [showPraise, setShowPraise] = useState<boolean>(false);

  const basketRef = useRef<HTMLDivElement | null>(null);

  const collectedDairyCount = DAIRY_IDS.filter((id) => collectedIds.includes(id)).length;
  const isStage1Done = isFridgeOpen && collectedDairyCount === DAIRY_IDS.length;

  const collectedProduceCount = PRODUCE_BAKERY_IDS.filter((id) => collectedIds.includes(id)).length;
  const isStage2Done = isProduceWeighed && collectedProduceCount === PRODUCE_BAKERY_IDS.length;

  const isAllListCollected = LIST_REQUIRED_IDS.every((id) => collectedIds.includes(id));
  const isStage3Done = isAllListCollected && isBasketScanned;

  const currentStage: 1 | 2 | 3 = !isStage1Done ? 1 : !isStage2Done ? 2 : 3;

  useEffect(() => {
    soundEngine.speakTurkish(
      'Markete hoş geldin! Üç aşamada alışveriş yapacağız. Birinci aşama: sol taraftaki süt dolabının kapısını açıp sütleri ve peyniri sepete koyalım!'
    );
  }, []);

  const handleAskZumiMarketHint = () => {
    if (!isFridgeOpen) {
      soundEngine.speakTurkish(
        'Birinci aşamadayız! Sol taraftaki mavi süt dolabının kapısına dokunarak kapağı açalım!'
      );
      return;
    }
    const nextDairy = DAIRY_IDS.find((id) => !collectedIds.includes(id));
    if (nextDairy) {
      const item = GROCERY_ITEMS.find((i) => i.id === nextDairy);
      soundEngine.speakTurkish(
        `Dolaptaki ${item?.name || 'süt ürününü'} tutup aşağıdaki hasır sepete sürükleyelim!`
      );
      return;
    }
    if (!isProduceWeighed) {
      soundEngine.speakTurkish(
        'İkinci aşamaya geçtik! Sağdaki manav tezgahında duran altın terazi düğmesine dokunup elma ve ekmeği tartalım!'
      );
      return;
    }
    const nextProduce = PRODUCE_BAKERY_IDS.find((id) => !collectedIds.includes(id));
    if (nextProduce) {
      const item = GROCERY_ITEMS.find((i) => i.id === nextProduce);
      soundEngine.speakTurkish(
        `Tarttığımız ${item?.name || 'yiyeceği'} tutup aşağıdaki hasır sepete sürükleyelim!`
      );
      return;
    }
    if (!isBasketScanned) {
      soundEngine.speakTurkish(
        'Üçüncü aşamadayız! Sepetin üzerindeki parlayan yıldız kontrol düğmesine dokunarak ürünleri kasada okutalım!'
      );
      return;
    }
    soundEngine.speakTurkish(
      'Her şey hazır! Şimdi sağ alttaki altın kasa ziline basarak alışverişi tamamlayalım!'
    );
  };

  const handleOpenFridge = () => {
    if (isFridgeOpen) return;
    soundEngine.playSparkleAction();
    setIsFridgeOpen(true);
    setShowPraise(true);
    setTimeout(() => setShowPraise(false), 700);
    soundEngine.speakTurkish(
      'Süt dolabı açıldı! Şimdi iki taze sütü ve peyniri hasır sepete sürükleyelim!'
    );
  };

  const handleWeighProduce = () => {
    if (isProduceWeighed) return;
    soundEngine.playSparkleAction();
    setIsProduceWeighed(true);
    setShowPraise(true);
    setTimeout(() => setShowPraise(false), 700);
    soundEngine.speakTurkish(
      'Terazide tartım tamam! Elmamız ve köy ekmeğimiz tam kıvamında. Şimdi ikisini de sepete sürükleyebilirsin!'
    );
  };

  const handleScanBasket = () => {
    if (!isAllListCollected || isBasketScanned) return;
    soundEngine.playSparkleAction();
    setIsBasketScanned(true);
    setShowPraise(true);
    setTimeout(() => setShowPraise(false), 700);
    soundEngine.speakTurkish(
      'Bip! Tüm sağlıklı ürünlerimizi kasada kontrol ettik! Şimdi sağ alttaki altın kasa ziline dokun!'
    );
  };

  const isPointOverBasket = (clientX: number, clientY: number): boolean => {
    const el = basketRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const pad = 25;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const attemptCollectItem = (item: GroceryItem) => {
    if (item.isOnList) {
      if (collectedIds.includes(item.id)) return;

      // If item is produce/bakery and hasn't been weighed yet, auto-weigh or prompt kindly!
      if (item.needsWeighing && !isProduceWeighed) {
        setIsProduceWeighed(true);
      }

      const next = [...collectedIds, item.id];
      setCollectedIds(next);
      setSelectedId(null);
      setShowPraise(true);
      soundEngine.playCorrectDrop(next.length);

      setTimeout(() => setShowPraise(false), 700);

      const allDairyDone = DAIRY_IDS.every((d) => next.includes(d));
      const allListDone = LIST_REQUIRED_IDS.every((req) => next.includes(req));

      if (allListDone) {
        soundEngine.speakTurkish(
          'Sepetimiz doldu! Şimdi üçüncü aşama için sepetin yanındaki yıldız kontrol düğmesine ve ardından altın kasa ziline dokun!'
        );
      } else if (allDairyDone && DAIRY_IDS.includes(item.id)) {
        soundEngine.speakTurkish(
          'Birinci aşama tamamlandı! Şimdi ikinci aşama için sağdaki altın teraziye dokunup elma ve ekmeği tartalım!'
        );
      } else {
        soundEngine.speakTurkish(item.voiceHint);
      }
    } else {
      soundEngine.playGentleBounce();
      setBouncingId(item.id);
      soundEngine.speakTurkish(item.voiceHint);
      setTimeout(() => setBouncingId(null), 700);
    }
  };

  const handleRingCheckoutBell = () => {
    if (!isAllListCollected) {
      soundEngine.playGentleBounce();
      soundEngine.speakTurkish('Önce yukarıdaki listedeki tüm yiyecekleri sepete koyalım!');
      return;
    }
    if (!isBasketScanned) {
      setIsBasketScanned(true);
    }
    soundEngine.playMissionComplete();
    soundEngine.speakTurkish(
      'Yaşasın! Üç aşamalı sağlıklı market alışverişimizi tamamladık ve otuz yıldız yakıtı kazandık!'
    );
    setShowVictoryModal(true);
  };

  return (
    <div className="relative flex-1 flex flex-col px-3 pb-3 pt-1 overflow-hidden select-none">
      {/* FULL-SCREEN STORYBOOK GROCERY & DAIRY BOUTIQUE DIORAMA */}
      <div className="relative flex-1 soft-3d-card border-[4px] border-[#FFFDF8] overflow-hidden bg-[#D6E8C4] flex flex-col justify-between">
        {/* High-Resolution 3D Isometric Watercolor Market Painting (or User Custom Background) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={sceneDef.backgroundUrl || '/assets/market-3d.jpg'}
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
          {isFridgeOpen && (
            <div
              style={{ left: '36%', top: '52%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-32 h-24 rounded-full bg-white/45 blur-xl animate-pulse"
            />
          )}
        </div>

        {/* ============================================================
            TOP IN-MISSION ZUMI COMPANION + 3-STAGE SHOPPING RIBBON
           ============================================================ */}
        <div className="relative z-30 flex flex-col gap-1">
          <ZumiMissionGuide
            mood={showPraise || isAllListCollected ? 'cheering' : 'normal'}
            voiceText="1. Süt dolabını aç, 2. Manavda elma ve ekmeği tart, 3. Kasada kontrol edip zile bas!"
            onAskHint={handleAskZumiMarketHint}
            visualBubble={
              <div className="flex items-center justify-around gap-1 w-full">
                {LIST_REQUIRED_IDS.map((reqId) => {
                  const isDone = collectedIds.includes(reqId);
                  return (
                    <div
                      key={reqId}
                      className={`relative w-10 h-10 rounded-xl border-2 flex items-center justify-center transition-all duration-300 ${
                        isDone
                          ? 'bg-[#DDF7E8] border-[#52AD82] scale-105'
                          : 'bg-[#FFFDF8] border-[#D9C8B2]'
                      }`}
                    >
                      <GroceryItemSVG id={reqId} className="w-8 h-8" />
                      {isDone && (
                        <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#52AD82] text-white text-[10px] font-black flex items-center justify-center shadow">
                          ✓
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            }
          />

          {/* 3-STAGE STORYBOOK PROGRESS BAR (Aşama 1: Süt Dolabı ➜ Aşama 2: Manav Tartı ➜ Aşama 3: Kasa) */}
          <div className="mx-2.5 px-2.5 py-1 rounded-full bg-[#FFF9ED]/92 backdrop-blur-sm border-2 border-[#E2C285] shadow-md flex items-center justify-between gap-1.5">
            <div
              className={`flex-1 py-0.5 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-black transition-all ${
                isStage1Done
                  ? 'bg-[#DDF7E8] text-[#236B48] border border-[#68C496]'
                  : currentStage === 1
                  ? 'bg-[#FFF0C2] text-[#5C3D1E] border-2 border-[#E5A232] scale-105 shadow-sm'
                  : 'bg-[#F2EAE0] text-[#8C7A6B]'
              }`}
            >
              <GroceryItemSVG id="milk-1" className="w-4 h-4" />
              <span>{collectedDairyCount}/3</span>
              {isStage1Done && <span>✓</span>}
            </div>

            <span className="text-xs font-black text-[#C27A32]">➜</span>

            <div
              className={`flex-1 py-0.5 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-black transition-all ${
                isStage2Done
                  ? 'bg-[#DDF7E8] text-[#236B48] border border-[#68C496]'
                  : currentStage === 2
                  ? 'bg-[#FFF0C2] text-[#5C3D1E] border-2 border-[#E5A232] scale-105 shadow-sm'
                  : 'bg-[#F2EAE0] text-[#8C7A6B]'
              }`}
            >
              <GroceryItemSVG id="apple" className="w-4 h-4" />
              <span>{(isProduceWeighed ? 1 : 0) + collectedProduceCount}/3</span>
              {isStage2Done && <span>✓</span>}
            </div>

            <span className="text-xs font-black text-[#C27A32]">➜</span>

            <div
              className={`flex-1 py-0.5 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-black transition-all ${
                isStage3Done
                  ? 'bg-[#DDF7E8] text-[#236B48] border border-[#68C496]'
                  : currentStage === 3
                  ? 'bg-[#FFF0C2] text-[#5C3D1E] border-2 border-[#E5A232] scale-105 shadow-sm'
                  : 'bg-[#F2EAE0] text-[#8C7A6B]'
              }`}
            >
              <Bell3DIcon className="w-4 h-4" />
              <span>{isBasketScanned ? '2/2' : isAllListCollected ? '1/2' : '0/2'}</span>
              {isStage3Done && <span>✓</span>}
            </div>
          </div>
        </div>

        {/* Interactive Fairy-Tale Book Trigger in the Market */}
        <RoomStoryBookTrigger sceneId={mission.id || 'grocery-milk'} isEditMode={isEditMode} />

        {/* ============================================================
            STAGE 1: INTERACTIVE GLASS FRIDGE DOOR
           ============================================================ */}
        {(!isFridgeOpen || isEditMode) && (
          <button
            type="button"
            onClick={handleOpenFridge}
            style={{
              left: `${fridgeDoorNode.x}%`,
              top: `${fridgeDoorNode.y}%`,
              width: `${fridgeDoorNode.widthPct ?? 24}%`,
              height: `${fridgeDoorNode.heightPct ?? 34}%`,
              transform: `translate(-50%, -50%) rotate(${fridgeDoorNode.rotation}deg)`,
            }}
            className="absolute rounded-2xl bg-gradient-to-br from-[#DDF4FF]/70 via-[#B8E2FA]/55 to-[#8CC6EC]/65 backdrop-blur-[2px] border-[3px] border-[#FFFDF8] shadow-xl z-30 flex flex-col items-center justify-center gap-2 cursor-pointer hover:brightness-105 active:scale-95 transition"
            aria-label="Süt Dolabının Kapısını Aç"
          >
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 w-2.5 h-16 rounded-full bg-gradient-to-b from-[#FFF3B8] to-[#D99B38] border-2 border-[#3A2E3F] shadow" />
            <div className="soft-3d-pill bg-[#FFF9ED] border-2 border-[#E5B85C] px-3 py-1.5 flex items-center gap-1.5 shadow-lg animate-bounce">
              <Star3DIcon className="w-6 h-6" />
            </div>
          </button>
        )}

        {/* ============================================================
            STAGE 2: INTERACTIVE GOLDEN PRODUCE WEIGHING SCALE
           ============================================================ */}
        <button
          type="button"
          onClick={handleWeighProduce}
          style={{
            left: `${scaleNode.x}%`,
            top: `${scaleNode.y}%`,
            transform: `translate(-50%, -50%) rotate(${scaleNode.rotation}deg)`,
          }}
          className={`absolute z-25 soft-3d-pill px-2.5 py-1.5 border-2 flex items-center gap-1 shadow-xl transition cursor-pointer ${
            isProduceWeighed
              ? 'bg-[#DDF7E8]/95 border-[#52AD82] scale-95'
              : currentStage === 2
              ? 'bg-[#FFF9ED] border-[#E5A232] ring-4 ring-[#FAD47B] animate-bounce'
              : 'bg-[#FFF9ED]/90 border-[#D9C8B2]'
          }`}
          aria-label="Manav Terazisinde Tart"
          title="Manav Terazisi"
        >
          {/* Vintage Brass Market Scale SVG Icon */}
          <svg
            viewBox="0 0 36 36"
            style={{ width: `${scaleNode.size * 0.78}px`, height: `${scaleNode.size * 0.78}px` }}
            fill="none"
          >
            <path d="M8 12 Q18 18 28 12" stroke="#3A2E3F" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="18" y1="15" x2="18" y2="26" stroke="#3A2E3F" strokeWidth="2.5" />
            <circle cx="18" cy="23" r="6.5" fill="#FFFDF5" stroke="#3A2E3F" strokeWidth="2" />
            <line
              x1="18"
              y1="23"
              x2={isProduceWeighed ? '22' : '15'}
              y2="19"
              stroke="#E85A70"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <rect x="11" y="28" width="14" height="4" rx="2" fill="#E5A232" stroke="#3A2E3F" strokeWidth="1.8" />
          </svg>
          {isProduceWeighed ? (
            <span className="text-xs font-black text-[#236B48]">✓</span>
          ) : (
            <Star3DIcon className="w-4 h-4 animate-spin" />
          )}
        </button>

        {/* ============================================================
            DRAGGABLE STORYBOOK GROCERY ITEMS ON SHELVES
           ============================================================ */}
        {GROCERY_ITEMS.map((item) => {
          if (collectedIds.includes(item.id) && !isEditMode) return null;
          const isLockedBehindDoor = item.insideFridge && !isFridgeOpen && !isEditMode;
          const isDraggingThis = dragState?.item.id === item.id;
          const isSelected = selectedId === item.id;
          const isBouncing = bouncingId === item.id;
          const itemNode = getNode(item.id);

          const deltaX = isDraggingThis ? dragState.currentX - dragState.startX : 0;
          const deltaY = isDraggingThis ? dragState.currentY - dragState.startY : 0;
          const { style: nodeStyle, animClass } = getNodeVisualStyle(itemNode);

          return (
            <button
              key={item.id}
              type="button"
              disabled={isLockedBehindDoor}
              onPointerDown={(e) => {
                if (isLockedBehindDoor) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                soundEngine.playPickup();
                setSelectedId(item.id);
                setDragState({
                  item,
                  pointerId: e.pointerId,
                  startX: e.clientX,
                  startY: e.clientY,
                  currentX: e.clientX,
                  currentY: e.clientY,
                });
              }}
              onPointerMove={(e) => {
                if (!dragState || e.pointerId !== dragState.pointerId) return;
                e.preventDefault();
                setIsBasketHovered(isPointOverBasket(e.clientX, e.clientY));
                setDragState((prev) =>
                  prev ? { ...prev, currentX: e.clientX, currentY: e.clientY } : null
                );
              }}
              onPointerUp={(e) => {
                if (!dragState || e.pointerId !== dragState.pointerId) return;
                e.preventDefault();
                const over = isPointOverBasket(e.clientX, e.clientY);
                const dropped = dragState.item;
                setIsBasketHovered(false);
                setDragState(null);
                if (over) {
                  attemptCollectItem(dropped);
                }
              }}
              style={{
                ...nodeStyle,
                width: `${itemNode.size + 8}px`,
                height: `${itemNode.size + 8}px`,
                transform: isDraggingThis
                  ? `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(1.26)`
                  : nodeStyle.transform,
                touchAction: 'none',
              }}
              className={`absolute rounded-full flex flex-col items-center justify-center focus:outline-none ${
                isDraggingThis
                  ? 'z-40 toy-3d-dragging cursor-grabbing'
                  : isSelected
                  ? 'z-25 ring-4 ring-[#FAD47B] bg-[#FFFDF7]/65 scale-110'
                  : 'z-20 hover:scale-110 toy-3d-shadow cursor-grab'
              } ${isBouncing ? 'animate-wiggle' : animClass}`}
              aria-label={item.name}
            >
              <div
                style={{ width: `${itemNode.size}px`, height: `${itemNode.size}px` }}
                className="flex items-center justify-center"
              >
                <img
                  src={itemNode.sprite}
                  alt={itemNode.label}
                  draggable={false}
                  className="w-full h-full object-contain"
                />
              </div>
              {item.needsWeighing && isProduceWeighed && (
                <div className="-mt-1.5 px-1.5 py-0.2 rounded-full bg-[#DDF7E8] border border-[#52AD82] text-[9px] font-black text-[#236B48] shadow">
                  ✓
                </div>
              )}
            </button>
          );
        })}

        {/* ============================================================
            BOTTOM FOREGROUND: STORYBOOK WOVEN SHOPPING BASKET, SCANNER & BELL!
           ============================================================ */}
        <div className="relative z-25 flex items-end justify-between gap-2.5 px-3 pb-2.5 pt-1.5 bg-gradient-to-t from-[#7A4E2D]/40 via-[#9E683C]/15 to-transparent">
          {/* Storybook Woven Market Basket Drop Target */}
          <div
            ref={basketRef}
            onClick={() => {
              if (!selectedId) return;
              const item = GROCERY_ITEMS.find((i) => i.id === selectedId);
              if (item) attemptCollectItem(item);
            }}
            className={`flex-1 soft-3d-card bg-gradient-to-b from-[#FFF8E6]/95 to-[#F2D49C]/95 border-[2.5px] px-2.5 py-1.5 flex items-center justify-between gap-2 cursor-pointer transition-all ${
              isBasketHovered
                ? 'scale-105 -translate-y-1.5 border-[#3E3242] shadow-[0_14px_24px_rgba(245,204,126,0.9)]'
                : 'border-[#D4A052]'
            }`}
          >
            <div className="relative flex items-center gap-1.5">
              <img
                src="/assets/sprites/shopping-basket.png"
                alt="Hasır Alışveriş Sepeti"
                draggable={false}
                style={{ width: `${basketSizeNode.size}px`, height: `${basketSizeNode.size}px` }}
                className="object-contain drop-shadow-[0_4px_8px_rgba(42,26,16,0.4)] relative z-10"
              />
              {/* Collected Storybook Grocery Items Tucked Inside Basket */}
              <div className="flex items-center flex-wrap gap-0.5 max-w-[125px]">
                {collectedIds.map((cId) => (
                  <div key={cId} className="relative">
                    <GroceryItemSVG id={cId} className="w-7 h-7" />
                    {isBasketScanned && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#52AD82] text-white text-[8px] font-black flex items-center justify-center">
                        ✓
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Stage 3 Step 1: Checkout Star Scanner Button */}
            {isAllListCollected && !isBasketScanned && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleScanBasket();
                }}
                className="soft-3d-pill bg-[#FFF0C2] border-2 border-[#E5A232] px-2 py-1 flex items-center gap-1 shadow-md animate-bounce shrink-0"
                aria-label="Ürünleri Kasada Kontrol Et"
              >
                <Star3DIcon className="w-4 h-4 animate-spin" />
                <span className="text-[11px] font-black text-[#5C3D1E]">1</span>
              </button>
            )}
          </div>

          {/* Stage 3 Step 2: Interactive Brass Checkout Counter Bell (`Bell3DIcon`) */}
          <button
            type="button"
            onClick={handleRingCheckoutBell}
            className={`w-18 h-18 soft-3d-card border-[2.5px] flex flex-col items-center justify-center gap-0.5 transition-all ${
              isAllListCollected && isBasketScanned
                ? 'bg-gradient-to-b from-[#FFF4B8] via-[#FAD066] to-[#E59838] border-[#3E3242] animate-bounce shadow-[0_0_20px_#FAD066]'
                : isAllListCollected
                ? 'bg-[#FFF4B8] border-[#E5A232] animate-pulse'
                : 'bg-[#FFF9ED]/95 border-[#D9C8B2]'
            }`}
            aria-label="Kasa Ziline Bas"
          >
            <Bell3DIcon isRinging={isAllListCollected} className="w-9 h-9" />
            <div className="flex items-center gap-0.5">
              <span className="text-[11px] font-black text-[#3E2C18]">
                {collectedIds.length}/{LIST_REQUIRED_IDS.length}
              </span>
              <Star3DIcon className="w-3.5 h-3.5" />
            </div>
          </button>
        </div>

        {/* Extra Custom Storybook Props Added in Level Editor */}
        <CustomScenePropsLayer sceneId={mission.id || 'grocery-milk'} isEditMode={isEditMode} />

        {/* Direct Canvas Drag & Resize Overlay when Edit Mode is Active */}
        {isEditMode && onSelectNode && (
          <SceneEditorCanvasOverlay
            sceneId={mission.id || 'grocery-milk'}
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
              <GroceryItemSVG id="milk-1" className="w-12 h-12 animate-bounce" />
              <Star3DIcon className="w-12 h-12 animate-pulse" />
              <GroceryItemSVG id="apple" className="w-12 h-12 animate-bounce" />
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
