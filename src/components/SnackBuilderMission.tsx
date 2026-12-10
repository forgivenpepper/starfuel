import React, { useEffect, useState } from 'react';
import { MissionConfig } from '../types/game';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { RoomStoryBookletModal } from './RoomStoryBookletModal';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  Rocket3DIcon,
  Star3DIcon,
  Storybook3DIcon,
} from './illustrations/StorybookIcons';
import { soundEngine } from '../utils/soundEngine';
import { spawnSparkleBurstAt } from '../utils/dragFlight';

interface SnackBuilderMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
}

interface IngredientItem {
  id: string;
  label: string;
  sprite: string;
  isDecoy?: boolean;
  decoyHint?: string;
}

const INGREDIENTS: IngredientItem[] = [
  { id: 'bread', label: 'Taze Ekmek', sprite: '/assets/sprites/bread.png' },
  { id: 'cheese', label: 'Peynir', sprite: '/assets/sprites/cheese.png' },
  { id: 'veggie', label: 'Domates & Salatalık', sprite: '/assets/sprites/tomato-cucumber.png' },
  { id: 'apple', label: 'Kırmızı Elma', sprite: '/assets/sprites/apple.png' },
  { id: 'milk', label: 'Taze Süt', sprite: '/assets/sprites/milk-pitcher.png' },
  {
    id: 'lollipop',
    label: 'Şekerleme',
    sprite: '/assets/sprites/lollipop.png',
    isDecoy: true,
    decoyHint: 'Şekerleme yerine sağlıklı bir yiyecek seçelim mi?',
  },
];

interface RecipeOrder {
  title: string;
  steps: string[]; // ingredient IDs in order
  voice: string;
}

const HEALTHY_SNACK_ORDERS: RecipeOrder[] = [
  {
    title: '1. Gökkuşağı Tabağı',
    steps: ['bread', 'cheese', 'apple'],
    voice: 'Önce taze ekmek, sonra peynir, en üste kırmızı elma koyup tabağımızı hazırlayalım!',
  },
  {
    title: '2. Süper Enerji Tabağı',
    steps: ['bread', 'cheese', 'veggie', 'milk'],
    voice: 'Harika! Şimdi ekmek, peynir, domates salatalık ve taze sütle süper enerji tabağı yapalım!',
  },
];

const PICNIC_ORDERS: RecipeOrder[] = [
  {
    title: '1. Yıldız Piknik Sepeti',
    steps: ['bread', 'veggie', 'apple'],
    voice: 'Piknik sepetine sırayla ekmek, domates salatalık ve elma yerleştirelim!',
  },
  {
    title: '2. Zumi Piknik İkramı',
    steps: ['cheese', 'bread', 'apple', 'milk'],
    voice: 'Şimdi peynir, ekmek, elma ve taze sütü sepete ekleyip pikniğe hazır olalım!',
  },
];

/**
 * Interactive Visual Order & Layer-Stacking Kitchen/Picnic Mini-Game
 * - Used for `level-healthy-snack` (Sağlıklı Meyve & Sandviç) & `level-star-picnic` (Zumi'nin Yıldız Pikniği)
 * - Kids follow Zumi's clear visual picture sequence (1 -> 2 -> 3 -> 4) to build healthy meals!
 */
