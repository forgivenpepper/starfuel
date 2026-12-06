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
import {
  computeDragTilt,
  flySpriteToTarget,
  spawnSparkleBurstAt,
} from '../utils/dragFlight';
import { MarketScaleModal } from './MarketScaleModal';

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
  const [isFridgeSwinging, setIsFridgeSwinging] = useState<boolean>(false);
  const [collectedIds, setCollectedIds] = useState<GroceryItemType[]>([]);

  // Stage 2: Market Scale Weighing Interaction before Produce Collection
  const [isProduceWeighed, setIsProduceWeighed] = useState<boolean>(false);
  const [showScaleModal, setShowScaleModal] = useState<boolean>(false);
  const [scaleInitialProduce, setScaleInitialProduce] = useState<'apple' | 'bread' | null>(null);
  const [isScaleHovered, setIsScaleHovered] = useState<boolean>(false);

  // Stage 3: Checkout Scanner Check & Golden Bell Ring
  const [isBasketScanned, setIsBasketScanned] = useState<boolean>(false);

  const [selectedId, setSelectedId] = useState<GroceryItemType | null>(null);
  const [flyingIds, setFlyingIds] = useState<GroceryItemType[]>([]);
  const [bouncingId, setBouncingId] = useState<GroceryItemType | null>(null);
  const [dragState, setDragState] = useState<{
    item: GroceryItem;
    pointerId: number;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    lastX: number;
    tilt: number;
  } | null>(null);
  const [isBasketHovered, setIsBasketHovered] = useState<boolean>(false);
  const [celebratingBasket, setCelebratingBasket] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);
  const [showPraise, setShowPraise] = useState<boolean>(false);

  const basketRef = useRef<HTMLDivElement | null>(null);
  const scaleButtonRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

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

  const handleOpenFridge = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isFridgeOpen || isFridgeSwinging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    spawnSparkleBurstAt(rect.left + rect.width * 0.6, rect.top + rect.height * 0.5, '#A5D8FA');
    soundEngine.playSparkleAction();
    setIsFridgeSwinging(true);
    setShowPraise(true);
    setTimeout(() => setShowPraise(false), 700);
    setTimeout(() => {
      setIsFridgeOpen(true);
      setIsFridgeSwinging(false);
    }, 480);
    soundEngine.speakTurkish(
      'Süt dolabı açıldı! Şimdi iki taze sütü ve peyniri hasır sepete sürükleyelim!'
    );
  };

  const handleWeighProduce = (
    e?: React.MouseEvent<HTMLButtonElement>,
    preDroppedItem?: 'apple' | 'bread' | null
  ) => {
    if (showScaleModal) return;
    if (e) {
      const rect = e.currentTarget.getBoundingClientRect();
      spawnSparkleBurstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, '#FFD166');
    }
    soundEngine.playPickup();
    setScaleInitialProduce(preDroppedItem ?? null);
    setShowScaleModal(true);
  };

  const handleFinishScaleModal = () => {
    setShowScaleModal(false);
    setScaleInitialProduce(null);
    if (!isProduceWeighed) {
      setIsProduceWeighed(true);
      setShowPraise(true);
      setTimeout(() => setShowPraise(false), 700);
    }
  };

  const isPointOverScale = (clientX: number, clientY: number): boolean => {
    const el = scaleButtonRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const pad = 28;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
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
    const pad = 34;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const attemptCollectItem = (item: GroceryItem, sourceRect?: DOMRect | null) => {
    if (item.isOnList) {
      if (collectedIds.includes(item.id) || flyingIds.includes(item.id)) return;

      // If item is produce/bakery and hasn't been weighed yet, auto-weigh or prompt kindly!
      if (item.needsWeighing && !isProduceWeighed) {
        setIsProduceWeighed(true);
      }

      const itemNode = getNode(item.id);
      const fromRect = sourceRect || itemRefs.current[item.id]?.getBoundingClientRect() || null;
      const toRect = basketRef.current?.getBoundingClientRect() || null;
      setSelectedId(null);

      const finalize = () => {
        setFlyingIds((prev) => prev.filter((id) => id !== item.id));
        setCollectedIds((prev) => {
          if (prev.includes(item.id)) return prev;
          const next = [...prev, item.id];
          setShowPraise(true);
          setCelebratingBasket(true);
          soundEngine.playCorrectDrop(next.length);

          setTimeout(() => setShowPraise(false), 700);
          setTimeout(() => setCelebratingBasket(false), 580);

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
          return next;
        });
      };

      if (fromRect && toRect) {
        setFlyingIds((prev) => [...prev, item.id]);
        flySpriteToTarget({
          spriteUrl: itemNode.sprite,
          fromRect,
          toRect,
          size: Math.max(46, itemNode.size + 2),
          durationMs: 360,
          onArrive: finalize,
        });
      } else {
        finalize();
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
        {/* Full-Screen Vertical 3D Isometric Watercolor Market Painting */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={sceneDef.backgroundUrl || '/assets/market-3d.jpg'}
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
          {isFridgeOpen && (
            <div
              style={{ left: `${fridgeDoorNode.x}%`, top: `${fridgeDoorNode.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-32 h-24 rounded-full bg-white/45 blur-xl animate-pulse"
            />
          )}
        </div>

        {/* ============================================================
            TOP IN-MISSION ZUMI COMPANION + 3-STAGE SHOPPING RIBBON
           ============================================================ */}
        <div className="relative z-20 flex flex-col gap-1 shrink-0">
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

          {/* 3-STAGE STORYBOOK PROGRESS BAR (Sculpted Ribbon) */}
          <div className="mx-2.5 px-2.5 py-1 rounded-full scene-stage-ribbon flex items-center justify-between gap-1.5">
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

            {/* STAGE 1: RETRO STORYBOOK GLASS DAIRY COOLER DOOR (SWINGS OPEN ON LEFT HINGE!) */}
            {(!isFridgeOpen || isEditMode) && (
              <button
                type="button"
                onClick={handleOpenFridge}
                style={{
                  left: `${fridgeDoorNode.x}%`,
                  top: `${fridgeDoorNode.y}%`,
                  width: `${fridgeDoorNode.widthPct ?? 31}%`,
                  height: `${fridgeDoorNode.heightPct ?? 35}%`,
                  zIndex: 30,
                  transform: `translate(-50%, -50%) rotate(${fridgeDoorNode.rotation}deg)`,
                }}
                className={`group absolute rounded-t-[28px] rounded-b-[14px] market-fridge-door backdrop-blur-[1.5px] flex flex-col items-center justify-end pb-3 cursor-pointer focus:outline-none overflow-hidden ${
                  isFridgeSwinging ? 'market-fridge-door-opening' : ''
                }`}
                aria-label="Süt Dolabının Kapısını Aç"
              >
                {/* Delicate Watercolor Glass Reflection Streaks */}
                <div className="pointer-events-none absolute -inset-y-8 left-[14%] w-7 rotate-[18deg] bg-white/38 blur-[1.5px]" />
                <div className="pointer-events-none absolute -inset-y-8 left-[34%] w-2.5 rotate-[18deg] bg-white/28 blur-[1px]" />

                {/* Subtle Cool Frost Mist along Bottom Glass Edge */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#E5F6FF]/55 to-transparent" />

                {/* Retro Left Hinge Pins */}
                <div className="pointer-events-none absolute left-1 top-[20%] w-1.5 h-4 rounded-full bg-gradient-to-b from-[#FFF2C6] to-[#B67E2A] border border-[#5C3B1C]/65" />
                <div className="pointer-events-none absolute left-1 bottom-[20%] w-1.5 h-4 rounded-full bg-gradient-to-b from-[#FFF2C6] to-[#B67E2A] border border-[#5C3B1C]/65" />

                {/* Sculpted Vintage Brass Vertical Fridge Handle with Mounting Brackets */}
                <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 flex flex-col items-center">
                  <div className="w-3.5 h-2 rounded-full bg-[#B57B24] border border-[#5C3B1C] -mb-0.5" />
                  <div className="w-2.5 h-16 rounded-full bg-gradient-to-r from-[#FFF7CE] via-[#E5A742] to-[#9E6218] border-[1.6px] border-[#5C3B1C] shadow-[2px_3px_5px_rgba(38,54,74,0.35)]" />
                  <div className="w-3.5 h-2 rounded-full bg-[#B57B24] border border-[#5C3B1C] -mt-0.5" />
                </div>

                {/* Tasteful Vintage Parchment Door Tag (Leaves Glass & Milk Bottles Visible!) */}
                <div className="relative z-10 animate-gentle-bob">
                  <div className="market-tag px-2.5 py-0.5 flex items-center gap-1 group-hover:scale-105 transition-transform">
                    <span className="text-[10.5px] font-black tracking-tight whitespace-nowrap">
                      Kapıyı Aç
                    </span>
                    <Star3DIcon className="w-3.5 h-3.5" />
                  </div>
                </div>
              </button>
            )}

            {/* STAGE 2: STANDALONE HAND-PAINTED WATERCOLOR BRASS SCALE (NO BUBBLE!) */}
            <button
              ref={scaleButtonRef}
              type="button"
              onClick={handleWeighProduce}
              style={{
                left: `${scaleNode.x}%`,
                top: `${scaleNode.y}%`,
                zIndex: 25,
                transform: `translate(-50%, -50%) rotate(${scaleNode.rotation}deg)`,
              }}
              className="absolute focus:outline-none cursor-pointer group"
              aria-label="Manav Terazisinde Tart"
              title="Manav Terazisi"
            >
              <div
                className={`relative flex flex-col items-center transition-spring ${
                  isScaleHovered
                    ? 'scale-115 -translate-y-1'
                    : 'group-hover:scale-108 group-active:scale-95'
                }`}
              >
                {/* Grounded Warm Shadow Directly on the Wooden Market Counter */}
                <div className="pointer-events-none absolute bottom-3 w-[74%] h-3 rounded-full bg-[#3D2410]/38 blur-[3px]" />

                {/* Subtle Sunlit Golden Aura behind the Brass Scale ONLY when Stage 2 Active or Dragging Produce Over */}
                {!isProduceWeighed && (currentStage === 2 || isScaleHovered) && (
                  <div className="pointer-events-none absolute inset-1 rounded-full bg-[#FFE28A]/45 blur-xl animate-pulse" />
                )}

                {/* Pure Hand-Painted Watercolor Brass Scale Resting Directly on the Counter */}
                <img
                  src="/assets/sprites/brass-scale.png"
                  alt="Manav Terazisi"
                  draggable={false}
                  style={{
                    width: `${Math.round(scaleNode.size * 1.92)}px`,
                    height: `${Math.round(scaleNode.size * 1.78)}px`,
                  }}
                  className={`relative z-10 object-contain transition-all duration-300 ${
                    !isProduceWeighed && (currentStage === 2 || isScaleHovered)
                      ? 'market-scale-glow animate-gentle-bob'
                      : 'market-scale-resting'
                  }`}
                />

                {/* Slender Vintage Market Counter Price-Tag Style Label (Tucked Under Pedestal Base) */}
                {isProduceWeighed ? (
                  <div className="relative z-20 -mt-2 market-tag-mint px-2 py-0.5 text-[10px] font-black whitespace-nowrap animate-pop-in">
                    850 g ✓
                  </div>
                ) : (
                  <div
                    className={`relative z-20 -mt-2 px-2 py-0.5 text-[10px] font-black whitespace-nowrap flex items-center gap-1 transition-all ${
                      currentStage === 2 || isScaleHovered
                        ? 'market-tag ring-2 ring-[#FAD47B]/80'
                        : 'market-tag opacity-90'
                    }`}
                  >
                    <span>{isScaleHovered ? 'Bırak & Tart!' : 'Terazide Tart'}</span>
                    {(currentStage === 2 || isScaleHovered) && (
                      <Star3DIcon className="w-3 h-3" />
                    )}
                  </div>
                )}
              </div>
            </button>

            {/* DRAGGABLE STORYBOOK GROCERY ITEMS ON SHELVES */}
            {GROCERY_ITEMS.map((item) => {
              if ((collectedIds.includes(item.id) || flyingIds.includes(item.id)) && !isEditMode) {
                return null;
              }
              const isLockedBehindDoor = item.insideFridge && !isFridgeOpen && !isEditMode;
              const isDraggingThis = dragState?.item.id === item.id;
              const isSelected = selectedId === item.id;
              const isBouncing = bouncingId === item.id;
              const itemNode = getNode(item.id);

              const deltaX = isDraggingThis ? dragState.currentX - dragState.startX : 0;
              const deltaY = isDraggingThis ? dragState.currentY - dragState.startY : 0;
              const dragTilt = isDraggingThis ? dragState.tilt : 0;
              const { style: nodeStyle, animClass } = getNodeVisualStyle(itemNode);

              const finishGroceryPointer = (e: React.PointerEvent<HTMLButtonElement>) => {
                if (!dragState || e.pointerId !== dragState.pointerId) return;
                e.preventDefault();
                const movedDistance = Math.hypot(
                  e.clientX - dragState.startX,
                  e.clientY - dragState.startY
                );
                const overBasket = isPointOverBasket(e.clientX, e.clientY);
                const overScale =
                  Boolean(dragState.item.needsWeighing) &&
                  !isProduceWeighed &&
                  isPointOverScale(e.clientX, e.clientY);
                const releaseRect = e.currentTarget.getBoundingClientRect();
                const dropped = dragState.item;
                setIsBasketHovered(false);
                setIsScaleHovered(false);
                setDragState(null);
                if (overScale) {
                  handleWeighProduce(
                    undefined,
                    dropped.id === 'apple' || dropped.id === 'bread' ? dropped.id : null
                  );
                } else if (overBasket) {
                  attemptCollectItem(dropped, releaseRect);
                } else if (movedDistance > 25) {
                  soundEngine.playGentleBounce();
                }
              };

              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[item.id] = el;
                  }}
                  type="button"
                  disabled={isLockedBehindDoor}
                  onPointerDown={(e) => {
                    if (isLockedBehindDoor || isEditMode) return;
                    e.preventDefault();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // ignore
                    }
                    soundEngine.playPickup();
                    setSelectedId(item.id);
                    setDragState({
                      item,
                      pointerId: e.pointerId,
                      startX: e.clientX,
                      startY: e.clientY,
                      currentX: e.clientX,
                      currentY: e.clientY,
                      lastX: e.clientX,
                      tilt: 0,
                    });
                  }}
                  onPointerMove={(e) => {
                    if (!dragState || e.pointerId !== dragState.pointerId) return;
                    e.preventDefault();
                    setIsBasketHovered(isPointOverBasket(e.clientX, e.clientY));
                    setIsScaleHovered(
                      Boolean(dragState.item.needsWeighing) &&
                        !isProduceWeighed &&
                        isPointOverScale(e.clientX, e.clientY)
                    );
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
                  }}
                  onPointerUp={finishGroceryPointer}
                  onPointerCancel={finishGroceryPointer}
                  style={{
                    ...nodeStyle,
                    zIndex: isDraggingThis ? 90 : isSelected ? 35 : (nodeStyle.zIndex ?? 20),
                    width: `${itemNode.size + 10}px`,
                    height: `${itemNode.size + 10}px`,
                    willChange: isDraggingThis ? 'transform' : undefined,
                    transform: isDraggingThis
                      ? `translate3d(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px), 0) scale(1.26) rotate(${dragTilt.toFixed(1)}deg)`
                      : nodeStyle.transform,
                    touchAction: 'none',
                  }}
                  className={`absolute flex flex-col items-center justify-center focus:outline-none ${
                    isDraggingThis
                      ? 'toy-3d-dragging cursor-grabbing transition-none'
                      : isSelected
                      ? 'scale-112 cursor-grab transition-spring market-scale-glow'
                      : 'hover:scale-110 toy-3d-shadow cursor-grab transition-spring'
                  }`}
                  aria-label={item.name}
                >
                  {!isDraggingThis && (
                    <div className="pointer-events-none absolute bottom-1 w-[68%] h-2 rounded-full bg-[#3A2212]/32 blur-[2px]" />
                  )}
                  <div
                    style={{ width: `${itemNode.size}px`, height: `${itemNode.size}px` }}
                    className={`relative z-10 flex items-center justify-center ${
                      isBouncing ? 'animate-wiggle' : isDraggingThis ? '' : animClass
                    }`}
                  >
                    <img
                      src={itemNode.sprite}
                      alt={itemNode.label}
                      draggable={false}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  {item.needsWeighing && isProduceWeighed && (
                    <div className="relative z-20 -mt-1.5 market-tag-mint px-1.5 py-0.2 text-[9px] font-black whitespace-nowrap">
                      {item.id === 'apple' ? '350g ✓' : '500g ✓'}
                    </div>
                  )}
                </button>
              );
            })}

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

        {/* ============================================================
            BOTTOM FOREGROUND: STORYBOOK WOVEN SHOPPING BASKET, SCANNER & BELL!
           ============================================================ */}
        <div className="relative z-20 shrink-0 flex items-end justify-between gap-2.5 px-3 pb-2.5 pt-2 bg-gradient-to-t from-[#5C3A1E]/45 via-[#7A4E2D]/16 to-transparent">
          {/* Storybook Woven Market Basket Counter Dock */}
          <div
            ref={basketRef}
            onClick={() => {
              if (!selectedId) return;
              const item = GROCERY_ITEMS.find((i) => i.id === selectedId);
              if (item) attemptCollectItem(item);
            }}
            className={`relative flex-1 rounded-[24px] bg-[#FFFDF8] border-[2.5px] px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-spring ${
              isBasketHovered
                ? 'scale-[1.04] -translate-y-1.5 border-[#7A4B16] ring-4 ring-[#FAD47B] shadow-[0_14px_26px_rgba(245,204,126,0.9)]'
                : celebratingBasket
                ? 'scale-[1.03] border-[#48A175] shadow-[0_12px_22px_rgba(138,209,176,0.85)]'
                : 'border-[#D8A85C] scene-drop-pod'
            }`}
          >
            {/* Subtle Inner Stitched Parchment Trim */}
            <div className="pointer-events-none absolute inset-1 rounded-[19px] border border-dashed border-[#EAD5AE]/80" />

            <div className="relative z-10 flex items-center gap-2">
              <img
                src="/assets/sprites/shopping-basket.png"
                alt="Hasır Alışveriş Sepeti"
                draggable={false}
                style={{ width: `${basketSizeNode.size}px`, height: `${basketSizeNode.size}px` }}
                className="object-contain drop-shadow-[0_5px_8px_rgba(42,26,16,0.38)] relative z-10"
              />
              {/* Collected Storybook Grocery Items Tucked Inside Basket */}
              <div className="flex items-center flex-wrap gap-1 max-w-[130px]">
                {collectedIds.length === 0 ? (
                  <span className="text-[11px] font-black text-[#8B6842] leading-tight">
                    Ürünleri sepete sürükle
                  </span>
                ) : (
                  collectedIds.map((cId) => (
                    <div key={cId} className="relative animate-pop-in">
                      <GroceryItemSVG id={cId} className="w-7 h-7" />
                      {isBasketScanned && (
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#48A175] text-white text-[8px] font-black flex items-center justify-center shadow-sm">
                          ✓
                        </span>
                      )}
                    </div>
                  ))
                )}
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
                className="relative z-10 scene-action-pill-gold scene-shimmer px-2.5 py-1.5 flex items-center gap-1 animate-gentle-bob shrink-0"
                aria-label="Ürünleri Kasada Kontrol Et"
              >
                <Star3DIcon className="w-4 h-4" />
                <span className="text-[10.5px] font-black whitespace-nowrap">Kontrol</span>
              </button>
            )}
          </div>

          {/* Stage 3 Step 2: Vintage Brass Checkout Bell on Wooden Counter Plinth */}
          <button
            type="button"
            onClick={handleRingCheckoutBell}
            className={`relative w-[76px] h-[76px] rounded-[24px] border-[2.5px] flex flex-col items-center justify-center gap-0.5 transition-spring cursor-pointer active:scale-95 overflow-hidden ${
              isAllListCollected && isBasketScanned
                ? 'bg-gradient-to-b from-[#FFF6C4] via-[#FAD066] to-[#E59838] border-[#7A4B16] animate-gentle-bob scene-shimmer shadow-[0_5px_0_#9E6018,0_0_22px_rgba(250,212,123,0.95)]'
                : isAllListCollected
                ? 'bg-gradient-to-b from-[#FFFDF7] to-[#FFF0C2] border-[#D49A3A] shadow-[0_4px_0_#B57A22,0_8px_16px_rgba(46,26,10,0.3)] animate-pulse'
                : 'bg-[#FFFDF8] border-[#DFC28F] scene-drop-pod'
            }`}
            aria-label="Kasa Ziline Bas"
          >
            <div className="pointer-events-none absolute inset-1 rounded-[18px] border border-dashed border-[#E8D2A8]/75" />
            <Bell3DIcon isRinging={isAllListCollected} className="relative z-10 w-9 h-9" />
            <div className="relative z-10 flex items-center gap-0.5 market-tag px-1.5 py-0.2">
              <span className="text-[10px] font-black">
                {collectedIds.length}/{LIST_REQUIRED_IDS.length}
              </span>
              <Star3DIcon className="w-3 h-3" />
            </div>
          </button>
        </div>
      </div>

      {/* INTERACTIVE CHILD-DRIVEN WATERCOLOR MARKET SCALE MINI-GAME */}
      {showScaleModal && (
        <MarketScaleModal
          initialProduceId={scaleInitialProduce}
          onCompleteWeighing={handleFinishScaleModal}
          onClose={() => {
            setShowScaleModal(false);
            setScaleInitialProduce(null);
          }}
        />
      )}

      {/* VICTORY MODAL (Solid White) */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-white border-4 border-[#F0C869] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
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
              className="z-10 w-full py-4 px-6 storybook-cta-btn scene-shimmer font-black text-2xl flex items-center justify-center gap-3"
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
