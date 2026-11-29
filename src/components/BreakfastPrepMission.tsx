import React, { useEffect, useRef, useState } from 'react';
import { MissionConfig } from '../types/game';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { WatercolorWashCanvas } from './illustrations/WatercolorFilters';
import { Plate3DIcon, Rocket3DIcon, Star3DIcon } from './illustrations/StorybookIcons';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { soundEngine } from '../utils/soundEngine';

interface BreakfastPrepMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
}

type BreakfastItemId = 'toast' | 'egg' | 'cheese-olives' | 'tomato-cucumber' | 'milk-pitcher';

/**
 * Görev 3: True 3D Corner-Perspective Sunny Country Kitchen Diorama
 * Multi-Step Interactive Cooking & Plating Mechanics:
 * 1. Tap the 3D Pastel Retro Toaster to heat the coils & pop up golden toast!
 * 2. Tap the 3D Cast-Iron Skillet on the 3D Stove to sizzle & cook the sunny egg!
 * 3. Drag the 3D Ceramic Milk Pitcher onto the Glass on the wooden tray to pour fresh milk!
 * 4. Drag the cooked Egg, Golden Toast, Cheese & Olives, and Tomato & Cucumber onto the 3D Porcelain Breakfast Plate!
 */
export const BreakfastPrepMission: React.FC<BreakfastPrepMissionProps> = ({
  mission,
  onCompleteMission,
}) => {
  const [isBreadToasted, setIsBreadToasted] = useState<boolean>(false);
  const [isEggCooked, setIsEggCooked] = useState<boolean>(false);
  const [platedItems, setPlatedItems] = useState<BreakfastItemId[]>([]);
  const [selectedItem, setSelectedItem] = useState<BreakfastItemId | null>(null);
  const [dragState, setDragState] = useState<{
    id: BreakfastItemId;
    pointerId: number;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  } | null>(null);
  const [isTrayHovered, setIsTrayHovered] = useState<boolean>(false);
  const [showPraise, setShowPraise] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const trayRef = useRef<HTMLDivElement | null>(null);
  const totalRequired = 5;

  useEffect(() => {
    soundEngine.speakTurkish(
      'Güneşli mutfağımıza hoş geldin! Önce ekmek kızartma makinesine ve tavadaki yumurtaya dokunup pişirelim, sonra tüm kahvaltılıkları tepsiye dizelim!'
    );
  }, []);

  const handleAskZumiBreakfastHint = () => {
    if (!isBreadToasted) {
      soundEngine.speakTurkish(
        'Önce sol taraftaki yeşil ekmek kızartma makinesine dokunup ekmeğimizi kızartalım!'
      );
      return;
    }
    if (!isEggCooked) {
      soundEngine.speakTurkish('Şimdi ocaktaki tavaya dokunarak yumurtamızı pişirelim!');
      return;
    }
    if (!platedItems.includes('milk-pitcher')) {
      soundEngine.speakTurkish(
        'Sağdaki beyaz süt sürahisini tutup aşağıdaki bardağa sürükleyerek süt dolduralım!'
      );
      return;
    }
    soundEngine.speakTurkish(
      'Harika gidiyorsun! Şimdi kalan kahvaltılıkları aşağıdaki ahşap tepsiye sürükleyelim!'
    );
  };

  const handlePopToaster = () => {
    if (isBreadToasted) return;
    soundEngine.playSparkleAction();
    setIsBreadToasted(true);
    soundEngine.speakTurkish(
      'Ting! Ekmeğimiz sıcacık kızardı! Şimdi onu tabağa sürükleyebilirsin!'
    );
  };

  const handleCookEgg = () => {
    if (isEggCooked) return;
    soundEngine.playSparkleAction();
    setIsEggCooked(true);
    soundEngine.speakTurkish('Yumurtamız nefis pişti! Onu da tabağa koyalım!');
  };

  const isPointOverTray = (clientX: number, clientY: number): boolean => {
    const el = trayRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const pad = 25;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const attemptPlateItem = (id: BreakfastItemId) => {
    if (platedItems.includes(id)) return;
    const next = [...platedItems, id];
    setPlatedItems(next);
    setSelectedItem(null);
    setShowPraise(true);
    soundEngine.playCorrectDrop(next.length);

    if (id === 'milk-pitcher') {
      soundEngine.speakTurkish('Bardağımız taze sütle doldu!');
    }

    setTimeout(() => setShowPraise(false), 700);

    if (next.length === totalRequired) {
      setTimeout(() => {
        soundEngine.playMissionComplete();
        soundEngine.speakTurkish(
          'Harika bir kahvaltı tabağı hazırladın! Otuz yıldız yakıtı daha kazandık!'
        );
        setShowVictoryModal(true);
      }, 550);
    }
  };

  const COUNTER_ITEMS: {
    id: BreakfastItemId;
    x: number;
    y: number;
    ready: boolean;
    renderSVG: () => React.ReactNode;
  }[] = [
    {
      id: 'toast',
      x: 20,
      y: 42,
      ready: isBreadToasted,
      renderSVG: () => (
        <svg viewBox="0 0 90 90" className="w-18 h-18" fill="none" filter="url(#wc-soft)">
          <defs>
            <linearGradient id="toaster3DBody" x1="14" y1="36" x2="74" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B8F5D4" />
              <stop offset="50%" stopColor="#74C498" />
              <stop offset="100%" stopColor="#488E68" />
            </linearGradient>
          </defs>
          {/* 3D Shadow under Toaster */}
          <ellipse cx="45" cy="76" rx="32" ry="6" fill="#5A3E28" fillOpacity="0.32" />

          {/* Popping Toast Slice with Golden Crust & Melting Butter Pat! */}
          <g
            className="transition-transform duration-300"
            style={{ transform: isBreadToasted ? 'translateY(-12px)' : 'translateY(2px)' }}
          >
            <path
              d="M27 24 C25 14, 65 14, 63 24 L61 46 L29 46 Z"
              fill={isBreadToasted ? '#E5A252' : '#FFF6E0'}
              stroke="#3A2E3F"
              strokeWidth="2.4"
            />
            {isBreadToasted && (
              /* Melting Golden Butter Pat on Toast */
              <rect
                x="39"
                y="24"
                width="12"
                height="9"
                rx="2.5"
                transform="rotate(-8 39 24)"
                fill="#FFE875"
                stroke="#3A2E3F"
                strokeWidth="1.5"
              />
            )}
          </g>

          {/* 3D Retro Pastel Toaster Body */}
          <path
            d="M16 44 C16 36, 22 34, 45 34 C68 34, 74 36, 74 44 L74 72 C74 75, 70 76, 45 76 C20 76, 16 75, 16 72 Z"
            fill="url(#toaster3DBody)"
            stroke="#3A2E3F"
            strokeWidth="2.4"
          />
          {/* Specular Rib & Chrome Dial */}
          <path d="M24 40 L24 70" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.6" />
          <circle cx="45" cy="60" r="6" fill="#FFE07D" stroke="#3A2E3F" strokeWidth="1.8" />
          {/* Side Push Lever */}
          <rect
            x="72"
            y={isBreadToasted ? '44' : '56'}
            width="10"
            height="7"
            rx="3.5"
            fill="#E87488"
            stroke="#3A2E3F"
            strokeWidth="2"
          />
        </svg>
      ),
    },
    {
      id: 'egg',
      x: 50,
      y: 44,
      ready: isEggCooked,
      renderSVG: () => (
        <svg viewBox="0 0 90 90" className="w-18 h-18" fill="none" filter="url(#wc-soft)">
          {/* Stove Glowing Burner Ring underneath Skillet */}
          <ellipse cx="42" cy="58" rx="28" ry="16" fill="#FF8C52" fillOpacity="0.45" />
          {/* 3D Cast-Iron Skillet Handle & Pan */}
          <line x1="62" y1="58" x2="82" y2="68" stroke="#3A2E3F" strokeWidth="7" strokeLinecap="round" />
          <ellipse cx="42" cy="54" rx="29" ry="19" fill="#3B354D" stroke="#3A2E3F" strokeWidth="2.5" />
          <ellipse cx="42" cy="52" rx="25" ry="15" fill="#544C6B" />
          {isEggCooked ? (
            <>
              {/* Cooked Sunny-Side-Up Egg with Steam Curls */}
              <path
                d="M23 50 C23 41, 35 37, 45 39 C56 38, 63 45, 60 54 C57 62, 46 65, 35 63 C25 61, 22 56, 23 50 Z"
                fill="#FFFFFF"
                stroke="#3A2E3F"
                strokeWidth="2"
              />
              <circle cx="42" cy="50" r="8.5" fill="#F5A623" stroke="#3A2E3F" strokeWidth="1.8" />
              <circle cx="39.5" cy="47.5" r="2.5" fill="#FFFFFF" />
              {/* Sizzling Steam Curls */}
              <path d="M34 30 Q38 22 34 16" stroke="#FFFDF8" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" fill="none" />
              <path d="M48 28 Q52 20 48 14" stroke="#FFFDF8" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" fill="none" />
            </>
          ) : (
            <ellipse cx="42" cy="52" rx="11" ry="7" fill="#FAD47B" opacity="0.8" />
          )}
        </svg>
      ),
    },
    {
      id: 'milk-pitcher',
      x: 80,
      y: 41,
      ready: true,
      renderSVG: () => (
        <svg viewBox="0 0 90 90" className="w-18 h-18" fill="none" filter="url(#wc-soft)">
          <ellipse cx="44" cy="76" rx="22" ry="6" fill="#5A3E28" fillOpacity="0.3" />
          {/* Pitcher Handle */}
          <path d="M58 32 C72 32, 72 58, 58 58" stroke="#FFFFFF" strokeWidth="6" fill="none" />
          <path d="M58 32 C72 32, 72 58, 58 58" stroke="#3A2E3F" strokeWidth="2.2" fill="none" />
          {/* 3D Ceramic Pitcher Body */}
          <path
            d="M24 25 L58 22 L62 68 C62 75, 22 75, 22 68 Z"
            fill="#FFFDF8"
            stroke="#3A2E3F"
            strokeWidth="2.4"
          />
          <rect x="25" y="42" width="34" height="24" rx="5" fill="#B5DCF8" />
          <path d="M30 28 L30 66" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
        </svg>
      ),
    },
    {
      id: 'cheese-olives',
      x: 26,
      y: 61,
      ready: true,
      renderSVG: () => (
        <svg viewBox="0 0 90 90" className="w-18 h-18" fill="none" filter="url(#wc-soft)">
          <ellipse cx="45" cy="58" rx="30" ry="15" fill="#D9CFC2" stroke="#3A2E3F" strokeWidth="2" />
          <ellipse cx="45" cy="55" rx="29" ry="14" fill="#FFFDF8" stroke="#3A2E3F" strokeWidth="2.2" />
          {/* 3D Feta/White Cheese Block & Glossy Olives */}
          <polygon points="26,55 44,34 60,46 60,57 26,57" fill="#FFF4B8" stroke="#3A2E3F" strokeWidth="2" />
          <circle cx="34" cy="59" r="5" fill="#3A2E3F" />
          <circle cx="32.5" cy="57.5" r="1.5" fill="#FFFFFF" />
          <circle cx="46" cy="61" r="5" fill="#3A2E3F" />
          <circle cx="44.5" cy="59.5" r="1.5" fill="#FFFFFF" />
        </svg>
      ),
    },
    {
      id: 'tomato-cucumber',
      x: 74,
      y: 61,
      ready: true,
      renderSVG: () => (
        <svg viewBox="0 0 90 90" className="w-18 h-18" fill="none" filter="url(#wc-soft)">
          <ellipse cx="45" cy="58" rx="30" ry="15" fill="#D9CFC2" stroke="#3A2E3F" strokeWidth="2" />
          <ellipse cx="45" cy="55" rx="29" ry="14" fill="#FFFDF8" stroke="#3A2E3F" strokeWidth="2.2" />
          {/* 3D Tomato & Cucumber Slices */}
          <circle cx="35" cy="51" r="11" fill="#E85A70" stroke="#3A2E3F" strokeWidth="2" />
          <circle cx="35" cy="51" r="6" fill="#F698A8" />
          <circle cx="53" cy="49" r="9.5" fill="#5CA87E" stroke="#3A2E3F" strokeWidth="2" />
          <circle cx="53" cy="49" r="6" fill="#C4F2D8" />
          <circle cx="48" cy="58" r="9.5" fill="#5CA87E" stroke="#3A2E3F" strokeWidth="2" />
          <circle cx="48" cy="58" r="6" fill="#C4F2D8" />
        </svg>
      ),
    },
  ];

  return (
    <div className="relative flex-1 flex flex-col px-3 pb-3 pt-1 overflow-hidden select-none">
      {/* FULL-SCREEN 3D CORNER-PERSPECTIVE SUNNY COUNTRY KITCHEN DIORAMA */}
      <div className="relative flex-1 soft-3d-card border-[4px] border-[#FFFDF8] overflow-hidden bg-[#FFF6E6] flex flex-col justify-between">
        <WatercolorWashCanvas variant="nursery-room" />

        {/* 3D Corner Kitchen Architecture SVG */}
        <svg
          viewBox="0 0 400 500"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id="kitchenWallLeft3D" x1="0" y1="0" x2="155" y2="200" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="100%" stopColor="#F7E8D4" />
            </linearGradient>
            <linearGradient id="kitchenWallRight3D" x1="155" y1="0" x2="400" y2="230" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EAD6C2" />
              <stop offset="100%" stopColor="#FAF0E4" />
            </linearGradient>
            <linearGradient id="kitchenCounter3D" x1="155" y1="205" x2="200" y2="500" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F2D4B2" />
              <stop offset="50%" stopColor="#E2B88C" />
              <stop offset="100%" stopColor="#C79668" />
            </linearGradient>
            <linearGradient id="morningSunBeam" x1="40" y1="60" x2="240" y2="340" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBE0" stopOpacity="0.55" />
              <stop offset="65%" stopColor="#FFF6C8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FFF6C8" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* 1. 3D CORNER KITCHEN WALLS & BUTCHER-BLOCK COUNTERTOP PLANE */}
          <polygon points="0,0 155,0 155,212 0,275" fill="url(#kitchenWallLeft3D)" />
          <polygon points="155,0 400,0 400,255 155,212" fill="url(#kitchenWallRight3D)" />
          <line x1="155" y1="0" x2="155" y2="212" stroke="#C9AE96" strokeWidth="2.2" />

          {/* 3D Tile Backsplash along Both Receding Walls */}
          <polygon
            points="8,195 155,142 155,212 8,272"
            fill="#E6F4EC"
            stroke="#9ABFA8"
            strokeWidth="1.4"
          />
          <polygon
            points="155,142 392,182 392,252 155,212"
            fill="#D4E8DC"
            stroke="#9ABFA8"
            strokeWidth="1.4"
          />

          {/* 3D Perspective Butcher-Block Countertop & Kitchen Island Plane */}
          <polygon points="0,275 155,212 400,255 400,500 0,500" fill="url(#kitchenCounter3D)" />
          {/* 3D Countertop Bullnose Moulding Edge */}
          <polygon points="0,268 155,205 155,214 0,277" fill="#FCE5C8" stroke="#8C5E3C" strokeWidth="1.2" />
          <polygon points="155,205 400,248 400,257 155,214" fill="#E6C39E" stroke="#8C5E3C" strokeWidth="1.2" />

          {/* 2. LEFT 3D WALL: ARCHED SUNNY MORNING WINDOW */}
          <g filter="url(#wc-soft)">
            <polygon
              points="26,56 112,26 112,124 26,158"
              fill="#C79B74"
              stroke="#5E4332"
              strokeWidth="2"
            />
            <polygon points="26,56 36,58 36,148 26,158" fill="#E6C39E" />
            <polygon
              points="36,58 110,32 110,116 36,148"
              fill="#B8E8FA"
              stroke="#5E4332"
              strokeWidth="1.8"
            />
            {/* Morning Sun & Fluffy Cloud Outside Window */}
            <circle cx="84" cy="62" r="14" fill="#FFE07D" />
            <path d="M44 108 C44 98, 72 98, 72 108 Z" fill="#FFFFFF" opacity="0.85" />
            <line x1="73" y1="45" x2="73" y2="132" stroke="#FFFDF8" strokeWidth="3" />
            <line x1="36" y1="103" x2="110" y2="74" stroke="#FFFDF8" strokeWidth="3" />
          </g>

          {/* 3. RIGHT 3D WALL: FLOATING OAK SPICE SHELF & HANGING COPPER POTS */}
          <g filter="url(#wc-soft)">
            {/* 3D Copper Range Hood above Stove on Left-Center */}
            <polygon
              points="118,52 152,40 162,92 108,108"
              fill="#E09468"
              stroke="#3A2E3F"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon
              points="106,104 164,88 166,96 104,113"
              fill="#F5B88C"
              stroke="#3A2E3F"
              strokeWidth="1.8"
            />

            <polygon
              points="182,82 356,112 364,106 190,76"
              fill="#F5DEC2"
              stroke="#5E4332"
              strokeWidth="1.6"
            />
            <polygon
              points="182,82 356,112 356,120 182,90"
              fill="#C48C5A"
              stroke="#5E4332"
              strokeWidth="1.6"
            />
            {/* Honey Jar, Jam Jar & Potted Herb on 3D Shelf */}
            <rect x="202" y="60" width="18" height="24" rx="5" fill="#FAD066" stroke="#3A2E3F" strokeWidth="1.6" />
            <rect x="230" y="64" width="16" height="24" rx="4" fill="#E87A90" stroke="#3A2E3F" strokeWidth="1.6" />
            <polygon points="318,78 334,78 330,98 322,98" fill="#D97E62" stroke="#3A2E3F" strokeWidth="1.5" />
            <circle cx="326" cy="72" r="9" fill="#68B88E" stroke="#3A2E3F" strokeWidth="1.5" />

            {/* Hanging Copper Saucepan under 3D Shelf */}
            <line x1="278" y1="108" x2="278" y2="128" stroke="#3A2E3F" strokeWidth="2" />
            <circle cx="278" cy="138" r="11" fill="#E59868" stroke="#3A2E3F" strokeWidth="1.8" />
            <circle cx="275" cy="135" r="3" fill="#FFFDF8" opacity="0.65" />

            {/* 3D Checkered Red-and-Cream Gingham Linen Placemat on Foreground Counter */}
            <polygon
              points="28,358 372,358 392,488 8,488"
              fill="#FCE4EA"
              stroke="#E2889C"
              strokeWidth="2"
              strokeDasharray="10 6"
            />
          </g>

          {/* 4. VOLUMETRIC MORNING SUNBEAMS */}
          <polygon points="36,58 110,32 300,320 110,360" fill="url(#morningSunBeam)" />
        </svg>

        {/* Top In-Mission Zumi Companion & Live Narrator */}
        <div className="relative z-30">
          <ZumiMissionGuide
            mood={showPraise ? 'cheering' : 'normal'}
            progressLabel={`${platedItems.length}/${totalRequired}`}
            voiceText="Önce ekmeği kızartıp yumurtayı pişirelim, sonra kahvaltılıkları tepsiye dizelim!"
            onAskHint={handleAskZumiBreakfastHint}
            visualBubble={
              !isBreadToasted ? (
                <div className="flex items-center gap-1.5">
                  <div className="w-8 h-8">{COUNTER_ITEMS[0].renderSVG()}</div>
                  <span className="text-sm font-black text-[#C27A32]">➜</span>
                  <Star3DIcon className="w-6 h-6 animate-spin" />
                </div>
              ) : !isEggCooked ? (
                <div className="flex items-center gap-1.5">
                  <div className="w-8 h-8">{COUNTER_ITEMS[1].renderSVG()}</div>
                  <span className="text-sm font-black text-[#C27A32]">➜</span>
                  <Star3DIcon className="w-6 h-6 animate-spin" />
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Plate3DIcon className="w-7 h-7" />
                  <span className="text-sm font-black text-[#C27A32]">➜</span>
                  <Star3DIcon className="w-6 h-6 animate-bounce" />
                </div>
              )
            }
          />
        </div>

        {/* ============================================================
            INTERACTIVE COOKING & COUNTER ITEMS
           ============================================================ */}
        {COUNTER_ITEMS.map((item) => {
          if (platedItems.includes(item.id)) return null;
          const isDraggingThis = dragState?.id === item.id;
          const isSelected = selectedItem === item.id;
          const deltaX = isDraggingThis ? dragState.currentX - dragState.startX : 0;
          const deltaY = isDraggingThis ? dragState.currentY - dragState.startY : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'toast' && !isBreadToasted) {
                  handlePopToaster();
                  return;
                }
                if (item.id === 'egg' && !isEggCooked) {
                  handleCookEgg();
                  return;
                }
              }}
              onPointerDown={(e) => {
                if (!item.ready) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                soundEngine.playPickup();
                setSelectedItem(item.id);
                setDragState({
                  id: item.id,
                  pointerId: e.pointerId,
                  startX: e.clientX,
                  startY: e.clientY,
                  currentX: e.clientX,
                  currentY: e.clientY,
                });
              }}
              onPointerMove={(e) => {
                if (!dragState || e.pointerId !== dragState.pointerId) return;
                e.preventDefault();
                setIsTrayHovered(isPointOverTray(e.clientX, e.clientY));
                setDragState((prev) =>
                  prev ? { ...prev, currentX: e.clientX, currentY: e.clientY } : null
                );
              }}
              onPointerUp={(e) => {
                if (!dragState || e.pointerId !== dragState.pointerId) return;
                e.preventDefault();
                const over = isPointOverTray(e.clientX, e.clientY);
                const droppedId = dragState.id;
                setIsTrayHovered(false);
                setDragState(null);
                if (over) {
                  attemptPlateItem(droppedId);
                }
              }}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: isDraggingThis
                  ? `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(1.25)`
                  : 'translate(-50%, -50%)',
                touchAction: 'none',
              }}
              className={`absolute w-22 h-22 rounded-full flex flex-col items-center justify-center focus:outline-none ${
                isDraggingThis
                  ? 'z-40 toy-3d-dragging cursor-grabbing'
                  : isSelected
                  ? 'z-25 ring-4 ring-[#FAD47B] bg-[#FFFDF7]/70 scale-110'
                  : 'z-20 hover:scale-110 toy-3d-shadow cursor-pointer'
              }`}
            >
              {item.renderSVG()}
              {!item.ready && (
                <div className="-mt-2 px-2.5 py-0.5 rounded-full bg-[#FFF9ED] border-2 border-[#E5B85C] shadow-md flex items-center gap-1 animate-bounce">
                  <Star3DIcon className="w-4 h-4" />
                </div>
              )}
            </button>
          );
        })}

        {/* ============================================================
            FOREGROUND: 3D WOODEN BREAKFAST TRAY, PORCELAIN PLATE & MILK GLASS
           ============================================================ */}
        <div className="relative z-25 px-3 pb-3 pt-2 bg-gradient-to-t from-[#7A4E2D]/35 to-transparent">
          <div
            ref={trayRef}
            onClick={() => {
              if (selectedItem) {
                attemptPlateItem(selectedItem);
              }
            }}
            className={`w-full soft-3d-card bg-gradient-to-b from-[#E8B882] to-[#B8824A] border-[3px] p-3 flex items-center justify-around cursor-pointer transition-all ${
              isTrayHovered
                ? 'scale-105 -translate-y-2 border-[#3E3242] shadow-[0_16px_30px_rgba(245,204,126,0.9)]'
                : 'border-[#8C5B32]'
            }`}
          >
            {/* 3D Divided Porcelain Breakfast Plate SVG */}
            <svg viewBox="0 0 190 120" className="w-48 h-32" fill="none" filter="url(#wc-soft)">
              <ellipse cx="95" cy="65" rx="82" ry="50" fill="#8C5B32" fillOpacity="0.35" />
              <ellipse cx="95" cy="62" rx="78" ry="48" fill="#D9CFC2" stroke="#3A2E3F" strokeWidth="2.2" />
              <ellipse cx="95" cy="58" rx="76" ry="46" fill="#FFFDF8" stroke="#3A2E3F" strokeWidth="2.4" />
              <ellipse cx="95" cy="58" rx="60" ry="34" stroke="#E6DCD0" strokeWidth="2" strokeDasharray="8 6" />

              {/* Plated Golden Toast with Butter Pat */}
              {platedItems.includes('toast') ? (
                <g>
                  <rect x="38" y="32" width="34" height="26" rx="5" fill="#E5A252" stroke="#3A2E3F" strokeWidth="2" />
                  <rect x="49" y="39" width="11" height="8" rx="2" fill="#FFE875" stroke="#3A2E3F" strokeWidth="1.2" />
                </g>
              ) : (
                <circle cx="55" cy="45" r="10" fill="#F2EAE0" />
              )}

              {/* Plated Sunny Egg */}
              {platedItems.includes('egg') ? (
                <g>
                  <ellipse cx="122" cy="44" rx="23" ry="15" fill="#FFFFFF" stroke="#3A2E3F" strokeWidth="1.8" />
                  <circle cx="122" cy="43" r="8.5" fill="#F5A623" stroke="#3A2E3F" strokeWidth="1.5" />
                  <circle cx="120" cy="41" r="2.2" fill="#FFFFFF" />
                </g>
              ) : (
                <circle cx="122" cy="44" r="10" fill="#F2EAE0" />
              )}

              {/* Plated Cheese & Olives */}
              {platedItems.includes('cheese-olives') ? (
                <g>
                  <polygon points="44,80 60,64 74,74 74,82 44,82" fill="#FFF2B2" stroke="#3A2E3F" strokeWidth="1.8" />
                  <circle cx="80" cy="76" r="4.2" fill="#3A2E3F" />
                  <circle cx="89" cy="78" r="4.2" fill="#3A2E3F" />
                </g>
              ) : (
                <circle cx="64" cy="75" r="10" fill="#F2EAE0" />
              )}

              {/* Plated Tomato & Cucumber */}
              {platedItems.includes('tomato-cucumber') ? (
                <g>
                  <circle cx="116" cy="75" r="9.5" fill="#E85A70" stroke="#3A2E3F" strokeWidth="1.8" />
                  <circle cx="131" cy="73" r="8.5" fill="#5CA87E" stroke="#3A2E3F" strokeWidth="1.8" />
                  <circle cx="131" cy="73" r="5" fill="#C4F2D8" />
                </g>
              ) : (
                <circle cx="122" cy="75" r="10" fill="#F2EAE0" />
              )}
            </svg>

            {/* 3D Crystal Milk Glass on Right Side of Tray */}
            <svg viewBox="0 0 75 110" className="w-20 h-28" fill="none" filter="url(#wc-soft)">
              <ellipse cx="37" cy="96" rx="20" ry="6" fill="#8C5B32" fillOpacity="0.35" />
              <path
                d="M16 20 L58 20 L51 92 C50 97, 24 97, 23 92 Z"
                fill="#E6F5FC"
                fillOpacity="0.65"
                stroke="#3A2E3F"
                strokeWidth="2.4"
              />
              {platedItems.includes('milk-pitcher') && (
                <>
                  <path
                    d="M19 36 L55 36 L50 90 C49 94, 25 94, 24 90 Z"
                    fill="#FFFFFF"
                    stroke="#3A2E3F"
                    strokeWidth="1.6"
                  />
                  <ellipse cx="37" cy="36" rx="18" ry="4" fill="#E8F6FF" stroke="#B5DCF8" strokeWidth="1.2" />
                </>
              )}
              <ellipse cx="37" cy="20" rx="21" ry="4.5" fill="#FFFFFF" fillOpacity="0.4" stroke="#3A2E3F" strokeWidth="2" />
              <line x1="24" y1="28" x2="27" y2="86" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
            </svg>
          </div>
        </div>
      </div>

      {/* VICTORY MODAL */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-[#FFF9ED] border-4 border-[#E5C278] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
            <div className="flex items-center justify-center gap-3 mb-1 z-10">
              <Star3DIcon className="w-10 h-10 animate-bounce" />
              <Star3DIcon className="w-13 h-13 animate-pulse" />
              <Star3DIcon className="w-10 h-10 animate-bounce" />
            </div>
            <div className="my-2 z-10">
              <AlienCharacter mood="cheering" className="w-32 h-32" />
            </div>
            <div className="w-full soft-3d-pill bg-[#E8F8EF] border-2 border-[#8AD1B0] px-4 py-2.5 mb-5 z-10 flex items-center justify-center gap-3">
              <Star3DIcon className="w-8 h-8 animate-spin" />
              <span className="text-xl font-black text-[#2A5C45]">➜</span>
              <Rocket3DIcon className="w-9 h-9 animate-bounce" />
            </div>
            <button
              type="button"
              onClick={() => onCompleteMission(mission.fuelReward)}
              className="z-10 w-full py-4 px-6 soft-3d-pill bg-gradient-to-b from-[#FFF3B0] via-[#FAD066] to-[#E59838] border-[3px] border-[#3E3242] text-[#3E2C18] font-black text-2xl flex items-center justify-center gap-3 hover:brightness-105 active:scale-95 transition"
            >
              <Rocket3DIcon className="w-8 h-8" />
              <Star3DIcon className="w-8 h-8" />
              <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                <path d="M7 5.5v13l11-6.5-11-6.5z" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
