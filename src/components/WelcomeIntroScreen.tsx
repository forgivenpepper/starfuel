import React, { useEffect, useRef, useState } from 'react';
import { GALAXIES } from '../data/galaxies';
import { AlienCharacter, SpaceshipIllustration } from './illustrations/SpaceIllustrations';
import {
  Heart3DIcon,
  HomePlanet3DIcon,
  Rocket3DIcon,
  Speaker3DIcon,
  Star3DIcon,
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
      className={`absolute inset-0 z-50 flex flex-col justify-between overflow-hidden select-none transition-all duration-500 ease-out ${
        isLeaving ? 'opacity-0 scale-110 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Dreamy 3D Watercolor Cosmos Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#14112B]">
        <img
          src="/assets/space-base-3d.jpg"
          alt="Yıldız Yakıtı Uzay Üssü"
          className={`w-full h-full object-cover transition-transform duration-1000 ease-out ${
            !hasStarted
              ? 'scale-105'
              : slideIdx === 0
              ? 'scale-112 translate-y-2'
              : slideIdx === 1
              ? 'scale-118 -translate-y-4'
              : 'scale-108'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#13102B]/70 via-[#1C1640]/35 to-[#120E28]/88" />

        {/* Twinkling Animated Stars */}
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
            className="absolute rounded-full bg-[#FFF7C8] shadow-[0_0_8px_#FFE07D] animate-twinkle"
          />
        ))}
      </div>

      {/* Top Skip / Title Controls */}
      <div className="relative z-20 flex items-center justify-between px-4 pt-3.5">
        <div className="soft-3d-pill bg-white border-2 border-[#F0C869] px-3 py-1 flex items-center gap-1.5">
          <Star3DIcon className="w-4 h-4 animate-spin-slow" />
          <span className="font-storybook text-[11px] font-bold tracking-wider text-[#5A3A16]">
            SULUBOYA UZAY MASALI
          </span>
        </div>

        <button
          type="button"
          onClick={triggerExit}
          className="soft-3d-pill bg-white hover:bg-[#FFF9ED] px-3.5 py-1.5 border-2 border-[#E5C98E] text-[11px] font-black text-[#4A3219] active:scale-95 transition"
        >
          Oyuna Geç ➜
        </button>
      </div>

      {/* ============================================================
          CENTER ANIMATED STORYBOOK STAGE
         ============================================================ */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-4 py-2">
        {!hasStarted ? (
          /* COVER VIEW: Embossed Storybook Title + Home Planet Goal + Zumi Waving */
          <div className="w-full flex flex-col items-center text-center animate-galaxy-card-pop">
            {/* Embossed Gold Storybook Title */}
            <h1 className="storybook-title-gold text-[34px] sm:text-[38px] font-bold tracking-tight leading-none mb-2">
              Yıldız Yakıtı
            </h1>

            {/* Distant Glowing Home Planet Goal */}
            <div className="relative mb-1.5 flex items-center justify-center animate-zero-g-float">
              <div className="absolute w-32 h-32 rounded-full bg-[#7ED9A6]/35 blur-2xl animate-pulse-ring" />
              <img
                src="/assets/sprites/zumi-home-planet.png"
                alt="Zumi-Yuvası Ev Gezegeni"
                draggable={false}
                className="relative z-10 w-28 h-28 object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.55)]"
              />
              <div className="absolute -right-2 -top-1 bg-[#E6FAEE] border-2 border-[#52B882] rounded-full p-1 shadow animate-gentle-bob">
                <Heart3DIcon className="w-5 h-5" />
              </div>
            </div>

            {/* Golden Dotted Trail Down to Zumi */}
            <div className="flex flex-col items-center gap-1.5 mb-1.5 opacity-90">
              <span className="w-2 h-2 rounded-full bg-[#FFE07D] shadow-[0_0_8px_#FFE07D]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#FFE07D]/75" />
            </div>

            {/* Zumi + Pırıltı-7 Hero Pair (Enlarged Close-Up Plan!) */}
            <div className="relative flex items-end justify-center gap-1 mb-2.5">
              <div className="relative animate-zero-g-float" style={{ animationDelay: '0.4s' }}>
                <AlienCharacter
                  mood="excited"
                  className="w-38 h-38 drop-shadow-[0_16px_22px_rgba(12,8,30,0.7)]"
                />
              </div>
              <div className="relative -ml-4 mb-1">
                <SpaceshipIllustration
                  fuelPercent={18}
                  isCharging={false}
                  className="w-34 h-34 drop-shadow-[0_16px_22px_rgba(12,8,30,0.7)]"
                />
                <div className="absolute -top-1 right-0 soft-3d-pill bg-[#FCE4E8] border-2 border-[#E2889E] px-2.5 py-0.5 flex items-center gap-1 shadow animate-pulse">
                  <Star3DIcon className="w-4 h-4 opacity-45 grayscale" />
                  <span className="text-[11px] font-black text-[#B8324F]">Yakıt Az!</span>
                </div>
              </div>
            </div>

            {/* Storybook Greeting Card (Crisp Solid Pure White Window) */}
            <div className="w-full max-w-[395px] soft-3d-card bg-white border-[3px] border-[#F0C869] px-5 py-4 shadow-2xl">
              <h2 className="text-xl font-bold text-[#3E2812] leading-tight">
                Merhaba! Ben Zumi! 👋✨
              </h2>
              <p className="text-sm font-bold text-[#6E543D] mt-1.5 leading-relaxed">
                Gemimin yıldız yakıtı azaldı ve Ev Gezegenimdeki aileme kavuşmam için yardımına
                ihtiyacım var!
              </p>

              <button
                type="button"
                onClick={handleStartStory}
                className="relative overflow-hidden mt-3.5 w-full py-3.5 px-5 soft-3d-pill bg-gradient-to-b from-[#FFF4B8] via-[#FAD066] to-[#E59838] border-[3px] border-[#3E3242] text-[#3E2C18] font-storybook font-bold text-base flex items-center justify-center gap-2.5 shadow-xl hover:brightness-105 active:scale-95 transition"
              >
                <div className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/55 to-transparent animate-shimmer-sweep" />
                <Speaker3DIcon className="w-6 h-6 animate-gentle-bob relative z-10" />
                <span className="relative z-10">Zumi’yi Dinle & Başla!</span>
              </button>
            </div>
          </div>
        ) : (
          /* INTERACTIVE 3-BEAT NARRATED STORY SEQUENCE */
          <div
            key={slide.id}
            className="w-full flex flex-col items-center animate-galaxy-levels-enter"
          >
            {/* Dynamic Visual Diorama for Each Story Beat (Enlarged Hero Plans!) */}
            <div className="relative w-full h-64 flex items-center justify-center mb-3">
              {slideIdx === 0 && (
                /* BEAT 1: Low-fuel Pırıltı-7 & Zumi on Asteroid */
                <div className="relative flex items-end justify-center gap-1">
                  <div className="animate-zero-g-float">
                    <AlienCharacter
                      mood="normal"
                      className="w-42 h-42 drop-shadow-[0_18px_24px_rgba(12,8,30,0.7)]"
                    />
                  </div>
                  <div className="relative -ml-4">
                    <SpaceshipIllustration
                      fuelPercent={12}
                      isCharging={false}
                      className="w-40 h-40 drop-shadow-[0_18px_24px_rgba(12,8,30,0.7)]"
                    />
                    <div className="absolute -top-2 right-1 soft-3d-pill bg-[#FCE4E8] border-2 border-[#E2889E] px-3 py-1 flex items-center gap-1 shadow-lg animate-gentle-bob">
                      <Star3DIcon className="w-5 h-5 opacity-40 grayscale" />
                      <span className="text-sm font-black text-[#B8324F]">%10</span>
                    </div>
                  </div>
                </div>
              )}

              {slideIdx === 1 && (
                /* BEAT 2: Glowing Home Planet Zumi-Yuvası & Missing Family */
                <div className="relative flex flex-col items-center justify-center">
                  <div className="relative flex items-center justify-center animate-zero-g-float">
                    <div className="absolute w-56 h-56 rounded-full bg-[#7ED9A6]/35 blur-2xl animate-pulse-ring" />
                    <img
                      src="/assets/sprites/zumi-home-planet.png"
                      alt="Zumi-Yuvası"
                      draggable={false}
                      className="relative z-10 w-48 h-48 object-contain drop-shadow-[0_18px_26px_rgba(0,0,0,0.58)]"
                    />
                    <div className="absolute -top-1 right-1 bg-[#E6FAEE] border-2 border-[#52B882] rounded-full p-2 shadow-lg animate-gentle-bob">
                      <Heart3DIcon className="w-7 h-7" />
                    </div>
                    <div
                      className="absolute bottom-0 -left-6 w-26 h-26 animate-zero-g-float"
                      style={{ animationDelay: '0.6s' }}
                    >
                      <AlienCharacter mood="excited" className="w-full h-full drop-shadow-xl" />
                    </div>
                  </div>
                </div>
              )}

              {slideIdx === 2 && (
                /* BEAT 3: 4 Orbiting Galaxies Pouring Star Fuel into Zumi's Rocket! */
                <div className="relative w-full h-full flex items-center justify-center">
                  <div className="absolute w-52 h-52 rounded-full border-2 border-dashed border-[#FFE07D]/45 animate-spin-slow" />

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
                        className={`absolute ${positions[idx]} w-16 h-16 rounded-full bg-gradient-to-b from-[#4C3D82] to-[#1A1438] border-2 border-[#FFE07D] shadow-[0_0_20px_rgba(255,224,125,0.5)] flex items-center justify-center animate-zero-g-float`}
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

                  <div className="relative z-10 flex items-center justify-center gap-1">
                    <AlienCharacter
                      mood="cheering"
                      className="w-36 h-36 animate-gentle-bob drop-shadow-xl"
                    />
                    <div className="flex flex-col items-center gap-1.5">
                      <Star3DIcon className="w-10 h-10 animate-spin" />
                      <Rocket3DIcon className="w-12 h-12 animate-pulse" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Zumi's Illustrated Speech Bubble Card (Enlarged Pure White Window) */}
            <div className="w-full max-w-[395px] soft-3d-card bg-white border-[3px] border-[#F0C869] p-5 shadow-2xl relative">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="px-3 py-0.5 rounded-full bg-[#FFF2C6] border border-[#E5B85C] text-[11px] font-black text-[#7A4B12]">
                  {slide.badge}
                </span>

                <button
                  type="button"
                  onClick={() => playSlideNarration(slideIdx)}
                  className="w-9 h-9 rounded-full bg-[#FFF3C4] hover:bg-[#FFE58F] border border-[#E2B857] flex items-center justify-center active:scale-90 transition"
                  title="Tekrar Dinle"
                >
                  <Speaker3DIcon className="w-5 h-5" />
                </button>
              </div>

              <h2 className="text-lg font-bold text-[#3E2812] mb-1.5">{slide.headline}</h2>

              <p className="text-[15px] font-bold text-[#5A4431] leading-relaxed min-h-[72px]">
                {words.map((word, wIdx) => (
                  <span
                    key={wIdx}
                    className={`inline-block mr-1 px-0.5 rounded transition-colors duration-150 ${
                      wIdx === activeWordIdx
                        ? 'bg-[#FFE07D] text-[#2E1A08] scale-105 font-black'
                        : ''
                    }`}
                  >
                    {word}
                  </span>
                ))}
              </p>

              {/* Progress Dots + Action Button */}
              <div className="mt-3.5 flex items-center justify-between gap-3">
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
                      className={`h-3 rounded-full transition-all duration-300 ${
                        slideIdx === idx
                          ? 'w-8 bg-[#E59838] border border-[#3E3242]'
                          : idx < slideIdx
                          ? 'w-3 bg-[#68C496]'
                          : 'w-3 bg-[#DECDB5]'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNextOrFinish}
                  className="flex-1 py-2.5 px-4 soft-3d-pill bg-gradient-to-b from-[#FFF4B8] via-[#FAD066] to-[#E59838] border-[2.5px] border-[#3E3242] text-[#3E2C18] font-black text-sm flex items-center justify-center gap-2 shadow-lg hover:brightness-105 active:scale-95 transition"
                >
                  {slideIdx < INTRO_SLIDES.length - 1 ? (
                    <>
                      <span>Devam Et</span>
                      <span>➜</span>
                    </>
                  ) : (
                    <>
                      <HomePlanet3DIcon className="w-5 h-5" />
                      <span>Galaksilere Uç!</span>
                      <Rocket3DIcon className="w-5 h-5" />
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
