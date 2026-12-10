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
import { soundEngine } from '../utils/soundEngine';
import { spawnSparkleBurstAt } from '../utils/dragFlight';

interface BedtimeLullabyMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
}

// Gentle music-box frequencies for "Twinkle Twinkle Little Star" first phrase!
const LULLABY_NOTES = [
  { id: 1, x: 18, y: 24, freq: 523.25, label: 'Do' }, // C5
  { id: 2, x: 38, y: 18, freq: 523.25, label: 'Do' }, // C5
  { id: 3, x: 60, y: 22, freq: 783.99, label: 'Sol' }, // G5
  { id: 4, x: 82, y: 17, freq: 783.99, label: 'Sol' }, // G5
  { id: 5, x: 25, y: 46, freq: 880.0, label: 'La' }, // A5
  { id: 6, x: 48, y: 42, freq: 880.0, label: 'La' }, // A5
  { id: 7, x: 74, y: 46, freq: 783.99, label: 'Sol' }, // G5
  { id: 8, x: 50, y: 66, freq: 659.25, label: 'Mi' }, // E5
];

function playMusicBoxChime(freq: number) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.95);
    setTimeout(() => ctx.close().catch(() => {}), 1100);
  } catch {
    soundEngine.playSparkleAction();
  }
}

/**
 * Calm, Magical 2-Phase Bedtime Routine & Musical Starlight Lullaby Mini-Game
 * - Used for `level-bedtime-routine` (Uyku Öncesi Oda Hazırlığı)
 * - Phase 1: Fluff cloud pillow, pet orange kitty, glow mushroom nightlight
 * - Phase 2: Tap 8 glowing musical sky stars to play a soothing fairy lullaby melody!
 */