export const SnackBuilderMission: React.FC<SnackBuilderMissionProps> = ({
  mission,
  onCompleteMission,
}) => {
  const isPicnic = mission.id === 'level-star-picnic';
  const orders = isPicnic ? PICNIC_ORDERS : HEALTHY_SNACK_ORDERS;

  const [orderIdx, setOrderIdx] = useState<number>(0);
  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [wiggleId, setWiggleId] = useState<string | null>(null);
  const [orderBanner, setOrderBanner] = useState<string | null>(null);
  const [isStoryOpen, setIsStoryOpen] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const currentOrder = orders[orderIdx];
  const nextNeededId = currentOrder.steps[placedIds.length] ?? null;
  const nextIngredient = INGREDIENTS.find((i) => i.id === nextNeededId) ?? null;

  const totalAllSteps = orders.reduce((s, o) => s + o.steps.length, 0);
  const doneAllSteps =
    orders.slice(0, orderIdx).reduce((s, o) => s + o.steps.length, 0) +
    placedIds.length;

  useEffect(() => {
    soundEngine.speakTurkish(orders[0].voice);
  }, [orders]);

  const handlePickIngredient = (
    ing: IngredientItem,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (orderBanner || showVictoryModal) return;

    if (ing.isDecoy) {
      soundEngine.playGentleBounce();
      setWiggleId(ing.id);
      setTimeout(() => setWiggleId(null), 500);
      soundEngine.speakTurkish(ing.decoyHint || 'Daha sağlıklı bir seçim yapalım!');
      return;
    }

    if (ing.id !== nextNeededId) {
      soundEngine.playGentleBounce();
      setWiggleId(ing.id);
      setTimeout(() => setWiggleId(null), 500);
      if (nextIngredient) {
        soundEngine.speakTurkish(`Sırada ${nextIngredient.label} var! Ona dokunalım!`);
      }
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    spawnSparkleBurstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, '#FFD166');
    const nextPlaced = [...placedIds, ing.id];
    setPlacedIds(nextPlaced);
    soundEngine.playCorrectDrop(nextPlaced.length);

    if (nextPlaced.length === currentOrder.steps.length) {
      if (orderIdx + 1 < orders.length) {
        setOrderBanner('Nefis Oldu! 2. Tabağa Geçelim!');
        soundEngine.playSparkleAction();
        soundEngine.speakTurkish('Harika bir tabak oldu! Şimdi ikinci tabağı hazırlayalım!');
        setTimeout(() => {
          setOrderIdx(orderIdx + 1);
          setPlacedIds([]);
          setOrderBanner(null);
          soundEngine.speakTurkish(orders[orderIdx + 1].voice);
        }, 1350);
      } else {
        setTimeout(() => {
          soundEngine.playMissionComplete();
          soundEngine.speakTurkish(
            'Muhteşem şef! Sağlıklı ve nefis tabaklarımız hazır, yıldız yakıtı kazandın!'
          );
          setShowVictoryModal(true);
        }, 550);
      }
    } else {
      const upcoming = INGREDIENTS.find(
        (it) => it.id === currentOrder.steps[nextPlaced.length]
      );
      if (upcoming) {
        soundEngine.speakTurkish(`Süper! Şimdi sırada ${upcoming.label}!`);
      }
    }
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden select-none bg-[#FFF4E2]">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url("/assets/kitchen-3d.jpg")' }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FFFBF2]/78 via-[#FFF3DE]/66 to-[#F8E2C2]/82" />

      <ZumiMissionGuide
        mood={placedIds.length > 0 ? 'excited' : 'normal'}
        visualBubble={
          <div className="flex items-center gap-2">
            {nextIngredient ? (
              <div className="w-9 h-9 rounded-xl bg-[#FFF6DC] border-[2px] border-[#ECC66E] flex items-center justify-center shrink-0">
                <img
                  src={nextIngredient.sprite}
                  alt={nextIngredient.label}
                  className="w-7 h-7 object-contain"
                />
              </div>
            ) : (
              <Star3DIcon className="w-7 h-7" />
            )}
            <span className="text-[13px] font-extrabold text-[#4D3016] leading-tight">
              {nextIngredient ? `Sırada: ${nextIngredient.label}` : 'Nefis!'}
            </span>
          </div>
        }
        voiceText={
          nextIngredient
            ? `Şimdi tabağımıza ${nextIngredient.label} ekleyelim!`
            : currentOrder.voice
        }
        progressLabel={`${doneAllSteps} / ${totalAllSteps}`}
      />

      {/* Order Visual Sequence Strip */}
      <div className="relative z-20 px-3.5 pt-1 flex items-center justify-between gap-2">
        <span className="px-3 py-0.5 rounded-full bg-white/95 border border-[#ECD6B5] text-[11.5px] font-extrabold text-[#6E4418] shadow-sm">
          {currentOrder.title}
        </span>
        <button
          type="button"
          onClick={() => {
            soundEngine.playBookOpenHarp();
            setIsStoryOpen(true);
          }}
          className="px-2.5 py-0.5 rounded-full bg-white/95 border border-[#ECD6B5] text-[11.5px] font-bold text-[#6E4418] shadow-sm flex items-center gap-1"
        >
          <Storybook3DIcon className="w-3.5 h-3.5" />
          <span>Masal</span>
        </button>
      </div>

      {/* Visual Recipe Order Card (Step 1 -> Step 2 -> Step 3 -> Step 4) */}
      <div className="relative z-20 px-3.5 pt-2">
        <div className="rounded-[22px] bg-white/94 border-[2px] border-white shadow-[0_10px_22px_rgba(92,58,24,0.14)] px-3 py-2 flex items-center justify-center gap-2">
          {currentOrder.steps.map((stepId, idx) => {
            const ing = INGREDIENTS.find((i) => i.id === stepId)!;
            const isDone = idx < placedIds.length;
            const isActive = idx === placedIds.length;
            return (
              <React.Fragment key={`${stepId}-${idx}`}>
                <div
                  className={`relative w-14 h-14 rounded-2xl border-[2px] flex items-center justify-center p-1.5 transition-all duration-300 ${
                    isDone
                      ? 'bg-[#E9FAF1] border-[#66C798] scale-95'
                      : isActive
                      ? 'bg-[#FFF7DC] border-[#F0B429] ring-[3px] ring-[#FFE27D] scale-108 shadow-md'
                      : 'bg-[#FAF6F0] border-[#EAE0D2] opacity-60'
                  }`}
                >
                  <img
                    src={ing.sprite}
                    alt={ing.label}
                    draggable={false}
                    className="w-full h-full object-contain"
                  />
                  <span className="absolute -top-2 -left-1.5 w-5 h-5 rounded-full bg-white border border-[#E2CDA8] text-[10px] font-black text-[#633C14] flex items-center justify-center shadow-sm">
                    {isDone ? '✓' : idx + 1}
                  </span>
                </div>
                {idx < currentOrder.steps.length - 1 && (
                  <span className="text-[13px] font-black text-[#D4A86E]">→</span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Center Porcelain Plate / Picnic Spread Diorama */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-4 min-h-0">
        <div className="relative w-[240px] h-[176px] flex items-center justify-center">
          {/* Warm Sunlit Ceramic Plate */}
          <div className="absolute bottom-2 w-[228px] h-[94px] rounded-full bg-gradient-to-b from-[#FFFFFF] to-[#F3ECE0] border-[4px] border-white shadow-[0_14px_26px_rgba(92,58,24,0.22),inset_0_-4px_10px_rgba(196,174,142,0.35)]" />
          <div className="absolute bottom-5 w-[184px] h-[66px] rounded-full border-[2px] border-dashed border-[#E6D4B8]/70" />

          {/* Stacked Placed Food Items */}
          <div className="relative z-10 flex items-end justify-center gap-1 pb-6">
            {placedIds.length === 0 ? (
              <span className="px-3.5 py-1 rounded-full bg-white/85 text-[12px] font-bold text-[#7A5630] shadow-sm">
                Sıradaki yiyeceğe dokun!
              </span>
            ) : (
              placedIds.map((pid, idx) => {
                const ing = INGREDIENTS.find((i) => i.id === pid)!;
                return (
                  <img
                    key={`${pid}-${idx}`}
                    src={ing.sprite}
                    alt={ing.label}
                    draggable={false}
                    className="w-[68px] h-[68px] -ml-3 first:ml-0 object-contain drop-shadow-[0_8px_12px_rgba(68,42,18,0.28)] animate-galaxy-card-pop"
                  />
                );
              })
            )}
          </div>

          {orderBanner && (
            <div className="absolute inset-0 z-30 rounded-[24px] bg-white/94 backdrop-blur-sm flex flex-col items-center justify-center p-3 text-center shadow-xl animate-galaxy-levels-enter">
              <Star3DIcon className="w-10 h-10 mb-1" />
              <p className="font-storybook text-[16px] font-extrabold text-[#4D3016]">
                {orderBanner}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Ingredient Kitchen Tray */}
      <div className="relative z-20 shrink-0 px-3 pb-3">
        <div className="rounded-[26px] bg-white/94 backdrop-blur-md border-[2.5px] border-white shadow-[0_12px_28px_rgba(88,54,22,0.18)] p-2.5 grid grid-cols-3 gap-2">
          {INGREDIENTS.map((ing) => {
            const isNext = ing.id === nextNeededId;
            const isWiggling = wiggleId === ing.id;
            return (
              <button
                key={ing.id}
                type="button"
                onClick={(e) => handlePickIngredient(ing, e)}
                className={`relative rounded-[18px] py-2 px-1.5 border-[2px] flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 ${
                  isWiggling
                    ? 'animate-wiggle bg-[#FFF0F2] border-[#EB8AA2]'
                    : isNext
                    ? 'bg-[#FFF8DF] border-[#F0B836] ring-2 ring-[#FFE27D] -translate-y-0.5 shadow-md'
                    : 'bg-[#FFFDF9] border-[#EFE2CE] hover:-translate-y-0.5 shadow-sm'
                }`}
              >
                <img
                  src={ing.sprite}
                  alt={ing.label}
                  draggable={false}
                  className="w-12 h-12 object-contain drop-shadow-sm"
                />
                <span className="font-storybook text-[11px] font-extrabold text-[#54361A] leading-tight text-center">
                  {ing.label}
                </span>
              </button>
            );
          })}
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
            <h3 className="text-[22px] font-bold text-[#3E2818] mt-1">Eline Sağlık!</h3>
            <p className="text-[13.5px] font-semibold text-[#6F5842] mt-0.5">
              Sağlıklı tabaklarımız nefis oldu!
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
