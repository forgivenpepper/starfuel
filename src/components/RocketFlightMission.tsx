import React, { useEffect, useRef, useState } from 'react';
import { MissionConfig } from '../types/game';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { RoomStoryBookletModal } from './RoomStoryBookletModal';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  FairySparkleStar,
  Rocket3DIcon,
  Star3DIcon,
  Storybook3DIcon,
} from './illustrations/StorybookIcons';
import { usePlayerRewards } from '../utils/playerRewardsStore';
import { soundEngine } from '../utils/soundEngine';
import { spawnSparkleBurstAt } from '../utils/dragFlight';

interface RocketFlightMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
}

interface StarGate {
  id: number;
  xPct: number;
  yPct: number;
  speed: number;
  collected?: boolean;
}

const TARGET_RINGS = 10;

/**
 * Grand Finale: Pırıltı-7 Star-Ring Space Flight to Zumi's Home Planet!
 * - Used for `level-rocket-prep` AND launchable directly from the Space Base when Fuel reaches 100%!
 * - Phase 1: 3-2-1 Launch Countdown!
 * - Phase 2: Slide Pırıltı-7 smoothly left/right through 10 glowing golden Star Rings to reach Home Planet!
 */
export const RocketFlightMission: React.FC<RocketFlightMissionProps> = ({
  mission,
  onCompleteMission,
}) => {
  const { equippedRocketTrail } = usePlayerRewards();

  const [phase, setPhase] = useState<'ready' | 'countdown' | 'flying' | 'arrived'>('ready');
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [shipX, setShipX] = useState<number>(50);
  const [ringsCollected, setRingsCollected] = useState<number>(0);
  const [gates, setGates] = useState<StarGate[]>([]);
  const [isStoryOpen, setIsStoryOpen] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const shipXRef = useRef<number>(50);
  shipXRef.current = shipX;
  const collectedRef = useRef<number>(0);
  collectedRef.current = ringsCollected;
  const nextGateIdRef = useRef<number>(1);
  const finishedRef = useRef<boolean>(false);

  useEffect(() => {
    soundEngine.speakTurkish(
      'Pırıltı Yedi fırlatmaya hazır! Fırlat düğmesine dokun, yıldız halkalarından geçip Ev Gezegenime uçalım!'
    );
  }, []);

  const handleStartLaunch = () => {
    if (phase !== 'ready') return;
    setPhase('countdown');
    setCountdownNum(3);
    soundEngine.playPickup();
    soundEngine.speakTurkish('Üç, iki, bir, fırlat!');

    setTimeout(() => {
      setCountdownNum(2);
      soundEngine.playPickup();
    }, 700);
    setTimeout(() => {
      setCountdownNum(1);
      soundEngine.playPickup();
    }, 1400);
    setTimeout(() => {
      soundEngine.playSparkleAction();
      setPhase('flying');
    }, 2050);
  };

  // Smooth 60fps cosmic flight loop
  useEffect(() => {
    if (phase !== 'flying') return;
    let rafId = 0;
    let lastTs = performance.now();
    let spawnAcc = 500;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!finishedRef.current) {
        spawnAcc += dt * 1000;
        let spawned: StarGate | null = null;
        if (spawnAcc >= 980) {
          spawnAcc = 0;
          spawned = {
            id: nextGateIdRef.current++,
            xPct: 18 + Math.random() * 64,
            yPct: -8,
            speed: 31,
          };
        }

        setGates((prev) => {
          const list = spawned ? [...prev, spawned] : prev;
          const nextList: StarGate[] = [];

          for (const g of list) {
            const ny = g.yPct + g.speed * dt;
            const inShipY = ny >= 68 && ny <= 86;
            const closeX = Math.abs(g.xPct - shipXRef.current) <= 18;

            if (inShipY && closeX) {
              const stageEl = stageRef.current;
              if (stageEl) {
                const rect = stageEl.getBoundingClientRect();
                spawnSparkleBurstAt(
                  rect.left + (g.xPct / 100) * rect.width,
                  rect.top + 0.78 * rect.height,
                  '#FFE066'
                );
              }
              const nextCnt = collectedRef.current + 1;
              collectedRef.current = nextCnt;
              setRingsCollected(nextCnt);
              soundEngine.playCorrectDrop(nextCnt);

              if (nextCnt >= TARGET_RINGS && !finishedRef.current) {
                finishedRef.current = true;
                setTimeout(() => {
                  soundEngine.playMissionComplete();
                  soundEngine.speakTurkish(
                    'Yaşasın! Ev Gezegenime ulaştık! Ailem seni çok sevdi süper astronot!'
                  );
                  setPhase('arrived');
                }, 480);
              }
              continue;
            }

            if (ny < 105) {
              nextList.push({ ...g, yPct: ny });
            }
          }
          return nextList;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  // Keyboard arrows
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'flying') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setShipX((prev) => Math.max(12, prev - 10));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setShipX((prev) => Math.min(88, prev + 10));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase]);

  const steerToClientX = (clientX: number) => {
    if (phase !== 'flying' || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setShipX(Math.min(88, Math.max(12, pct)));
  };

  const exhaustGradient =
    equippedRocketTrail === 'rainbow'
      ? 'linear-gradient(180deg, #FF8FB6 0%, #FFE066 36%, #72E5B4 72%, rgba(125,211,252,0) 100%)'
      : equippedRocketTrail === 'mint'
      ? 'linear-gradient(180deg, #8CF5D2 0%, #44C89E 58%, rgba(68,200,158,0) 100%)'
      : 'linear-gradient(180deg, #FFF5B0 0%, #FFB838 56%, rgba(255,140,40,0) 100%)';

  const homeProgressPct = Math.min(100, Math.round((ringsCollected / TARGET_RINGS) * 100));

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden select-none bg-[#2D2564]">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url("/assets/welcome-story-backdrop.jpg")' }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2E256E]/42 via-[#493D9E]/24 to-[#261E58]/48" />

      <ZumiMissionGuide
        mood={phase === 'flying' || phase === 'arrived' ? 'cheering' : 'excited'}
        visualBubble={
          <div className="flex items-center gap-2">
            <img
              src="/assets/sprites/welcome-planet-2d.png"
              alt="Ev Gezegeni"
              className="w-8 h-8 object-contain"
            />
            <span className="text-[13px] font-extrabold text-[#36245E] leading-tight">
              {phase === 'flying'
                ? 'Roketi Yıldızlara Sür!'
                : phase === 'arrived'
                ? 'Ev Gezegenine Ulaştık!'
                : 'Fırlatmaya Hazırız!'}
            </span>
          </div>
        }
        voiceText="Roketi parmağınla sağa sola kaydır ve parlayan yıldız halkalarından geç!"
        progressLabel={`${ringsCollected} / ${TARGET_RINGS}`}
      />

      {/* Home Planet Distance Bar */}
      <div className="relative z-20 px-3.5 pt-1 flex items-center justify-between gap-2">
        <div className="flex-1 h-7 rounded-full bg-white/92 border border-white px-2.5 flex items-center gap-2 shadow-sm">
          <Rocket3DIcon className="w-4.5 h-4.5 shrink-0" />
          <div className="flex-1 h-2.5 rounded-full bg-[#ECE5FB] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FFE066] via-[#7CE5B2] to-[#58C4F6] transition-all duration-300"
              style={{ width: `${homeProgressPct}%` }}
            />
          </div>
          <img
            src="/assets/sprites/welcome-planet-2d.png"
            alt="Ev"
            className="w-5 h-5 object-contain shrink-0"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playBookOpenHarp();
            setIsStoryOpen(true);
          }}
          className="px-2.5 py-1 rounded-full bg-white/92 border border-white text-[11px] font-bold text-[#46327C] shadow-sm flex items-center gap-1"
        >
          <Storybook3DIcon className="w-3.5 h-3.5" />
          <span>Masal</span>
        </button>
      </div>

      {/* Interactive Flight Stage */}
      <div
        ref={stageRef}
        onPointerDown={(e) => {
          if (phase !== 'flying') return;
          e.currentTarget.setPointerCapture(e.pointerId);
          steerToClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (phase !== 'flying') return;
          if (e.buttons > 0 || e.pointerType === 'touch') {
            steerToClientX(e.clientX);
          }
        }}
        className="relative z-20 flex-1 overflow-hidden touch-none"
      >
        {/* Home Planet Approaching Gradually at the Top Horizon! */}
        <div
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 transition-all duration-500"
          style={{
            top: `${16 - homeProgressPct * 0.1}%`,
            transform: `translateX(-50%) scale(${0.55 + (homeProgressPct / 100) * 0.72})`,
            opacity: 0.45 + (homeProgressPct / 100) * 0.55,
          }}
        >
          <img
            src="/assets/sprites/welcome-planet-2d.png"
            alt="Zumi Ev Gezegeni"
            draggable={false}
            className="w-32 h-32 object-contain drop-shadow-[0_0_24px_rgba(148,245,204,0.75)]"
          />
        </div>

        {/* Glowing Golden Star Rings Descending */}
        {phase === 'flying' &&
          gates.map((g) => (
            <div
              key={g.id}
              style={{
                left: `${g.xPct}%`,
                top: `${g.yPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="pointer-events-none absolute w-[74px] h-[74px] rounded-full border-[4px] border-[#FFE270] bg-[#FFE88A]/22 shadow-[0_0_20px_rgba(255,224,112,0.85)] flex items-center justify-center"
            >
              <Star3DIcon className="w-9 h-9" />
            </div>
          ))}

        {/* Ready Launch Button */}
        {phase === 'ready' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pb-14 px-6">
            <button
              type="button"
              onClick={handleStartLaunch}
              className="px-8 py-4 rounded-full sky-play-btn text-[20px] font-black flex items-center gap-2.5 animate-gentle-bob cursor-pointer"
            >
              <Rocket3DIcon className="w-7 h-7" />
              <span>FIRLAT!</span>
            </button>
          </div>
        )}

        {/* 3 - 2 - 1 Countdown Overlay */}
        {phase === 'countdown' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-16">
            <div className="w-28 h-28 rounded-full bg-white/95 border-[4px] border-[#FFE066] shadow-[0_0_34px_rgba(255,224,102,0.85)] flex items-center justify-center animate-bounce">
              <span className="font-storybook text-[54px] font-black text-[#4B308A]">
                {countdownNum}
              </span>
            </div>
          </div>
        )}

        {/* Steerable Pırıltı-7 Rocket + Glowing Starlight Exhaust */}
        <div
          style={{
            left: `${shipX}%`,
            bottom: phase === 'flying' ? '26px' : '16px',
            transform: 'translateX(-50%)',
          }}
          className="pointer-events-none absolute w-[108px] h-[120px] flex flex-col items-center justify-start transition-[left] duration-75 ease-out"
        >
          <img
            src="/assets/sprites/welcome-rocket-2d.png?v=4"
            alt="Pırıltı-7"
            draggable={false}
            className="relative z-10 w-[96px] h-[96px] object-contain drop-shadow-[0_12px_18px_rgba(32,22,74,0.38)]"
          />
          {phase === 'flying' && (
            <div
              className="w-8 h-16 -mt-4 rounded-full blur-[2px] animate-pulse"
              style={{ background: exhaustGradient }}
            />
          )}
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

      {/* Grand Homecoming Reunion Modal */}
      {phase === 'arrived' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/76 backdrop-blur-md p-4">
          <div className="w-full max-w-xs soft-3d-card bg-white border border-[#E6DDF5] p-6 text-center flex flex-col items-center animate-float-slow">
            <div className="flex items-center justify-center gap-2 mb-1">
              <FairySparkleStar className="w-7 h-7" tone="gold" />
              <Star3DIcon className="w-12 h-12" />
              <FairySparkleStar className="w-7 h-7" tone="gold" />
            </div>
            <h3 className="text-[22px] font-bold text-[#34265E] mt-1">
              Eve Ulaştık!
            </h3>
            <p className="text-[13.5px] font-semibold text-[#665988] mt-0.5">
              Pırıltı-7 ile yıldız halkalarını geçip Zumi&apos;yi ailesine kavuşturdun!
            </p>
            <div className="my-2 flex items-center justify-center">
              <AlienCharacter mood="cheering" pose="hop" className="w-28 h-28" />
              <img
                src="/assets/sprites/welcome-planet-2d.png"
                alt="Ev Gezegeni"
                className="w-24 h-24 -ml-4 object-contain"
              />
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
