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

interface DairyFarmMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
}

type FarmStage = 'feed-cow' | 'pour-milk' | 'pack-orders';

interface DairyProduct {
  id: 'milk' | 'cheese' | 'yogurt' | 'butter' | 'apple';
  label: string;
  sprite: string;
}

interface FarmOrder {
  id: number;
  customerTitle: string;
  items: DairyProduct['id'][];
}

interface BottleSpec {
  id: number;
  label: string;
  minPct: number;
  maxPct: number;
  fillSpeed: number; // % per second
}

interface FlyingClover {
  id: number;
  startX: number;
  startY: number;
  progress: number;
}

interface FloatingNote {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  tone: 'good' | 'hint' | 'love';
}

const DAIRY_PRODUCTS: DairyProduct[] = [
  { id: 'milk', label: 'Taze Süt', sprite: '/assets/sprites/milk-1.png' },
  { id: 'cheese', label: 'Çiftlik Peyniri', sprite: '/assets/sprites/cheese.png' },
  { id: 'yogurt', label: 'Köy Yoğurdu', sprite: '/assets/sprites/dairy-yogurt.png' },
  { id: 'butter', label: 'Tereyağı', sprite: '/assets/sprites/dairy-butter.png' },
  { id: 'apple', label: 'Elma', sprite: '/assets/sprites/apple.png' },
];

const BOTTLE_SPECS: BottleSpec[] = [
  { id: 1, label: '1. Şişe', minPct: 58, maxPct: 82, fillSpeed: 40 },
  { id: 2, label: '2. Şişe', minPct: 64, maxPct: 86, fillSpeed: 44 },
  { id: 3, label: '3. Şişe', minPct: 68, maxPct: 88, fillSpeed: 47 },
];

const FARM_ORDERS: FarmOrder[] = [
  { id: 1, customerTitle: 'Sabah Kahvaltı Sandığı', items: ['milk', 'cheese'] },
  { id: 2, customerTitle: 'Mandıra Lezzet Sandığı', items: ['yogurt', 'butter', 'milk'] },
];

const CLOVER_POSITIONS = [
  { id: 0, xPct: 22, yPct: 79, rot: -10 },
  { id: 1, xPct: 50, yPct: 82, rot: 4 },
  { id: 2, xPct: 78, yPct: 79, rot: 11 },
];

/**
 * Interactive 3-Stage Farm Creamery Workshop ("Çiftlik Mandırası")
 * Stage 1: Feed fresh clover bundles to Sarıkız the Cow in the arched window
 * Stage 2: Hold-to-pour precision milk bottling from the vintage copper dispenser tap
 * Stage 3: Pack visual farm order crates with true inside-crate layering & stamp a Golden Star Seal
 */
