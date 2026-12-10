import React, { useEffect, useState } from 'react';
import {
  Rocket3DIcon,
  Star3DIcon,
} from './illustrations/StorybookIcons';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { StickerDefinition } from '../utils/playerRewardsStore';
import { soundEngine } from '../utils/soundEngine';
import { spawnSparkleBurstAt } from '../utils/dragFlight';

interface BalloonPopCelebrationProps {
  earnedFuel: number;
  rewardedSticker: StickerDefinition;
  onFinish: (extraBonusStars: number) => void;
}

interface BalloonItem {
  id: number;
  leftPct: number;
  topPct: number;
  grad: string;
  rim: string;
  spark: string;
  delay: string;
  popped: boolean;
}

const INITIAL_BALLOONS: BalloonItem[] = [
  {
    id: 1,
    leftPct: 18,
    topPct: 24,
    grad: 'radial-gradient(circle at 32% 28%, #FFF0F5 0%, #FF8FB6 58%, #E0588A 100%)',
    rim: '#F48FB1',
    spark: '#FF8FB6',
    delay: '0s',
    popped: false,
  },
  {
    id: 2,
    leftPct: 50,
    topPct: 18,
    grad: 'radial-gradient(circle at 32% 28%, #FFFBE0 0%, #FFD55A 58%, #E89D1E 100%)',
    rim: '#F5C142',
    spark: '#FFE066',
    delay: '0.35s',
    popped: false,
  },
  {
    id: 3,
    leftPct: 81,
    topPct: 26,
    grad: 'radial-gradient(circle at 32% 28%, #E6FFF5 0%, #6CE0B0 58%, #34A87B 100%)',
    rim: '#6CE0B0',
    spark: '#7AE5B8',
    delay: '0.7s',
    popped: false,
  },
  {
    id: 4,
    leftPct: 24,
    topPct: 52,
    grad: 'radial-gradient(circle at 32% 28%, #EBF7FF 0%, #6CC7F8 58%, #358FD6 100%)',
    rim: '#6CC7F8',
    spark: '#7DD3FC',
    delay: '0.5s',
    popped: false,
  },
  {
    id: 5,
    leftPct: 76,
    topPct: 51,
    grad: 'radial-gradient(circle at 32% 28%, #F6ECFF 0%, #C28DFB 58%, #854CD4 100%)',
    rim: '#C28DFB',
    spark: '#D8B4FE',
    delay: '0.9s',
    popped: false,
  },
  {
    id: 6,
    leftPct: 50,
    topPct: 45,
    grad: 'radial-gradient(circle at 32% 28%, #FFF4E6 0%, #FFA86B 58%, #E36B2C 100%)',
    rim: '#FFA86B',
    spark: '#FDBA74',
    delay: '0.2s',
    popped: false,
  },
];

/**
 * Joyful Mission-End Star Balloon Pop & Surprise Sticker Reveal!
 * Kids aged 5-7 pop 6 floating glossy pastel balloons to reveal a surprise shiny sticker!
 */
