import React, { useEffect, useRef, useState } from 'react';
import { MissionConfig } from '../types/game';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  Bell3DIcon,
  Rocket3DIcon,
  Star3DIcon,
  Storybook3DIcon,
} from './illustrations/StorybookIcons';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { RoomStoryBookletModal } from './RoomStoryBookletModal';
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
  const [isStoryOpen, setIsStoryOpen] = useState<boolean>(false);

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
          size: Math.max(58, Math.round(itemNode.size * 1.38)),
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
      {/* FULL-SCREEN REALISTIC STORYBOOK NEIGHBORHOOD MARKET DIORAMA */}
      <div className="relative flex-1 soft-3d-card border-[3px] border-[#FFFDF8] overflow-hidden bg-[#EEDCC2] flex flex-col justify-between">
        {/* Full-Screen Vertical 9:16 Sunlit Neighborhood Market Illustration */}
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
          {/* Subtle Soft Cold Mist Inside Open Fridge Glass Only */}
          {isFridgeOpen && (
            <div
              style={{
                left: `${fridgeDoorNode.x}%`,
                top: `${fridgeDoorNode.y}%`,
                width: `${fridgeDoorNode.widthPct ?? 19.5}%`,
                height: `${fridgeDoorNode.heightPct ?? 24.5}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-[14px] bg-gradient-to-b from-[#E8F8FF]/32 via-transparent to-[#DCF4FF]/38 pointer-events-none"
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
                      className={`relative w-9 h-9 rounded-xl border-[2px] flex items-center justify-center transition-all duration-300 ${
                        isDone
                          ? 'bg-[#DDF7E8] border-[#52AD82] scale-105'
                          : 'bg-[#FFFDF8] border-[#E2D1B8]'
                      }`}
                    >
                      <GroceryItemSVG id={reqId} className="w-7 h-7" />
                      {isDone && (
                        <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#48A878] text-white text-[9px] font-black flex items-center justify-center shadow">
                          ✓
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            }
          />

          {/* 3-STAGE STORYBOOK PROGRESS BAR + CLEAN INLINE MASAL BUTTON */}
          <div className="mx-2.5 flex items-center gap-1.5">
            <div className="flex-1 px-2 py-1 rounded-full bg-white/92 backdrop-blur-md border border-[#E8DAC4] shadow-sm flex items-center justify-between gap-1">
              <div
                className={`flex-1 py-0.5 px-1.5 rounded-full flex items-center justify-center gap-1 text-[11px] font-extrabold transition-all ${
                  isStage1Done
                    ? 'bg-[#E3F8EC] text-[#1D6340] border border-[#72C89E]'
                    : currentStage === 1
                    ? 'bg-[#FFF3CC] text-[#5C3A14] border border-[#E6AC38] shadow-sm'
                    : 'bg-[#F5EFE6] text-[#8E7B68]'
                }`}
              >
                <GroceryItemSVG id="milk-1" className="w-3.5 h-3.5" />
                <span>{collectedDairyCount}/3</span>
                {isStage1Done && <span>✓</span>}
              </div>

              <span className="text-[10px] font-black text-[#C99B62]">➜</span>

              <div
                className={`flex-1 py-0.5 px-1.5 rounded-full flex items-center justify-center gap-1 text-[11px] font-extrabold transition-all ${
                  isStage2Done
                    ? 'bg-[#E3F8EC] text-[#1D6340] border border-[#72C89E]'
                    : currentStage === 2
                    ? 'bg-[#FFF3CC] text-[#5C3A14] border border-[#E6AC38] shadow-sm'
                    : 'bg-[#F5EFE6] text-[#8E7B68]'
                }`}
              >
                <GroceryItemSVG id="apple" className="w-3.5 h-3.5" />
                <span>{(isProduceWeighed ? 1 : 0) + collectedProduceCount}/3</span>
                {isStage2Done && <span>✓</span>}
              </div>

              <span className="text-[10px] font-black text-[#C99B62]">➜</span>

              <div
                className={`flex-1 py-0.5 px-1.5 rounded-full flex items-center justify-center gap-1 text-[11px] font-extrabold transition-all ${
                  isStage3Done
                    ? 'bg-[#E3F8EC] text-[#1D6340] border border-[#72C89E]'
                    : currentStage === 3
                    ? 'bg-[#FFF3CC] text-[#5C3A14] border border-[#E6AC38] shadow-sm'
                    : 'bg-[#F5EFE6] text-[#8E7B68]'
                }`}
              >
                <Bell3DIcon className="w-3.5 h-3.5" />
                <span>{isBasketScanned ? '2/2' : isAllListCollected ? '1/2' : '0/2'}</span>
                {isStage3Done && <span>✓</span>}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playBookOpenHarp();
                setIsStoryOpen(true);
              }}
              className="px-2.5 py-1.5 rounded-full bg-white/94 hover:bg-white active:scale-95 border border-[#E8DAC4] shadow-sm flex items-center gap-1 text-[11px] font-extrabold text-[#5E3E1E] shrink-0 transition cursor-pointer"
              title="Bakkalın Masal Kitapçığını Aç"
            >
              <Storybook3DIcon className="w-3.5 h-3.5" />
              <span>Masal</span>
            </button>
          </div>
        </div>

            {/* STAGE 1: REALISTICALLY ALIGNED RETRO GLASS FRIDGE DOOR (FITS 1-TO-1 OVER PAINTED BLUE FRIDGE!) */}
            {(!isFridgeOpen || isEditMode) && (
              <button
                type="button"
                onClick={handleOpenFridge}
                style={{
                  left: `${fridgeDoorNode.x}%`,
                  top: `${fridgeDoorNode.y}%`,
                  width: `${fridgeDoorNode.widthPct ?? 19.5}%`,
                  height: `${fridgeDoorNode.heightPct ?? 24.5}%`,
                  zIndex: 30,
                  transform: `translate(-50%, -50%) rotate(${fridgeDoorNode.rotation}deg)`,
                }}
                className={`group absolute rounded-[14px] market-fridge-door backdrop-blur-[1px] flex flex-col items-center justify-center cursor-pointer focus:outline-none overflow-hidden ${
                  isFridgeSwinging ? 'market-fridge-door-opening' : ''
                }`}
                aria-label="Süt Dolabının Kapısını Aç"
                title="Süt Dolabını Aç"
              >
                {/* Realistic Diagonal Glass Reflection Streaks */}
                <div className="pointer-events-none absolute -inset-y-6 left-[16%] w-5 rotate-[18deg] bg-white/36 blur-[1px]" />
                <div className="pointer-events-none absolute -inset-y-6 left-[34%] w-2 rotate-[18deg] bg-white/25" />

                {/* Subtle Cool Condensation Along Bottom Glass Rim */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#E8F8FF]/55 to-transparent" />

                {/* Clean Tactile "Aç" Golden Medallion Centered on Glass Door */}
                <div className="relative z-10 flex flex-col items-center gap-1 animate-gentle-bob">
                  <div className="w-9 h-9 rounded-full bg-white/95 border-[2px] border-[#F0C04E] shadow-[0_6px_14px_rgba(44,68,94,0.28)] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Star3DIcon className="w-5 h-5" />
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-white/94 border border-[#D4E8F5] text-[10px] font-extrabold text-[#2B587A] shadow-sm">
                    Aç
                  </span>
                </div>
              </button>
            )}

            {/* STAGE 2: REALISTICALLY PROPORTIONED BRASS SCALE SEATED FLAT ON THE WOODEN COUNTER */}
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
                    ? 'scale-112 -translate-y-1'
                    : 'group-hover:scale-106 group-active:scale-95'
                }`}
              >
                {/* Realistic Dark-Oak Countertop Contact Shadow Directly Under Scale Base */}
                <div className="pointer-events-none absolute bottom-1.5 w-[76%] h-3 rounded-full bg-[#4A2B12]/48 blur-[3px]" />

                {!isProduceWeighed && (currentStage === 2 || isScaleHovered) && (
                  <div className="pointer-events-none absolute inset-1 rounded-full bg-[#FFE28A]/45 blur-xl animate-pulse" />
                )}

                {!isProduceWeighed && (currentStage === 2 || isScaleHovered) && (
                  <span className="asset-twinkle-spark top-0 right-1" />
                )}
                <img
                  src="/assets/sprites/brass-scale.png?v=4"
                  alt="Manav Terazisi"
                  draggable={false}
                  style={{
                    width: `${Math.round(scaleNode.size * 2.1)}px`,
                    height: `${Math.round(scaleNode.size * 1.95)}px`,
                  }}
                  className={`relative z-10 object-contain transition-all duration-300 ${
                    !isProduceWeighed && (currentStage === 2 || isScaleHovered)
                      ? 'asset-sparkle-glow animate-gentle-bob'
                      : 'drop-shadow-[0_4px_6px_rgba(62,36,16,0.34)]'
                  }`}
                />

                {isProduceWeighed && (
                  <div className="absolute -top-1 -right-1 z-20 w-5 h-5 rounded-full bg-[#48A175] border-2 border-white text-white text-[10px] font-black flex items-center justify-center shadow-md animate-pop-in">
                    ✓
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
              // Exact physical scale: fridge bottles fit snugly on wire shelves; counter items match scale & wood counter!
              const spriteSize = Math.round(
                item.insideFridge ? itemNode.size * 1.02 : itemNode.size * 1.12
              );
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
                } else if (overBasket || movedDistance < 14) {
                  // Seamless tap-to-collect OR drag-to-basket for 5-7 year olds!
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
                    filter: undefined,
                    zIndex: isDraggingThis ? 90 : isSelected ? 35 : (nodeStyle.zIndex ?? 20),
                    width: `${spriteSize}px`,
                    height: `${spriteSize}px`,
                    willChange: isDraggingThis ? 'transform' : undefined,
                    transform: isDraggingThis
                      ? `translate3d(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px), 0) scale(1.24) rotate(${dragTilt.toFixed(1)}deg)`
                      : nodeStyle.transform,
                    touchAction: 'none',
                  }}
                  className={`absolute flex flex-col items-center justify-center focus:outline-none ${
                    isLockedBehindDoor
                      ? 'opacity-78 pointer-events-none'
                      : isDraggingThis
                      ? 'cursor-grabbing transition-none'
                      : isSelected
                      ? 'scale-110 cursor-grab transition-spring'
                      : 'hover:scale-108 hover:-translate-y-0.5 cursor-grab transition-spring'
                  }`}
                  aria-label={item.name}
                >
                  {/* Realistic Grounded Shelf / Countertop Contact Shadow (No Floating Neon Halos!) */}
                  {!isDraggingThis && (
                    <div
                      className={`pointer-events-none absolute -bottom-0.5 w-[74%] h-2 rounded-full blur-[2px] ${
                        item.insideFridge ? 'bg-[#364B5E]/32' : 'bg-[#4A2B12]/44'
                      }`}
                    />
                  )}
                  <div
                    style={{ width: `${spriteSize}px`, height: `${spriteSize}px` }}
                    className={`relative z-10 flex items-center justify-center ${
                      isBouncing ? 'animate-wiggle' : isDraggingThis ? '' : animClass
                    }`}
                  >
                    <img
                      src={itemNode.sprite}
                      alt={itemNode.label}
                      draggable={false}
                      className={`w-full h-full object-contain transition-all duration-200 ${
                        isDraggingThis || isSelected
                          ? 'drop-shadow-[0_10px_14px_rgba(62,36,14,0.42)] brightness-105'
                          : 'drop-shadow-[0_4px_5px_rgba(52,30,12,0.34)]'
                      }`}
                    />
                  </div>
                  {item.needsWeighing && isProduceWeighed && (
                    <div className="absolute -top-1 -right-1 z-20 w-4 h-4 rounded-full bg-[#48A175] border border-white text-white text-[9px] font-black flex items-center justify-center shadow-sm">
                      ✓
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
            UNIFIED SLEEK HONEY-CREAM CHECKOUT BAR (BASKET + 5 VISUAL SLOTS + BELL)
           ============================================================ */}
        <div className="relative z-20 shrink-0 px-2.5 pb-2.5 pt-2 bg-gradient-to-t from-[#3E2410]/45 via-[#5E381A]/14 to-transparent">
          <div
            ref={basketRef}
            onClick={() => {
              if (!selectedId) return;
              const item = GROCERY_ITEMS.find((i) => i.id === selectedId);
              if (item) attemptCollectItem(item);
            }}
            className={`relative w-full rounded-[28px] bg-gradient-to-b from-[#FFFFFF]/96 to-[#FAF2E4]/96 backdrop-blur-md border-[2.5px] px-2.5 py-2 flex items-center justify-between gap-2 transition-spring cursor-pointer ${
              isBasketHovered
                ? 'scale-[1.02] -translate-y-1 border-[#D49228] ring-[4px] ring-[#FFE27D]/85 shadow-[0_14px_28px_rgba(235,176,58,0.45)]'
                : celebratingBasket
                ? 'scale-[1.02] border-[#52B888] ring-[3px] ring-[#9BE8C5]/80 shadow-[0_12px_24px_rgba(72,186,132,0.34)]'
                : 'border-white shadow-[0_12px_26px_rgba(48,28,12,0.26),0_4px_0_rgba(196,162,118,0.65)]'
            }`}
          >
            {/* Left: Grounded Woven Market Basket Icon */}
            <div className="relative shrink-0 flex items-center justify-center pl-0.5">
              <div className="pointer-events-none absolute bottom-0.5 w-12 h-2.5 rounded-full bg-[#5A3516]/28 blur-[2.5px]" />
              <img
                src="/assets/sprites/shopping-basket.png?v=4"
                alt="Hasır Alışveriş Sepeti"
                draggable={false}
                className={`w-[58px] h-[58px] object-contain relative z-10 drop-shadow-[0_5px_8px_rgba(52,30,14,0.3)] transition-transform duration-300 ${
                  celebratingBasket ? 'scale-112 -rotate-3' : ''
                }`}
              />
            </div>

            {/* Center: 5 Clean Visual Shopping-List Slots (Ghost Silhouette -> Vibrant Collected Item!) */}
            <div className="flex-1 flex flex-col items-center justify-center gap-1 min-w-0">
              {isAllListCollected && !isBasketScanned ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleScanBasket();
                  }}
                  className="w-full py-2 px-3 rounded-full bg-gradient-to-b from-[#FFE680] to-[#F4B429] hover:brightness-105 active:scale-95 border-[2px] border-[#C98512] shadow-[0_4px_0_#A86B0A,0_8px_16px_rgba(220,152,24,0.35)] flex items-center justify-center gap-1.5 animate-gentle-bob cursor-pointer"
                  aria-label="Ürünleri Kasada Kontrol Et"
                >
                  <Star3DIcon className="w-5 h-5" />
                  <span className="font-storybook text-[13.5px] font-extrabold text-[#4E2D04] whitespace-nowrap">
                    Kasada Kontrol Et
                  </span>
                </button>
              ) : (
                <div className="w-full grid grid-cols-5 gap-1">
                  {LIST_REQUIRED_IDS.map((reqId) => {
                    const isCollected = collectedIds.includes(reqId);
                    return (
                      <div
                        key={reqId}
                        className={`relative aspect-square rounded-[14px] border-[1.5px] flex items-center justify-center p-1 transition-all duration-300 ${
                          isCollected
                            ? 'bg-[#EAFBF2] border-[#6CC99C] shadow-sm scale-102'
                            : 'bg-[#F4ECE0]/85 border-[#E4D5BE]'
                        }`}
                      >
                        <div
                          className={`w-full h-full flex items-center justify-center transition-all duration-300 ${
                            isCollected ? 'opacity-100 scale-105' : 'opacity-28 grayscale scale-90'
                          }`}
                        >
                          <GroceryItemSVG id={reqId} className="w-full h-full" />
                        </div>
                        {isCollected && isBasketScanned && (
                          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#48A878] border border-white text-white text-[8px] font-black flex items-center justify-center shadow-sm">
                            ✓
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Sculpted Circular Brass Checkout Bell Medallion */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleRingCheckoutBell();
              }}
              className={`relative shrink-0 w-[62px] h-[62px] rounded-full border-[2.5px] flex flex-col items-center justify-center transition-spring cursor-pointer active:scale-92 ${
                isAllListCollected && isBasketScanned
                  ? 'bg-gradient-to-b from-[#FFF6C4] via-[#FAD066] to-[#E59838] border-[#965C14] animate-gentle-bob shadow-[0_4px_0_#9E6018,0_0_20px_rgba(250,212,123,0.9)]'
                  : isAllListCollected
                  ? 'bg-gradient-to-b from-[#FFFDF7] to-[#FFF0C2] border-[#DDA23E] shadow-[0_4px_0_#B57A22] animate-pulse'
                  : 'bg-gradient-to-b from-[#FFFFFF] to-[#F5E9D6] border-[#DFC69E] shadow-[0_4px_0_rgba(176,142,98,0.45)]'
              }`}
              aria-label="Kasa Ziline Bas"
              title="Kasa Ziline Bas"
            >
              <Bell3DIcon isRinging={isAllListCollected} className="w-9 h-9 -mt-1" />
              <span className="absolute -bottom-1.5 px-2 py-0.2 rounded-full bg-white border border-[#E2CCA6] text-[10px] font-extrabold text-[#5E3A14] shadow-sm">
                {collectedIds.length}/{LIST_REQUIRED_IDS.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Market Fairy-Tale Booklet Modal */}
      {isStoryOpen && (
        <RoomStoryBookletModal
          sceneId={mission.id || 'grocery-milk'}
          onClose={() => {
            soundEngine.stopNarration();
            soundEngine.stopStoryMusic();
            soundEngine.playPickup();
            setIsStoryOpen(false);
          }}
        />
      )}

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

      {/* VICTORY MODAL (Clean Minimal Pure White) */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/72 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-white border border-[#EDE1C8] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
            <div className="flex items-center justify-center gap-3 mb-1 z-10">
              <GroceryItemSVG id="milk-1" className="w-11 h-11" />
              <Star3DIcon className="w-11 h-11" />
              <GroceryItemSVG id="apple" className="w-11 h-11" />
            </div>
            <h3 className="z-10 text-[22px] font-bold text-[#2D1E12] mt-1">Harikasın!</h3>
            <div className="my-2 z-10">
              <AlienCharacter mood="cheering" className="w-32 h-32" />
            </div>
            <div className="w-full rounded-full bg-[#ECFBF2] border border-[#BDE9CF] px-4 py-2 mb-5 z-10 flex items-center justify-center gap-2">
              <Star3DIcon className="w-6 h-6" />
              <span className="font-storybook text-[16px] font-bold text-[#1A5839]">
                +{mission.fuelReward} Yıldız Yakıtı
              </span>
            </div>
            <button
              type="button"
              onClick={() => onCompleteMission(mission.fuelReward)}
              className="z-10 w-full py-3.5 px-5 storybook-cta-btn text-[17px] flex items-center justify-center gap-2.5"
            >
              <Rocket3DIcon className="w-6 h-6" />
              <span>Yakıtı Götür</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
