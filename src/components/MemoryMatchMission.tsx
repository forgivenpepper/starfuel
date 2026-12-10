import React, { useEffect, useMemo, useState } from 'react';
import { MissionConfig } from '../types/game';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { RoomStoryBookletModal } from './RoomStoryBookletModal';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  FairySparkleStar,
  Rocket3DIcon,
  Star3DIcon,
  StarSlotEmptyIcon,
  Storybook3DIcon,
} from './illustrations/StorybookIcons';
import { soundEngine } from '../utils/soundEngine';
import { spawnSparkleBurstAt } from '../utils/dragFlight';

interface MemoryMatchMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
}

interface CardSymbol {
  pairId: string;
  label: string;
  shortLabel: string;
  sprite: string;
  archGrad: string;
  pillBg: string;
  pillText: string;
}

interface MemoryCard extends CardSymbol {
  uid: string;
}

const TOY_CORNER_SYMBOLS: CardSymbol[] = [
  {
    pairId: 'teddy',
    label: 'Peluş Ayıcık',
    shortLabel: 'Ayıcık',
    sprite: '/assets/sprites/teddy-bear.png',
    archGrad: 'radial-gradient(circle at 50% 42%, #FFF9F0 0%, #FFE6CA 100%)',
    pillBg: '#FFF1DE',
    pillText: '#7A4618',
  },
  {
    pairId: 'rocket',
    label: 'Oyuncak Roket',
    shortLabel: 'Roket',
    sprite: '/assets/sprites/toy-rocket.png',
    archGrad: 'radial-gradient(circle at 50% 42%, #F2F9FF 0%, #D5EEFF 100%)',
    pillBg: '#E4F4FF',
    pillText: '#1E5484',
  },
  {
    pairId: 'book',
    label: 'Masal Kitabı',
    shortLabel: 'Masal',
    sprite: '/assets/sprites/storybook.png',
    archGrad: 'radial-gradient(circle at 50% 42%, #F9F2FF 0%, #E7D6FF 100%)',
    pillBg: '#F1E6FF',
    pillText: '#53308E',
  },
  {
    pairId: 'cat',
    label: 'Turuncu Kedi',
    shortLabel: 'Kedicik',
    sprite: '/assets/sprites/ginger-cat.png',
    archGrad: 'radial-gradient(circle at 50% 42%, #FFF4F7 0%, #FFDCE6 100%)',
    pillBg: '#FFE8EF',
    pillText: '#8C2D4C',
  },
];

const STORY_LIBRARY_SYMBOLS: CardSymbol[] = [
  {
    pairId: 'book',
    label: 'Masal Kitabı',
    shortLabel: 'Masal',
    sprite: '/assets/sprites/storybook.png',
    archGrad: 'radial-gradient(circle at 50% 42%, #F9F2FF 0%, #E5D4FF 100%)',
    pillBg: '#F1E6FF',
    pillText: '#53308E',
  },
  {
    pairId: 'lamp',
    label: 'Mantar Lamba',
    shortLabel: 'Lamba',
    sprite: '/assets/sprites/mushroom-lamp.png',
    archGrad: 'radial-gradient(circle at 50% 42%, #FFF9E6 0%, #FFE7AE 100%)',
    pillBg: '#FFF1C8',
    pillText: '#7D4A0E',
  },
  {
    pairId: 'planet',
    label: 'Ev Gezegeni',
    shortLabel: 'Gezegen',
    sprite: '/assets/sprites/welcome-planet-2d.png',
    archGrad: 'radial-gradient(circle at 50% 42%, #EEFCF4 0%, #CBF5DE 100%)',
    pillBg: '#DCF8E9',
    pillText: '#1A6243',
  },
  {
    pairId: 'pillow',
    label: 'Bulut Yastık',
    shortLabel: 'Yastık',
    sprite: '/assets/sprites/pillow-blanket.png',
    archGrad: 'radial-gradient(circle at 50% 42%, #F0F8FF 0%, #D6ECFF 100%)',
    pillBg: '#E5F3FF',
    pillText: '#235584',
  },
];

