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

/**
 * Interactive Sketchbook Opening Screen where Zumi introduces the story:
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
      style={{
        backgroundColor: '#F2EAD4',
        backgroundImage: `url('/assets/sketch-paper-tile.jpg')`,
        backgroundSize: '340px 340px',
      }}
      className={`absolute inset-0 z-50 flex flex-col justify-between overflow-hidden select-none transition-all duration-500 ease-out ${
        isLeaving ? 'opacity-0 scale-110 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* HAND-DRAWN PENCIL & INK SKETCHBOOK CANVAS (Direct Ink Drawings on Pale-Yellow Paper!) */}
      <svg
        viewBox="0 0 440 820"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        {/* Faint graphite notebook margin frame & subtle construction arcs */}
        <rect
          x="16"
          y="16"
          width="408"
          height="788"
          rx="18"
          stroke="#9E927D"
          strokeWidth="1.2"
          strokeDasharray="6 6"
          opacity="0.55"
        />
        <circle
          cx="220"
          cy="430"
          r="255"
          stroke="#A89B84"
          strokeWidth="1"
          strokeDasharray="4 6"
          opacity="0.42"
        />
        <path
          d="M-10 210 Q140 155 240 205 T460 170"
          stroke="#9E927D"
          strokeWidth="1.2"
          strokeDasharray="5 5"
          opacity="0.5"
        />

        {/* Hand-Drawn Ink Clouds */}
        <g stroke="#2B241D" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M42 128 C34 128 28 122 30 115 C31 108 38 104 45 106 C49 95 64 92 74 99 C82 96 93 102 93 111 C100 112 104 120 99 126 C96 129 90 128 42 128 Z"
            fill="#FAF5E6"
          />
          <path d="M40 124 L92 124" stroke="#B6AA94" strokeWidth="1.3" />

          <path
            d="M326 108 C319 108 314 103 316 96 C317 90 323 87 330 89 C334 79 348 77 356 84 C363 81 373 86 373 94 C380 95 383 103 378 108 Z"
            fill="#FAF5E6"
          />
          <path d="M325 104 L372 104" stroke="#B6AA94" strokeWidth="1.3" />
        </g>

        {/* Hand-Drawn Crescent Moon & Little Ink Stars */}
        <path
          d="M376 184 C362 184 352 172 355 158 C357 149 364 143 372 141 C364 149 364 164 373 172 C378 177 385 178 392 176 C388 181 382 184 376 184 Z"
          fill="#ECC15C"
          stroke="#2B241D"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {[
          { x: 66, y: 192, s: 1.0 },
          { x: 122, y: 82, s: 0.78 },
          { x: 304, y: 162, s: 0.85 },
          { x: 54, y: 312, s: 0.72 },
          { x: 386, y: 294, s: 0.82 },
          { x: 108, y: 392, s: 0.65 },
        ].map((st, i) => (
          <g key={i} transform={`translate(${st.x}, ${st.y}) scale(${st.s})`}>
            <path
              d="M0 -11 L3.2 -3.4 L11 -2.4 L5.2 3 L6.8 10.6 L0 6.6 L-6.8 10.6 L-5.2 3 L-11 -2.4 L-3.2 -3.4 Z"
              fill="#ECC15C"
              stroke="#2B241D"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>
        ))}

        {/* Hand-Drawn Dotted Flight Trail Leading up from the Rocket */}
        <path
          d="M306 500 C338 430 356 360 326 292 C304 242 256 226 226 218"
          stroke="#B94331"
          strokeWidth="2.2"
          strokeDasharray="6 7"
          strokeLinecap="round"
          opacity="0.72"
        />

        {/* Hand-Drawn Rolling Meadow Hill at Bottom with Cross-Hatching & Daisies */}
        <path
          d="M-12 668 Q118 618 232 648 T452 632 L452 835 L-12 835 Z"
          fill="#C8D3A8"
          stroke="#2B241D"
          strokeWidth="2.5"
        />
        <path
          d="M-12 712 Q145 668 278 696 T452 686 L452 835 L-12 835 Z"
          fill="#9EB379"
          stroke="#2B241D"
          strokeWidth="2.5"
        />
        {/* Diagonal pencil cross-hatching along lower hillside */}
        <g stroke="#54663B" strokeWidth="1.2" opacity="0.45">
          <path d="M24 726 L44 746 M54 720 L74 740 M86 716 L106 736 M122 714 L142 734 M310 722 L330 742 M348 720 L368 740 M384 716 L404 736" />
        </g>
        {/* Tiny hand-drawn meadow daisies & grass tufts */}
        {[
          { x: 56, y: 696 },
          { x: 112, y: 744 },
          { x: 358, y: 734 },
          { x: 394, y: 682 },
        ].map((fl, idx) => (
          <g key={idx} transform={`translate(${fl.x}, ${fl.y})`}>
            <path d="M-6 8 L-2 0 M0 8 L0 -2 M6 8 L3 1" stroke="#3D5229" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="0" cy="-4" r="5" fill="#FAF5E6" stroke="#2B241D" strokeWidth="1.5" />
            <circle cx="0" cy="-4" r="2.2" fill="#ECC15C" />
          </g>
        ))}
      </svg>

      {/* ============================================================
          SKETCHBOOK COVER PAGE & 3-BEAT STORY STAGE
         ============================================================ */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-between px-4 pt-5 pb-4">
        {!hasStarted ? (
          /* COVER VIEW: Hand-Drawn Title Banner + Ink Buttons + Nano Banana Zumi & Rocket on Paper Hill */
          <div className="w-full flex-1 flex flex-col items-center justify-between text-center pt-5 animate-galaxy-card-pop">
            {/* Hand-Drawn Sketchbook Title Emblem */}
            <div className="flex flex-col items-center">
              <div className="inline-flex items-center gap-2 px-3.5 py-0.5 rounded-full bg-[#FAF4E4] border-[2px] border-[#2B241D] shadow-[2px_2px_0_#2B241D] mb-2">
                <span className="w-2 h-2 rounded-full bg-[#B94331]" />
                <span className="text-[12px] font-bold tracking-wider uppercase text-[#2B241D]">
                  Çizim Defteri Masalı
                </span>
              </div>

              <h1
                className="font-storybook text-[52px] sm:text-[58px] leading-[0.96] font-extrabold text-[#B94331] tracking-wide"
                style={{
                  WebkitTextStroke: '2px #2B241D',
                  textShadow: '3px 4px 0 #EEDBA8, 5px 6px 0 rgba(43,36,29,0.22)',
                }}
              >
                YILDIZ YAKITI
              </h1>

              {/* Hand-Drawn Ink Underline Scribble */}
              <svg viewBox="0 0 240 16" className="w-52 h-3.5 mt-1" fill="none">
                <path
                  d="M6 10 Q72 3 128 9 T234 7"
                  stroke="#2B241D"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <path
                  d="M28 14 Q118 9 208 13"
                  stroke="#B94331"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </svg>

              {/* Hand-Inked Sketchbook Action Buttons */}
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={triggerExit}
                  className="storybook-cta-btn px-8 py-3 text-[21px] font-extrabold flex items-center justify-center gap-2 cursor-pointer"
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
                  className="px-5 py-3 rounded-[18px] bg-[#FAF4E4] hover:bg-[#FFFBF0] text-[#2B241D] border-[2.5px] border-[#2B241D] shadow-[3px_4px_0_#2B241D] active:translate-x-[2px] active:translate-y-[3px] active:shadow-[1px_1px_0_#2B241D] text-[17px] font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
                  aria-label="Zumi'nin Hikâyesini Dinle"
                  title="Zumi'yi Dinle"
                >
                  <Speaker3DIcon className="w-5 h-5 shrink-0" />
                  <span>Dinle</span>
                </button>
              </div>
            </div>

            {/* Hand-Inked Nano Banana Zumi & Pırıltı-7 Rocket Standing on the Sketched Meadow Hill! */}
            <div className="relative w-full flex items-end justify-center pb-8 mt-auto">
              {/* Pencil-hatched cast shadows on the sketched grass */}
              <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 w-64 h-6 rounded-full bg-[#2B241D]/18 blur-[2px]" />

              <div className="relative z-10 flex items-end justify-center">
                <img
                  src="/assets/sprites/welcome-zumi-2d.png?v=4"
                  alt="Zumi"
                  draggable={false}
                  className="w-[188px] sm:w-[205px] h-auto object-contain animate-gentle-bob drop-shadow-[2px_4px_0_rgba(43,36,29,0.22)]"
                />
                <img
                  src="/assets/sprites/welcome-rocket-2d.png?v=4"
                  alt="Pırıltı-7 Uzay Gemisi"
                  draggable={false}
                  className="w-[152px] sm:w-[166px] h-auto -ml-7 mb-2 object-contain animate-zero-g-float drop-shadow-[2px_4px_0_rgba(43,36,29,0.22)]"
                />
              </div>
            </div>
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
                      src="/assets/sprites/welcome-rocket-2d.png?v=4"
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
                      src="/assets/sprites/welcome-rocket-2d.png?v=4"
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
