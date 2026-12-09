import React, { useEffect, useRef, useState } from 'react';
import { GALAXIES } from '../data/galaxies';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  Heart3DIcon,
  HomePlanet3DIcon,
  Speaker3DIcon,
} from './illustrations/StorybookIcons';
import { soundEngine } from '../utils/soundEngine';

interface WelcomeIntroScreenProps {
  onFinishIntro: () => void;
}

interface IntroSlide {
  id: number;
  badge: string;
  headline: string;
  /** Exact pre-generated Gemini TTS / EmelNeural Turkish text in voice-manifest.json! */
  speechText: string;
  zumiMood: 'normal' | 'excited' | 'cheering';
}

const INTRO_SLIDES: IntroSlide[] = [
  {
    id: 0,
    badge: '1 / 3 • Eyvah, Yakıt Azaldı!',
    headline: 'Pırıltı-7’nin Yıldız Yakıtı Bitti!',
    speechText:
      'Bir akşam gemisinin ışıkları yavaşça sönmüş. “Eyvah! Yıldız yakıtım azaldı!” demiş Zumi ve mor kristallerle parlayan yumuşacık bir asteroide konmuş.',
    zumiMood: 'normal',
  },
  {
    id: 1,
    badge: '2 / 3 • Aileme Kavuşmak İstiyorum!',
    headline: 'Ev Gezegenim Beni Bekliyor',
    speechText:
      'Çok uzaklarda, yemyeşil Zumi-Yuvası gezegeninde annesi ve babası teleskopla gökyüzüne bakıyormuş. “Acaba Zumi ne zaman gelecek?” diye fısıldamışlar.',
    zumiMood: 'excited',
  },
  {
    id: 2,
    badge: '3 / 3 • Birlikte Yakıt Toplayalım!',
    headline: 'Galaksilerden Yıldız Yakıtı Kazan!',
    speechText:
      'Sen odanı topladıkça ve güzel alışkanlıklar kazandıkça altın yıldızlar gökyüzüne yükselmiş! Pırıltı-7 yeniden parlamış ve Zumi ailesine kavuşmuş!',
    zumiMood: 'cheering',
  },
];

const TWINKLE_STARS = [
  { x: 10, y: 12, size: 3, delay: '0s', dur: '2.6s' },
  { x: 26, y: 8, size: 2.5, delay: '0.8s', dur: '3.1s' },
  { x: 78, y: 10, size: 3.5, delay: '0.3s', dur: '2.4s' },
  { x: 90, y: 20, size: 2.5, delay: '1.2s', dur: '2.9s' },
  { x: 15, y: 36, size: 2, delay: '1.5s', dur: '3.4s' },
  { x: 86, y: 42, size: 3, delay: '0.5s', dur: '2.7s' },
  { x: 22, y: 60, size: 2.5, delay: '1.1s', dur: '3.2s' },
  { x: 74, y: 58, size: 2.5, delay: '0.2s', dur: '2.5s' },
];

/**
 * Interactive Storybook Opening Screen where Zumi introduces the story:
 * 1) Pırıltı-7 ran out of Star Fuel and landed on the asteroid
 * 2) Zumi misses home planet Zumi-Yuvası and family
 * 3) Completing fun galaxy missions fills the ship with Star Fuel!
 */