function buildShuffledDeck(symbols: CardSymbol[], pairCount: number): MemoryCard[] {
  const picked = symbols.slice(0, pairCount);
  const deck: MemoryCard[] = [];
  picked.forEach((sym) => {
    deck.push({ ...sym, uid: `${sym.pairId}-a` });
    deck.push({ ...sym, uid: `${sym.pairId}-b` });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/**
 * Collectible 2.5D Fairy-Tale Memory & Pair Matching Mini-Game ("Aynı Resmi Bul")
 * - Bespoke hand-painted collectible storybook card-back illustrations (Peach Cloud-Star & Twilight Crescent)
 * - True 3D `rotateY(180deg)` tactile card-flip physics, active-card golden beacon lift & match gloss sweep
 * - Collected Pairs Trophy Ribbon above the board + filigree-framed illustrated picture-word card fronts
 */
export const MemoryMatchMission: React.FC<MemoryMatchMissionProps> = ({
  mission,
  onCompleteMission,
}) => {
  const isLibrary = mission.id === 'level-story-library';
  const symbolPool = isLibrary ? STORY_LIBRARY_SYMBOLS : TOY_CORNER_SYMBOLS;
  const cardBackArt = isLibrary
    ? '/assets/sprites/memory-card-back-library.jpg'
    : '/assets/sprites/memory-card-back-toy.jpg';

  const [roundIdx, setRoundIdx] = useState<0 | 1>(0);
  const [deck, setDeck] = useState<MemoryCard[]>(() => buildShuffledDeck(symbolPool, 3));
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [mismatchUids, setMismatchUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [justMatchedPairId, setJustMatchedPairId] = useState<string | null>(null);
  const [streakCount, setStreakCount] = useState<number>(0);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [celebratingPair, setCelebratingPair] = useState<string | null>(null);
  const [roundBanner, setRoundBanner] = useState<string | null>(null);
  const [isStoryOpen, setIsStoryOpen] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const totalPairsThisRound = roundIdx === 0 ? 3 : 4;
  const roundSymbols = symbolPool.slice(0, totalPairsThisRound);
  const totalPairsAll = 7;
  const completedPairsAll = (roundIdx === 1 ? 3 : 0) + matchedPairIds.length;

  useEffect(() => {
    soundEngine.speakTurkish(
      isLibrary
        ? 'Masal kütüphanesinde kartları çevirip aynı masal resimlerini eşleştirelim!'
        : 'Oyuncak köşesinde kartlara dokunup aynı oyuncak çiftlerini bulalım!'
    );
  }, [isLibrary]);

  const handleFlipCard = (
    card: MemoryCard,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (isChecking || roundBanner || showVictoryModal) return;
    if (matchedPairIds.includes(card.pairId)) return;
    if (flippedUids.includes(card.uid)) return;

    soundEngine.playPickup();
    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setIsChecking(true);
      const firstCard = deck.find((c) => c.uid === nextFlipped[0])!;
      const secondCard = card;

      if (firstCard.pairId === secondCard.pairId) {
        const rect = e.currentTarget.getBoundingClientRect();
        spawnSparkleBurstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, '#FFE066');
        const nextMatched = [...matchedPairIds, card.pairId];
        const nextStreak = streakCount + 1;
        setStreakCount(nextStreak);
        setMatchedPairIds(nextMatched);
        setJustMatchedPairId(card.pairId);
        setCelebratingPair(card.label);
        soundEngine.playCorrectDrop(nextMatched.length);
        soundEngine.speakTurkish(
          nextStreak >= 2
            ? `Süper seri! ${card.label} çiftini hemen buldun!`
            : `Harika! ${card.label} çiftini buldun!`
        );

        setTimeout(() => {
          setFlippedUids([]);
          setJustMatchedPairId(null);
          setIsChecking(false);
          setCelebratingPair(null);

          if (nextMatched.length === totalPairsThisRound) {
            if (roundIdx === 0) {
              setRoundBanner('1. Tur Tamam! Şimdi 4 Çift Bulalım!');
              soundEngine.playSparkleAction();
              setTimeout(() => {
                setRoundIdx(1);
                setDeck(buildShuffledDeck(symbolPool, 4));
                setMatchedPairIds([]);
                setFlippedUids([]);
                setRoundBanner(null);
              }, 1250);
            } else {
              soundEngine.playMissionComplete();
              soundEngine.speakTurkish(
                'Süper hafıza! Tüm çiftleri buldun ve yıldız yakıtı kazandın!'
              );
              setShowVictoryModal(true);
            }
          }
        }, 780);
      } else {
        setStreakCount(0);
        setTimeout(() => {
          setMismatchUids(nextFlipped);
          soundEngine.playGentleBounce();
        }, 380);
        setTimeout(() => {
          setMismatchUids([]);
          setFlippedUids([]);
          setIsChecking(false);
        }, 980);
      }
    }
  };

  const handlePeekHint = () => {
    if (isChecking || roundBanner) return;
    const unmatched = deck.filter((c) => !matchedPairIds.includes(c.pairId));
    if (unmatched.length < 2) return;
    const targetPair = unmatched[0].pairId;
    const pairCards = unmatched.filter((c) => c.pairId === targetPair).map((c) => c.uid);
    setIsChecking(true);
    setFlippedUids(pairCards);
    soundEngine.playSparkleAction();
    soundEngine.speakTurkish(`İşte küçük bir ipucu: ${unmatched[0].label} burada!`);
    setTimeout(() => {
      setFlippedUids([]);
      setIsChecking(false);
    }, 1250);
  };

  const backdropUrl = useMemo(
    () =>
      isLibrary
        ? '/assets/welcome-story-backdrop.jpg'
        : '/assets/laundry-closet-bg.jpg',
    [isLibrary]
  );

  const openFirstCard =
    flippedUids.length === 1
      ? deck.find((c) => c.uid === flippedUids[0]) ?? null
      : null;

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden select-none bg-[#F5ECFF]">
      {/* Illustrated Room / Starry Library Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url("${backdropUrl}")` }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isLibrary
            ? 'linear-gradient(180deg, rgba(242,236,255,0.18) 0%, rgba(226,214,255,0.34) 100%)'
            : 'linear-gradient(180deg, rgba(255,250,242,0.18) 0%, rgba(248,228,204,0.32) 100%)',
        }}
      />

      {/* Ambient Drifting Fairy Sparkles */}
      <div className="pointer-events-none absolute top-[18%] left-[8%] z-10 orb-star-twinkle">
        <FairySparkleStar className="w-5 h-5" tone="gold" />
      </div>
      <div
        className="pointer-events-none absolute top-[22%] right-[7%] z-10 orb-star-twinkle"
        style={{ animationDelay: '1.2s' }}
      >
        <FairySparkleStar className="w-4.5 h-4.5" tone="pearl" />
      </div>

      {/* Top Zumi Guide (Shows Live Seeking Twin Hint When 1 Card Is Open!) */}
      <ZumiMissionGuide
        mood={celebratingPair ? 'cheering' : openFirstCard ? 'excited' : 'normal'}
        visualBubble={
          openFirstCard ? (
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#FFF6DC] border-[2px] border-[#ECC66E] flex items-center justify-center shrink-0">
                <img
                  src={openFirstCard.sprite}
                  alt={openFirstCard.label}
                  className="w-7 h-7 object-contain"
                />
              </div>
              <span className="text-[12.5px] font-extrabold text-[#3A2866] leading-tight">
                {openFirstCard.shortLabel} eşini bul!
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Star3DIcon className="w-7 h-7 shrink-0" />
              <span className="text-[13px] font-extrabold text-[#3A2866] leading-tight">
                {celebratingPair ? `${celebratingPair} Eşleşti!` : 'Aynı 2 Resmi Bul!'}
              </span>
            </div>
          )
        }
        voiceText="Kartlara dokunup aynı resimleri eşleştir! Takılırsan ipucuna dokunabilirsin."
        progressLabel={`${completedPairsAll} / ${totalPairsAll}`}
        onAskHint={handlePeekHint}
      />

      {/* Clean Top Action Strip */}
      <div className="relative z-20 flex items-center justify-between px-3.5 pt-1 pb-1">
        <div className="flex items-center gap-1.5">
          <span className="px-3 py-0.5 rounded-full bg-white/95 border border-[#E4DBF7] text-[11.5px] font-extrabold text-[#47347A] shadow-sm">
            Tur {roundIdx + 1} / 2
          </span>
          {streakCount >= 2 && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#FFE270] border border-[#D8991A] text-[11px] font-black text-[#593304] shadow-sm animate-bounce">
              {streakCount}x Seri!
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playBookOpenHarp();
              setIsStoryOpen(true);
            }}
            className="px-2.5 py-0.5 rounded-full bg-white/95 hover:bg-white active:scale-95 border border-[#E4DBF7] text-[11.5px] font-bold text-[#47347A] shadow-sm flex items-center gap-1 transition cursor-pointer"
          >
            <Storybook3DIcon className="w-3.5 h-3.5" />
            <span>Masal</span>
          </button>
          <button
            type="button"
            onClick={handlePeekHint}
            className="px-2.5 py-0.5 rounded-full bg-[#FFF6D4] hover:bg-[#FFECAA] active:scale-95 border border-[#EBC156] text-[11.5px] font-extrabold text-[#6E450A] shadow-sm flex items-center gap-1 transition cursor-pointer"
          >
            <Star3DIcon className="w-3.5 h-3.5" />
            <span>İpucu</span>
          </button>
        </div>
      </div>

      {/* ============================================================
          COLLECTOR'S PAIR TROPHY RIBBON + 3D COLLECTIBLE CARD BOARD
         ============================================================ */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-3 py-1 min-h-0 gap-2">
        {/* Miniature Trophy Ribbon Showing Matched Pairs of Current Round */}
        <div className="px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border-[2px] border-white shadow-[0_8px_18px_rgba(62,42,112,0.14)] flex items-center gap-2">
          {roundSymbols.map((sym) => {
            const done = matchedPairIds.includes(sym.pairId);
            return (
              <div
                key={sym.pairId}
                className={`relative w-9 h-9 rounded-full border-[2px] flex items-center justify-center transition-all duration-300 ${
                  done
                    ? 'bg-[#E9FBF2] border-[#64C998] scale-110 shadow-[0_4px_10px_rgba(72,188,132,0.35)]'
                    : 'bg-[#F4F0FA] border-[#E2DAF2]'
                }`}
              >
                <img
                  src={sym.sprite}
                  alt={sym.shortLabel}
                  draggable={false}
                  className={`w-6 h-6 object-contain transition-all duration-300 ${
                    done ? 'opacity-100 scale-105' : 'opacity-28 grayscale scale-90'
                  }`}
                />
                {done && (
                  <span className="absolute -top-1 -right-1">
                    <Star3DIcon className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Sculpted Cream-Velvet Playing-Card Board */}
        <div className="relative w-full max-w-[396px] rounded-[32px] memory-board-mat p-3">
          <div className="pointer-events-none absolute inset-2 rounded-[25px] border border-dashed border-[#E2D6F5]/80" />

          <div
            className={`relative z-10 grid ${
              roundIdx === 0 ? 'grid-cols-3 gap-3' : 'grid-cols-4 gap-2.5'
            }`}
          >
            {deck.map((card) => {
              const isMatched = matchedPairIds.includes(card.pairId);
              const isSelectedOpen = flippedUids.includes(card.uid) && !isMatched;
              const isFaceUp = isMatched || isSelectedOpen;
              const isJustMatched = justMatchedPairId === card.pairId;
              const isMismatched = mismatchUids.includes(card.uid);

              return (
                <button
                  key={card.uid}
                  type="button"
                  onClick={(e) => handleFlipCard(card, e)}
                  className={`group memory-card-scene cursor-pointer focus:outline-none transition-transform duration-200 ${
                    roundIdx === 0 ? 'h-[140px]' : 'h-[118px]'
                  } ${
                    isMismatched
                      ? 'animate-wiggle'
                      : isSelectedOpen
                      ? '-translate-y-1.5 scale-[1.03]'
                      : !isFaceUp
                      ? 'hover:-translate-y-1.5 active:scale-95'
                      : ''
                  }`}
                  aria-label={isFaceUp ? card.label : 'Kapalı Kart'}
                >
                  <div className={`memory-card-inner ${isFaceUp ? 'is-flipped' : ''}`}>
                    {/* ================= BESPOKE HAND-PAINTED 2.5D CARD BACK ================= */}
                    <div
                      className="memory-card-face border-[3px] border-white"
                      style={{
                        boxShadow: isLibrary
                          ? '0 5px 0 rgba(78, 56, 154, 0.45), 0 10px 18px rgba(46, 30, 102, 0.25)'
                          : '0 5px 0 rgba(196, 108, 92, 0.42), 0 10px 18px rgba(112, 54, 48, 0.22)',
                      }}
                    >
                      <img
                        src={cardBackArt}
                        alt="Masal Kartı"
                        draggable={false}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      {/* Soft Satin Specular Sheen */}
                      <div
                        className="pointer-events-none absolute -top-5 -left-5 w-16 h-12 rounded-full bg-white/30 blur-[2px]"
                        style={{ transform: 'rotate(-24deg)' }}
                      />
                    </div>

                    {/* ================= FILIGREE-FRAMED ILLUSTRATED CARD FRONT ================= */}
                    <div
                      className={`memory-card-face memory-card-front flex flex-col items-center justify-between p-1.5 ${
                        isMatched
                          ? 'memory-card-front-matched'
                          : isSelectedOpen
                          ? 'memory-card-front-surface ring-[3px] ring-[#FFE066]'
                          : 'memory-card-front-surface'
                      }`}
                    >
                      {/* Sweeping Gloss Shine on Fresh Match! */}
                      {isJustMatched && <div className="memory-match-shine" />}

                      {/* Golden Hairline Filigree Inner Frame + Pastel Arch Vignette */}
                      <div
                        className="relative w-full flex-1 rounded-[15px] border border-[#F0DCBA]/85 flex items-center justify-center p-1 overflow-hidden"
                        style={{ background: card.archGrad }}
                      >
                        <div className="pointer-events-none absolute inset-1 rounded-full bg-white/45 blur-md" />
                        <div className="pointer-events-none absolute bottom-1 w-[68%] h-2.5 rounded-full bg-[#5B4278]/20 blur-[2.5px]" />
                        <img
                          src={card.sprite}
                          alt={card.label}
                          draggable={false}
                          className="relative z-10 w-[88%] h-[88%] object-contain drop-shadow-[0_6px_9px_rgba(44,30,82,0.28)]"
                        />

                        {/* Matched Golden Star Medallion */}
                        {isMatched && (
                          <span className="absolute top-1 right-1 z-20 drop-shadow-[0_2px_5px_rgba(245,176,36,0.75)] animate-galaxy-card-pop">
                            <Star3DIcon className="w-5 h-5" />
                          </span>
                        )}
                      </div>

                      {/* Clean Picture-Word Early-Reading Pill */}
                      <span
                        className="mt-1 w-full py-0.5 px-1 rounded-full font-storybook text-[10.5px] font-extrabold leading-tight text-center truncate"
                        style={{
                          backgroundColor: isMatched ? '#DCF8E9' : card.pillBg,
                          color: isMatched ? '#155A3B' : card.pillText,
                        }}
                      >
                        {card.shortLabel}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {roundBanner && (
            <div className="absolute inset-0 z-30 rounded-[30px] bg-white/94 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center animate-galaxy-levels-enter">
              <div className="flex items-center gap-1.5 mb-2">
                <Star3DIcon className="w-8 h-8" />
                <Star3DIcon className="w-10 h-10" />
                <Star3DIcon className="w-8 h-8" />
              </div>
              <p className="font-storybook text-[18px] font-extrabold text-[#3A2866]">
                {roundBanner}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Jewel Star Progress Capsule */}
      <div className="relative z-20 px-4 pb-2.5 flex items-center justify-center">
        <div className="px-4 py-1.5 rounded-full bg-white/94 border-[2px] border-white shadow-[0_8px_18px_rgba(58,42,110,0.16)] flex items-center gap-1.5">
          {Array.from({ length: totalPairsAll }).map((_, idx) =>
            idx < completedPairsAll ? (
              <span
                key={idx}
                className="scale-110 drop-shadow-[0_2px_5px_rgba(245,176,36,0.65)] transition-transform duration-300"
              >
                <Star3DIcon className="w-5 h-5" />
              </span>
            ) : (
              <span key={idx}>
                <StarSlotEmptyIcon className="w-4.5 h-4.5" />
              </span>
            )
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

      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/72 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-white border border-[#E6DDF5] p-6 text-center flex flex-col items-center animate-float-slow">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Star3DIcon className="w-9 h-9" />
              <Star3DIcon className="w-12 h-12" />
              <Star3DIcon className="w-9 h-9" />
            </div>
            <h3 className="text-[22px] font-bold text-[#34265E] mt-1">Harikasın!</h3>
            <p className="text-[13.5px] font-semibold text-[#665988] mt-0.5">
              Bütün çiftleri kolayca eşleştirdin!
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
