import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Star3DIcon } from './illustrations/StorybookIcons';
import { soundEngine } from '../utils/soundEngine';
import {
  computeDragTilt,
  flySpriteToTarget,
  spawnSparkleBurstAt,
} from '../utils/dragFlight';
import {
  MARKET_SCALE_ITEMS,
  ScalePlaceableItem,
  ScaleSide,
  animateGramCounter,
  computeScalePhysics,
  runScaleSpringOscillation,
} from '../utils/scalePhysics';

interface MarketScaleModalProps {
  onCompleteWeighing: () => void;
  onClose?: () => void;
  /** Optional produce ID pre-placed when the child dragged an item directly onto the counter scale */
  initialProduceId?: 'apple' | 'bread' | null;
}

interface ActiveScaleDrag {
  item: ScalePlaceableItem;
  pointerId: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  lastX: number;
  tilt: number;
}

/**
 * Interactive Child-Driven Watercolor Brass Balance Scale Mini-Game!
 * Children drag (or tap to fly) the Red Apple (350g) and Village Bread (500g)
 * onto the LEFT hammered-brass pan, then drag (or tap) the 350g and 500g antique
 * shopkeeper weights onto the RIGHT pan to bring the scale into true 0-degree equilibrium!
 */
export const MarketScaleModal: React.FC<MarketScaleModalProps> = ({
  onCompleteWeighing,
  onClose,
  initialProduceId = null,
}) => {
  const [leftItemIds, setLeftItemIds] = useState<string[]>([]);
  const [rightItemIds, setRightItemIds] = useState<string[]>([]);
  const [flyingIds, setFlyingIds] = useState<string[]>([]);
  const [beamAngle, setBeamAngle] = useState<number>(0);
  const [displayGrams, setDisplayGrams] = useState<number>(0);
  const [dragState, setDragState] = useState<ActiveScaleDrag | null>(null);
  const [hoveredSide, setHoveredSide] = useState<ScaleSide | null>(null);
  const [wigglingItemId, setWigglingItemId] = useState<string | null>(null);
  const [hasCelebrated, setHasCelebrated] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const leftPanRef = useRef<HTMLDivElement | null>(null);
  const rightPanRef = useRef<HTMLDivElement | null>(null);
  const itemTrayRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const currentAngleRef = useRef<number>(0);
  const displayGramsRef = useRef<number>(0);
  const cancelSpringRef = useRef<(() => void) | null>(null);
  const cancelCounterRef = useRef<(() => void) | null>(null);

  const physics = useMemo(
    () => computeScalePhysics(leftItemIds, rightItemIds),
    [leftItemIds, rightItemIds]
  );

  // Clean up any active rAF springs/counters on unmount
  useEffect(() => {
    return () => {
      cancelSpringRef.current?.();
      cancelCounterRef.current?.();
    };
  }, []);

  // Intro narration + optional pre-dropped produce item if child dragged apple/bread onto counter scale
  useEffect(() => {
    if (initialProduceId) {
      const preItem = MARKET_SCALE_ITEMS.find((i) => i.id === initialProduceId);
      if (preItem) {
        const timer = window.setTimeout(() => {
          placeItemDirectly(preItem, 'left');
        }, 260);
        return () => window.clearTimeout(timer);
      }
    } else {
      soundEngine.speakTurkish(
        'Manav terazisine hoş geldin! Önce kırmızı elmayı ve köy ekmeğini sol kefeye sürükle, sonra sağ kefeye ağırlıkları koyup teraziyi dengele!'
      );
    }
  }, []);

  /**
   * Custom physics trigger whenever an item lands on or leaves a pan:
   * runs damped harmonic spring oscillation + smooth cubic gram readout!
   */
  const triggerScalePhysicsTransition = (
    nextLeft: string[],
    nextRight: string[],
    impactSide: ScaleSide,
    impactGrams: number
  ) => {
    const nextPhysics = computeScalePhysics(nextLeft, nextRight);

    // Physical downward drop impulse on the impacted pan
    const impulseMagnitude = Math.min(82, (impactGrams / 500) * 68);
    const impactImpulse = impactSide === 'left' ? -impulseMagnitude : impulseMagnitude;

    cancelSpringRef.current?.();
    cancelSpringRef.current = runScaleSpringOscillation({
      fromAngle: currentAngleRef.current,
      targetAngle: nextPhysics.targetBeamAngle,
      impactImpulse,
      damping: nextPhysics.isComplete ? 3.9 : 4.6,
      frequency: 12.2,
      onUpdate: (ang) => {
        currentAngleRef.current = ang;
        setBeamAngle(ang);
      },
      onSettled: () => {
        if (nextPhysics.isComplete && !hasCelebrated) {
          setHasCelebrated(true);
          soundEngine.playSparkleAction();
          const rect = stageRef.current?.getBoundingClientRect();
          if (rect) {
            spawnSparkleBurstAt(
              rect.left + rect.width / 2,
              rect.top + rect.height * 0.48,
              '#F6C453'
            );
          }
          soundEngine.speakTurkish(
            'Harikasın! Kırmızı elma ve köy ekmeğini tam sekiz yüz elli gramda kendin dengeledin! Artık sepete koyabilirsin!'
          );
        }
      },
    });

    const nextDisplayTarget =
      nextPhysics.leftGrams > 0 ? nextPhysics.leftGrams : nextPhysics.rightGrams;
    cancelCounterRef.current?.();
    cancelCounterRef.current = animateGramCounter(
      displayGramsRef.current,
      nextDisplayTarget,
      460,
      (val) => {
        displayGramsRef.current = val;
        setDisplayGrams(val);
      }
    );
  };

  /**
   * Commits an item onto its pan, plays tactile sound + sparkle, and triggers real spring physics.
   */
  const placeItemDirectly = (item: ScalePlaceableItem, side: ScaleSide) => {
    if (side === 'left') {
      if (leftItemIds.includes(item.id)) return;
      const nextLeft = [...leftItemIds, item.id];
      setLeftItemIds(nextLeft);
      soundEngine.playCorrectDrop(nextLeft.length);

      const panRect = leftPanRef.current?.getBoundingClientRect();
      if (panRect) {
        spawnSparkleBurstAt(
          panRect.left + panRect.width / 2,
          panRect.top + panRect.height * 0.65,
          '#FFD166'
        );
      }

      triggerScalePhysicsTransition(nextLeft, rightItemIds, 'left', item.grams);

      const nextPhys = computeScalePhysics(nextLeft, rightItemIds);
      if (!nextPhys.isComplete) {
        if (nextLeft.length === 1 && rightItemIds.length === 0) {
          soundEngine.speakTurkish(
            `${item.label} sol kefeye kondu! Diğer ürünü de koyabilir ya da sağ kefeye ağırlık ekleyip dengeleyebilirsin!`
          );
        } else if (nextLeft.length === 2 && rightItemIds.length < 2) {
          soundEngine.speakTurkish(
            'Harika! İki ürün de sol kefede, toplam sekiz yüz elli gram! Şimdi sağ kefeye ağırlıkları koyup teraziyi dengele!'
          );
        }
      }
    } else {
      if (rightItemIds.includes(item.id)) return;
      const nextRight = [...rightItemIds, item.id];
      setRightItemIds(nextRight);
      soundEngine.playCorrectDrop(nextRight.length + 1);

      const panRect = rightPanRef.current?.getBoundingClientRect();
      if (panRect) {
        spawnSparkleBurstAt(
          panRect.left + panRect.width / 2,
          panRect.top + panRect.height * 0.65,
          '#8AD1B0'
        );
      }

      triggerScalePhysicsTransition(leftItemIds, nextRight, 'right', item.grams);

      const nextPhys = computeScalePhysics(leftItemIds, nextRight);
      if (nextPhys.status === 'balanced-partial') {
        soundEngine.speakTurkish(
          `Süper! ${nextPhys.leftGrams} gram dengelendi! Şimdi diğer ürünü de sol kefeye koyalım!`
        );
      } else if (!nextPhys.isComplete && nextRight.length === 1 && leftItemIds.length === 2) {
        soundEngine.speakTurkish(
          'Çok yaklaştın! Diğer ağırlığı da sağ kefeye koy, tam dengeye gelsin!'
        );
      }
    }
  };

  /**
   * Custom Placement Handler: validates target pan (produce -> left, weight -> right),
   * flies the watercolor sprite along a parabolic arc into the pan, and fires spring physics on arrival!
   */
  const attemptPlaceItemOnPan = (
    item: ScalePlaceableItem,
    targetSide: ScaleSide,
    sourceRect?: DOMRect | null
  ) => {
    if (
      flyingIds.includes(item.id) ||
      leftItemIds.includes(item.id) ||
      rightItemIds.includes(item.id)
    ) {
      return;
    }

    // Gentle educational hint if dropped onto the wrong pan
    if (item.targetSide !== targetSide) {
      soundEngine.playGentleBounce();
      setWigglingItemId(item.id);
      setTimeout(() => setWigglingItemId((prev) => (prev === item.id ? null : prev)), 620);
      soundEngine.speakTurkish(
        item.kind === 'produce'
          ? 'Yiyecekleri sol kefeye, ağırlıkları sağ kefeye koyalım!'
          : 'Pirinç ağırlıkları sağ kefeye koyarak teraziyi dengeleyelim!'
      );
      return;
    }

    const fromRect = sourceRect || itemTrayRefs.current[item.id]?.getBoundingClientRect() || null;
    const panEl = targetSide === 'left' ? leftPanRef.current : rightPanRef.current;
    const toRect = panEl?.getBoundingClientRect() || null;

    if (fromRect && toRect) {
      setFlyingIds((prev) => [...prev, item.id]);
      // Aim directly into the saucer center of the pan
      const saucerRect = new DOMRect(
        toRect.left + toRect.width * 0.25,
        toRect.top + toRect.height * 0.48,
        toRect.width * 0.5,
        toRect.height * 0.35
      );
      flySpriteToTarget({
        spriteUrl: item.sprite,
        fromRect,
        toRect: saucerRect,
        size: item.kind === 'produce' ? 54 : 44,
        durationMs: 360,
        onArrive: () => {
          setFlyingIds((prev) => prev.filter((id) => id !== item.id));
          placeItemDirectly(item, targetSide);
        },
      });
    } else {
      placeItemDirectly(item, targetSide);
    }
  };

  /**
   * Allows curious children to tap an item inside a pan (before completion) to lift it off
   * and experiment freely with how the scale tips back and forth!
   */
  const handleRemoveFromPan = (itemId: string, side: ScaleSide) => {
    if (physics.isComplete) return;
    const item = MARKET_SCALE_ITEMS.find((i) => i.id === itemId);
    if (!item) return;

    soundEngine.playPickup();
    if (side === 'left') {
      const nextLeft = leftItemIds.filter((id) => id !== itemId);
      setLeftItemIds(nextLeft);
      triggerScalePhysicsTransition(nextLeft, rightItemIds, 'right', item.grams * 0.55);
    } else {
      const nextRight = rightItemIds.filter((id) => id !== itemId);
      setRightItemIds(nextRight);
      triggerScalePhysicsTransition(leftItemIds, nextRight, 'left', item.grams * 0.55);
    }
  };

  const findPanAtPoint = (clientX: number, clientY: number): ScaleSide | null => {
    const pad = 28;
    const check = (el: HTMLDivElement | null) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return (
        clientX >= r.left - pad &&
        clientX <= r.right + pad &&
        clientY >= r.top - pad &&
        clientY <= r.bottom + pad
      );
    };
    if (check(leftPanRef.current)) return 'left';
    if (check(rightPanRef.current)) return 'right';

    // Also accept dropping anywhere on the upper left/right half of the scale stage!
    const stageEl = stageRef.current;
    if (stageEl) {
      const sr = stageEl.getBoundingClientRect();
      if (
        clientX >= sr.left - 12 &&
        clientX <= sr.right + 12 &&
        clientY >= sr.top - 12 &&
        clientY <= sr.bottom + 12
      ) {
        return clientX < sr.left + sr.width / 2 ? 'left' : 'right';
      }
    }
    return null;
  };

  const handlePointerDownTrayItem = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: ScalePlaceableItem
  ) => {
    if (
      flyingIds.includes(item.id) ||
      leftItemIds.includes(item.id) ||
      rightItemIds.includes(item.id)
    ) {
      return;
    }
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }
    soundEngine.playPickup();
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
  };

  const handlePointerMoveTrayItem = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    e.preventDefault();
    setHoveredSide(findPanAtPoint(e.clientX, e.clientY));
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

  const handlePointerUpTrayItem = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    e.preventDefault();

    const moved = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    const dropSide = findPanAtPoint(e.clientX, e.clientY);
    const releaseRect = e.currentTarget.getBoundingClientRect();
    const draggedItem = dragState.item;

    setHoveredSide(null);
    setDragState(null);

    if (dropSide) {
      attemptPlaceItemOnPan(draggedItem, dropSide, releaseRect);
    } else if (moved < 16) {
      // Friendly one-tap parabolic flight right onto its matching pan!
      attemptPlaceItemOnPan(draggedItem, draggedItem.targetSide, releaseRect);
    } else {
      soundEngine.playGentleBounce();
    }
  };

  const needleAngle = -105 + (Math.min(1000, displayGrams) / 1000) * 210;
  const produceItems = MARKET_SCALE_ITEMS.filter((i) => i.kind === 'produce');
  const weightItems = MARKET_SCALE_ITEMS.filter((i) => i.kind === 'weight');

  const isLeftGlowing =
    (dragState?.item.targetSide === 'left' && hoveredSide === 'left') ||
    (dragState?.item.targetSide === 'left' && !hoveredSide);
  const isRightGlowing =
    (dragState?.item.targetSide === 'right' && hoveredSide === 'right') ||
    (dragState?.item.targetSide === 'right' && !hoveredSide);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#181430]/76 backdrop-blur-md p-3 select-none">
      <div className="relative w-full max-w-[404px] rounded-[32px] bg-gradient-to-b from-[#FFFFFF] via-[#FFFDF8] to-[#FAF1E2] border-[3px] border-white p-4 shadow-[0_24px_56px_rgba(20,14,48,0.48)] flex flex-col items-center overflow-visible animate-pop-in">
        {/* Top Clean 2.5D Storybook Header */}
        <div className="relative z-10 w-full flex items-center justify-between mb-2.5 px-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-gradient-to-b from-[#FFFDF4] to-[#FFF0C8] border-[2px] border-[#EFC668] shadow-sm flex items-center justify-center p-1">
              <img
                src="/assets/sprites/brass-scale.png?v=4"
                alt="Manav Terazisi"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h3 className="font-storybook text-[17px] font-extrabold text-[#3E2816] leading-tight">
                Manav Terazisi
              </h3>
              <p className="text-[11.5px] font-bold text-[#85674A] leading-tight">
                Kefelere koy ve dengele
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div
              className={`px-3 py-1 rounded-full text-[11.5px] font-extrabold border-[2px] shadow-sm transition-all duration-300 ${
                physics.isComplete
                  ? 'bg-[#E5FBF0] border-[#5AC492] text-[#175B3A] scale-105'
                  : 'bg-[#FFF6D8] border-[#EBC058] text-[#664012]'
              }`}
            >
              {physics.leftGrams}g / {physics.rightGrams}g
            </div>
            {onClose && !physics.isComplete && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Kapat"
                className="w-9 h-9 rounded-full bg-white hover:bg-[#FFF2F5] border border-[#EED2DA] text-[#9E2846] font-extrabold text-sm shadow-sm flex items-center justify-center active:scale-92 transition cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* ============================================================
            SUNLIT 2.5D GOLDEN BRASS BALANCE SCALE STAGE (REAL PHYSICS!)
           ============================================================ */}
        <div
          ref={stageRef}
          className="relative z-10 w-full aspect-[4/3] rounded-[24px] border-[2.5px] border-white shadow-[0_10px_24px_rgba(62,38,16,0.16),inset_0_2px_10px_rgba(120,82,36,0.12)] overflow-hidden select-none bg-[#FCF5E7]"
        >
          {/* 1. Sunlit Honey-Oak Counter & Soft Market Awning Bokeh Backdrop */}
          <img
            src="/assets/sprites/scale-stage-bg.jpg?v=4"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 w-full h-full object-cover"
          />

          {/* Equilibrium Celebration Bloom */}
          {physics.isComplete && (
            <div
              className="pointer-events-none absolute inset-0 animate-pulse"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(122,229,162,0.34) 0%, rgba(255,224,132,0.22) 44%, transparent 72%)',
              }}
            />
          )}

          {/* Crisp Frosted Pan Weight Capsules */}
          <div className="pointer-events-none absolute top-2.5 inset-x-2.5 flex items-center justify-between z-20">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border-[1.5px] backdrop-blur-sm transition-all duration-300 ${
                isLeftGlowing
                  ? 'bg-[#FFF3B4] border-[#E0A024] text-[#4E2F08] scale-105 shadow-md'
                  : 'bg-white/90 border-white text-[#61452A] shadow-sm'
              }`}
            >
              Sol • {physics.leftGrams} g
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border-[1.5px] backdrop-blur-sm transition-all duration-300 ${
                isRightGlowing
                  ? 'bg-[#FFF3B4] border-[#E0A024] text-[#4E2F08] scale-105 shadow-md'
                  : 'bg-white/90 border-white text-[#61452A] shadow-sm'
              }`}
            >
              Sağ • {physics.rightGrams} g
            </span>
          </div>

          {/* Grounded Countertop Contact Shadow Directly Under Scale Base */}
          <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[7%] w-[42%] h-4 rounded-full bg-[#4E2D12]/36 blur-[4px]" />

          {/* 2. Glossy 2.5D Brass Pedestal, Turned Column & Cream-Mint Dial */}
          <img
            src="/assets/sprites/scale-pedestal.png?v=4"
            alt="Pirinç Terazi Gövdesi"
            draggable={false}
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[8%] h-[84%] w-auto object-contain drop-shadow-[0_6px_10px_rgba(62,36,12,0.2)]"
          />

          {/* 3. Live Sweeping Coral Dial Needle + Gram Readout on the Cream Dial */}
          <div
            style={{ left: '50%', top: '50.2%' }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[17%] aspect-square flex items-center justify-center"
          >
            <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
              <g
                style={{
                  transformOrigin: '32px 32px',
                  transform: `rotate(${needleAngle}deg)`,
                  transition: 'transform 260ms ease-out',
                }}
              >
                <polygon
                  points="32,8 29,33 35,33"
                  fill={physics.isComplete ? '#2BA06A' : '#E35664'}
                  stroke="#5E351A"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              </g>
              <circle cx="32" cy="32" r="5.2" fill="#D8665C" stroke="#F8D47C" strokeWidth="2" />
              <circle cx="30.6" cy="30.6" r="1.5" fill="#FFFDF5" />
            </svg>
            <span className="absolute bottom-[8%] text-[9.5px] font-black text-[#5C3A1C] tracking-tight">
              {displayGrams}g
            </span>
          </div>

          {/* ============================================================
              4. REAL 60FPS DAMPED-SPRING 2.5D BRASS BEAM & HANGING PANS
             ============================================================ */}
          <div
            style={{
              left: '50%',
              top: '23.8%',
              width: '68%',
              height: '17%',
              transformOrigin: '50% 42%',
              transform: `translate(-50%, -42%) rotate(${beamAngle.toFixed(2)}deg)`,
              willChange: 'transform',
            }}
            className="absolute pointer-events-none"
          >
            {/* Glossy 2.5D Arched Brass Crossbeam PNG */}
            <img
              src="/assets/sprites/scale-beam.png?v=4"
              alt="Pirinç Terazi Kolu"
              draggable={false}
              className="w-full h-full object-contain drop-shadow-[0_4px_6px_rgba(62,36,14,0.22)]"
            />

            {/* LEFT HANGING PAN (Produce Drop Target — Counter-rotated to stay level!) */}
            <div
              ref={leftPanRef}
              style={{
                left: '7.5%',
                top: '74%',
                width: '54%',
                aspectRatio: '1 / 1',
                transformOrigin: '50% 6%',
                transform: `translate(-50%, -6%) rotate(${(-beamAngle).toFixed(2)}deg)`,
                willChange: 'transform',
              }}
              className="absolute pointer-events-auto"
            >
              {isLeftGlowing && (
                <div className="pointer-events-none absolute inset-[14%] top-[44%] rounded-full bg-[#FFE07D]/55 blur-md animate-pulse" />
              )}

              <img
                src="/assets/sprites/scale-pan-back.png?v=4"
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-contain"
              />

              {leftItemIds.includes('apple') && (
                <button
                  type="button"
                  onClick={() => handleRemoveFromPan('apple', 'left')}
                  title="Elmayı çıkar"
                  style={{
                    left: leftItemIds.includes('bread') ? '18%' : '30%',
                    top: '52%',
                    width: '38%',
                    height: '38%',
                    transition: 'left 320ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                  className="absolute focus:outline-none cursor-pointer animate-scale-item-drop"
                >
                  <img
                    src="/assets/sprites/apple.png"
                    alt="Kırmızı Elma"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_4px_5px_rgba(72,40,14,0.34)]"
                  />
                </button>
              )}

              {leftItemIds.includes('bread') && (
                <button
                  type="button"
                  onClick={() => handleRemoveFromPan('bread', 'left')}
                  title="Ekmeği çıkar"
                  style={{
                    left: leftItemIds.includes('apple') ? '44%' : '28%',
                    top: '49%',
                    width: '44%',
                    height: '44%',
                    transition: 'left 320ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                  className="absolute focus:outline-none cursor-pointer animate-scale-item-drop"
                >
                  <img
                    src="/assets/sprites/bread.png"
                    alt="Köy Ekmeği"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_4px_5px_rgba(72,40,14,0.34)]"
                  />
                </button>
              )}

              <img
                src="/assets/sprites/scale-pan-front.png?v=4"
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-contain"
              />

              {hoveredSide === 'left' && dragState?.item.targetSide === 'left' && (
                <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[34%] px-2.5 py-0.5 rounded-full bg-[#FFE270] border border-[#C68616] text-[10px] font-black text-[#4F2D04] shadow whitespace-nowrap">
                  Bırak!
                </div>
              )}
            </div>

            {/* RIGHT HANGING PAN (Weights Drop Target — Counter-rotated to stay level!) */}
            <div
              ref={rightPanRef}
              style={{
                left: '92.5%',
                top: '74%',
                width: '54%',
                aspectRatio: '1 / 1',
                transformOrigin: '50% 6%',
                transform: `translate(-50%, -6%) rotate(${(-beamAngle).toFixed(2)}deg)`,
                willChange: 'transform',
              }}
              className="absolute pointer-events-auto"
            >
              {isRightGlowing && (
                <div className="pointer-events-none absolute inset-[14%] top-[44%] rounded-full bg-[#FFE07D]/55 blur-md animate-pulse" />
              )}

              <img
                src="/assets/sprites/scale-pan-back.png?v=4"
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-contain"
              />

              {rightItemIds.includes('weight-350') && (
                <button
                  type="button"
                  onClick={() => handleRemoveFromPan('weight-350', 'right')}
                  title="350g ağırlığı çıkar"
                  style={{
                    left: rightItemIds.includes('weight-500') ? '23%' : '36%',
                    top: '56%',
                    width: '26%',
                    height: '30%',
                    transition: 'left 320ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                  className="absolute focus:outline-none cursor-pointer animate-scale-item-drop"
                >
                  <img
                    src="/assets/sprites/scale-weight.png"
                    alt="350g Ağırlık"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_4px_5px_rgba(52,32,14,0.36)]"
                  />
                </button>
              )}

              {rightItemIds.includes('weight-500') && (
                <button
                  type="button"
                  onClick={() => handleRemoveFromPan('weight-500', 'right')}
                  title="500g ağırlığı çıkar"
                  style={{
                    left: rightItemIds.includes('weight-350') ? '48%' : '34%',
                    top: '51%',
                    width: '31%',
                    height: '35%',
                    transition: 'left 320ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                  className="absolute focus:outline-none cursor-pointer animate-scale-item-drop"
                >
                  <img
                    src="/assets/sprites/scale-weight.png"
                    alt="500g Ağırlık"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_4px_5px_rgba(52,32,14,0.36)]"
                  />
                </button>
              )}

              <img
                src="/assets/sprites/scale-pan-front.png?v=4"
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-contain"
              />

              {hoveredSide === 'right' && dragState?.item.targetSide === 'right' && (
                <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[34%] px-2.5 py-0.5 rounded-full bg-[#FFE270] border border-[#C68616] text-[10px] font-black text-[#4F2D04] shadow whitespace-nowrap">
                  Bırak!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Clean Frosted Guidance Status Pill */}
        <div
          className={`relative z-10 w-full mt-2.5 py-2 px-3.5 rounded-full text-center text-[12px] font-extrabold border-[2px] transition-colors duration-300 flex items-center justify-center gap-1.5 shadow-sm ${
            physics.isComplete
              ? 'bg-[#E5FBF0] border-[#5AC492] text-[#175B3A]'
              : 'bg-white border-[#ECE0CC] text-[#56381A]'
          }`}
        >
          {physics.isComplete && <Star3DIcon className="w-4.5 h-4.5 animate-bounce shrink-0" />}
          <span>{physics.guidanceText}</span>
        </div>

        {/* ============================================================
            MODERN GLOSSY 2.5D TACTILE ITEM & WEIGHT BUTTON TRAYS
           ============================================================ */}
        {!physics.isComplete ? (
          <div className="relative z-20 w-full grid grid-cols-2 gap-2.5 mt-2.5">
            {/* Left Tray: Produce -> Left Pan */}
            <div className="rounded-[22px] bg-white/92 border-[2px] border-[#F0E3CC] p-2 shadow-[0_6px_14px_rgba(88,54,20,0.08)] flex flex-col items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFF3DF] text-[10.5px] font-extrabold text-[#7B4B1A]">
                Sol Kefe · Yiyecek
              </span>
              <div className="flex items-center justify-center gap-2 w-full">
                {produceItems.map((item) => {
                  const isPlaced = leftItemIds.includes(item.id);
                  const isFlying = flyingIds.includes(item.id);
                  const isDraggingThis = dragState?.item.id === item.id;
                  const isWiggling = wigglingItemId === item.id;
                  const isSuggested = !isPlaced && leftItemIds.length <= rightItemIds.length;
                  const dx = isDraggingThis ? dragState.currentX - dragState.startX : 0;
                  const dy = isDraggingThis ? dragState.currentY - dragState.startY : 0;
                  const tilt = isDraggingThis ? dragState.tilt : 0;

                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        itemTrayRefs.current[item.id] = el;
                      }}
                      type="button"
                      disabled={isPlaced || isFlying}
                      onPointerDown={(e) => handlePointerDownTrayItem(e, item)}
                      onPointerMove={handlePointerMoveTrayItem}
                      onPointerUp={handlePointerUpTrayItem}
                      onPointerCancel={handlePointerUpTrayItem}
                      style={{
                        zIndex: isDraggingThis ? 95 : 10,
                        willChange: isDraggingThis ? 'transform' : undefined,
                        transform: isDraggingThis
                          ? `translate3d(${dx}px, ${dy}px, 0) scale(1.22) rotate(${tilt.toFixed(1)}deg)`
                          : undefined,
                        touchAction: 'none',
                      }}
                      className={`relative flex-1 rounded-[16px] border-[2px] pt-2 pb-1.5 px-1 flex flex-col items-center justify-center gap-1 focus:outline-none ${
                        isPlaced
                          ? 'bg-[#EAFBF2] border-[#7AD8A8] opacity-75 cursor-default'
                          : isFlying
                          ? 'opacity-0 pointer-events-none'
                          : isDraggingThis
                          ? 'bg-white border-[#F0B22E] shadow-2xl cursor-grabbing transition-none'
                          : isSuggested
                          ? 'bg-gradient-to-b from-[#FFFFFF] to-[#FFF8E4] border-[#F0BC42] ring-2 ring-[#FFE27D]/80 shadow-[0_4px_0_rgba(218,162,48,0.45)] hover:-translate-y-0.5 active:translate-y-0.5 cursor-grab transition-all'
                          : 'bg-gradient-to-b from-[#FFFFFF] to-[#FBF5EA] border-[#E8D6B8] shadow-[0_4px_0_rgba(186,154,108,0.35)] hover:-translate-y-0.5 active:translate-y-0.5 cursor-grab transition-all'
                      }`}
                    >
                      <div className={isWiggling ? 'animate-wiggle' : ''}>
                        <img
                          src={item.sprite}
                          alt={item.label}
                          draggable={false}
                          className="w-12 h-12 object-contain drop-shadow-[0_4px_6px_rgba(62,36,14,0.24)]"
                        />
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold leading-none ${
                          isPlaced
                            ? 'bg-[#D6F5E4] text-[#175B3A]'
                            : 'bg-[#FFF2D4] text-[#6B4112]'
                        }`}
                      >
                        {isPlaced ? 'Kefede ✓' : `${item.grams} g`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Tray: Weights -> Right Pan */}
            <div className="rounded-[22px] bg-white/92 border-[2px] border-[#F0E3CC] p-2 shadow-[0_6px_14px_rgba(88,54,20,0.08)] flex flex-col items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-[#EAF7F0] text-[10.5px] font-extrabold text-[#1D6342]">
                Sağ Kefe · Ağırlık
              </span>
              <div className="flex items-center justify-center gap-2 w-full">
                {weightItems.map((item) => {
                  const isPlaced = rightItemIds.includes(item.id);
                  const isFlying = flyingIds.includes(item.id);
                  const isDraggingThis = dragState?.item.id === item.id;
                  const isWiggling = wigglingItemId === item.id;
                  const isSuggested = !isPlaced && leftItemIds.length > rightItemIds.length;
                  const dx = isDraggingThis ? dragState.currentX - dragState.startX : 0;
                  const dy = isDraggingThis ? dragState.currentY - dragState.startY : 0;
                  const tilt = isDraggingThis ? dragState.tilt : 0;

                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        itemTrayRefs.current[item.id] = el;
                      }}
                      type="button"
                      disabled={isPlaced || isFlying}
                      onPointerDown={(e) => handlePointerDownTrayItem(e, item)}
                      onPointerMove={handlePointerMoveTrayItem}
                      onPointerUp={handlePointerUpTrayItem}
                      onPointerCancel={handlePointerUpTrayItem}
                      style={{
                        zIndex: isDraggingThis ? 95 : 10,
                        willChange: isDraggingThis ? 'transform' : undefined,
                        transform: isDraggingThis
                          ? `translate3d(${dx}px, ${dy}px, 0) scale(1.22) rotate(${tilt.toFixed(1)}deg)`
                          : undefined,
                        touchAction: 'none',
                      }}
                      className={`relative flex-1 rounded-[16px] border-[2px] pt-2 pb-1.5 px-1 flex flex-col items-center justify-center gap-1 focus:outline-none ${
                        isPlaced
                          ? 'bg-[#EAFBF2] border-[#7AD8A8] opacity-75 cursor-default'
                          : isFlying
                          ? 'opacity-0 pointer-events-none'
                          : isDraggingThis
                          ? 'bg-white border-[#F0B22E] shadow-2xl cursor-grabbing transition-none'
                          : isSuggested
                          ? 'bg-gradient-to-b from-[#FFFFFF] to-[#FFF8E4] border-[#F0BC42] ring-2 ring-[#FFE27D]/80 shadow-[0_4px_0_rgba(218,162,48,0.45)] hover:-translate-y-0.5 active:translate-y-0.5 cursor-grab transition-all'
                          : 'bg-gradient-to-b from-[#FFFFFF] to-[#FBF5EA] border-[#E8D6B8] shadow-[0_4px_0_rgba(186,154,108,0.35)] hover:-translate-y-0.5 active:translate-y-0.5 cursor-grab transition-all'
                      }`}
                    >
                      <div className={isWiggling ? 'animate-wiggle' : ''}>
                        <img
                          src={item.sprite}
                          alt={item.label}
                          draggable={false}
                          className={`object-contain drop-shadow-[0_4px_6px_rgba(62,36,14,0.26)] ${
                            item.grams === 500 ? 'w-12 h-12' : 'w-10 h-12'
                          }`}
                        />
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold leading-none ${
                          isPlaced
                            ? 'bg-[#D6F5E4] text-[#175B3A]'
                            : 'bg-[#E9F6EF] text-[#1B6040]'
                        }`}
                      >
                        {isPlaced ? 'Kefede ✓' : `${item.grams} g`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onCompleteWeighing}
            className="relative z-10 w-full mt-3 py-3.5 px-5 storybook-mint-btn text-[16.5px] flex items-center justify-center gap-2 animate-pop-in cursor-pointer"
          >
            <Star3DIcon className="w-5 h-5" />
            <span>Harika! Sepete Koy</span>
          </button>
        )}
      </div>
    </div>
  );
};
