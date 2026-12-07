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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D162C]/70 backdrop-blur-sm p-3.5 select-none">
      <div className="w-full max-w-[388px] soft-3d-card bg-white border-[4px] border-[#EBC97C] px-4 pt-3.5 pb-4 flex flex-col items-center relative overflow-visible animate-pop-in">
        {/* Cold-Press Watercolor Paper Grain Across Modal Card */}
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full rounded-[26px] opacity-[0.10] mix-blend-multiply"
          aria-hidden="true"
        >
          <rect width="100%" height="100%" filter="url(#wc-paper-texture)" />
        </svg>

        {/* Top Storybook Header with Real Watercolor Scale Icon & Live Balance Pill */}
        <div className="relative z-10 w-full flex items-center justify-between mb-2 px-0.5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-[#FFF7DF] border-2 border-[#E3B864] shadow-sm flex items-center justify-center p-1">
              <img
                src="/assets/sprites/brass-scale.png"
                alt="Manav Terazisi"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h3 className="text-[16px] font-extrabold text-[#4B321C] leading-tight">
                Manav Terazisi
              </h3>
              <p className="text-[11px] font-bold text-[#8A6B4A] leading-tight">
                Kefelere koy ve dengele
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div
              className={`px-2.5 py-1 rounded-full text-[11px] font-black border-2 shadow-sm transition-all duration-300 ${
                physics.isComplete
                  ? 'bg-[#E2F7EB] border-[#5BB386] text-[#1F6342] scale-105'
                  : 'bg-[#FFF6DA] border-[#E4BA63] text-[#664119]'
              }`}
            >
              {physics.leftGrams}g / {physics.rightGrams}g
            </div>
            {onClose && !physics.isComplete && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Kapat"
                className="w-9 h-9 rounded-full bg-[#FCE4E8] border-2 border-[#D97E90] text-[#7A2234] font-black text-sm flex items-center justify-center hover:bg-[#F8CCD4] active:scale-90 transition shadow-sm"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* ============================================================
            INTERACTIVE WATERCOLOR BALANCE SCALE STAGE (REAL PHYSICS!)
           ============================================================ */}
        <div
          ref={stageRef}
          className="relative z-10 w-full aspect-[4/3] rounded-[24px] border-2 border-[#E3C998] shadow-[inset_0_4px_14px_rgba(120,82,36,0.16)] overflow-hidden select-none bg-[#FCF5E7]"
        >
          {/* 1. Painted Arches Paper Sunlit Watercolor Counter Backdrop */}
          <img
            src="/assets/sprites/scale-stage-bg.jpg"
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

          {/* Top-Left & Top-Right Subtle Pan Labels */}
          <div className="pointer-events-none absolute top-2 inset-x-2.5 flex items-center justify-between z-20">
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black border transition-all duration-300 ${
                isLeftGlowing
                  ? 'bg-[#FFF3B0] border-[#D99B28] text-[#4A2E10] scale-105 shadow'
                  : 'bg-white/85 border-[#E5D3B3] text-[#6B4E31]'
              }`}
            >
              Sol Kefe • {physics.leftGrams} g
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black border transition-all duration-300 ${
                isRightGlowing
                  ? 'bg-[#FFF3B0] border-[#D99B28] text-[#4A2E10] scale-105 shadow'
                  : 'bg-white/85 border-[#E5D3B3] text-[#6B4E31]'
              }`}
            >
              Sağ Kefe • {physics.rightGrams} g
            </span>
          </div>

          {/* 2. Hand-Painted Watercolor Pedestal, Turned Column & Porcelain Dial */}
          <img
            src="/assets/sprites/scale-pedestal.png"
            alt="Pirinç Terazi Gövdesi"
            draggable={false}
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[12%] w-[66%] h-auto object-contain"
          />

          {/* 3. Live Sweeping Gouache Dial Needle + Gram Readout on the Porcelain Dial */}
          <div
            style={{ left: '50%', top: '57.2%' }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[16.5%] aspect-square flex items-center justify-center"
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
                  points="32,8 29.2,33 34.8,33"
                  fill={physics.isComplete ? '#2B9362' : '#CF4B56'}
                  stroke="#5A371A"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              </g>
              <circle cx="32" cy="32" r="5" fill="#78481E" stroke="#F6CF77" strokeWidth="1.8" />
              <circle cx="30.6" cy="30.6" r="1.5" fill="#FFFDF5" />
            </svg>
            <span className="absolute bottom-[13%] text-[9px] font-black text-[#5C3A1C] tracking-tight">
              {displayGrams}g
            </span>
          </div>

          {/* ============================================================
              4. REAL 60FPS DAMPED-SPRING WATERCOLOR BEAM & HANGING PANS
             ============================================================ */}
          <div
            style={{
              left: '50%',
              top: '25.2%',
              width: '74%',
              height: '18%',
              transformOrigin: '50% 50%',
              transform: `translate(-50%, -50%) rotate(${beamAngle.toFixed(2)}deg)`,
              willChange: 'transform',
            }}
            className="absolute pointer-events-none"
          >
            {/* Hand-Painted Watercolor Crossbeam PNG */}
            <img
              src="/assets/sprites/scale-beam.png"
              alt="Pirinç Terazi Kolu"
              draggable={false}
              className="w-full h-full object-contain"
            />

            {/* LEFT HANGING PAN (Produce Drop Target — Counter-rotated to stay level!) */}
            <div
              ref={leftPanRef}
              style={{
                left: '10.5%',
                top: '56%',
                width: '48%',
                aspectRatio: '1 / 1',
                transformOrigin: '50% 6.5%',
                transform: `translate(-50%, -6.5%) rotate(${(-beamAngle).toFixed(2)}deg)`,
                willChange: 'transform',
              }}
              className="absolute pointer-events-auto"
            >
              {/* Soft Golden Drop Zone Halo when Dragging Produce */}
              {isLeftGlowing && (
                <div className="pointer-events-none absolute inset-[14%] top-[36%] rounded-full bg-[#FFE07D]/55 blur-md animate-pulse" />
              )}

              {/* Back Chains & Hammered Brass Saucer Interior */}
              <img
                src="/assets/sprites/scale-pan-back.png"
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-contain"
              />

              {/* REAL WATERCOLOR APPLE SITTING IN LEFT PAN */}
              {leftItemIds.includes('apple') && (
                <button
                  type="button"
                  onClick={() => handleRemoveFromPan('apple', 'left')}
                  title="Elmayı çıkar"
                  style={{
                    left: leftItemIds.includes('bread') ? '16%' : '29%',
                    top: '41%',
                    width: '42%',
                    height: '42%',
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

              {/* REAL WATERCOLOR BREAD SITTING IN LEFT PAN */}
              {leftItemIds.includes('bread') && (
                <button
                  type="button"
                  onClick={() => handleRemoveFromPan('bread', 'left')}
                  title="Ekmeği çıkar"
                  style={{
                    left: leftItemIds.includes('apple') ? '44%' : '27%',
                    top: '39%',
                    width: '46%',
                    height: '46%',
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

              {/* Front Hammered Brass Bowl Lip */}
              <img
                src="/assets/sprites/scale-pan-front.png"
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-contain"
              />

              {/* Hover Drop Pill */}
              {hoveredSide === 'left' && dragState?.item.targetSide === 'left' && (
                <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[26%] px-2 py-0.5 rounded-full bg-[#FFF3B0] border border-[#C98A28] text-[9px] font-black text-[#4A2E10] shadow whitespace-nowrap">
                  Bırak! ✨
                </div>
              )}
            </div>

            {/* RIGHT HANGING PAN (Weights Drop Target — Counter-rotated to stay level!) */}
            <div
              ref={rightPanRef}
              style={{
                left: '89.5%',
                top: '56%',
                width: '48%',
                aspectRatio: '1 / 1',
                transformOrigin: '50% 6.5%',
                transform: `translate(-50%, -6.5%) rotate(${(-beamAngle).toFixed(2)}deg)`,
                willChange: 'transform',
              }}
              className="absolute pointer-events-auto"
            >
              {/* Soft Golden Drop Zone Halo when Dragging Weights */}
              {isRightGlowing && (
                <div className="pointer-events-none absolute inset-[14%] top-[36%] rounded-full bg-[#FFE07D]/55 blur-md animate-pulse" />
              )}

              {/* Back Chains & Hammered Brass Saucer Interior */}
              <img
                src="/assets/sprites/scale-pan-back.png"
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-contain"
              />

              {/* 350g Watercolor Shopkeeper Weight */}
              {rightItemIds.includes('weight-350') && (
                <button
                  type="button"
                  onClick={() => handleRemoveFromPan('weight-350', 'right')}
                  title="350g ağırlığı çıkar"
                  style={{
                    left: rightItemIds.includes('weight-500') ? '22%' : '36%',
                    top: '44%',
                    width: '28%',
                    height: '32%',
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

              {/* 500g Watercolor Shopkeeper Weight */}
              {rightItemIds.includes('weight-500') && (
                <button
                  type="button"
                  onClick={() => handleRemoveFromPan('weight-500', 'right')}
                  title="500g ağırlığı çıkar"
                  style={{
                    left: rightItemIds.includes('weight-350') ? '48%' : '34%',
                    top: '39%',
                    width: '33%',
                    height: '37%',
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

              {/* Front Hammered Brass Bowl Lip */}
              <img
                src="/assets/sprites/scale-pan-front.png"
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-contain"
              />

              {/* Hover Drop Pill */}
              {hoveredSide === 'right' && dragState?.item.targetSide === 'right' && (
                <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[26%] px-2 py-0.5 rounded-full bg-[#FFF3B0] border border-[#C98A28] text-[9px] font-black text-[#4A2E10] shadow whitespace-nowrap">
                  Bırak! ✨
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live Zumi Guidance Status Strip */}
        <div
          className={`relative z-10 w-full mt-2 py-1.5 px-3 rounded-full text-center text-[11px] font-black border-2 transition-colors duration-300 flex items-center justify-center gap-1.5 ${
            physics.isComplete
              ? 'bg-[#E2F7EB] border-[#66BD91] text-[#1F6342]'
              : 'bg-[#FFF6DA] border-[#E7C67D] text-[#5C3D1E]'
          }`}
        >
          {physics.isComplete && <Star3DIcon className="w-4 h-4 animate-bounce shrink-0" />}
          <span>{physics.guidanceText}</span>
        </div>

        {/* ============================================================
            INTERACTIVE DRAGGABLE SHELF: PRODUCE (LEFT) & WEIGHTS (RIGHT)
           ============================================================ */}
        {!physics.isComplete ? (
          <div className="relative z-20 w-full grid grid-cols-2 gap-2 mt-2.5">
            {/* Left Group: Draggable Produce -> Left Pan */}
            <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#EAD4A5] p-2 flex flex-col items-center gap-1.5">
              <span className="text-[11px] font-extrabold text-[#7B562E] tracking-tight">
                ↖ Sol Kefeye (Yiyecek)
              </span>
              <div className="flex items-center justify-center gap-2 w-full">
                {produceItems.map((item) => {
                  const isPlaced = leftItemIds.includes(item.id);
                  const isFlying = flyingIds.includes(item.id);
                  const isDraggingThis = dragState?.item.id === item.id;
                  const isWiggling = wigglingItemId === item.id;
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
                          ? `translate3d(${dx}px, ${dy}px, 0) scale(1.25) rotate(${tilt.toFixed(1)}deg)`
                          : undefined,
                        touchAction: 'none',
                      }}
                      className={`relative flex-1 rounded-xl border-2 py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 focus:outline-none ${
                        isPlaced
                          ? 'bg-[#E6F8EE] border-[#78C79D] opacity-75 cursor-default'
                          : isFlying
                          ? 'opacity-0 pointer-events-none'
                          : isDraggingThis
                          ? 'bg-white border-[#E5A232] shadow-2xl cursor-grabbing transition-none'
                          : 'bg-white border-[#E5C98E] hover:border-[#D99B28] hover:scale-105 shadow-sm cursor-grab transition-spring'
                      }`}
                    >
                      <div className={isWiggling ? 'animate-wiggle' : ''}>
                        <img
                          src={item.sprite}
                          alt={item.label}
                          draggable={false}
                          className={`w-13 h-13 object-contain ${
                            isPlaced ? 'asset-sparkle-glow-soft' : 'asset-sparkle-glow'
                          }`}
                        />
                      </div>
                      <span className="text-[10px] font-black text-[#4B321C] leading-none">
                        {isPlaced ? 'Kefede ✓' : `${item.grams} g`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Group: Draggable Antique Weights -> Right Pan */}
            <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#EAD4A5] p-2 flex flex-col items-center gap-1.5">
              <span className="text-[10px] font-black text-[#7B562E] tracking-tight">
                Sağ Kefeye (Ağırlık) ↗
              </span>
              <div className="flex items-center justify-center gap-2 w-full">
                {weightItems.map((item) => {
                  const isPlaced = rightItemIds.includes(item.id);
                  const isFlying = flyingIds.includes(item.id);
                  const isDraggingThis = dragState?.item.id === item.id;
                  const isWiggling = wigglingItemId === item.id;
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
                          ? `translate3d(${dx}px, ${dy}px, 0) scale(1.25) rotate(${tilt.toFixed(1)}deg)`
                          : undefined,
                        touchAction: 'none',
                      }}
                      className={`relative flex-1 rounded-xl border-2 py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 focus:outline-none ${
                        isPlaced
                          ? 'bg-[#E6F8EE] border-[#78C79D] opacity-75 cursor-default'
                          : isFlying
                          ? 'opacity-0 pointer-events-none'
                          : isDraggingThis
                          ? 'bg-white border-[#E5A232] shadow-2xl cursor-grabbing transition-none'
                          : leftItemIds.length > rightItemIds.length
                          ? 'bg-white border-[#E5A232] ring-2 ring-[#FAD47B] hover:scale-105 shadow-sm cursor-grab transition-spring'
                          : 'bg-white border-[#E5C98E] hover:border-[#D99B28] hover:scale-105 shadow-sm cursor-grab transition-spring'
                      }`}
                    >
                      <div className={isWiggling ? 'animate-wiggle' : ''}>
                        <img
                          src={item.sprite}
                          alt={item.label}
                          draggable={false}
                          className={`object-contain ${
                            isPlaced ? 'asset-sparkle-glow-soft' : 'asset-sparkle-glow'
                          } ${item.grams === 500 ? 'w-13 h-13' : 'w-11 h-13'}`}
                        />
                      </div>
                      <span className="text-[10px] font-black text-[#4B321C] leading-none">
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
            className="relative z-10 w-full mt-3 py-3.5 px-5 storybook-mint-btn scene-shimmer text-lg flex items-center justify-center gap-2 animate-pop-in"
          >
            <Star3DIcon className="w-6 h-6" />
            <span>Harika! Sepete Koy</span>
          </button>
        )}
      </div>
    </div>
  );
};
