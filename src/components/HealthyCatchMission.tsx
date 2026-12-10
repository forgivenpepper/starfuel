import React, { useEffect, useRef, useState } from 'react';
import { MissionConfig } from '../types/game';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { RoomStoryBookletModal } from './RoomStoryBookletModal';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  Rocket3DIcon,
  Star3DIcon,
  StarSlotEmptyIcon,
  Storybook3DIcon,
} from './illustrations/StorybookIcons';
import { soundEngine } from '../utils/soundEngine';
import { spawnSparkleBurstAt } from '../utils/dragFlight';

interface HealthyCatchMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
}

interface FallingFood {
  id: number;
  label: string;
  sprite: string;
  isHealthy: boolean;
  xPct: number;
  yPct: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  scale: number;
  /** Target horizontal offset inside basket when sinking in */
  sinkOffsetPct: number;
  state: 'falling' | 'sinking' | 'bounced-away' | 'missed';
  opacity: number;
}

interface FloatingPop {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  ok: boolean;
}

interface CaughtInBasket {
  id: number;
  sprite: string;
  offsetX: number;
  offsetY: number;
  baseRot: number;
}

const LANE_X: [number, number, number] = [23, 50, 77];

const DAIRY_POOL = [
  { label: 'Taze Süt', sprite: '/assets/sprites/milk-1.png', isHealthy: true },
  { label: 'Çiftlik Sütü', sprite: '/assets/sprites/milk-2.png', isHealthy: true },
  { label: 'Çiftlik Peyniri', sprite: '/assets/sprites/cheese.png', isHealthy: true },
  { label: 'Kırmızı Elma', sprite: '/assets/sprites/apple.png', isHealthy: true },
  { label: 'Şekerleme', sprite: '/assets/sprites/lollipop.png', isHealthy: false },
];

const BAKERY_POOL = [
  { label: 'Köy Ekmeği', sprite: '/assets/sprites/bread.png', isHealthy: true },
  { label: 'Taze Sebze', sprite: '/assets/sprites/tomato-cucumber.png', isHealthy: true },
  { label: 'Kırmızı Elma', sprite: '/assets/sprites/apple.png', isHealthy: true },
  { label: 'Gazoz', sprite: '/assets/sprites/soda.png', isHealthy: false },
];

const TARGET_CATCH_COUNT = 8;

/**
 * Sunlit Farm Dairy Creamery & Bakery Counter Catcher with True 3-Layer Drop-In Basket Physics!
 * - Z-Layer 10: Woven Basket Back (handle + rear blue gingham interior wall)
 * - Z-Layer 15: Falling goods, Sinking-in goods, and Settled caught goods inside the basket!
 * - Z-Layer 20: Woven Basket Front Rim (front blue gingham lip + wooden star button)
 *   -> Every milk bottle, cheese, bread, and apple VISIBLY drops straight behind the front rim INSIDE the basket!
 */
