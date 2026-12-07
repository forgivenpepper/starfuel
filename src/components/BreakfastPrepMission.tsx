import React, { useEffect, useRef, useState } from 'react';
import { MissionConfig } from '../types/game';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { Bell3DIcon, Plate3DIcon, Rocket3DIcon, Star3DIcon } from './illustrations/StorybookIcons';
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

interface BreakfastPrepMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
  isEditMode?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
}

type BreakfastItemId = 'toast' | 'egg' | 'cheese-olives' | 'tomato-cucumber' | 'milk-pitcher';

const BREAKFAST_SPRITES: Record<BreakfastItemId, { src: string; alt: string }> = {
  toast: {
    src: '/assets/sprites/toaster-toast.png',
    alt: 'Ekmek Kızartma Makinesi ve Kızarmış Ekmek',
  },
  egg: {
    src: '/assets/sprites/skillet-egg.png',
    alt: 'Döküm Tavada Sahanda Yumurta',
  },
  'milk-pitcher': {
    src: '/assets/sprites/milk-pitcher.png',
    alt: 'Çiçekli Porselen Süt Sürahisi',
  },
  'cheese-olives': {
    src: '/assets/sprites/cheese-olives.png',
    alt: 'Beyaz Peynir ve Zeytin Tabağı',
  },
  'tomato-cucumber': {
    src: '/assets/sprites/tomato-cucumber.png',
    alt: 'Domates ve Salatalık Dilimleri',
  },
};

/**
 * Görev 3: 3 Aşamalı Gerçekçi Çocuk Kitabı Güneşli Mutfakta Kahvaltı Hazırlama Görevi
 * - AŞAMA 1: Sıcak Pişirme (1. Ekmek Kızartma Makinesini Isıt & Zıplat [2 Adım], 2. Ocağı Yak & Yumurtayı Pişir [2 Adım])
 * - AŞAMA 2: Kahvaltılık Hazırlığı (1. Kesme Tahtasında Domates-Salatalık Dilimle, 2. Peynir ve Zeytin Tabağını Süsle)
 * - AŞAMA 3: Sofra ve Tepsi Servisi (5 Kahvaltılığı Tepsiye Diz + Sofra Servis Ziline Dokun)
 */