export const DairyFarmMission: React.FC<DairyFarmMissionProps> = ({
  mission,
  onCompleteMission,
}) => {
  const [stage, setStage] = useState<FarmStage>('feed-cow');
  const [isStoryOpen, setIsStoryOpen] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);
  const [notes, setNotes] = useState<FloatingNote[]>([]);

  // Stage 1: Feed the Cow
  const [fedCloverIds, setFedCloverIds] = useState<number[]>([]);
  const [flyingClovers, setFlyingClovers] = useState<FlyingClover[]>([]);
  const [cowBounce, setCowBounce] = useState<boolean>(false);

  // Stage 2: Hold-to-Pour Glass Milk Bottles
  const [bottleIndex, setBottleIndex] = useState<number>(0);
  const [completedBottles, setCompletedBottles] = useState<number>(0);
  const [fillPct, setFillPct] = useState<number>(8);
  const [isPouring, setIsPouring] = useState<boolean>(false);
  const [bottleCapped, setBottleCapped] = useState<boolean>(false);
  const [bottleFoamOops, setBottleFoamOops] = useState<boolean>(false);
  const [pourHint, setPourHint] = useState<string>('Musluğa basılı tut, yeşil çizgide bırak!');

  // Stage 3: Pack Visual Orders into 3-Layer Slatted Wooden Crate
  const [orderIndex, setOrderIndex] = useState<number>(0);
  const [packedItemIds, setPackedItemIds] = useState<DairyProduct['id'][]>([]);
  const [crateSquash, setCrateSquash] = useState<boolean>(false);
  const [crateStamped, setCrateStamped] = useState<boolean>(false);
  const [crateSlidingOut, setCrateSlidingOut] = useState<boolean>(false);
  const [wrongProductId, setWrongProductId] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const isPouringRef = useRef<boolean>(false);
  const fillPctRef = useRef<number>(8);
  const bottleLockedRef = useRef<boolean>(false);
  const lastSoundStepRef = useRef<number>(0);
  const nextNoteIdRef = useRef<number>(1);
  const finishedRef = useRef<boolean>(false);

  const currentBottle = BOTTLE_SPECS[Math.min(bottleIndex, BOTTLE_SPECS.length - 1)];
  const currentOrder = FARM_ORDERS[Math.min(orderIndex, FARM_ORDERS.length - 1)];

  const addFloatingNote = (
    xPct: number,
    yPct: number,
    text: string,
    tone: FloatingNote['tone']
  ) => {
    const id = nextNoteIdRef.current++;
    setNotes((prev) => [...prev.slice(-4), { id, xPct, yPct, text, tone }]);
    setTimeout(() => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }, 1100);
  };

  const burstAtPercent = (xPct: number, yPct: number) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    spawnSparkleBurstAt(rect.left + (rect.width * xPct) / 100, rect.top + (rect.height * yPct) / 100);
  };

  // Speak friendly Turkish instruction on each stage start
  useEffect(() => {
    let spoken = '';
    if (stage === 'feed-cow') {
      spoken = 'Çiftlik mandırasına hoş geldin! Önce penceredeki inek Sarıkız’a taze yoncaları verelim.';
    } else if (stage === 'pour-milk') {
      spoken = 'Harika! Şimdi musluğa basılı tutup taze sütü şişelere yeşil çizgiye kadar dolduralım!';
    } else if (stage === 'pack-orders') {
      spoken = 'Süper! Şimdi sipariş kartındaki taze ürünleri ahşap mandıra sandığına yerleştirip mühürleyelim!';
    }
    const t = setTimeout(() => {
      soundEngine.speakTurkish(spoken);
    }, 350);
    return () => {
      clearTimeout(t);
      soundEngine.stopNarration();
    };
  }, [stage]);

  // Stage 1: Animate flying clovers smoothly to Sarıkız in the arched window
  useEffect(() => {
    if (flyingClovers.length === 0) return;
    let raf = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      let arrivedIds: number[] = [];
      setFlyingClovers((prev) => {
        const next: FlyingClover[] = [];
        for (const fc of prev) {
          const p = fc.progress + dt * 2.15;
          if (p >= 1) {
            arrivedIds.push(fc.id);
          } else {
            next.push({ ...fc, progress: p });
          }
        }
        return next;
      });

      if (arrivedIds.length > 0) {
        setCowBounce(true);
        setTimeout(() => setCowBounce(false), 420);
        burstAtPercent(54, 42);
        soundEngine.playCorrectDrop(fedCloverIds.length);
        const cheers = ['Mööö! Çok taze!', 'Harika yonca!', 'Taze süt hazır!'];
        addFloatingNote(54, 34, cheers[Math.min(fedCloverIds.length - 1, 2)] || 'Mööö!', 'love');
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [flyingClovers.length, fedCloverIds.length]);

  const handleTapClover = (cloverId: number, xPct: number, yPct: number) => {
    if (stage !== 'feed-cow') return;
    if (fedCloverIds.includes(cloverId)) return;

    soundEngine.playPickup();
    const nextFed = [...fedCloverIds, cloverId];
    setFedCloverIds(nextFed);
    setFlyingClovers((prev) => [...prev, { id: cloverId, startX: xPct, startY: yPct, progress: 0 }]);

    if (nextFed.length >= CLOVER_POSITIONS.length) {
      setTimeout(() => {
        soundEngine.playSparkleAction();
        burstAtPercent(50, 44);
        setStage('pour-milk');
      }, 1050);
    }
  };

  // Stage 2: 60fps Hold-to-Pour Milk Physics Loop
  useEffect(() => {
    if (stage !== 'pour-milk') return;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (isPouringRef.current && !bottleLockedRef.current) {
        const spec = BOTTLE_SPECS[Math.min(bottleIndex, BOTTLE_SPECS.length - 1)];
        const nextVal = Math.min(100, fillPctRef.current + spec.fillSpeed * dt);
        fillPctRef.current = nextVal;
        setFillPct(nextVal);

        // Musical rising pitch ticks as milk fills
        const pitchStep = Math.floor(nextVal / 10);
        if (pitchStep > lastSoundStepRef.current) {
          lastSoundStepRef.current = pitchStep;
          soundEngine.playFuelChargeTick(pitchStep);
        }

        // Auto-stop with funny foam puff if child holds all the way past max
        if (nextVal >= spec.maxPct + 9) {
          isPouringRef.current = false;
          setIsPouring(false);
          bottleLockedRef.current = true;
          setBottleFoamOops(true);
          soundEngine.playGentleBounce();
          setPourHint('Hoppala! Köpürdü, tekrar yeşil çizgide bırakalım!');
          addFloatingNote(63, 52, 'Köpürdü!', 'hint');

          setTimeout(() => {
            setBottleFoamOops(false);
            fillPctRef.current = 26;
            setFillPct(26);
            lastSoundStepRef.current = 2;
            bottleLockedRef.current = false;
          }, 780);
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stage, bottleIndex]);

  const handleStartPour = () => {
    if (stage !== 'pour-milk' || bottleLockedRef.current) return;
    isPouringRef.current = true;
    setIsPouring(true);
    setPourHint('Harika akıyor! Yeşil çizgiye gelince bırak!');
  };

  const handleStopPour = () => {
    if (!isPouringRef.current) return;
    isPouringRef.current = false;
    setIsPouring(false);

    const spec = currentBottle;
    const level = fillPctRef.current;

    if (level >= spec.minPct && level <= spec.maxPct + 4) {
      // Sweet spot! Cap bottle & celebrate!
      bottleLockedRef.current = true;
      setBottleCapped(true);
      soundEngine.playCorrectDrop(bottleIndex + 1);
      burstAtPercent(63, 60);
      addFloatingNote(63, 47, 'Mükemmel Dolum!', 'good');
      setPourHint('Süper! Kapak takıldı!');

      const nextDone = completedBottles + 1;
      setCompletedBottles(nextDone);

      setTimeout(() => {
        if (nextDone >= BOTTLE_SPECS.length) {
          soundEngine.playSparkleAction();
          setStage('pack-orders');
        } else {
          setBottleIndex((idx) => idx + 1);
          setBottleCapped(false);
          fillPctRef.current = 8;
          setFillPct(8);
          lastSoundStepRef.current = 0;
          bottleLockedRef.current = false;
          setPourHint('Sıradaki şişe geldi! Yeşil çizgiye kadar doldur!');
        }
      }, 950);
    } else if (level < spec.minPct) {
      soundEngine.playPickup();
      setPourHint('Biraz daha dolduralım! Yeşil çizgiye az kaldı.');
      addFloatingNote(63, 54, 'Biraz daha!', 'hint');
    } else {
      // Slightly overfilled right as released
      bottleLockedRef.current = true;
      setBottleFoamOops(true);
      soundEngine.playGentleBounce();
      setPourHint('Azıcık taştı! Tekrar yeşil çizgide bırakalım.');
      addFloatingNote(63, 52, 'Köpürdü!', 'hint');
      setTimeout(() => {
        setBottleFoamOops(false);
        fillPctRef.current = 26;
        setFillPct(26);
        lastSoundStepRef.current = 2;
        bottleLockedRef.current = false;
      }, 780);
    }
  };

  // Stage 3: Pack Visual Orders into Wooden Crate
  const isCurrentOrderReadyToStamp =
    stage === 'pack-orders' &&
    currentOrder.items.every((reqId) => packedItemIds.includes(reqId));

  const handleSelectProductForCrate = (product: DairyProduct) => {
    if (stage !== 'pack-orders' || crateStamped || crateSlidingOut) return;

    const isNeeded = currentOrder.items.includes(product.id);
    const alreadyPacked = packedItemIds.includes(product.id);

    if (isNeeded && !alreadyPacked) {
      const nextPacked = [...packedItemIds, product.id];
      setPackedItemIds(nextPacked);
      setCrateSquash(true);
      setTimeout(() => setCrateSquash(false), 320);

      soundEngine.playCorrectDrop(nextPacked.length);
      burstAtPercent(50, 58);
      addFloatingNote(50, 48, `${product.label} eklendi!`, 'good');
    } else if (alreadyPacked) {
      soundEngine.playPickup();
      addFloatingNote(50, 50, 'Bu zaten sandıkta!', 'hint');
    } else {
      soundEngine.playGentleBounce();
      setWrongProductId(product.id);
      addFloatingNote(50, 50, 'Sipariş kartına bakalım!', 'hint');
      setTimeout(() => setWrongProductId(null), 460);
    }
  };

  const handleStampCrate = () => {
    if (!isCurrentOrderReadyToStamp || crateStamped) return;
    setCrateStamped(true);
    setCrateSquash(true);
    setTimeout(() => setCrateSquash(false), 320);
    soundEngine.playSparkleAction();
    burstAtPercent(50, 56);
    addFloatingNote(50, 44, 'Yıldız Mühür Basıldı!', 'good');

    setTimeout(() => {
      setCrateSlidingOut(true);
      setTimeout(() => {
        if (orderIndex + 1 < FARM_ORDERS.length) {
          setOrderIndex((idx) => idx + 1);
          setPackedItemIds([]);
          setCrateStamped(false);
          setCrateSlidingOut(false);
        } else if (!finishedRef.current) {
          finishedRef.current = true;
          soundEngine.playMissionComplete();
          setShowVictoryModal(true);
        }
      }, 480);
    }, 680);
  };

  // Dynamic guide prompt
  const guideMessage =
    stage === 'feed-cow'
      ? `Sarıkız’a yoncaları ver (${fedCloverIds.length}/3)`
      : stage === 'pour-milk'
        ? pourHint
        : isCurrentOrderReadyToStamp
          ? 'Sandık doldu! Şimdi Yıldız Mühür bas!'
          : `Sipariş ${orderIndex + 1}/2: Karttaki ürünleri sandığa koy!`;

  const stageStepIndex = stage === 'feed-cow' ? 0 : stage === 'pour-milk' ? 1 : 2;
  const inSweetSpot =
    fillPct >= currentBottle.minPct && fillPct <= currentBottle.maxPct + 4;

  return (
    <div
      ref={stageRef}
      className="relative flex-1 flex flex-col overflow-hidden select-none"
      style={{
        backgroundImage: `url('/assets/dairy-farm-3d.jpg?v=4')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Warm sunlight atmospheric vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(255,250,224,0.12) 0%, rgba(255,244,214,0.0) 48%, rgba(45,28,12,0.16) 100%)',
        }}
      />

      {/* TOP FLOATING HEADER: Zumi Guide + Storybook */}
      <div className="relative z-30 pr-3 pt-1 flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <ZumiMissionGuide
            mood={showVictoryModal || bottleCapped || crateStamped ? 'cheering' : 'normal'}
            voiceText={guideMessage}
            progressLabel={`${stageStepIndex + 1} / 3`}
            visualBubble={
              <div className="flex items-center gap-2">
                <img
                  src={
                    stage === 'feed-cow'
                      ? '/assets/sprites/dairy-clover.png'
                      : stage === 'pour-milk'
                        ? '/assets/sprites/milk-1.png'
                        : '/assets/sprites/dairy-crate.png'
                  }
                  alt=""
                  className="w-7 h-7 object-contain shrink-0"
                />
                <span className="text-[11.5px] font-black text-[#4B3218] leading-snug">
                  {guideMessage}
                </span>
              </div>
            }
          />
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playBookOpenHarp();
            setIsStoryOpen(true);
          }}
          aria-label="Görev Masalı"
          className="mt-2 shrink-0 w-11 h-11 rounded-2xl bg-gradient-to-b from-[#FFFDF7] to-[#F7E8CC] border-[2.5px] border-white shadow-[0_4px_0_#C9A46E,0_8px_16px_rgba(61,39,14,0.22)] flex items-center justify-center active:translate-y-0.5 transition-transform"
        >
          <Storybook3DIcon className="w-7 h-7" />
        </button>
      </div>

      {/* 3-STAGE FARM JOURNEY STEPPER PILL */}
      <div className="relative z-20 mx-auto mt-1.5 px-3 py-1.5 rounded-full bg-[#FAF4E4] border-[2px] border-[#2B241D] shadow-[2.5px_3px_0_#2B241D] flex items-center gap-2">
        {[
          { key: 'feed-cow', label: '1. Yonca' },
          { key: 'pour-milk', label: '2. Süt Dolum' },
          { key: 'pack-orders', label: '3. Sandık' },
        ].map((step, idx) => {
          const isDone = idx < stageStepIndex || showVictoryModal;
          const isActive = idx === stageStepIndex && !showVictoryModal;
          return (
            <div
              key={step.key}
              className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11.5px] font-bold transition-all border ${
                isDone
                  ? 'bg-[#DCE8CE] border-[#2B241D] text-[#2B241D]'
                  : isActive
                    ? 'bg-[#F4E1A6] border-[#2B241D] text-[#2B241D]'
                    : 'bg-[#EFE7D2] border-transparent text-[#7D705D]'
              }`}
            >
              {isDone ? (
                <Star3DIcon className="w-3.5 h-3.5" />
              ) : (
                <StarSlotEmptyIcon className="w-3.5 h-3.5 opacity-60" />
              )}
              <span>{step.label}</span>
            </div>
          );
        })}
      </div>

      {/* FLOATING CHEER / FEEDBACK POPS */}
      <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
        {notes.map((n) => (
          <div
            key={n.id}
            style={{
              left: `${n.xPct}%`,
              top: `${n.yPct}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute px-3.5 py-1.5 rounded-full font-black text-xs border-2 border-white shadow-lg animate-bounce whitespace-nowrap ${
              n.tone === 'love'
                ? 'bg-gradient-to-b from-[#FFF1F7] to-[#FFD6E7] text-[#B83268]'
                : n.tone === 'good'
                  ? 'bg-gradient-to-b from-[#ECFDF5] to-[#BBF7D0] text-[#166534]'
                  : 'bg-gradient-to-b from-[#FFFBEB] to-[#FEF08A] text-[#854D0E]'
            }`}
          >
            {n.text}
          </div>
        ))}
      </div>

      {/* ================================================================= */}
      {/* STAGE 1: FEED SARIKIZ THE COW IN THE ARCHED WINDOW                */}
      {/* ================================================================= */}
      {stage === 'feed-cow' && (
        <div className="relative flex-1">
          {/* Interactive Glow Halo right around Sarıkız in the Arched Window */}
          <div
            className={`pointer-events-none absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full transition-transform duration-300 ${
              cowBounce ? 'scale-125' : 'scale-100'
            }`}
            style={{
              background: cowBounce
                ? 'radial-gradient(circle, rgba(255,214,231,0.65) 0%, rgba(255,235,148,0.28) 55%, rgba(255,255,255,0) 75%)'
                : 'radial-gradient(circle, rgba(255,244,180,0.45) 0%, rgba(167,243,208,0.16) 55%, rgba(255,255,255,0) 75%)',
            }}
          />

          {/* Speech Callout Pill just beneath the arched windowsill */}
          <div className="absolute left-1/2 top-[53%] -translate-x-1/2 z-20">
            <div className="px-4 py-1.5 rounded-full bg-white/92 backdrop-blur-md border-2 border-[#D4F0C7] shadow-[0_5px_14px_rgba(38,70,28,0.18)] flex items-center gap-2 whitespace-nowrap">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#22C55E] text-white text-[11px] font-black">
                {fedCloverIds.length}/3
              </span>
              <span className="text-xs font-black text-[#2B5329]">
                Sarıkız taze yonca bekliyor!
              </span>
            </div>
          </div>

          {/* Flying Clovers animating in a smooth parabolic arc up to the cow */}
          {flyingClovers.map((fc) => {
            const t = fc.progress;
            const targetX = 54;
            const targetY = 39;
            const curX = fc.startX + (targetX - fc.startX) * t;
            const arcLift = Math.sin(t * Math.PI) * 18;
            const curY = fc.startY + (targetY - fc.startY) * t - arcLift;
            const scale = 1 - t * 0.42;
            return (
              <img
                key={fc.id}
                src="/assets/sprites/dairy-clover.png"
                alt=""
                className="pointer-events-none absolute z-30 w-24 h-24 object-contain drop-shadow-[0_10px_14px_rgba(24,62,24,0.3)]"
                style={{
                  left: `${curX}%`,
                  top: `${curY}%`,
                  transform: `translate(-50%, -50%) scale(${scale}) rotate(${t * 320}deg)`,
                }}
              />
            );
          })}

          {/* 3 Interactive Clover Bundles Resting on the Sunlit Wooden Counter */}
          {CLOVER_POSITIONS.map((c) => {
            const alreadyFed = fedCloverIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                disabled={alreadyFed}
                onClick={() => handleTapClover(c.id, c.xPct, c.yPct)}
                style={{
                  left: `${c.xPct}%`,
                  top: `${c.yPct}%`,
                  transform: `translate(-50%, -50%) rotate(${c.rot}deg)`,
                }}
                className={`absolute z-20 group transition-all duration-300 ${
                  alreadyFed
                    ? 'opacity-0 scale-50 pointer-events-none'
                    : 'hover:scale-110 active:scale-95 cursor-pointer'
                }`}
                aria-label="Yonca demeti ver"
              >
                {/* Grounded counter contact shadow */}
                <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-20 h-4 rounded-full bg-[#5C3A16]/30 blur-[3px]" />
                {/* Soft inviting glow */}
                <div className="absolute inset-1 rounded-full bg-[#BBF7D0]/55 blur-md animate-pulse" />
                <img
                  src="/assets/sprites/dairy-clover.png"
                  alt="Taze yonca"
                  className="relative w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-[0_6px_10px_rgba(40,70,22,0.35)]"
                />
                <span className="relative -mt-2 inline-block px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white text-[10px] font-black border-2 border-white shadow-[0_3px_0_#15803D]">
                  Dokun &amp; Ver
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ================================================================= */}
      {/* STAGE 2: HOLD-TO-POUR PRECISION GLASS MILK BOTTLING               */}
      {/* ================================================================= */}
      {stage === 'pour-milk' && (
        <div className="relative flex-1 flex flex-col justify-end pb-4 px-3">
          {/* Completed Bottles Mini Rack floating neatly in upper-middle creamery space */}
          <div className="mx-auto mb-auto mt-3 px-4 py-2 rounded-2xl bg-white/88 backdrop-blur-md border-2 border-white shadow-[0_8px_22px_rgba(74,47,16,0.18)] flex items-center gap-3">
            <span className="text-[11px] font-black text-[#6B4423] uppercase tracking-wide">
              Dolan Şişeler
            </span>
            <div className="flex items-center gap-2">
              {BOTTLE_SPECS.map((b, idx) => {
                const done = idx < completedBottles;
                const active = idx === bottleIndex && !done;
                return (
                  <div
                    key={b.id}
                    className={`w-9 h-10 rounded-xl border-2 flex items-center justify-center transition-all ${
                      done
                        ? 'bg-[#DCFCE7] border-[#4ADE80] scale-105 shadow-sm'
                        : active
                          ? 'bg-[#FEF9C3] border-[#FACC15] animate-pulse'
                          : 'bg-[#F5F0E6] border-[#E4D8C4]'
                    }`}
                  >
                    {done ? (
                      <img
                        src="/assets/sprites/milk-1.png"
                        alt=""
                        className="w-7 h-8 object-contain"
                      />
                    ) : (
                      <span className="text-xs font-black text-[#9A846B]">{b.id}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* SUNLIT COUNTERTOP POURING RIG: Vintage Copper Churn on Oak Stand + Live Glass Milk Bottle */}
          <div className="relative mx-auto w-[340px] h-[310px] mb-1">
            {/* Soft countertop contact shadow under stand & bottle */}
            <div className="pointer-events-none absolute bottom-1.5 left-[28px] w-[126px] h-6 rounded-full bg-[#4A2B0E]/35 blur-md" />
            <div className="pointer-events-none absolute bottom-1.5 left-[134px] w-[82px] h-5 rounded-full bg-[#4A2B0E]/30 blur-md" />

            {/* Sunlit Honey-Oak Dispenser Stand Block holding the copper churn cleanly above the bottle */}
            <div
              className="pointer-events-none absolute z-10 rounded-2xl border-[2.5px] border-[#8D5524] shadow-[inset_0_3px_0_rgba(255,244,214,0.6),0_8px_14px_rgba(58,32,8,0.3)] flex flex-col items-center justify-center"
              style={{
                left: '38px',
                top: '174px',
                width: '108px',
                height: '124px',
                background:
                  'linear-gradient(180deg, #E2AA69 0%, #C68340 48%, #A8682B 100%)',
              }}
            >
              {/* Top shelf lip */}
              <div className="absolute -top-2 -left-1.5 -right-1.5 h-3.5 rounded-lg bg-gradient-to-b from-[#F4C98E] to-[#C8843F] border-2 border-[#8D5524]" />
              {/* Decorative recessed creamery panel + brass rivet corners */}
              <div className="w-[82%] h-[68%] rounded-xl bg-[#B37032]/55 border border-[#F3CC96]/45 flex flex-col items-center justify-center gap-1">
                <span className="text-[10px] font-black tracking-wider text-[#FFF6DC] uppercase drop-shadow-sm">
                  Taze Süt
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#FFF7DF]/90 text-[#7C4410] text-[10px] font-black">
                  %100 Doğal
                </span>
              </div>
            </div>

            {/* LEFT ELEVATED: Vintage Copper & Cream Milk Dispenser Tap (nozzle tip at x=175px, y=155px) */}
            <div
              className={`absolute z-20 transition-transform duration-100 ${
                isPouring ? 'scale-[1.015] -rotate-[0.6deg]' : ''
              }`}
              style={{
                left: '34px',
                top: '-6px',
                width: '154px',
                height: '190px',
              }}
            >
              <img
                src="/assets/sprites/dairy-tap.png"
                alt="Süt Güğümü"
                className="w-full h-full object-contain drop-shadow-[0_10px_14px_rgba(61,35,11,0.34)]"
              />
            </div>

            {/* SILKY POURING MILK STREAM from exact brass nozzle tip (x=175px, y=153px) down to live milk surface */}
            {isPouring && (() => {
              const liquidSvgY = 150 - (fillPct / 100) * 108;
              const surfaceTopPx = 164 + (liquidSvgY / 160) * 134;
              const streamHeight = Math.max(18, surfaceTopPx - 153);
              return (
                <div
                  className="pointer-events-none absolute z-[25] overflow-hidden rounded-full"
                  style={{
                    left: '175px',
                    top: '153px',
                    width: '9px',
                    height: `${streamHeight}px`,
                    transform: 'translateX(-50%)',
                    background:
                      'linear-gradient(90deg, #EAF4FF 0%, #FFFFFF 48%, #DCEBFA 100%)',
                    boxShadow: '0 0 10px rgba(255,255,255,0.92)',
                  }}
                >
                  <div className="w-full h-full opacity-55 bg-gradient-to-b from-white via-[#CFE6FF] to-white animate-pulse" />
                </div>
              );
            })()}

            {/* RIGHT-CENTER (Aligned straight under the brass spout at x=175px!): Interactive Glass Milk Bottle */}
            <div
              className={`absolute bottom-[12px] z-20 transition-transform duration-300 ${
                bottleCapped ? 'scale-105' : bottleFoamOops ? 'animate-bounce' : ''
              }`}
              style={{
                left: '175px',
                transform: 'translateX(-50%)',
                width: '92px',
                height: '134px',
              }}
            >
              {/* Animated Gingham Cloth Cap popping onto the neck when perfectly filled! */}
              <div
                className={`pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 z-30 transition-all duration-300 ${
                  bottleCapped
                    ? 'opacity-100 translate-y-0 scale-100'
                    : 'opacity-0 -translate-y-6 scale-75'
                }`}
              >
                <div className="w-14 h-7 rounded-t-2xl rounded-b-md border-2 border-[#3B82C4] shadow-md bg-[repeating-conic-gradient(#7CC4FA_0%_25%,#FFFFFF_0%_50%)] [background-size:10px_10px]" />
                <div className="mx-auto -mt-1 w-12 h-1.5 rounded-full bg-[#D99B26] border border-[#926212]" />
              </div>

              {/* Foam oops bubbles */}
              {bottleFoamOops && (
                <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 flex gap-1 z-30">
                  <span className="w-5 h-5 rounded-full bg-white border border-[#DCEBFA] shadow" />
                  <span className="w-7 h-7 -mt-2 rounded-full bg-white border border-[#DCEBFA] shadow" />
                  <span className="w-4 h-4 rounded-full bg-white border border-[#DCEBFA] shadow" />
                </div>
              )}

              {/* Crisp Interactive SVG Glass Milk Bottle with Live Rising Milk + Target Zone */}
              <svg viewBox="0 0 110 160" className="w-full h-full drop-shadow-[0_10px_14px_rgba(45,32,16,0.28)]">
                <defs>
                  <clipPath id="dairyBottleClip">
                    <path d="M36 14 H74 V38 C74 47 92 56 92 75 V138 C92 147 84 152 74 152 H36 C26 152 18 147 18 138 V75 C18 56 36 47 36 38 Z" />
                  </clipPath>
                  <linearGradient id="milkGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#F5F9FF" />
                    <stop offset="45%" stopColor="#FFFFFF" />
                    <stop offset="100%" stopColor="#E6EEF8" />
                  </linearGradient>
                  <linearGradient id="glassTint" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#CFE8FF" stopOpacity="0.46" />
                    <stop offset="28%" stopColor="#FFFFFF" stopOpacity="0.24" />
                    <stop offset="78%" stopColor="#D7ECFF" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#8EC5F0" stopOpacity="0.42" />
                  </linearGradient>
                </defs>

                {/* Glass Back Wall */}
                <path
                  d="M36 14 H74 V38 C74 47 92 56 92 75 V138 C92 147 84 152 74 152 H36 C26 152 18 147 18 138 V75 C18 56 36 47 36 38 Z"
                  fill="url(#glassTint)"
                  stroke="#82B6DB"
                  strokeWidth="3"
                />

                {/* Animated Rising Milk Inside Clipped Glass Cavity */}
                <g clipPath="url(#dairyBottleClip)">
                  {(() => {
                    // Bottle usable fill range: y=150 (0%) to y=42 (100%)
                    const liquidY = 150 - (fillPct / 100) * 108;
                    return (
                      <>
                        <rect
                          x="14"
                          y={liquidY}
                          width="82"
                          height={160 - liquidY}
                          fill="url(#milkGrad)"
                        />
                        {/* Creamy Meniscus Top Rim */}
                        <ellipse
                          cx="55"
                          cy={liquidY}
                          rx="38"
                          ry={isPouring ? 5.5 : 3.5}
                          fill="#FFFFFF"
                          stroke="#D8E8F8"
                          strokeWidth="1.5"
                        />
                        {/* Pouring splash bubbles */}
                        {isPouring && (
                          <>
                            <circle cx="48" cy={liquidY - 2} r="3.5" fill="#FFFFFF" opacity="0.95" />
                            <circle cx="62" cy={liquidY - 3} r="2.8" fill="#FFFFFF" opacity="0.9" />
                            <circle cx="55" cy={liquidY + 7} r="2.5" fill="#DCECFB" opacity="0.7" />
                          </>
                        )}
                      </>
                    );
                  })()}
                </g>

                {/* Sparkling Green-Gold Target Fill Zone Band right on the glass! */}
                {(() => {
                  const zoneTop = 150 - (currentBottle.maxPct / 100) * 108;
                  const zoneBot = 150 - (currentBottle.minPct / 100) * 108;
                  const zoneH = Math.max(12, zoneBot - zoneTop);
                  return (
                    <g>
                      <rect
                        x="18"
                        y={zoneTop}
                        width="74"
                        height={zoneH}
                        rx="5"
                        fill={inSweetSpot ? 'rgba(34,197,94,0.34)' : 'rgba(74,222,128,0.22)'}
                        stroke={inSweetSpot ? '#16A34A' : '#22C55E'}
                        strokeWidth="2.5"
                        strokeDasharray="5 3"
                      />
                      {/* Little golden star marker on the right side of the zone */}
                      <circle
                        cx="94"
                        cy={zoneTop + zoneH / 2}
                        r="8"
                        fill={inSweetSpot ? '#22C55E' : '#FACC15'}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        x="94"
                        y={zoneTop + zoneH / 2 + 3.5}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="900"
                        fill="#FFFFFF"
                      >
                        ★
                      </text>
                    </g>
                  );
                })()}

                {/* Glass Neck Lip */}
                <rect
                  x="31"
                  y="9"
                  width="48"
                  height="9"
                  rx="4.5"
                  fill="#EBF6FF"
                  stroke="#7FB3D9"
                  strokeWidth="2.5"
                />

                {/* Glossy Specular Glass Reflections */}
                <path
                  d="M27 76 V133"
                  stroke="#FFFFFF"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  opacity="0.75"
                />
                <path
                  d="M35 50 C31 56 28 62 27 68"
                  stroke="#FFFFFF"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  opacity="0.65"
                />
              </svg>
            </div>
          </div>

          {/* BIG TACTILE HAND-INKED HOLD-TO-POUR LEVER BUTTON */}
          <div className="relative z-30 mx-auto w-full max-w-[330px]">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                handleStartPour();
              }}
              onPointerUp={handleStopPour}
              onPointerLeave={handleStopPour}
              onPointerCancel={handleStopPour}
              className={`w-full py-3.5 px-5 rounded-[18px] border-[2.5px] border-[#2B241D] font-extrabold text-lg tracking-wide flex items-center justify-center gap-3 transition-all touch-none ${
                isPouring
                  ? 'bg-[#6D8B4E] text-[#FFFBF0] translate-x-[2px] translate-y-[3px] shadow-[1px_1px_0_#2B241D]'
                  : 'bg-[#B94331] text-[#FFFBF0] shadow-[3px_4px_0_#2B241D] hover:brightness-105'
              }`}
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/25 text-lg">
                {isPouring ? '💧' : '🥛'}
              </span>
              <span>
                {isPouring
                  ? inSweetSpot
                    ? 'TAMAM! ŞİMDİ BIRAK!'
                    : 'DOLDURULUYOR...'
                  : 'BASILI TUT: SÜT DOLDUR'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STAGE 3: PACK VISUAL FARM ORDERS INTO 3-LAYER SLATTED WOOD CRATE  */}
      {/* ================================================================= */}
      {stage === 'pack-orders' && (
        <div className="relative flex-1 flex flex-col justify-between pt-2 pb-3 px-3">
          {/* VISUAL PARCHMENT ORDER CARD */}
          <div className="relative z-20 mx-auto w-full max-w-[340px] rounded-[24px] bg-gradient-to-b from-[#FFFDF7] to-[#FBF1DC] border-[3px] border-white shadow-[0_8px_22px_rgba(74,47,16,0.22)] px-3.5 py-2.5">
            <div className="flex items-center justify-between mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FEF08A] text-[#854D0E] text-[10px] font-black uppercase tracking-wider">
                Sipariş {orderIndex + 1} / {FARM_ORDERS.length}
              </span>
              <span className="text-xs font-black text-[#6B4423]">
                {currentOrder.customerTitle}
              </span>
            </div>

            <div className="flex items-center justify-center gap-3">
              {currentOrder.items.map((reqId) => {
                const prod = DAIRY_PRODUCTS.find((p) => p.id === reqId)!;
                const packed = packedItemIds.includes(reqId);
                return (
                  <div
                    key={reqId}
                    className={`relative flex flex-col items-center justify-center w-[74px] py-1.5 rounded-2xl border-2 transition-all ${
                      packed
                        ? 'bg-[#DCFCE7] border-[#4ADE80] scale-105 shadow-sm'
                        : 'bg-white/90 border-[#EADAC0]'
                    }`}
                  >
                    <img
                      src={prod.sprite}
                      alt={prod.label}
                      className={`w-11 h-11 object-contain transition-all ${
                        packed ? 'opacity-100 scale-105' : 'opacity-85'
                      }`}
                    />
                    <span className="text-[10px] font-extrabold text-[#5B3E22] mt-0.5 leading-tight text-center">
                      {prod.label.split(' ').slice(-1)[0]}
                    </span>
                    {packed && (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#22C55E] text-white text-[11px] font-black border-2 border-white flex items-center justify-center shadow">
                        ✓
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3-LAYER SLATTED HONEY-WOOD FARM DELIVERY CRATE (Items visibly sit INSIDE!) */}
          <div className="relative mx-auto my-auto flex flex-col items-center">
            {/* Golden Stamp CTA appears right above crate when full! */}
            {isCurrentOrderReadyToStamp && !crateStamped && (
              <button
                type="button"
                onClick={handleStampCrate}
                className="relative z-30 mb-2 px-6 py-2.5 rounded-full bg-gradient-to-b from-[#FFE66D] via-[#FACC15] to-[#EAB308] text-[#6B3A00] font-black text-sm border-[3px] border-white shadow-[0_5px_0_#B45309,0_12px_24px_rgba(180,83,9,0.4)] animate-bounce active:translate-y-1 transition-transform flex items-center gap-2"
              >
                <Star3DIcon className="w-5 h-5" />
                <span>Yıldız Mühür Bas!</span>
              </button>
            )}

            <div
              className={`relative w-[224px] h-[168px] transition-all duration-400 ${
                crateSlidingOut
                  ? 'translate-x-[150%] opacity-0 rotate-6'
                  : crateSquash
                    ? 'scale-x-[1.07] scale-y-[0.93]'
                    : 'scale-100'
              }`}
            >
              {/* Grounded crate shadow */}
              <div className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-[88%] h-6 rounded-full bg-[#4A2B0E]/35 blur-md" />

              {/* Z-10: Crate Back & Interior Cavity */}
              <img
                src="/assets/sprites/dairy-crate.png"
                alt="Mandıra Sandığı"
                className="pointer-events-none absolute inset-0 z-10 w-full h-full object-contain"
              />

              {/* Z-15: Packed Farm Products Nestled Visibly INSIDE the Crate! */}
              <div className="pointer-events-none absolute inset-0 z-[15] flex items-center justify-center">
                {packedItemIds.map((pid, idx) => {
                  const prod = DAIRY_PRODUCTS.find((p) => p.id === pid)!;
                  const total = Math.max(packedItemIds.length, 1);
                  const spread = total === 1 ? 0 : total === 2 ? (idx === 0 ? -36 : 36) : (idx - 1) * 44;
                  const rot = (idx - 1) * 6;
                  return (
                    <img
                      key={pid}
                      src={prod.sprite}
                      alt={prod.label}
                      style={{
                        transform: `translate(${spread}px, -16px) rotate(${rot}deg)`,
                      }}
                      className="absolute w-[74px] h-[74px] object-contain drop-shadow-[0_6px_8px_rgba(45,26,8,0.28)] transition-all duration-300"
                    />
                  );
                })}
              </div>

              {/* Z-20: Crate Front Slats & Cow-Bell Mask (covers bottom half of packed items!) */}
              <img
                src="/assets/sprites/dairy-crate-front.png"
                alt=""
                className="pointer-events-none absolute inset-0 z-20 w-full h-full object-contain"
              />

              {/* Z-30: Golden Star Wax Seal Stamp when Approved */}
              {crateStamped && (
                <div className="pointer-events-none absolute right-2 bottom-4 z-30 w-16 h-16 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#D97706] border-[3px] border-white shadow-[0_6px_14px_rgba(146,64,14,0.45)] flex flex-col items-center justify-center -rotate-12 animate-bounce">
                  <Star3DIcon className="w-8 h-8" />
                  <span className="text-[8px] font-black text-[#6B3A00] -mt-1">TAZE</span>
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM WOODEN COUNTER PRODUCT TRAY: Hand-Inked Sketchbook Buttons */}
          <div className="relative z-30 mx-auto w-full max-w-[390px] rounded-[20px] bg-[#FAF4E4] border-[2.5px] border-[#2B241D] shadow-[3px_4px_0_#2B241D] p-2">
            <div className="grid grid-cols-5 gap-1.5">
              {DAIRY_PRODUCTS.map((prod) => {
                const isPacked = packedItemIds.includes(prod.id);
                const isWrong = wrongProductId === prod.id;
                const isRequested = currentOrder.items.includes(prod.id) && !isPacked;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    disabled={isPacked || crateStamped}
                    onClick={() => handleSelectProductForCrate(prod)}
                    className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl border-[2px] transition-all ${
                      isPacked
                        ? 'bg-[#DCE8CE] border-[#2B241D] opacity-55 scale-95'
                        : isWrong
                          ? 'bg-[#F6DDD6] border-[#B94331] -translate-y-0.5'
                          : isRequested
                            ? 'bg-[#F4E5BF] border-[#2B241D] shadow-[2px_3px_0_#2B241D] active:translate-y-0.5 hover:-translate-y-0.5'
                            : 'bg-[#F6F0E0] border-[#2B241D]/70 shadow-[2px_2.5px_0_rgba(43,36,29,0.7)] active:translate-y-0.5'
                    }`}
                  >
                    <img
                      src={prod.sprite}
                      alt={prod.label}
                      className="w-11 h-11 object-contain drop-shadow-sm"
                    />
                    <span className="mt-0.5 text-[9.5px] font-black text-[#5C3D1E] leading-tight text-center truncate w-full">
                      {prod.label.split(' ').slice(-1)[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VICTORY MODAL */}
      {showVictoryModal && (
        <div className="absolute inset-0 z-50 bg-[#1B1530]/65 backdrop-blur-sm flex items-center justify-center p-5">
          <div className="w-full max-w-[340px] rounded-[34px] bg-gradient-to-b from-[#FFFDF7] via-[#FFF8E8] to-[#FBECCB] border-[4px] border-white shadow-[0_24px_60px_rgba(24,14,45,0.55)] p-5 text-center relative overflow-hidden">
            <div className="flex justify-center gap-2 mb-2">
              <Star3DIcon className="w-9 h-9 -rotate-12" />
              <Star3DIcon className="w-11 h-11 -mt-2" />
              <Star3DIcon className="w-9 h-9 rotate-12" />
            </div>

            <div className="mx-auto w-28 h-28 flex items-center justify-center">
              <AlienCharacter mood="cheering" className="w-28 h-28" />
            </div>

            <h2 className="text-xl font-black text-[#4A2F10] mt-1">
              Harika Mandıra Ustası!
            </h2>
            <p className="text-xs font-bold text-[#7C5A34] mt-1 leading-relaxed">
              Sarıkız’ı besledin, taze sütleri şişeledin ve mandıra sandıklarını yıldızla mühürledin!
            </p>

            <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#FEF08A] to-[#FDE047] border-2 border-white shadow-sm">
              <Star3DIcon className="w-5 h-5" />
              <span className="text-sm font-black text-[#78350F]">
                +{mission.fuelReward} Yıldız Yakıtı
              </span>
            </div>

            <button
              type="button"
              onClick={() => onCompleteMission(mission.fuelReward)}
              className="mt-4 w-full py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#16A34A] text-white font-black text-base border-[3px] border-white shadow-[0_5px_0_#15803D,0_12px_24px_rgba(22,163,74,0.38)] active:translate-y-0.5 transition-transform flex items-center justify-center gap-2"
            >
              <Rocket3DIcon className="w-6 h-6" />
              <span>Yıldız Yakıtını Al!</span>
            </button>
          </div>
        </div>
      )}

      {/* MISSION STORY BOOKLET MODAL */}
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
    </div>
  );
};