export const WelcomeIntroScreen: React.FC<WelcomeIntroScreenProps> = ({ onFinishIntro }) => {
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(-1);
  const [isLeaving, setIsLeaving] = useState<boolean>(false);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slide = INTRO_SLIDES[slideIdx];
  const words = slide.speechText.split(/\s+/);

  const clearAutoTimer = () => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  const triggerExit = () => {
    if (isLeaving) return;
    clearAutoTimer();
    soundEngine.stopNarration();
    soundEngine.stopStoryMusic();
    soundEngine.playSparkleAction();
    setIsLeaving(true);
    setTimeout(() => {
      onFinishIntro();
    }, 440);
  };

  const playSlideNarration = (idx: number) => {
    clearAutoTimer();
    setActiveWordIdx(-1);
    const targetSlide = INTRO_SLIDES[idx];

    soundEngine.narrateStoryPage(targetSlide.speechText, undefined, {
      onWordIndex: (wIdx) => setActiveWordIdx(wIdx),
      onComplete: () => {
        setActiveWordIdx(-1);
        if (idx < INTRO_SLIDES.length - 1) {
          autoAdvanceTimerRef.current = setTimeout(() => {
            setSlideIdx(idx + 1);
          }, 950);
        }
      },
    });
  };

  useEffect(() => {
    if (!hasStarted) return;
    playSlideNarration(slideIdx);
    return () => {
      clearAutoTimer();
    };
  }, [hasStarted, slideIdx]);

  useEffect(() => {
    return () => {
      clearAutoTimer();
      soundEngine.stopNarration();
      soundEngine.stopStoryMusic();
    };
  }, []);

  const handleStartStory = () => {
    soundEngine.playSparkleAction();
    soundEngine.startStoryMusic();
    setHasStarted(true);
    setSlideIdx(0);
  };

  const handleNextOrFinish = () => {
    soundEngine.playPickup();
    if (slideIdx < INTRO_SLIDES.length - 1) {
      setSlideIdx((prev) => prev + 1);
    } else {
      triggerExit();
    }
  };

  return (
    <div
      className={`absolute inset-0 z-50 flex flex-col justify-between overflow-hidden select-none transition-all duration-500 ease-out ${isLeaving ? 'opacity-0 scale-110 pointer-events-none' : 'opacity-100 scale-100'
        }`}
    >
      {/* Bright 2.5D Illustrated Kids-App Backdrop (Cover Key Art vs Open Story Sky) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#8D9BF6]">
        <img
          src={
            !hasStarted
              ? '/assets/welcome-hero-illustrated.jpg?v=2'
              : '/assets/welcome-story-backdrop.jpg?v=2'
          }
          alt="Yıldız Yakıtı"
          className={`w-full h-full object-cover object-top transition-all duration-700 ease-out ${!hasStarted
            ? 'scale-[1.0]'
            : slideIdx === 0
              ? 'scale-105'
              : slideIdx === 1
                ? 'scale-108 -translate-y-2'
                : 'scale-104'
            }`}
        />
        {/* Gentle Sparkle Stars (No Dark Top Wash Behind Title!) */}
        {TWINKLE_STARS.map((st, idx) => (
          <div
            key={idx}
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              width: `${st.size * 2}px`,
              height: `${st.size * 2}px`,
              animationDelay: st.delay,
              animationDuration: st.dur,
            }}
            className="absolute rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)] animate-twinkle"
          />
        ))}
      </div>

      {/* ============================================================
          FULL-BLEED ILLUSTRATED SKY SPLASH & 3-BEAT STORY STAGE (NO HEADBAR!)
         ============================================================ */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-between px-4 pt-4 pb-3">
        {!hasStarted ? (
          /* COVER VIEW: Transparent Illustrated PNG Logo + Glowing Gold Play & Compact Listen Pill (~52px Lower in Sky) */
          <div className="w-full flex-1 flex flex-col items-center text-center pt-[54px] animate-galaxy-card-pop">
            {/* Illustrated Transparent PNG Title Logo */}
            <img
              src="/assets/sprites/welcome-title-logo.png"
              alt="Yıldız Yakıtı"
              draggable={false}
              className="w-[310px] sm:w-[335px] max-w-[88%] h-auto object-contain drop-shadow-[0_10px_20px_rgba(58,44,132,0.26)]"
            />

            {/* Compact Sky Action Row: Radiant Yellow-Gold Play Button + Compact Listen Pill */}
            <div className="mt-4 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={triggerExit}
                className="sky-play-btn px-7 py-2.5 text-[18px] flex items-center justify-center gap-2 cursor-pointer"
                aria-label="Oyuna Başla"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0">
                  <path d="M7.5 5.25v13.5l11-6.75-11-6.75z" />
                </svg>
                <span>Oyna</span>
              </button>

              <button
                type="button"
                onClick={handleStartStory}
                className="sky-listen-btn px-4 py-2.5 text-[14px] flex items-center justify-center gap-1.5 cursor-pointer"
                aria-label="Zumi'nin Hikâyesini Dinle"
                title="Zumi'yi Dinle"
              >
                <Speaker3DIcon className="w-5 h-5 shrink-0" />
                <span>Dinle</span>
              </button>
            </div>

            {/* Completely Unobstructed Full-Bleed Hero Art Below! */}
            <div className="flex-1" />
          </div>
        ) : (
          /* INTERACTIVE 3-BEAT NARRATED STORY SEQUENCE WITH MATCHING 2.5D ILLUSTRATED SPRITES */
          <div
            key={slide.id}
            className="w-full flex-1 flex flex-col items-center justify-center animate-galaxy-levels-enter"
          >
            {/* Dynamic 2.5D Illustrated Diorama for Each Story Beat */}
            <div className="relative w-full h-68 flex items-center justify-center mb-3">
              {slideIdx === 0 && (
                /* BEAT 1: Curious Zumi leaning playfully toward low-fuel Pırıltı-7 */
                <div className="relative flex items-end justify-center gap-1">
                  <AlienCharacter
                    mood="normal"
                    pose="peek"
                    className="w-46 h-46"
                  />
                  <div
                    className="relative -ml-6 mb-2 animate-zero-g-float"
                    style={{ animationDelay: '0.45s' }}
                  >
                    <img
                      src="/assets/sprites/welcome-rocket-2d.png?v=2"
                      alt="Pırıltı-7 Uzay Gemisi"
                      draggable={false}
                      className="w-40 h-40 object-contain drop-shadow-[0_14px_22px_rgba(52,44,120,0.32)]"
                    />
                    <div className="absolute -top-1 right-1 storybook-badge-alert px-3 py-1 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#D94A68] shrink-0" />
                      <span className="text-[13px]">%10</span>
                    </div>
                  </div>
                </div>
              )}

              {slideIdx === 1 && (
                /* BEAT 2: Glowing 2.5D Illustrated Home Planet & Independently Floating Zumi Facing It */
                <div className="relative flex flex-col items-center justify-center">
                  <div className="relative flex items-center justify-center">
                    <div className="relative flex items-center justify-center animate-zero-g-float">
                      <div className="absolute w-56 h-56 rounded-full bg-white/45 blur-2xl animate-pulse-ring" />
                      <img
                        src="/assets/sprites/welcome-planet-2d.png"
                        alt="Zumi-Yuvası Ev Gezegeni"
                        draggable={false}
                        className="relative z-10 w-52 h-52 object-contain drop-shadow-[0_16px_26px_rgba(44,40,112,0.3)]"
                      />
                      <div className="absolute top-1 right-2 bg-white border border-[#BCEBD2] rounded-full p-2 shadow-md animate-gentle-bob">
                        <Heart3DIcon className="w-6 h-6" />
                      </div>
                    </div>
                    <div className="absolute -bottom-2 -left-6 w-28 h-28 z-20">
                      <AlienCharacter
                        mood="excited"
                        pose="float"
                        flip
                        className="w-full h-full"
                      />
                    </div>
                  </div>
                </div>
              )}

              {slideIdx === 2 && (
                /* BEAT 3: 4 Orbiting Pastel Galaxies Around Joyfully Hopping Zumi & Rocket */
                <div className="relative w-full h-full flex items-center justify-center">
                  <div className="absolute w-54 h-54 rounded-full border-2 border-dashed border-white/60 animate-spin-slow" />

                  {GALAXIES.map((g, idx) => {
                    const positions = [
                      'top-1 left-4',
                      'top-1 right-4',
                      'bottom-1 left-4',
                      'bottom-1 right-4',
                    ];
                    return (
                      <div
                        key={g.id}
                        style={{ animationDelay: `${idx * 0.45}s` }}
                        className={`absolute ${positions[idx]} w-16 h-16 rounded-full bg-white/90 border-2 border-white shadow-[0_10px_22px_rgba(64,54,142,0.22)] flex items-center justify-center animate-zero-g-float`}
                      >
                        <img
                          src={g.vignetteSprites.main}
                          alt={g.shortTitle}
                          draggable={false}
                          className="w-11 h-11 object-contain"
                        />
                      </div>
                    );
                  })}

                  <div className="relative z-10 flex items-center justify-center">
                    <AlienCharacter
                      mood="cheering"
                      pose="hop"
                      className="w-38 h-38"
                    />
                    <img
                      src="/assets/sprites/welcome-rocket-2d.png?v=2"
                      alt="Pırıltı-7"
                      draggable={false}
                      className="w-30 h-30 -ml-6 object-contain animate-zero-g-float drop-shadow-[0_14px_20px_rgba(52,44,120,0.28)]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Zumi's Illustrated Speech Bubble Card (Clean Minimal Pure White Window) */}
            <div className="w-full max-w-[388px] soft-3d-card bg-white/98 border border-[#EAE4F8] px-6 py-5 relative">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="px-3 py-1 rounded-full bg-[#F4F0FF] border border-[#E1D8FA] text-[12px] font-bold text-[#4C3B88]">
                  {slide.badge}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => playSlideNarration(slideIdx)}
                    className="w-9 h-9 scene-medallion flex items-center justify-center"
                    title="Tekrar Dinle"
                    aria-label="Tekrar Dinle"
                  >
                    <Speaker3DIcon className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={triggerExit}
                    className="px-3 py-1.5 rounded-full bg-[#F4F0FF] hover:bg-[#EAE3FC] border border-[#E1D8FA] text-[12px] font-bold text-[#4C3B88] transition"
                  >
                    Oyna →
                  </button>
                </div>
              </div>

              <h2 className="text-[19px] font-bold text-[#2C2246] mb-1.5 leading-snug">
                {slide.headline}
              </h2>

              <p className="text-[15px] font-semibold text-[#5E5576] leading-relaxed min-h-[72px]">
                {words.map((word, wIdx) => (
                  <span
                    key={wIdx}
                    className={`inline-block mr-1 px-0.5 rounded transition-colors duration-150 ${wIdx === activeWordIdx
                      ? 'bg-[#FFE79E] text-[#2B1A08] font-bold'
                      : ''
                      }`}
                  >
                    {word}
                  </span>
                ))}
              </p>

              {/* Progress Dots + Action Button */}
              <div className="mt-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5">
                  {INTRO_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playPickup();
                        setSlideIdx(idx);
                      }}
                      aria-label={`${idx + 1}. Sahne`}
                      className={`h-2.5 rounded-full transition-all duration-300 ${slideIdx === idx
                        ? 'w-7 bg-[#E59D2C]'
                        : idx < slideIdx
                          ? 'w-2.5 bg-[#5EC48F]'
                          : 'w-2.5 bg-[#DDD6F0]'
                        }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNextOrFinish}
                  className="flex-1 py-3 px-5 storybook-cta-btn text-[15px] flex items-center justify-center gap-2"
                >
                  {slideIdx < INTRO_SLIDES.length - 1 ? (
                    <>
                      <span>İleri</span>
                      <span className="text-sm opacity-75">→</span>
                    </>
                  ) : (
                    <>
                      <HomePlanet3DIcon className="w-5 h-5" />
                      <span>Hadi Uçalım</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="h-3" />
    </div>
  );
};