export const BedtimeLullabyMission: React.FC<BedtimeLullabyMissionProps> = ({
  mission,
  onCompleteMission,
}) => {
  const [pillowDone, setPillowDone] = useState<boolean>(false);
  const [catDone, setCatDone] = useState<boolean>(false);
  const [lampDone, setLampDone] = useState<boolean>(false);
  const [litStarIds, setLitStarIds] = useState<number[]>([]);
  const [isStoryOpen, setIsStoryOpen] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);
  const victoryTriggeredRef = useRef<boolean>(false);

  const isPhase2 = pillowDone && catDone && lampDone;
  const totalSteps = 3 + LULLABY_NOTES.length;
  const completedSteps =
    (pillowDone ? 1 : 0) + (catDone ? 1 : 0) + (lampDone ? 1 : 0) + litStarIds.length;

  useEffect(() => {
    soundEngine.speakTurkish(
      'Tatlı uykuya hazırlanalım! Önce bulut yastığı kabart, kediciği sev ve mantar gece lambasını yak!'
    );
  }, []);

  useEffect(() => {
    if (isPhase2) {
      soundEngine.speakTurkish(
        'Odamız sıcacık oldu! Şimdi gökyüzündeki müzikli yıldızlara tek tek dokunup ninni çalalım!'
      );
    }
  }, [isPhase2]);

  const handleTapStarNote = (
    note: (typeof LULLABY_NOTES)[number],
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    spawnSparkleBurstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, '#FFE27A');
    playMusicBoxChime(note.freq);

    if (litStarIds.includes(note.id)) return;
    const nextLit = [...litStarIds, note.id];
    setLitStarIds(nextLit);

    if (nextLit.length === LULLABY_NOTES.length && !victoryTriggeredRef.current) {
      victoryTriggeredRef.current = true;
      setTimeout(() => {
        soundEngine.playMissionComplete();
        soundEngine.speakTurkish(
          'Ne güzel bir ninni oldu! İyi geceler yıldızları parladı ve yıldız yakıtı kazandın!'
        );
        setShowVictoryModal(true);
      }, 650);
    }
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden select-none bg-[#231B4A]">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center transition-all duration-700"
        style={{
          backgroundImage: isPhase2
            ? 'url("/assets/welcome-story-backdrop.jpg")'
            : 'url("/assets/bedroom-3d.jpg")',
          filter: isPhase2 ? 'brightness(0.86) saturate(1.1)' : 'brightness(0.92)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 transition-colors duration-700"
        style={{
          background: isPhase2
            ? 'linear-gradient(180deg, rgba(36,24,84,0.58) 0%, rgba(54,36,118,0.45) 60%, rgba(28,20,66,0.68) 100%)'
            : 'linear-gradient(180deg, rgba(44,32,88,0.42) 0%, rgba(36,24,68,0.34) 100%)',
        }}
      />

      <ZumiMissionGuide
        mood={isPhase2 ? 'excited' : 'normal'}
        visualBubble={
          <div className="flex items-center gap-2">
            <img
              src="/assets/sprites/mushroom-lamp.png"
              alt="Mantar Lamba"
              className="w-8 h-8 object-contain"
            />
            <span className="text-[13px] font-extrabold text-[#36245E] leading-tight">
              {isPhase2 ? 'Müzikli Yıldızlara Dokun!' : 'Uyku Odasını Hazırla!'}
            </span>
          </div>
        }
        voiceText={
          isPhase2
            ? 'Parlayan yıldızlara dokunarak tatlı bir uyku ninnisi çal!'
            : 'Yastığa, kediciğe ve mantar lambaya dokunarak odayı uykuya hazırla!'
        }
        progressLabel={`${completedSteps} / ${totalSteps}`}
      />

      <div className="relative z-20 flex items-center justify-between px-3.5 pt-1">
        <span className="px-3 py-0.5 rounded-full bg-white/92 border border-[#DFD2F8] text-[11.5px] font-extrabold text-[#493282] shadow-sm">
          {isPhase2 ? 'Aşama 2: Yıldız Ninnisi' : 'Aşama 1: Uyku Rutini'}
        </span>
        <button
          type="button"
          onClick={() => {
            soundEngine.playBookOpenHarp();
            setIsStoryOpen(true);
          }}
          className="px-2.5 py-0.5 rounded-full bg-white/92 border border-[#DFD2F8] text-[11.5px] font-bold text-[#493282] shadow-sm flex items-center gap-1"
        >
          <Storybook3DIcon className="w-3.5 h-3.5" />
          <span>Masal</span>
        </button>
      </div>

      {/* PHASE 1: COZY 3-ITEM BEDROOM WIND-DOWN */}
      {!isPhase2 ? (
        <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-4 gap-3.5">
          {[
            {
              done: pillowDone,
              title: 'Bulut Yastığı Kabart',
              sprite: '/assets/sprites/pillow-blanket.png',
              onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
                if (pillowDone) return;
                const r = e.currentTarget.getBoundingClientRect();
                spawnSparkleBurstAt(r.left + r.width / 2, r.top + r.height / 2, '#FFE27A');
                soundEngine.playSparkleAction();
                setPillowDone(true);
                soundEngine.speakTurkish('Yastığımız puf puf oldu!');
              },
            },
            {
              done: catDone,
              title: 'Turuncu Kediciği Sev',
              sprite: '/assets/sprites/ginger-cat.png',
              onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
                if (catDone) return;
                const r = e.currentTarget.getBoundingClientRect();
                spawnSparkleBurstAt(r.left + r.width / 2, r.top + r.height / 2, '#FF9EBB');
                soundEngine.playCatMeow();
                setCatDone(true);
                soundEngine.speakTurkish('Kedicik mırıl mırıl uykuya daldı!');
              },
            },
            {
              done: lampDone,
              title: 'Mantar Gece Lambasını Yak',
              sprite: '/assets/sprites/mushroom-lamp.png',
              onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
                if (lampDone) return;
                const r = e.currentTarget.getBoundingClientRect();
                spawnSparkleBurstAt(r.left + r.width / 2, r.top + r.height / 2, '#FFD55A');
                soundEngine.playSparkleAction();
                setLampDone(true);
              },
            },
          ].map((step) => (
            <button
              key={step.title}
              type="button"
              onClick={step.onClick}
              className={`w-full max-w-[360px] rounded-[24px] p-3.5 border-[2.5px] flex items-center gap-3.5 transition-all cursor-pointer active:scale-97 ${
                step.done
                  ? 'bg-[#EBFBF2]/95 border-[#6EC99B] shadow-md'
                  : 'bg-white/95 border-white shadow-[0_12px_26px_rgba(24,14,64,0.3)] hover:scale-[1.02] animate-gentle-bob'
              }`}
            >
              <div className="w-16 h-16 rounded-2xl bg-[#F8F3FF] border border-[#E6DAF8] flex items-center justify-center p-1.5 shrink-0">
                <img
                  src={step.sprite}
                  alt={step.title}
                  draggable={false}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex-1 text-left">
                <p className="font-storybook text-[15.5px] font-extrabold text-[#36245E]">
                  {step.title}
                </p>
                <p className="text-[12px] font-bold text-[#6E5D98]">
                  {step.done ? 'Tamamlandı!' : 'Dokun ve hazırla'}
                </p>
              </div>
              <div className="shrink-0">
                {step.done ? (
                  <Star3DIcon className="w-8 h-8" />
                ) : (
                  <span className="w-8 h-8 rounded-full bg-[#FFF5D0] border-[2px] border-[#E8B238] flex items-center justify-center text-[#754708] font-black text-sm">
                    ▶
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      ) : (
        /* PHASE 2: INTERACTIVE MUSICAL STARLIGHT LULLABY SKY */
        <div className="relative z-20 flex-1 overflow-hidden">
          {LULLABY_NOTES.map((note, idx) => {
            const isLit = litStarIds.includes(note.id);
            return (
              <button
                key={note.id}
                type="button"
                onClick={(e) => handleTapStarNote(note, e)}
                style={{
                  left: `${note.x}%`,
                  top: `${note.y}%`,
                  animationDelay: `${idx * -0.7}s`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer focus:outline-none hover:scale-115 active:scale-90 transition-transform galaxy-orb-drift"
                aria-label={`Müzik Yıldızı ${note.label}`}
              >
                <div
                  className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isLit
                      ? 'bg-[#FFE57A]/35 ring-[3px] ring-[#FFE27A] shadow-[0_0_24px_rgba(255,224,118,0.85)]'
                      : 'bg-white/20 ring-[2px] ring-white/55 shadow-[0_0_14px_rgba(255,255,255,0.4)]'
                  }`}
                >
                  {isLit ? (
                    <Star3DIcon className="w-11 h-11" />
                  ) : (
                    <FairySparkleStar className="w-10 h-10" tone="gold" />
                  )}
                </div>
                <span className="mt-1 px-2 py-0.2 rounded-full bg-white/85 text-[10.5px] font-extrabold text-[#442C7A]">
                  ♪ {note.label}
                </span>
              </button>
            );
          })}

          {/* Sleeping Cozy Cat & Glowing Mushroom Lamp Along Bottom Window Sill */}
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex items-end justify-center gap-6">
            <img
              src="/assets/sprites/ginger-cat.png"
              alt="Uyuyan Kedi"
              className="w-24 h-24 object-contain drop-shadow-lg"
            />
            <img
              src="/assets/sprites/mushroom-lamp.png"
              alt="Mantar Lamba"
              className="w-20 h-20 object-contain drop-shadow-[0_0_18px_rgba(255,220,120,0.75)]"
            />
          </div>
        </div>
      )}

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
          <div className="w-full max-w-xs soft-3d-card bg-white border border-[#E6DDF5] p-6 text-center flex flex-col items-center animate-float-slow">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Star3DIcon className="w-9 h-9" />
              <Star3DIcon className="w-12 h-12" />
              <Star3DIcon className="w-9 h-9" />
            </div>
            <h3 className="text-[22px] font-bold text-[#34265E] mt-1">Tatlı Rüyalar!</h3>
            <p className="text-[13.5px] font-semibold text-[#665988] mt-0.5">
              Harika bir yıldız ninnisi çaldın!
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