export const HealthyCatchMission: React.FC<HealthyCatchMissionProps> = ({
  mission,
  onCompleteMission,
}) => {
  const isBakery = mission.id === 'level-bakery-produce';
  const pool = isBakery ? BAKERY_POOL : DAIRY_POOL;
  const backdropUrl = isBakery ? '/assets/bakery-3d.jpg' : '/assets/dairy-farm-3d.jpg?v=4';

  const [caughtCount, setCaughtCount] = useState<number>(0);
  const [caughtGoods, setCaughtGoods] = useState<CaughtInBasket[]>([]);
  const [items, setItems] = useState<FallingFood[]>([]);
  const [pops, setPops] = useState<FloatingPop[]>([]);
  const [activeChuteLane, setActiveChuteLane] = useState<number | null>(null);
  const [isStoryOpen, setIsStoryOpen] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const basketBackRef = useRef<HTMLDivElement | null>(null);
  const basketFrontRef = useRef<HTMLDivElement | null>(null);
  const basketShadowRef = useRef<HTMLDivElement | null>(null);
  const basketContentsWrapperRef = useRef<HTMLDivElement | null>(null);
  const basketContentsInnerRef = useRef<HTMLDivElement | null>(null);

  const physicsRef = useRef({
    targetX: 50,
    x: 50,
    vx: 0,
    squash: 1,
    squashV: 0,
    recoilTime: 0,
    contentsLagX: 0,
    contentsHopY: 0,
    contentsHopV: 0,
  });

  const itemsRef = useRef<FallingFood[]>([]);
  const caughtRef = useRef<number>(0);
  caughtRef.current = caughtCount;
  const finishedRef = useRef<boolean>(false);
  const nextIdRef = useRef<number>(1);
  const spawnCounterRef = useRef<number>(0);
  const lastLaneRef = useRef<number>(-1);

  useEffect(() => {
    soundEngine.speakTurkish(
      isBakery
        ? 'Fırından ve manavdan gelen sıcak ekmek ve taze meyveleri tezgâhtaki sepetin içine yakala! Gazozları pas geç!'
        : 'Çiftlik mandırasına hoş geldin! Raflardan gelen taze süt ve peynirleri ahşap tezgâhtaki sepetin içine yakala, şekerlemeleri pas geç!'
    );
  }, [isBakery]);

  const spawnFloatingPop = (xPct: number, yPct: number, text: string, ok: boolean) => {
    const id = nextIdRef.current++;
    setPops((prev) => [...prev.slice(-4), { id, xPct, yPct, text, ok }]);
    setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== id));
    }, 920);
  };

  // Unified 60fps Spring-Damper Basket + True Drop-In Cavity Physics Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let spawnAccMs = 680;

    const tick = (now: number) => {
      const dt = Math.min(0.036, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      const ph = physicsRef.current;

      // 1) Spring-damper horizontal glide
      const forceX = (ph.targetX - ph.x) * 175 - ph.vx * 21;
      ph.vx += forceX * dt;
      ph.x += ph.vx * dt;
      ph.x = Math.min(86, Math.max(14, ph.x));

      // 2) Elastic catch squash & stretch spring
      const squashForce = (1 - ph.squash) * 260 - ph.squashV * 16;
      ph.squashV += squashForce * dt;
      ph.squash += ph.squashV * dt;

      // 3) Secondary inertia for settled items inside basket
      const desiredLag = Math.max(-7, Math.min(7, -ph.vx * 0.055));
      ph.contentsLagX += (desiredLag - ph.contentsLagX) * Math.min(1, dt * 14);
      const hopForce = (0 - ph.contentsHopY) * 220 - ph.contentsHopV * 15;
      ph.contentsHopV += hopForce * dt;
      ph.contentsHopY += ph.contentsHopV * dt;

      // 4) Recoil shiver decay
      if (ph.recoilTime > 0) {
        ph.recoilTime = Math.max(0, ph.recoilTime - dt);
      }
      const recoilOffset =
        ph.recoilTime > 0 ? Math.sin(ph.recoilTime * 54) * (ph.recoilTime * 16) : 0;

      const leanDeg = Math.max(-13, Math.min(13, ph.vx * 0.14));
      const scaleY = Math.max(0.76, Math.min(1.22, ph.squash));
      const scaleX = 1 / Math.sqrt(scaleY);
      const dropY = (1 - scaleY) * 18;

      const sharedBasketTransform = `translate3d(calc(-50% + ${recoilOffset.toFixed(
        1
      )}px), ${dropY.toFixed(1)}px, 0) rotate(${leanDeg.toFixed(2)}deg) scale(${scaleX.toFixed(
        3
      )}, ${scaleY.toFixed(3)})`;

      // Sync Back Layer (z-10), Settled Contents Wrapper (z-15), and Front Rim Layer (z-20) identically!
      if (basketBackRef.current) {
        basketBackRef.current.style.left = `${ph.x}%`;
        basketBackRef.current.style.transform = sharedBasketTransform;
      }
      if (basketFrontRef.current) {
        basketFrontRef.current.style.left = `${ph.x}%`;
        basketFrontRef.current.style.transform = sharedBasketTransform;
      }
      if (basketContentsWrapperRef.current) {
        basketContentsWrapperRef.current.style.left = `${ph.x}%`;
        basketContentsWrapperRef.current.style.transform = sharedBasketTransform;
      }
      if (basketContentsInnerRef.current) {
        basketContentsInnerRef.current.style.transform = `translate3d(${ph.contentsLagX.toFixed(
          1
        )}px, ${ph.contentsHopY.toFixed(1)}px, 0) rotate(${(leanDeg * 0.45).toFixed(2)}deg)`;
      }
      if (basketShadowRef.current) {
        basketShadowRef.current.style.left = `${ph.x}%`;
        basketShadowRef.current.style.transform = `translate3d(-50%, 0, 0) scaleX(${(
          scaleX * 1.02
        ).toFixed(3)})`;
      }

      // 5) Spawn products along the 3 creamery delivery lanes
      if (!finishedRef.current) {
        spawnAccMs += dt * 1000;
        if (spawnAccMs >= 1140) {
          spawnAccMs = 0;
          spawnCounterRef.current += 1;

          const healthyItems = pool.filter((p) => p.isHealthy);
          const decoyItems = pool.filter((p) => !p.isHealthy);
          const pickHealthy = spawnCounterRef.current % 4 !== 0;
          const chosen = pickHealthy
            ? healthyItems[Math.floor(Math.random() * healthyItems.length)]
            : decoyItems[Math.floor(Math.random() * decoyItems.length)];

          const candidateLanes = ([0, 1, 2] as const).filter((l) => l !== lastLaneRef.current);
          const laneIdx = candidateLanes[Math.floor(Math.random() * candidateLanes.length)];
          lastLaneRef.current = laneIdx;

          setActiveChuteLane(laneIdx);
          setTimeout(() => setActiveChuteLane((cur) => (cur === laneIdx ? null : cur)), 320);

          itemsRef.current.push({
            id: nextIdRef.current++,
            label: chosen.label,
            sprite: chosen.sprite,
            isHealthy: chosen.isHealthy,
            xPct: LANE_X[laneIdx],
            yPct: 4,
            vx: (Math.random() - 0.5) * 3,
            vy: 6,
            angle: (Math.random() - 0.5) * 16,
            spin: (Math.random() - 0.5) * 48,
            scale: 1,
            sinkOffsetPct: 0,
            state: 'falling',
            opacity: 1,
          });
        }
      }

      const nextItems: FallingFood[] = [];
      const gravity = 32;
      const maxFallVy = 36;

      for (const it of itemsRef.current) {
        if (it.state === 'falling') {
          it.vy = Math.min(maxFallVy, it.vy + gravity * dt);
          it.yPct += it.vy * dt;
          it.xPct = Math.min(90, Math.max(10, it.xPct + it.vx * dt));
          it.angle += it.spin * dt;

          // Open mouth of the woven basket sits right around yPct 71%..81%
          const atBasketMouth = it.yPct >= 70 && it.yPct <= 81;
          const dxFromBasket = it.xPct - ph.x;
          const insideMouthWidth = Math.abs(dxFromBasket) <= 16.5;

          if (!finishedRef.current && atBasketMouth && insideMouthWidth) {
            if (it.isHealthy) {
              // Begin REAL DROP-IN behind the front blue gingham rim (z-20)!
              it.state = 'sinking';
              it.sinkOffsetPct = Math.max(-5.5, Math.min(5.5, dxFromBasket * 0.45));
              it.vy = Math.max(38, it.vy * 1.15);
              it.spin *= 0.25;
              nextItems.push(it);
              continue;
            } else {
              // Decoy bounces cleanly OFF the front rim in a tumbling arc!
              const stageEl = stageRef.current;
              if (stageEl) {
                const rect = stageEl.getBoundingClientRect();
                spawnSparkleBurstAt(
                  rect.left + (ph.x / 100) * rect.width,
                  rect.top + 0.76 * rect.height,
                  '#FF8FB6'
                );
              }
              ph.recoilTime = 0.38;
              ph.squash = 0.9;
              ph.squashV = 1.6;
              it.state = 'bounced-away';
              it.vy = -34;
              it.vx = dxFromBasket >= 0 ? 34 : -34;
              it.spin = dxFromBasket >= 0 ? 360 : -360;
              soundEngine.playGentleBounce();
              spawnFloatingPop(ph.x, 68, 'Şekerli!', false);
              nextItems.push(it);
              continue;
            }
          }

          // Missed item softly bounces on the wooden counter beside basket
          if (it.yPct >= 90) {
            it.yPct = 90;
            it.state = 'missed';
            it.vy = -13;
            it.vx = (Math.random() - 0.5) * 16;
            it.spin *= 1.8;
          }

          nextItems.push(it);
        } else if (it.state === 'sinking') {
          // Physically dropping INSIDE the basket cavity behind the front gingham rim!
          const targetInBasketX = ph.x + it.sinkOffsetPct;
          it.xPct += (targetInBasketX - it.xPct) * Math.min(1, dt * 16);
          it.vy += gravity * 1.4 * dt;
          it.yPct += it.vy * dt;
          it.angle += (0 - it.angle) * Math.min(1, dt * 10);
          it.scale = Math.max(0.72, it.scale - dt * 1.1);

          // Touched down inside the basket cushion (~87% stage height, right behind front gingham lip!)
          if (it.yPct >= 86.5) {
            const stageEl = stageRef.current;
            if (stageEl) {
              const rect = stageEl.getBoundingClientRect();
              spawnSparkleBurstAt(
                rect.left + (ph.x / 100) * rect.width,
                rect.top + 0.8 * rect.height,
                '#72D5A8'
              );
            }

            // Weight impact squash + settled contents hop!
            ph.squash = 0.8;
            ph.squashV = -2.4;
            ph.contentsHopY = -8;
            ph.contentsHopV = -20;

            const nextCaught = caughtRef.current + 1;
            caughtRef.current = nextCaught;
            setCaughtCount(nextCaught);
            setCaughtGoods((prev) => [
              ...prev.slice(-4),
              {
                id: it.id,
                sprite: it.sprite,
                offsetX: ((prev.length % 3) - 1) * 18 + (Math.random() - 0.5) * 4,
                offsetY: prev.length % 2 === 0 ? 2 : -2,
                baseRot: ((prev.length % 3) - 1) * 9,
              },
            ]);
            soundEngine.playCorrectDrop(nextCaught);
            spawnFloatingPop(ph.x, 68, `${it.label} +1 ★`, true);

            if (nextCaught >= TARGET_CATCH_COUNT && !finishedRef.current) {
              finishedRef.current = true;
              setTimeout(() => {
                soundEngine.playMissionComplete();
                soundEngine.speakTurkish(
                  'Harikasın! Mandıra sepetimiz taze süt ve peynirlerle doldu, yıldız yakıtı kazandın!'
                );
                setShowVictoryModal(true);
              }, 520);
            }
            continue; // now nestled inside caughtGoods!
          }

          nextItems.push(it);
        } else {
          // Parabolic bounce-away or soft counter miss fade-out
          it.vy += gravity * 2.1 * dt;
          it.yPct += it.vy * dt;
          it.xPct += it.vx * dt;
          it.angle += it.spin * dt;
          it.opacity = Math.max(0, it.opacity - dt * 1.9);
          if (it.opacity > 0.04 && it.yPct < 108) {
            nextItems.push(it);
          }
        }
      }

      itemsRef.current = nextItems;
      setItems([...nextItems]);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [pool]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const ph = physicsRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        ph.targetX = ph.targetX > 60 ? 50 : 23;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        ph.targetX = ph.targetX < 40 ? 50 : 77;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const aimBasketAtClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    physicsRef.current.targetX = Math.min(84, Math.max(16, pct));
  };

  const nudgeLane = (dir: -1 | 1) => {
    soundEngine.playPickup();
    const ph = physicsRef.current;
    if (dir < 0) ph.targetX = ph.targetX > 60 ? 50 : 23;
    else ph.targetX = ph.targetX < 40 ? 50 : 77;
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden select-none bg-[#F4E6CE]">
      {/* CRISP FULL-BLEED 2.5D SUNLIT FARM CREAMERY / BAKERY BACKDROP */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url("${backdropUrl}")` }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-32"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,250,240,0.68) 0%, rgba(255,250,240,0.18) 65%, transparent 100%)',
        }}
      />

      {/* Top Zumi Guide */}
      <ZumiMissionGuide
        mood={caughtCount > 0 ? 'excited' : 'normal'}
        visualBubble={
          <div className="flex items-center gap-2">
            <img
              src={isBakery ? '/assets/sprites/bread.png' : '/assets/sprites/milk-1.png'}
              alt=""
              className="w-8 h-8 object-contain"
            />
            <span className="text-[13px] font-extrabold text-[#473018] leading-tight">
              {isBakery ? 'Taze Ekmek & Meyve Yakala!' : 'Taze Süt & Peynir Yakala!'}
            </span>
          </div>
        }
        voiceText={
          isBakery
            ? 'Tezgâhtaki sepeti kaydırarak taze ekmek ve meyveleri sepetin içine yakala!'
            : 'Mandıra tezgâhındaki sepeti kaydırarak taze süt ve peynirleri sepetin içine yakala!'
        }
        progressLabel={`${caughtCount} / ${TARGET_CATCH_COUNT}`}
      />

      {/* Clean Compact Creamery Header Strip */}
      <div className="relative z-20 flex items-center justify-between px-3.5 pt-1">
        <span className="px-3 py-0.5 rounded-full bg-white/94 border border-[#CFE4F2] text-[11.5px] font-extrabold text-[#2A5374] shadow-sm">
          {isBakery ? 'Fırın & Manav' : 'Çiftlik Mandırası'}
        </span>
        <button
          type="button"
          onClick={() => {
            soundEngine.playBookOpenHarp();
            setIsStoryOpen(true);
          }}
          className="px-2.5 py-0.5 rounded-full bg-white/94 hover:bg-white active:scale-95 border border-[#E6D3B5] text-[11.5px] font-bold text-[#5C3B1A] shadow-sm flex items-center gap-1 transition cursor-pointer"
        >
          <Storybook3DIcon className="w-3.5 h-3.5" />
          <span>Masal</span>
        </button>
      </div>

      {/* ============================================================
          INTERACTIVE 60FPS 3-LAYER DROP-IN PHYSICS STAGE
         ============================================================ */}
      <div
        ref={stageRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          aimBasketAtClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            aimBasketAtClientX(e.clientX);
          }
        }}
        className="relative z-20 flex-1 overflow-hidden touch-none cursor-ew-resize"
      >
        {/* 3 Creamery Delivery Lane Pulse Indicators */}
        <div className="pointer-events-none absolute inset-x-0 top-1.5 h-4">
          {LANE_X.map((lx, idx) => {
            const isReleasing = activeChuteLane === idx;
            return (
              <div
                key={idx}
                style={{ left: `${lx}%` }}
                className={`absolute -translate-x-1/2 rounded-full border transition-all duration-250 ${
                  isReleasing
                    ? 'w-12 h-3 bg-[#FFE47A] border-[#D8991A] shadow-[0_0_12px_rgba(255,220,100,0.85)] scale-110'
                    : 'w-9 h-2 bg-white/70 border-[#D4E6F2]'
                }`}
              />
            );
          })}
        </div>

        {/* Grounded Countertop Shadow (z-05) */}
        <div
          ref={basketShadowRef}
          style={{
            left: '50%',
            bottom: '8px',
            transform: 'translate3d(-50%, 0, 0)',
          }}
          className="pointer-events-none absolute z-[5] w-[104px] h-4 rounded-full bg-[#4A2910]/46 blur-[4px] will-change-transform"
        />

        {/* LAYER 1 (z-10): WOVEN BASKET BACK (HANDLE + INNER BLUE GINGHAM BACK WALL) */}
        <div
          ref={basketBackRef}
          style={{
            left: '50%',
            bottom: '10px',
            transform: 'translate3d(-50%, 0, 0)',
            transformOrigin: '50% 90%',
          }}
          className="pointer-events-none absolute z-10 w-[128px] h-[128px] will-change-transform"
        >
          <img
            src="/assets/sprites/shopping-basket.png?v=4"
            alt="Mandıra Sepeti"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_10px_14px_rgba(48,26,10,0.36)]"
          />
        </div>

        {/* LAYER 2A (z-14): SETTLED CAUGHT MILK & CHEESE NESTLED INSIDE THE BASKET */}
        <div
          ref={basketContentsWrapperRef}
          style={{
            left: '50%',
            bottom: '10px',
            transform: 'translate3d(-50%, 0, 0)',
            transformOrigin: '50% 90%',
          }}
          className="pointer-events-none absolute z-[14] w-[128px] h-[128px] will-change-transform"
        >
          <div
            ref={basketContentsInnerRef}
            className="absolute bottom-[35%] inset-x-3 h-12 flex items-end justify-center will-change-transform"
          >
            {caughtGoods.map((cg) => (
              <img
                key={cg.id}
                src={cg.sprite}
                alt=""
                draggable={false}
                style={{
                  transform: `translate(${cg.offsetX}px, ${cg.offsetY}px) rotate(${cg.baseRot}deg)`,
                }}
                className="absolute w-11 h-11 object-contain drop-shadow-[0_4px_5px_rgba(44,24,10,0.3)]"
              />
            ))}
          </div>
        </div>

        {/* LAYER 2B (z-15): FALLING & SINKING-IN FARM PRODUCTS (PASS DIRECTLY BEHIND FRONT RIM!) */}
        {items.map((it) => (
          <div
            key={it.id}
            style={{
              left: `${it.xPct}%`,
              top: `${it.yPct}%`,
              opacity: it.opacity,
              transform: `translate3d(-50%, -50%, 0) rotate(${it.angle.toFixed(1)}deg) scale(${it.scale.toFixed(
                3
              )})`,
            }}
            className={`pointer-events-none absolute w-[66px] h-[66px] flex items-center justify-center will-change-transform ${
              it.state === 'bounced-away' ? 'z-[25]' : 'z-[15]'
            }`}
          >
            {it.state === 'falling' && (
              <div
                className={`absolute inset-1 rounded-full blur-md ${
                  it.isHealthy ? 'bg-[#FFF3B0]/52' : 'bg-[#FF9EB8]/48'
                }`}
              />
            )}
            <img
              src={it.sprite}
              alt={it.label}
              draggable={false}
              className="relative z-10 w-full h-full object-contain drop-shadow-[0_6px_9px_rgba(52,30,12,0.34)]"
            />
          </div>
        ))}

        {/* LAYER 3 (z-20): WOVEN BASKET FRONT RIM (ITEMS PHYSICALLY DROP BEHIND THIS LIP!) */}
        <div
          ref={basketFrontRef}
          style={{
            left: '50%',
            bottom: '10px',
            transform: 'translate3d(-50%, 0, 0)',
            transformOrigin: '50% 90%',
          }}
          className="pointer-events-none absolute z-20 w-[128px] h-[128px] will-change-transform"
        >
          <img
            src="/assets/sprites/shopping-basket-front.png?v=4"
            alt=""
            draggable={false}
            className="w-full h-full object-contain"
          />
        </div>

        {/* Floating Physics Impact Score Pops (z-30) */}
        {pops.map((p) => (
          <div
            key={p.id}
            style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
            className={`pointer-events-none absolute z-30 px-3 py-0.5 rounded-full border-[2px] font-storybook text-[12px] font-extrabold shadow-md whitespace-nowrap maze-score-float ${
              p.ok
                ? 'bg-[#ECFCF3] border-[#5AC492] text-[#155938]'
                : 'bg-[#FFF0F4] border-[#EB8AA2] text-[#8E2A4A]'
            }`}
          >
            {p.text}
          </div>
        ))}
      </div>

      {/* SLEEK WOOD-COUNTER BOTTOM BAR: LEFT/RIGHT ARROWS + 8 STAR SLOTS */}
      <div className="relative z-20 shrink-0 px-3 pb-2.5 pt-1">
        <div className="rounded-[24px] bg-white/94 backdrop-blur-md border-[2px] border-white shadow-[0_10px_22px_rgba(52,28,12,0.28)] px-2.5 py-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => nudgeLane(-1)}
            aria-label="Sepeti Sola Kaydır"
            className="w-10 h-10 maze-dpad-btn shrink-0"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
              <path
                d="M6 12 L15 5 V19 Z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div className="flex-1 flex items-center justify-center gap-1">
            {Array.from({ length: TARGET_CATCH_COUNT }).map((_, idx) =>
              idx < caughtCount ? (
                <span
                  key={idx}
                  className="scale-110 drop-shadow-[0_2px_4px_rgba(245,176,36,0.65)] transition-transform duration-300"
                >
                  <Star3DIcon className="w-4.5 h-4.5" />
                </span>
              ) : (
                <span key={idx}>
                  <StarSlotEmptyIcon className="w-4 h-4" />
                </span>
              )
            )}
          </div>

          <button
            type="button"
            onClick={() => nudgeLane(1)}
            aria-label="Sepeti Sağa Kaydır"
            className="w-10 h-10 maze-dpad-btn shrink-0"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
              <path
                d="M18 12 L9 5 V19 Z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {isStoryOpen && (
        <RoomStoryBookletModal
          sceneId={mission.id}
          onClose={() => {
            soundEngine.stopNarration();
            soundEngine.stopStoryMusic();
            setIsStoryOpen(false);
          }}
        />
      )}

      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/72 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-white border border-[#EDE1C8] p-6 text-center flex flex-col items-center animate-float-slow">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Star3DIcon className="w-9 h-9" />
              <Star3DIcon className="w-12 h-12" />
              <Star3DIcon className="w-9 h-9" />
            </div>
            <h3 className="text-[22px] font-bold text-[#3E2818] mt-1">Harika Yakaladın!</h3>
            <p className="text-[13.5px] font-semibold text-[#6F5842] mt-0.5">
              {isBakery
                ? 'Fırın ve manav sepetimiz taze ekmek ve meyvelerle doldu!'
                : 'Mandıra sepetimiz taze süt ve peynirlerle doldu!'}
            </p>
            <div className="my-2">
              <AlienCharacter mood="cheering" pose="hop" className="w-32 h-32" />
            </div>
            <button
              type="button"
              onClick={() => onCompleteMission(mission.fuelReward)}
              className="w-full py-3.5 px-5 storybook-cta-btn text-[17px] flex items-center justify-center gap-2.5"
            >
              <Rocket3DIcon className="w-6 h-6" />
              <span>Balonları Patlat!</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