export const BreakfastPrepMission: React.FC<BreakfastPrepMissionProps> = ({
  mission,
  onCompleteMission,
  isEditMode = false,
  selectedNodeId = null,
  onSelectNode,
}) => {
  const { getNode, sceneDef } = useSceneLayout(mission.id || 'breakfast-prep');
  const bgVisual = getSceneBackgroundStyle(sceneDef.atmosphere);
  const trayPlateSizeNode = getNode('tray-plate-size');
  // Stage 1: 2-Step Toaster (0=cold, 1=heating, 2=toasted) & 2-Step Skillet (0=cold, 1=stove lit, 2=cooked)
  const [toasterStep, setToasterStep] = useState<0 | 1 | 2>(0);
  const [skilletStep, setSkilletStep] = useState<0 | 1 | 2>(0);

  // Stage 2: Cold Platter Preparation (Chopping Veggies & Garnishing Cheese/Olives)
  const [isVeggiesChopped, setIsVeggiesChopped] = useState<boolean>(false);
  const [isCheeseGarnished, setIsCheeseGarnished] = useState<boolean>(false);

  // Stage 3: Plating onto the Breakfast Tray + Final Table Bell
  const [platedItems, setPlatedItems] = useState<BreakfastItemId[]>([]);
  const [flyingItems, setFlyingItems] = useState<BreakfastItemId[]>([]);
  const [selectedItem, setSelectedItem] = useState<BreakfastItemId | null>(null);
  const [dragState, setDragState] = useState<{
    id: BreakfastItemId;
    pointerId: number;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    lastX: number;
    tilt: number;
  } | null>(null);
  const [isTrayHovered, setIsTrayHovered] = useState<boolean>(false);
  const [celebratingTray, setCelebratingTray] = useState<boolean>(false);
  const [showPraise, setShowPraise] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const trayRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const totalRequired = 5;

  const isBreadToasted = toasterStep === 2;
  const isEggCooked = skilletStep === 2;
  const isStage1Done = isBreadToasted && isEggCooked;
  const isStage2Done = isVeggiesChopped && isCheeseGarnished;
  const isAllPlated = platedItems.length === totalRequired;

  const currentStage: 1 | 2 | 3 = !isStage1Done ? 1 : !isStage2Done ? 2 : 3;

  const totalStepsCount = 4 + 2 + 5; // 4 cooking clicks + 2 prep clicks + 5 plated items = 11 interactive steps
  const completedStepsCount =
    toasterStep +
    skilletStep +
    (isVeggiesChopped ? 1 : 0) +
    (isCheeseGarnished ? 1 : 0) +
    platedItems.length;

  useEffect(() => {
    soundEngine.speakTurkish(
      'Güneşli mutfağımıza hoş geldin! Üç aşamada kahvaltı hazırlayacağız. Birinci aşama: ekmek kızartma makinesine ve tavaya ikişer kez dokunarak ekmeği kızartıp yumurtayı pişirelim!'
    );
  }, []);

  const triggerPraise = () => {
    setShowPraise(true);
    setTimeout(() => setShowPraise(false), 700);
  };

  const handleAskZumiBreakfastHint = () => {
    if (toasterStep === 0) {
      soundEngine.speakTurkish(
        'Birinci aşamadayız! Sol taraftaki yeşil ekmek kızartma makinesine dokunarak ısıtıcıyı çalıştıralım!'
      );
      return;
    }
    if (toasterStep === 1) {
      soundEngine.speakTurkish(
        'Ekmeğimiz ısınıyor! Makineye bir kez daha dokunup kızarmış ekmeği yukarı zıplatalım!'
      );
      return;
    }
    if (skilletStep === 0) {
      soundEngine.speakTurkish('Şimdi ocaktaki döküm tavaya dokunarak ocağın altını yakalım!');
      return;
    }
    if (skilletStep === 1) {
      soundEngine.speakTurkish(
        'Tavaya bir kez daha dokunarak yumurtamızı cızırdatıp pişirelim!'
      );
      return;
    }
    if (!isCheeseGarnished) {
      soundEngine.speakTurkish(
        'İkinci aşamadayız! Ortadaki beyaz peynir ve zeytin tabağına dokunarak maydanozla süsleyelim!'
      );
      return;
    }
    if (!isVeggiesChopped) {
      soundEngine.speakTurkish(
        'Sağ alttaki ahşap kesme tahtasına dokunarak domates ve salatalıkları dilimleyelim!'
      );
      return;
    }
    if (!platedItems.includes('milk-pitcher')) {
      soundEngine.speakTurkish(
        'Üçüncü aşamadayız! Çiçekli süt sürahisini ve tüm kahvaltılıkları aşağıdaki ahşap tepsiye sürükleyelim!'
      );
      return;
    }
    soundEngine.speakTurkish(
      'Harika gidiyorsun! Kalan kahvaltılıkları aşağıdaki porselen tabağa sürükleyelim!'
    );
  };

  const handleTapToaster = () => {
    if (toasterStep === 0) {
      soundEngine.playPickup();
      setToasterStep(1);
      triggerPraise();
      soundEngine.speakTurkish(
        'Ekmek kızartma makinesi ısınıyor! Şimdi bir kez daha dokunup ekmeği zıplat!'
      );
    } else if (toasterStep === 1) {
      soundEngine.playSparkleAction();
      setToasterStep(2);
      triggerPraise();
      if (skilletStep === 2) {
        soundEngine.speakTurkish(
          'Ting! Tereyağlı ekmeğimiz kızardı! Birinci aşama bitti, şimdi peynir tabağına ve kesme tahtasına dokunarak ikinci aşamayı yapalım!'
        );
      } else {
        soundEngine.speakTurkish(
          'Ting! Ekmeğimiz sıcacık kızardı! Şimdi ocaktaki tavaya dokunup yumurtayı pişirelim!'
        );
      }
    }
  };

  const handleTapSkillet = () => {
    if (skilletStep === 0) {
      soundEngine.playPickup();
      setSkilletStep(1);
      triggerPraise();
      soundEngine.speakTurkish(
        'Ocağın altını yaktık, tava ısınıyor! Bir kez daha dokunup yumurtayı pişirelim!'
      );
    } else if (skilletStep === 1) {
      soundEngine.playSparkleAction();
      setSkilletStep(2);
      triggerPraise();
      if (toasterStep === 2) {
        soundEngine.speakTurkish(
          'Yumurtamız nefis pişti! Birinci aşama tamamlandı! Şimdi ikinci aşama için peynir tabağına ve domates tahtasına dokun!'
        );
      } else {
        soundEngine.speakTurkish(
          'Yumurtamız nefis pişti! Şimdi ekmek kızartma makinesine dokun!'
        );
      }
    }
  };

  const handleTapCheese = () => {
    if (isCheeseGarnished) return;
    soundEngine.playSparkleAction();
    setIsCheeseGarnished(true);
    triggerPraise();
    if (isVeggiesChopped) {
      soundEngine.speakTurkish(
        'Peynir ve zeytin tabağımız hazır! İkinci aşama da bitti! Şimdi tüm kahvaltılıkları aşağıdaki tepsiye sürükleyebilirsin!'
      );
    } else {
      soundEngine.speakTurkish(
        'Peynir tabağımızı taze maydanozla süsledik! Şimdi yanındaki kesme tahtasına dokunup domates ve salatalıkları dilimleyelim!'
      );
    }
  };

  const handleTapVeggies = () => {
    if (isVeggiesChopped) return;
    soundEngine.playSparkleAction();
    setIsVeggiesChopped(true);
    triggerPraise();
    if (isCheeseGarnished) {
      soundEngine.speakTurkish(
        'Domates ve salatalıklarımız dilimlendi! Şimdi üçüncü aşamadayız: tüm kahvaltılıkları aşağıdaki ahşap tepsiye sürükleyelim!'
      );
    } else {
      soundEngine.speakTurkish(
        'Domates ve salatalıkları taze taze dilimledik! Şimdi yanındaki peynir tabağına da dokunalım!'
      );
    }
  };

  const isPointOverTray = (clientX: number, clientY: number): boolean => {
    const el = trayRef.current;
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

  const attemptPlateItem = (id: BreakfastItemId, sourceRect?: DOMRect | null) => {
    if (platedItems.includes(id) || flyingItems.includes(id)) return;
    const itemNode = getNode(id);
    const spriteUrl = itemNode.sprite || BREAKFAST_SPRITES[id].src;
    const fromRect = sourceRect || itemRefs.current[id]?.getBoundingClientRect() || null;
    const toRect = trayRef.current?.getBoundingClientRect() || null;
    setSelectedItem(null);

    const finalize = () => {
      setFlyingItems((prev) => prev.filter((itemId) => itemId !== id));
      setPlatedItems((prev) => {
        if (prev.includes(id)) return prev;
        const next = [...prev, id];
        triggerPraise();
        setCelebratingTray(true);
        setTimeout(() => setCelebratingTray(false), 580);
        soundEngine.playCorrectDrop(next.length);

        if (id === 'milk-pitcher') {
          soundEngine.speakTurkish('Çiçekli sürahimizle taze sütü tepsiye koyduk!');
        }

        if (next.length === totalRequired) {
          setTimeout(() => {
            soundEngine.playMissionComplete();
            soundEngine.speakTurkish(
              'Üç aşamayı da tamamlayıp harika bir kahvaltı tepsisi hazırladın! Otuz yıldız yakıtı daha kazandık!'
            );
            setShowVictoryModal(true);
          }, 550);
        }
        return next;
      });
    };

    if (fromRect && toRect) {
      setFlyingItems((prev) => [...prev, id]);
      flySpriteToTarget({
        spriteUrl,
        fromRect,
        toRect,
        size: Math.max(58, Math.round(itemNode.size * 1.38)),
        durationMs: 360,
        onArrive: finalize,
      });
    } else {
      finalize();
    }
  };

  const COUNTER_ITEMS: {
    id: BreakfastItemId;
    x: number;
    y: number;
    ready: boolean;
    stepBadge: string;
    onPrepTap?: () => void;
  }[] = [
    {
      id: 'toast',
      x: 24,
      y: 50,
      ready: isBreadToasted,
      stepBadge: toasterStep === 0 ? 'Isıt' : 'Kızart!',
      onPrepTap: handleTapToaster,
    },
    {
      id: 'egg',
      x: 42,
      y: 44,
      ready: isEggCooked,
      stepBadge: skilletStep === 0 ? 'Yak' : 'Pişir!',
      onPrepTap: handleTapSkillet,
    },
    {
      id: 'milk-pitcher',
      x: 72,
      y: 49,
      ready: true,
      stepBadge: 'Hazır ✓',
    },
    {
      id: 'cheese-olives',
      x: 46,
      y: 61,
      ready: isCheeseGarnished,
      stepBadge: 'Süsle!',
      onPrepTap: handleTapCheese,
    },
    {
      id: 'tomato-cucumber',
      x: 64,
      y: 63,
      ready: isVeggiesChopped,
      stepBadge: 'Doğra!',
      onPrepTap: handleTapVeggies,
    },
  ];

  return (
    <div className="relative flex-1 flex flex-col px-3 pb-3 pt-1 overflow-hidden select-none">
      {/* FULL-SCREEN STORYBOOK SUNNY COUNTRY KITCHEN DIORAMA */}
      <div className="relative flex-1 soft-3d-card border-[4px] border-[#FFFDF8] overflow-hidden bg-[#FAF0E2] flex flex-col justify-between">
        {/* Full-Screen Vertical 3D Isometric Watercolor Kitchen Painting */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={sceneDef.backgroundUrl || '/assets/kitchen-3d.jpg'}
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
          {/* Warm Stove & Toaster Glow Halos during Stage 1 Cooking */}
          {toasterStep >= 1 && !platedItems.includes('toast') && (
            <div
              style={{ left: `${getNode('toast').x}%`, top: `${getNode('toast').y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full bg-[#FFB84D]/45 blur-xl animate-pulse"
            />
          )}
          {skilletStep >= 1 && !platedItems.includes('egg') && (
            <div
              style={{ left: `${getNode('egg').x}%`, top: `${getNode('egg').y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full bg-[#FF8C42]/45 blur-xl animate-pulse"
            />
          )}
        </div>

        {/* Top In-Mission Zumi Companion + 3-Stage Kitchen Progress Ribbon */}
        <div className="relative z-20 flex flex-col gap-1 shrink-0">
          <ZumiMissionGuide
            mood={showPraise ? 'cheering' : 'normal'}
            progressLabel={`${completedStepsCount}/${totalStepsCount}`}
            voiceText="1. Ekmeği kızart ve yumurtayı pişir, 2. Peynir ve sebzeleri hazırla, 3. Tepsiye diz!"
            onAskHint={handleAskZumiBreakfastHint}
            visualBubble={
              !isBreadToasted ? (
                <div className="flex items-center gap-1.5">
                  <img
                    src={BREAKFAST_SPRITES.toast.src}
                    alt="Ekmek Kızartma"
                    className="w-8 h-8 object-contain"
                  />
                  <span className="text-xs font-black text-[#C27A32]">{toasterStep}/2</span>
                  <Star3DIcon className="w-5 h-5 animate-spin" />
                </div>
              ) : !isEggCooked ? (
                <div className="flex items-center gap-1.5">
                  <img
                    src={BREAKFAST_SPRITES.egg.src}
                    alt="Tavada Yumurta"
                    className="w-8 h-8 object-contain"
                  />
                  <span className="text-xs font-black text-[#C27A32]">{skilletStep}/2</span>
                  <Star3DIcon className="w-5 h-5 animate-spin" />
                </div>
              ) : !isStage2Done ? (
                <div className="flex items-center gap-1.5">
                  <img
                    src={
                      !isCheeseGarnished
                        ? BREAKFAST_SPRITES['cheese-olives'].src
                        : BREAKFAST_SPRITES['tomato-cucumber'].src
                    }
                    alt="Kahvaltılık Hazırlığı"
                    className="w-8 h-8 object-contain"
                  />
                  <span className="text-sm font-black text-[#C27A32]">➜</span>
                  <Star3DIcon className="w-5 h-5 animate-spin" />
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Plate3DIcon className="w-7 h-7" />
                  <span className="text-xs font-black text-[#C27A32]">
                    {platedItems.length}/{totalRequired}
                  </span>
                  <Star3DIcon className="w-5 h-5 animate-bounce" />
                </div>
              )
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
              <img src={BREAKFAST_SPRITES.egg.src} alt="" className="w-4 h-4 object-contain" />
              <span>{toasterStep + skilletStep}/4</span>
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
              <img
                src={BREAKFAST_SPRITES['tomato-cucumber'].src}
                alt=""
                className="w-4 h-4 object-contain"
              />
              <span>{(isCheeseGarnished ? 1 : 0) + (isVeggiesChopped ? 1 : 0)}/2</span>
              {isStage2Done && <span>✓</span>}
            </div>

            <span className="text-xs font-black text-[#C27A32]">➜</span>

            <div
              className={`flex-1 py-0.5 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-black transition-all ${
                isAllPlated
                  ? 'bg-[#DDF7E8] text-[#236B48] border border-[#68C496]'
                  : currentStage === 3
                  ? 'bg-[#FFF0C2] text-[#5C3D1E] border-2 border-[#E5A232] scale-105 shadow-sm'
                  : 'bg-[#F2EAE0] text-[#8C7A6B]'
              }`}
            >
              <Plate3DIcon className="w-4 h-4" />
              <span>{platedItems.length}/5</span>
              {isAllPlated && <span>✓</span>}
            </div>
          </div>
        </div>

        {/* Interactive Fairy-Tale Book Trigger in the Kitchen */}
        <RoomStoryBookTrigger sceneId={mission.id || 'breakfast-prep'} isEditMode={isEditMode} />

            {/* INTERACTIVE COOKING, PREP & COUNTER STORYBOOK ITEMS */}
            {COUNTER_ITEMS.map((item) => {
              if ((platedItems.includes(item.id) || flyingItems.includes(item.id)) && !isEditMode) {
                return null;
              }
              const isDraggingThis = dragState?.id === item.id;
              const isSelected = selectedItem === item.id;
              const deltaX = isDraggingThis ? dragState.currentX - dragState.startX : 0;
              const deltaY = isDraggingThis ? dragState.currentY - dragState.startY : 0;
              const dragTilt = isDraggingThis ? dragState.tilt : 0;
              const sprite = BREAKFAST_SPRITES[item.id];
              const itemNode = getNode(item.id);
              const spriteSize = Math.round(itemNode.size * 1.38);
              const { style: nodeStyle, animClass } = getNodeVisualStyle(itemNode);

              const finishBreakfastPointer = (e: React.PointerEvent<HTMLButtonElement>) => {
                if (!dragState || e.pointerId !== dragState.pointerId) return;
                e.preventDefault();
                const movedDistance = Math.hypot(
                  e.clientX - dragState.startX,
                  e.clientY - dragState.startY
                );
                const over = isPointOverTray(e.clientX, e.clientY);
                const releaseRect = e.currentTarget.getBoundingClientRect();
                const droppedId = dragState.id;
                setIsTrayHovered(false);
                setDragState(null);
                if (over) {
                  attemptPlateItem(droppedId, releaseRect);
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
                  onClick={(e) => {
                    if (!item.ready && item.onPrepTap && !isEditMode) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      spawnSparkleBurstAt(
                        rect.left + rect.width / 2,
                        rect.top + rect.height / 2,
                        '#FFD166'
                      );
                      item.onPrepTap();
                    }
                  }}
                  onPointerDown={(e) => {
                    if (!item.ready || isEditMode) return;
                    e.preventDefault();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // ignore
                    }
                    soundEngine.playPickup();
                    setSelectedItem(item.id);
                    setDragState({
                      id: item.id,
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
                    setIsTrayHovered(isPointOverTray(e.clientX, e.clientY));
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
                  onPointerUp={finishBreakfastPointer}
                  onPointerCancel={finishBreakfastPointer}
                  style={{
                    ...nodeStyle,
                    filter: undefined,
                    zIndex: isDraggingThis ? 90 : isSelected ? 35 : (nodeStyle.zIndex ?? 20),
                    width: `${spriteSize + 10}px`,
                    height: `${spriteSize + 10}px`,
                    willChange: isDraggingThis ? 'transform' : undefined,
                    transform: isDraggingThis
                      ? `translate3d(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px), 0) scale(1.25) rotate(${dragTilt.toFixed(1)}deg)`
                      : nodeStyle.transform,
                    touchAction: 'none',
                  }}
                  className={`absolute flex flex-col items-center justify-center focus:outline-none ${
                    isDraggingThis
                      ? 'cursor-grabbing transition-none'
                      : isSelected
                      ? 'scale-112 cursor-grab transition-spring'
                      : 'hover:scale-110 cursor-pointer transition-spring'
                  }`}
                >
                  {!isDraggingThis && (
                    <span className="asset-twinkle-spark top-0.5 right-0.5" />
                  )}
                  <img
                    src={itemNode.sprite || sprite.src}
                    alt={itemNode.label || sprite.alt}
                    draggable={false}
                    style={{ width: `${spriteSize}px`, height: `${spriteSize}px` }}
                    className={`object-contain transition-all duration-300 ${
                      isDraggingThis || isSelected
                        ? 'asset-sparkle-glow-active'
                        : 'asset-sparkle-glow'
                    } ${!item.ready ? 'brightness-95 scale-95' : 'brightness-105 scale-100'} ${
                      isDraggingThis ? '' : animClass
                    }`}
                  />
                  {!item.ready ? (
                    <div className="absolute -top-1 -right-1 z-20 w-5 h-5 scene-medallion flex items-center justify-center animate-gentle-bob">
                      <Star3DIcon className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <div className="absolute -top-0.5 -right-0.5 z-20 w-4 h-4 rounded-full bg-[#48A175] border border-white text-white text-[9px] font-black flex items-center justify-center shadow-sm">
                      ✓
                    </div>
                  )}
                </button>
              );
            })}

        {/* Extra Custom Storybook Props Added in Level Editor */}
        <CustomScenePropsLayer sceneId={mission.id || 'breakfast-prep'} isEditMode={isEditMode} />

        {/* Direct Canvas Drag & Resize Overlay when Edit Mode is Active */}
        {isEditMode && onSelectNode && (
          <SceneEditorCanvasOverlay
            sceneId={mission.id || 'breakfast-prep'}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
          />
        )}

        {/* ============================================================
            FOREGROUND: ENLARGED WOODEN BREAKFAST TRAY WITH STORYBOOK ITEMS
           ============================================================ */}
        <div className="relative z-20 shrink-0 px-2.5 pb-2.5 pt-2 bg-gradient-to-t from-[#7A4E2D]/42 to-transparent">
          <div
            ref={trayRef}
            onClick={() => {
              if (selectedItem) {
                attemptPlateItem(selectedItem);
              }
            }}
            className={`w-full min-h-[126px] soft-3d-card bg-gradient-to-b from-[#E8B882] to-[#B8824A] border-[3px] px-3 py-2.5 flex items-center justify-around gap-2.5 cursor-pointer transition-spring ${
              isTrayHovered
                ? 'scale-105 -translate-y-1.5 border-[#7C4710] ring-4 ring-[#FAD47B] shadow-[0_14px_24px_rgba(245,204,126,0.9)]'
                : celebratingTray
                ? 'scale-[1.03] border-[#52AD82] shadow-[0_12px_22px_rgba(138,209,176,0.85)]'
                : 'border-[#8C5B32]'
            }`}
          >
            {/* Porcelain Breakfast Plate Holding Enlarged Storybook Illustrations */}
            <div className="relative flex-1 max-w-[244px] h-[104px] rounded-[50%] bg-[#FFFDF8] border-[2.5px] border-[#7C4710] shadow-inner flex items-center justify-center p-2">
              <div className="absolute inset-2 rounded-[50%] border border-dashed border-[#E6DCD0] pointer-events-none" />
              <div className="grid grid-cols-2 gap-1.5 items-center justify-items-center w-full h-full z-10 px-4">
                {/* Slot 1: Toast */}
                <div className="w-14 h-11 flex items-center justify-center">
                  {platedItems.includes('toast') ? (
                    <img
                      src={BREAKFAST_SPRITES.toast.src}
                      alt="Kızarmış Ekmek"
                      draggable={false}
                      style={{
                        width: `${Math.round(trayPlateSizeNode.size * 1.52)}px`,
                        height: `${Math.round(trayPlateSizeNode.size * 1.52)}px`,
                      }}
                      className="object-contain drop-shadow-sm"
                    />
                  ) : (
                    <div className="w-4 h-4 rounded-full bg-[#EFE5D6]" />
                  )}
                </div>

                {/* Slot 2: Egg */}
                <div className="w-14 h-11 flex items-center justify-center">
                  {platedItems.includes('egg') ? (
                    <img
                      src={BREAKFAST_SPRITES.egg.src}
                      alt="Sahanda Yumurta"
                      draggable={false}
                      style={{
                        width: `${Math.round(trayPlateSizeNode.size * 1.52)}px`,
                        height: `${Math.round(trayPlateSizeNode.size * 1.52)}px`,
                      }}
                      className="object-contain drop-shadow-sm"
                    />
                  ) : (
                    <div className="w-4 h-4 rounded-full bg-[#EFE5D6]" />
                  )}
                </div>

                {/* Slot 3: Cheese & Olives */}
                <div className="w-14 h-11 flex items-center justify-center">
                  {platedItems.includes('cheese-olives') ? (
                    <img
                      src={BREAKFAST_SPRITES['cheese-olives'].src}
                      alt="Peynir ve Zeytin"
                      draggable={false}
                      style={{
                        width: `${Math.round(trayPlateSizeNode.size * 1.52)}px`,
                        height: `${Math.round(trayPlateSizeNode.size * 1.52)}px`,
                      }}
                      className="object-contain drop-shadow-sm"
                    />
                  ) : (
                    <div className="w-4 h-4 rounded-full bg-[#EFE5D6]" />
                  )}
                </div>

                {/* Slot 4: Tomato & Cucumber */}
                <div className="w-14 h-11 flex items-center justify-center">
                  {platedItems.includes('tomato-cucumber') ? (
                    <img
                      src={BREAKFAST_SPRITES['tomato-cucumber'].src}
                      alt="Domates ve Salatalık"
                      draggable={false}
                      style={{
                        width: `${Math.round(trayPlateSizeNode.size * 1.52)}px`,
                        height: `${Math.round(trayPlateSizeNode.size * 1.52)}px`,
                      }}
                      className="object-contain drop-shadow-sm"
                    />
                  ) : (
                    <div className="w-4 h-4 rounded-full bg-[#EFE5D6]" />
                  )}
                </div>
              </div>
            </div>

            {/* Milk Pitcher / Filled Milk Glass Slot on Right Side of Tray */}
            <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
              {platedItems.includes('milk-pitcher') ? (
                <img
                  src={BREAKFAST_SPRITES['milk-pitcher'].src}
                  alt="Taze Süt Sürahisi"
                  draggable={false}
                  style={{
                    width: `${Math.round(trayPlateSizeNode.size * 2.05)}px`,
                    height: `${Math.round(trayPlateSizeNode.size * 2.05)}px`,
                  }}
                  className="object-contain drop-shadow-[0_5px_10px_rgba(38,24,14,0.4)]"
                />
              ) : (
                <div className="w-18 h-22 rounded-2xl border-2 border-dashed border-[#FFFDF8]/80 bg-[#FFFDF8]/25 flex flex-col items-center justify-center gap-1">
                  <span className="w-4 h-4 rounded-full bg-[#FFFDF8]/65" />
                  <Bell3DIcon className="w-6 h-6 opacity-50" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* VICTORY MODAL (Solid White) */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-white border-4 border-[#F0C869] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
            <div className="flex items-center justify-center gap-3 mb-1 z-10">
              <Star3DIcon className="w-10 h-10 animate-bounce" />
              <Star3DIcon className="w-13 h-13 animate-pulse" />
              <Star3DIcon className="w-10 h-10 animate-bounce" />
            </div>
            <h3 className="z-10 text-2xl font-extrabold text-[#4A2D12] mt-1">Afiyet Olsun! 🎉</h3>
            <div className="my-2 z-10">
              <AlienCharacter mood="cheering" className="w-32 h-32" />
            </div>
            <div className="w-full soft-3d-pill bg-[#E8F8EF] border-2 border-[#8AD1B0] px-4 py-2.5 mb-5 z-10 flex items-center justify-center gap-2.5">
              <Star3DIcon className="w-7 h-7 animate-spin" />
              <span className="font-storybook text-lg font-extrabold text-[#1E5C3E]">
                +{mission.fuelReward} Yıldız Yakıtı!
              </span>
            </div>
            <button
              type="button"
              onClick={() => onCompleteMission(mission.fuelReward)}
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