export const BalloonPopCelebration: React.FC<BalloonPopCelebrationProps> = ({
  earnedFuel,
  rewardedSticker,
  onFinish,
}) => {
  const [balloons, setBalloons] = useState<BalloonItem[]>(INITIAL_BALLOONS);
  const [poppedCount, setPoppedCount] = useState<number>(0);

  const allPopped = poppedCount >= balloons.length;

  useEffect(() => {
    soundEngine.speakTurkish(
      'Yaşasın! Kutlama balonlarını patlat ve sürpriz çıkartmanı aç!'
    );
  }, []);

  const handlePopBalloon = (
    balloon: BalloonItem,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (balloon.popped) return;
    const rect = e.currentTarget.getBoundingClientRect();
    spawnSparkleBurstAt(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      balloon.spark
    );

    const nextCount = poppedCount + 1;
    soundEngine.playCorrectDrop(nextCount);
    setPoppedCount(nextCount);
    setBalloons((prev) =>
      prev.map((b) => (b.id === balloon.id ? { ...b, popped: true } : b))
    );

    if (nextCount === balloons.length) {
      setTimeout(() => {
        soundEngine.playSparkleAction();
        soundEngine.speakTurkish(
          `Süper! Yeni çıkartman açıldı: ${rewardedSticker.title}!`
        );
      }, 220);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1838]/76 backdrop-blur-md p-4 select-none">
      <div className="relative w-full max-w-[388px] rounded-[30px] bg-gradient-to-b from-[#FFFFFF] via-[#FBF8FF] to-[#F3ECFF] border-[3px] border-white shadow-[0_24px_50px_rgba(24,16,56,0.45)] p-5 flex flex-col items-center overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-2 mb-1">
          <Star3DIcon className="w-7 h-7" />
          <h3 className="font-storybook text-[21px] font-extrabold text-[#34245C]">
            {allPopped ? 'Sürpriz Çıkartma!' : 'Balonları Patlat!'}
          </h3>
          <Star3DIcon className="w-7 h-7" />
        </div>

        <p className="text-[13px] font-bold text-[#6C5D92] mb-2">
          {allPopped
            ? 'Çıkartma Albümüne yeni bir yıldız eklendi!'
            : `Kalan balon: ${balloons.length - poppedCount}`}
        </p>

        {/* Interactive Balloon Pop Stage OR Revealed Surprise Sticker */}
        <div className="relative w-full h-[252px] rounded-[24px] bg-gradient-to-b from-[#EAF5FF] via-[#F5EEFF] to-[#FFF7E6] border-[2px] border-[#E8DFF8] overflow-hidden mb-4">
          {!allPopped ? (
            <>
              {balloons.map((b) => {
                if (b.popped) return null;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={(e) => handlePopBalloon(b, e)}
                    style={{
                      left: `${b.leftPct}%`,
                      top: `${b.topPct}%`,
                      animationDelay: b.delay,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer focus:outline-none hover:scale-110 active:scale-75 transition-transform galaxy-orb-drift"
                    aria-label="Balonu Patlat"
                  >
                    <div
                      className="relative w-[66px] h-[76px] rounded-[50%_50%_46%_46%] flex items-center justify-center shadow-[0_10px_18px_rgba(68,52,118,0.22)]"
                      style={{
                        background: b.grad,
                        boxShadow: `0 10px 18px rgba(68,52,118,0.2), inset -4px -7px 12px rgba(48,26,74,0.16), inset 4px 5px 10px rgba(255,255,255,0.68)`,
                      }}
                    >
                      {/* Glossy Balloon Reflection */}
                      <div
                        className="pointer-events-none absolute top-2.5 left-3 w-4 h-7 rounded-full bg-white/60 blur-[0.5px]"
                        style={{ transform: 'rotate(-18deg)' }}
                      />
                      <Star3DIcon className="w-6 h-6 drop-shadow-sm" />
                    </div>
                    {/* Balloon Knot & Curvy String */}
                    <div
                      className="w-2.5 h-2 rounded-b-full -mt-0.5"
                      style={{ backgroundColor: b.rim }}
                    />
                    <svg viewBox="0 0 12 24" className="w-3 h-5 -mt-0.5" fill="none">
                      <path
                        d="M6 0 C9 6, 3 14, 7 24"
                        stroke="#B8A9D8"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                );
              })}

              {/* Cheering Zumi Peeking at Bottom Center */}
              <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2">
                <AlienCharacter mood="cheering" pose="hop" className="w-24 h-24" />
              </div>
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 animate-galaxy-levels-enter">
              <div className="relative flex items-center justify-center">
                <div className="pointer-events-none absolute -inset-4 rounded-full bg-[#FFE27A]/65 blur-xl animate-pulse" />
                <div
                  className="relative z-10 w-32 h-32 rounded-[28px] border-[4px] border-white shadow-[0_14px_28px_rgba(88,62,148,0.24)] flex items-center justify-center p-3"
                  style={{ backgroundColor: rewardedSticker.badgeColor }}
                >
                  <img
                    src={rewardedSticker.sprite}
                    alt={rewardedSticker.title}
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_8px_12px_rgba(44,32,88,0.25)]"
                  />
                </div>
              </div>
              <span className="mt-3 px-4 py-1 rounded-full bg-white border border-[#E6DDF7] font-storybook text-[15px] font-extrabold text-[#3A2866] shadow-sm">
                {rewardedSticker.title}
              </span>
            </div>
          )}
        </div>

        {/* Fuel Reward Summary Pill */}
        <div className="w-full rounded-full bg-[#ECFBF2] border border-[#B5E8CB] px-4 py-2 mb-3.5 flex items-center justify-center gap-2">
          <Star3DIcon className="w-6 h-6" />
          <span className="font-storybook text-[15.5px] font-extrabold text-[#175738]">
            +{earnedFuel} Yıldız Yakıtı {poppedCount > 0 ? `• +${poppedCount} Balon Yıldızı` : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onFinish(poppedCount);
          }}
          className="w-full py-3.5 px-5 storybook-cta-btn text-[16.5px] flex items-center justify-center gap-2"
        >
          <Rocket3DIcon className="w-6 h-6" />
          <span>{allPopped ? 'Uzay Üssüne Dön!' : 'Hemen Devam Et'}</span>
        </button>
      </div>
    </div>
  );
};
