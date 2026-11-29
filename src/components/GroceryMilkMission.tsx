import React, { useEffect, useRef, useState } from 'react';
import { MissionConfig } from '../types/game';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { WatercolorWashCanvas } from './illustrations/WatercolorFilters';
import { Bell3DIcon, Rocket3DIcon, Star3DIcon } from './illustrations/StorybookIcons';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { soundEngine } from '../utils/soundEngine';

interface GroceryMilkMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
}

type GroceryItemType =
  | 'milk-1'
  | 'milk-2'
  | 'cheese'
  | 'apple'
  | 'bread'
  | 'lollipop'
  | 'soda';

interface GroceryItem {
  id: GroceryItemType;
  name: string;
  isOnList: boolean;
  insideFridge: boolean;
  x: number;
  y: number;
  voiceHint: string;
}

const GROCERY_ITEMS: GroceryItem[] = [
  {
    id: 'milk-1',
    name: 'Taze Süt',
    isOnList: true,
    insideFridge: true,
    x: 18,
    y: 38,
    voiceHint: 'Harika! Taze süt kemiklerimizi güçlendirir!',
  },
  {
    id: 'milk-2',
    name: 'Çiftlik Sütü',
    isOnList: true,
    insideFridge: true,
    x: 34,
    y: 35,
    voiceHint: 'İkinci süt şişesini de aldık!',
  },
  {
    id: 'cheese',
    name: 'Beyaz Peynir',
    isOnList: true,
    insideFridge: true,
    x: 26,
    y: 53,
    voiceHint: 'Nefis peynir de sepete girdi!',
  },
  {
    id: 'apple',
    name: 'Kırmızı Elma',
    isOnList: true,
    insideFridge: false,
    x: 64,
    y: 41,
    voiceHint: 'Sulu kırmızı elma çok sağlıklı!',
  },
  {
    id: 'bread',
    name: 'Taze Ekmek',
    isOnList: true,
    insideFridge: false,
    x: 83,
    y: 43,
    voiceHint: 'Mis kokulu taze ekmek!',
  },
  {
    id: 'lollipop',
    name: 'Şekerleme',
    isOnList: false,
    insideFridge: false,
    x: 62,
    y: 58,
    voiceHint: 'Şekerleme alışveriş listemizde yok! Yukarıdaki listedeki sağlıklı yiyecekleri seçelim.',
  },
  {
    id: 'soda',
    name: 'Gazoz',
    isOnList: false,
    insideFridge: false,
    x: 82,
    y: 60,
    voiceHint: 'Gazoz listemizde yok! Süt, peynir, elma ve ekmeği sepete koyalım.',
  },
];

const LIST_REQUIRED_IDS: GroceryItemType[] = ['milk-1', 'milk-2', 'cheese', 'apple', 'bread'];

/**
 * High-Detail 3D Volumetric Watercolor-Clay Illustration for Each Grocery Item
 * With die-cut cream sticker rim, 3D cylindrical/spherical shading & specular reflections.
 */
const GroceryItemSVG: React.FC<{ id: GroceryItemType; className?: string }> = ({
  id,
  className = 'w-14 h-14',
}) => {
  const ink = '#3A2E3F';
  const rim = '#FFFDF8';

  switch (id) {
    case 'milk-1':
    case 'milk-2':
      return (
        <svg viewBox="0 0 90 90" fill="none" className={className} filter="url(#wc-soft)">
          <defs>
            <linearGradient id={`milkGlass3D-${id}`} x1="24" y1="40" x2="66" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E8F6FF" />
              <stop offset="30%" stopColor="#FFFFFF" />
              <stop offset="75%" stopColor="#D0EAFB" />
              <stop offset="100%" stopColor="#94C2E5" />
            </linearGradient>
          </defs>
          {/* Die-Cut Sticker Rim */}
          <path
            d="M31 17 L59 17 L56 28 L64 37 L64 72 C64 76, 59 79, 53 79 L37 79 C31 79, 26 76, 26 72 L26 37 L34 28 Z"
            stroke={rim}
            strokeWidth="7"
            strokeLinejoin="round"
          />
          {/* 3D Glass Bottle Body */}
          <path
            d="M31 17 L59 17 L56 28 L64 37 L64 72 C64 76, 59 79, 53 79 L37 79 C31 79, 26 76, 26 72 L26 37 L34 28 Z"
            fill={`url(#milkGlass3D-${id})`}
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* 3D Milk Liquid Level with Top Meniscus */}
          <path d="M28 41 L62 41 L62 71 C62 74, 58 76, 53 76 L37 76 C32 76, 28 74, 28 71 Z" fill="#FFFDF9" />
          <ellipse cx="45" cy="41" rx="17" ry="3.5" fill="#E4F2FC" stroke="#B5D8F2" strokeWidth="1" />
          {/* 3D Vertical Glass Specular Reflection */}
          <path d="M33 24 L33 70" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
          {/* Gingham Foil Bottle Cap */}
          <rect
            x="28"
            y="12"
            width="34"
            height="7.5"
            rx="3.7"
            fill={id === 'milk-1' ? '#F08298' : '#68A8DC'}
            stroke={ink}
            strokeWidth="2.2"
          />
          {/* Bottle Label Medallion */}
          <ellipse cx="45" cy="56" rx="11" ry="8" fill={id === 'milk-1' ? '#FCE4EA' : '#E2F2FC'} stroke={ink} strokeWidth="1.6" />
          <circle cx="45" cy="56" r="3.8" fill="#FFE07D" stroke={ink} strokeWidth="1.2" />
        </svg>
      );

    case 'cheese':
      return (
        <svg viewBox="0 0 90 90" fill="none" className={className} filter="url(#wc-soft)">
          {/* Die-Cut Sticker Rim */}
          <polygon
            points="16,58 46,24 74,44 74,68 16,68"
            stroke={rim}
            strokeWidth="7.5"
            strokeLinejoin="round"
          />
          {/* 3D Cheese Wedge Front Face */}
          <polygon
            points="16,48 74,44 74,68 16,68"
            fill="#F5C042"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* 3D Cheese Wedge Top Slanted Plane */}
          <polygon
            points="16,48 48,22 74,44 16,48"
            fill="#FFF3B0"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* 3D Concave Cheese Holes with Inner Shadow */}
          <circle cx="34" cy="58" r="5" fill="#D48E1C" stroke={ink} strokeWidth="1.5" />
          <circle cx="56" cy="55" r="4" fill="#D48E1C" stroke={ink} strokeWidth="1.5" />
          <ellipse cx="47" cy="36" rx="4.5" ry="2.8" fill="#E5A832" stroke={ink} strokeWidth="1.3" />
          <circle cx="45" cy="63" r="2.8" fill="#D48E1C" />
        </svg>
      );

    case 'apple':
      return (
        <svg viewBox="0 0 90 90" fill="none" className={className} filter="url(#wc-soft)">
          <defs>
            <radialGradient id="apple3DSphere" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFB8C4" />
              <stop offset="45%" stopColor="#E85A70" />
              <stop offset="88%" stopColor="#B02E44" />
              <stop offset="100%" stopColor="#851E30" />
            </radialGradient>
          </defs>
          <path
            d="M45 27 C27 22, 16 37, 20 57 C23 70, 37 77, 45 72 C53 77, 67 70, 70 57 C74 37, 63 22, 45 27 Z"
            stroke={rim}
            strokeWidth="7.5"
            strokeLinejoin="round"
          />
          <path d="M45 26 Q48 15 54 13" stroke="#7A5238" strokeWidth="3.5" strokeLinecap="round" />
          <path
            d="M47 20 C54 13, 66 15, 61 23 C57 27, 49 24, 47 20 Z"
            fill="#74C490"
            stroke={ink}
            strokeWidth="2"
          />
          <path
            d="M45 27 C27 22, 16 37, 20 57 C23 70, 37 77, 45 72 C53 77, 67 70, 70 57 C74 37, 63 22, 45 27 Z"
            fill="url(#apple3DSphere)"
            stroke={ink}
            strokeWidth="2.4"
          />
          {/* 3D Glossy Specular Highlight */}
          <ellipse cx="31" cy="40" rx="4.5" ry="8" transform="rotate(-22 31 40)" fill="#FFFFFF" opacity="0.75" />
          <circle cx="28" cy="51" r="2" fill="#FFFFFF" opacity="0.65" />
        </svg>
      );

    case 'bread':
      return (
        <svg viewBox="0 0 90 90" fill="none" className={className} filter="url(#wc-soft)">
          <defs>
            <radialGradient id="bread3DCrust" cx="38%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FCE0A6" />
              <stop offset="52%" stopColor="#DF9B4E" />
              <stop offset="100%" stopColor="#A66524" />
            </radialGradient>
          </defs>
          <path
            d="M15 58 C13 36, 30 25, 45 25 C62 25, 77 36, 75 58 C75 65, 65 69, 45 69 C25 69, 15 65, 15 58 Z"
            stroke={rim}
            strokeWidth="7.5"
          />
          <path
            d="M15 58 C13 36, 30 25, 45 25 C62 25, 77 36, 75 58 C75 65, 65 69, 45 69 C25 69, 15 65, 15 58 Z"
            fill="url(#bread3DCrust)"
            stroke={ink}
            strokeWidth="2.4"
          />
          {/* Scored Artisan Flour Slashes */}
          <path d="M30 31 Q37 41 32 50" stroke="#FFF8E6" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M44 29 Q51 39 46 49" stroke="#FFF8E6" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M58 31 Q65 41 60 50" stroke="#FFF8E6" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'lollipop':
      return (
        <svg viewBox="0 0 90 90" fill="none" className={className} filter="url(#wc-soft)">
          <line x1="45" y1="45" x2="45" y2="78" stroke={rim} strokeWidth="9" strokeLinecap="round" />
          <circle cx="45" cy="33" r="19" stroke={rim} strokeWidth="7" />
          <line x1="45" y1="45" x2="45" y2="78" stroke="#FFFDF7" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="45" y1="45" x2="45" y2="78" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <circle cx="45" cy="33" r="19" fill="#F288A0" stroke={ink} strokeWidth="2.4" />
          <path
            d="M45 33 C51 27, 56 35, 49 42 C40 49, 29 40, 34 27 C40 16, 57 20, 59 33"
            stroke="#FFFDF7"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case 'soda':
      return (
        <svg viewBox="0 0 90 90" fill="none" className={className} filter="url(#wc-soft)">
          <rect x="27" y="22" width="36" height="52" rx="8" stroke={rim} strokeWidth="7" />
          <rect x="27" y="22" width="36" height="52" rx="8" fill="#8870CC" stroke={ink} strokeWidth="2.4" />
          <path d="M32 26 L32 68" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
          <ellipse cx="45" cy="22" rx="15" ry="4.5" fill="#E2DCEB" stroke={ink} strokeWidth="1.8" />
          <path d="M27 42 Q45 50 63 42 L63 53 Q45 61 27 53 Z" fill="#FAD47B" />
        </svg>
      );
  }
};

/**
 * Görev 2: True 3D Corner-Perspective Market & Dairy Boutique Diorama
 */
export const GroceryMilkMission: React.FC<GroceryMilkMissionProps> = ({
  mission,
  onCompleteMission,
}) => {
  const [isFridgeOpen, setIsFridgeOpen] = useState<boolean>(false);
  const [collectedIds, setCollectedIds] = useState<GroceryItemType[]>([]);
  const [selectedId, setSelectedId] = useState<GroceryItemType | null>(null);
  const [bouncingId, setBouncingId] = useState<GroceryItemType | null>(null);
  const [dragState, setDragState] = useState<{
    item: GroceryItem;
    pointerId: number;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  } | null>(null);
  const [isBasketHovered, setIsBasketHovered] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);
  const [showPraise, setShowPraise] = useState<boolean>(false);

  const basketRef = useRef<HTMLDivElement | null>(null);
  const isAllListCollected = LIST_REQUIRED_IDS.every((id) => collectedIds.includes(id));

  useEffect(() => {
    soundEngine.speakTurkish(
      'Markete hoş geldin! Önce sol taraftaki mavi süt dolabının kapısına dokunup açalım, sonra listedeki sağlıklı yiyecekleri sepete koyalım!'
    );
  }, []);

  const handleAskZumiMarketHint = () => {
    if (!isFridgeOpen) {
      soundEngine.speakTurkish(
        'Önce sol taraftaki mavi süt dolabının kapısına dokunarak kapağı açalım!'
      );
      return;
    }
    const nextReqId = LIST_REQUIRED_IDS.find((id) => !collectedIds.includes(id));
    if (nextReqId) {
      const nextItem = GROCERY_ITEMS.find((i) => i.id === nextReqId);
      soundEngine.speakTurkish(
        `Şimdi raftaki ${nextItem?.name || 'sağlıklı yiyecek'} ürününü tutup aşağıdaki hasır sepete sürükleyelim!`
      );
      return;
    }
    soundEngine.speakTurkish(
      'Sepetimiz doldu! Sağ alttaki altın kasa ziline dokunarak alışverişi tamamlayalım!'
    );
  };

  const handleOpenFridge = () => {
    if (isFridgeOpen) return;
    soundEngine.playSparkleAction();
    setIsFridgeOpen(true);
    soundEngine.speakTurkish('Süt dolabı açıldı! Taze sütleri ve peyniri sepete sürükleyebilirsin!');
  };

  const isPointOverBasket = (clientX: number, clientY: number): boolean => {
    const el = basketRef.current;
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

  const attemptCollectItem = (item: GroceryItem) => {
    if (item.isOnList) {
      if (collectedIds.includes(item.id)) return;
      const next = [...collectedIds, item.id];
      setCollectedIds(next);
      setSelectedId(null);
      setShowPraise(true);
      soundEngine.playCorrectDrop(next.length);
      soundEngine.speakTurkish(item.voiceHint);

      setTimeout(() => setShowPraise(false), 700);

      if (LIST_REQUIRED_IDS.every((req) => next.includes(req))) {
        setTimeout(() => {
          soundEngine.playSparkleAction();
          soundEngine.speakTurkish(
            'Harika! Listedeki her şeyi aldık! Şimdi sağ alttaki altın kasa ziline dokun!'
          );
        }, 600);
      }
    } else {
      soundEngine.playGentleBounce();
      setBouncingId(item.id);
      soundEngine.speakTurkish(item.voiceHint);
      setTimeout(() => setBouncingId(null), 700);
    }
  };

  const handleRingCheckoutBell = () => {
    if (!isAllListCollected) {
      soundEngine.playGentleBounce();
      soundEngine.speakTurkish('Önce yukarıdaki listedeki tüm yiyecekleri sepete koyalım!');
      return;
    }
    soundEngine.playMissionComplete();
    soundEngine.speakTurkish(
      'Yaşasın! Sağlıklı market alışverişimizi tamamladık ve otuz yıldız yakıtı kazandık!'
    );
    setShowVictoryModal(true);
  };

  return (
    <div className="relative flex-1 flex flex-col px-3 pb-3 pt-1 overflow-hidden select-none">
      {/* FULL-SCREEN 3D CORNER-PERSPECTIVE GROCERY & DAIRY BOUTIQUE DIORAMA */}
      <div className="relative flex-1 soft-3d-card border-[4px] border-[#FFFDF8] overflow-hidden bg-[#F5EFE4] flex flex-col justify-between">
        <WatercolorWashCanvas variant="nursery-room" />

        {/* 3D Isometric Corner Market Architecture SVG */}
        <svg
          viewBox="0 0 400 500"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id="marketWallLeft3D" x1="0" y1="0" x2="185" y2="210" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="100%" stopColor="#E6EEF5" />
            </linearGradient>
            <linearGradient id="marketWallRight3D" x1="185" y1="0" x2="400" y2="230" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EADBC8" />
              <stop offset="100%" stopColor="#FAF0E2" />
            </linearGradient>
            <linearGradient id="marketFloor3D" x1="185" y1="220" x2="200" y2="500" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EED4B5" />
              <stop offset="50%" stopColor="#DFB992" />
              <stop offset="100%" stopColor="#C4966C" />
            </linearGradient>
            <linearGradient id="fridgeInner3D" x1="25" y1="120" x2="170" y2="330" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EFFAFF" />
              <stop offset="100%" stopColor="#B5E0FA" />
            </linearGradient>
          </defs>

          {/* 1. 3D CORNER MARKET WALLS & PERSPECTIVE TERRACOTTA FLOOR */}
          <polygon points="0,0 185,0 185,260 0,315" fill="url(#marketWallLeft3D)" />
          <polygon points="185,0 400,0 400,305 185,260" fill="url(#marketWallRight3D)" />
          <line x1="185" y1="0" x2="185" y2="260" stroke="#C9B6A2" strokeWidth="2.2" />

          {/* 3D Cutaway Wall Thickness */}
          <polygon points="0,0 8,0 8,312 0,315" fill="#DCE6EE" stroke="#7A8E9E" strokeWidth="1" />
          <polygon points="392,0 400,0 400,305 392,303" fill="#DFC3A4" stroke="#8C6B4A" strokeWidth="1" />

          {/* 3D Perspective Floor Plane */}
          <polygon points="0,315 185,260 400,305 400,500 0,500" fill="url(#marketFloor3D)" />
          {/* 3D Checkered Perspective Floor Tile Accents */}
          <g fill="#D9A87C" fillOpacity="0.35">
            <polygon points="118,280 185,260 228,269 162,290" />
            <polygon points="50,300 118,280 162,290 95,312" />
            <polygon points="228,269 295,283 242,306 162,290" />
            <polygon points="162,290 242,306 176,332 95,312" />
          </g>
          {/* 3D Perspective Tile Grid on Market Floor */}
          <g stroke="#B58962" strokeWidth="1.3" opacity="0.45">
            <line x1="0" y1="355" x2="235" y2="270" />
            <line x1="0" y1="415" x2="310" y2="286" />
            <line x1="20" y1="485" x2="385" y2="302" />
            <line x1="135" y1="275" x2="400" y2="345" />
            <line x1="65" y1="296" x2="400" y2="405" />
            <line x1="10" y1="325" x2="400" y2="475" />
          </g>

          {/* 3D Hanging Brass Market Balance Scale & Bunting from Ceiling */}
          <g filter="url(#wc-soft)">
            <line x1="185" y1="0" x2="185" y2="56" stroke="#7A5A42" strokeWidth="2" />
            <path d="M164 58 Q185 50 206 58" stroke="#FAD066" strokeWidth="3" strokeLinecap="round" fill="none" />
            <line x1="165" y1="58" x2="165" y2="74" stroke="#7A5A42" strokeWidth="1.2" />
            <path d="M156 74 C156 80, 174 80, 174 74 Z" fill="#FAD066" stroke="#3A2E3F" strokeWidth="1.4" />
            <line x1="205" y1="58" x2="205" y2="74" stroke="#7A5A42" strokeWidth="1.2" />
            <path d="M196 74 C196 80, 214 80, 214 74 Z" fill="#FAD066" stroke="#3A2E3F" strokeWidth="1.4" />
            <circle cx="185" cy="55" r="4.5" fill="#FFE07D" stroke="#3A2E3F" strokeWidth="1.5" />
          </g>

          {/* 2. LEFT 3D WALL: 3D ISOMETRIC CHILLED DAIRY DISPLAY CABINET */}
          <g filter="url(#wc-soft)">
            {/* Floor Contact Shadow under Dairy Fridge */}
            <polygon points="14,328 178,284 196,294 28,342" fill="#5A4638" fillOpacity="0.32" />

            {/* 3D Right Side Depth Panel of Dairy Cabinet */}
            <polygon
              points="166,112 182,102 182,286 166,298"
              fill="#5B8FB5"
              stroke="#3A2E3F"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* 3D Top Roof Plane of Dairy Cabinet */}
            <polygon
              points="16,126 34,114 182,102 166,112"
              fill="#B8DEF8"
              stroke="#3A2E3F"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Main Front Frame of Dairy Cabinet in Perspective */}
            <polygon
              points="16,126 166,112 166,298 16,326"
              fill="#84BCE6"
              stroke="#3A2E3F"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Inner Cold Blue Cavity */}
            <polygon
              points="26,138 156,125 156,284 26,308"
              fill="url(#fridgeInner3D)"
              stroke="#3A2E3F"
              strokeWidth="2"
            />
            {/* 3D Inner Left Wall Reveal */}
            <polygon points="26,138 36,140 36,298 26,308" fill="#94C8EC" />

            {/* 3D Perspective Fridge Shelves */}
            <polygon
              points="26,212 36,206 156,194 156,202 26,218"
              fill="#FFFDF8"
              stroke="#3A2E3F"
              strokeWidth="1.6"
            />
            <polygon
              points="26,284 36,276 156,264 156,272 26,290"
              fill="#FFFDF8"
              stroke="#3A2E3F"
              strokeWidth="1.6"
            />

            {/* Animated Cool Mist Clouds drifting out when Fridge is Open! */}
            {isFridgeOpen && (
              <g opacity="0.65" className="animate-pulse">
                <circle cx="52" cy="304" r="14" fill="#FFFFFF" />
                <circle cx="78" cy="298" r="18" fill="#EBF8FF" />
                <circle cx="112" cy="292" r="15" fill="#FFFFFF" />
              </g>
            )}
          </g>

          {/* 3. RIGHT 3D WALL: 3D WOODEN FARM-PRODUCE & BAKERY STAND WITH STRIPED AWNING */}
          <g filter="url(#wc-soft)">
            {/* Floor Contact Shadow under Produce Stand */}
            <polygon points="196,288 386,328 372,344 186,300" fill="#5A4638" fillOpacity="0.32" />

            {/* 3D Left Side Depth Panel of Wooden Stand */}
            <polygon
              points="200,118 214,112 214,284 200,292"
              fill="#9E683C"
              stroke="#3A2E3F"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Main Front Wooden Stand Frame in 3D Perspective */}
            <polygon
              points="214,112 382,132 382,322 214,284"
              fill="#DFAC76"
              stroke="#3A2E3F"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Inner Dark Wood Recess */}
            <polygon
              points="224,136 372,154 372,304 224,272"
              fill="#7A4E2D"
              stroke="#3A2E3F"
              strokeWidth="2"
            />

            {/* 3D Perspective Wooden Shelves */}
            <polygon
              points="220,210 230,204 374,222 374,232 220,218"
              fill="#F5D7B2"
              stroke="#3A2E3F"
              strokeWidth="1.8"
            />
            <polygon
              points="220,276 230,270 374,292 374,302 220,284"
              fill="#F5D7B2"
              stroke="#3A2E3F"
              strokeWidth="1.8"
            />

            {/* 3D Scalloped Red-and-Cream Striped Market Awning Canopy */}
            <g>
              <polygon
                points="196,120 214,98 386,118 376,144"
                fill="#FFF9EB"
                stroke="#3A2E3F"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <polygon points="196,120 214,98 242,101 224,124" fill="#E87488" />
              <polygon points="254,127 270,105 298,108 282,131" fill="#E87488" />
              <polygon points="312,135 328,112 356,115 340,139" fill="#E87488" />
              <polygon
                points="196,120 214,98 386,118 376,144"
                fill="none"
                stroke="#3A2E3F"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </svg>

        {/* ============================================================
            TOP IN-MISSION ZUMI COMPANION & VISUAL SHOPPING LIST BUBBLE
           ============================================================ */}
        <div className="relative z-30">
          <ZumiMissionGuide
            mood={showPraise || isAllListCollected ? 'cheering' : 'normal'}
            voiceText="Önce süt dolabını açalım, sonra listedeki sağlıklı yiyecekleri sepete koyalım!"
            onAskHint={handleAskZumiMarketHint}
            visualBubble={
              <div className="flex items-center justify-around gap-1 w-full">
                {LIST_REQUIRED_IDS.map((reqId) => {
                  const isDone = collectedIds.includes(reqId);
                  return (
                    <div
                      key={reqId}
                      className={`relative w-10 h-10 rounded-xl border-2 flex items-center justify-center transition-all duration-300 ${
                        isDone
                          ? 'bg-[#DDF7E8] border-[#52AD82] scale-105'
                          : 'bg-[#FFFDF8] border-[#D9C8B2]'
                      }`}
                    >
                      <GroceryItemSVG id={reqId} className="w-8 h-8" />
                      {isDone && (
                        <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#52AD82] text-white text-[10px] font-black flex items-center justify-center shadow">
                          ✓
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            }
          />
        </div>

        {/* ============================================================
            INTERACTIVE 3D GLASS FRIDGE DOOR (TAP TO SWING OPEN!)
           ============================================================ */}
        {!isFridgeOpen && (
          <button
            type="button"
            onClick={handleOpenFridge}
            style={{ left: '23%', top: '42%' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-[36%] h-[39%] rounded-2xl bg-gradient-to-br from-[#DDF4FF]/70 via-[#B8E2FA]/55 to-[#8CC6EC]/65 backdrop-blur-[2px] border-[3px] border-[#FFFDF8] shadow-xl z-30 flex flex-col items-center justify-center gap-2 cursor-pointer hover:brightness-105 active:scale-95 transition"
            aria-label="Süt Dolabının Kapısını Aç"
          >
            {/* 3D Vertical Brass Fridge Handle on Right Edge of Door */}
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 w-2.5 h-16 rounded-full bg-gradient-to-b from-[#FFF3B8] to-[#D99B38] border-2 border-[#3A2E3F] shadow" />

            {/* Pulsing Visual Hand & Sparkle Badge */}
            <div className="soft-3d-pill bg-[#FFF9ED] border-2 border-[#E5B85C] px-3 py-1.5 flex items-center gap-1.5 shadow-lg animate-bounce">
              <Star3DIcon className="w-6 h-6" />
            </div>
          </button>
        )}

        {/* ============================================================
            DRAGGABLE 3D GROCERY ITEMS ON SHELVES
           ============================================================ */}
        {GROCERY_ITEMS.map((item) => {
          if (collectedIds.includes(item.id)) return null;
          const isLockedBehindDoor = item.insideFridge && !isFridgeOpen;
          const isDraggingThis = dragState?.item.id === item.id;
          const isSelected = selectedId === item.id;
          const isBouncing = bouncingId === item.id;

          const deltaX = isDraggingThis ? dragState.currentX - dragState.startX : 0;
          const deltaY = isDraggingThis ? dragState.currentY - dragState.startY : 0;

          return (
            <button
              key={item.id}
              type="button"
              disabled={isLockedBehindDoor}
              onPointerDown={(e) => {
                if (isLockedBehindDoor) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                soundEngine.playPickup();
                setSelectedId(item.id);
                setDragState({
                  item,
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
                setIsBasketHovered(isPointOverBasket(e.clientX, e.clientY));
                setDragState((prev) =>
                  prev ? { ...prev, currentX: e.clientX, currentY: e.clientY } : null
                );
              }}
              onPointerUp={(e) => {
                if (!dragState || e.pointerId !== dragState.pointerId) return;
                e.preventDefault();
                const over = isPointOverBasket(e.clientX, e.clientY);
                const dropped = dragState.item;
                setIsBasketHovered(false);
                setDragState(null);
                if (over) {
                  attemptCollectItem(dropped);
                }
              }}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: isDraggingThis
                  ? `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(1.26)`
                  : 'translate(-50%, -50%)',
                touchAction: 'none',
              }}
              className={`absolute w-20 h-20 rounded-full flex items-center justify-center focus:outline-none ${
                isDraggingThis
                  ? 'z-40 toy-3d-dragging cursor-grabbing'
                  : isSelected
                  ? 'z-25 ring-4 ring-[#FAD47B] bg-[#FFFDF7]/65 scale-110'
                  : 'z-20 hover:scale-110 toy-3d-shadow cursor-grab'
              } ${isBouncing ? 'animate-wiggle' : ''}`}
              aria-label={item.name}
            >
              <GroceryItemSVG id={item.id} className="w-16 h-16" />
            </button>
          );
        })}

        {/* ============================================================
            BOTTOM FOREGROUND: 3D WOVEN SHOPPING BASKET & 3D BRASS BELL!
           ============================================================ */}
        <div className="relative z-25 flex items-end justify-between gap-3 px-3.5 pb-3 pt-2 bg-gradient-to-t from-[#7A4E2D]/40 via-[#9E683C]/15 to-transparent">
          {/* 3D Woven Market Basket Drop Target */}
          <div
            ref={basketRef}
            onClick={() => {
              if (!selectedId) return;
              const item = GROCERY_ITEMS.find((i) => i.id === selectedId);
              if (item) attemptCollectItem(item);
            }}
            className={`flex-1 soft-3d-card bg-gradient-to-b from-[#FFF8E6] to-[#F2D49C] border-[3px] p-2 flex flex-col items-center cursor-pointer transition-all ${
              isBasketHovered
                ? 'scale-105 -translate-y-2 border-[#3E3242] shadow-[0_16px_30px_rgba(245,204,126,0.9)]'
                : 'border-[#D4A052]'
            }`}
          >
            {/* 3D Cylindrical Woven Wicker Market Basket SVG */}
            <svg viewBox="0 0 180 95" className="w-44 h-24" fill="none" filter="url(#wc-soft)">
              <defs>
                <linearGradient id="basketWicker3D" x1="30" y1="45" x2="150" y2="85" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFE4A0" />
                  <stop offset="50%" stopColor="#E6AC56" />
                  <stop offset="100%" stopColor="#B57628" />
                </linearGradient>
              </defs>
              <ellipse cx="90" cy="87" rx="68" ry="8" fill="#4A2E18" fillOpacity="0.35" />
              {/* Arching Wicker Handle */}
              <path
                d="M36 42 C36 6, 144 6, 144 42"
                stroke="#D49646"
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M36 42 C36 6, 144 6, 144 42"
                stroke="#3A2E3F"
                strokeWidth="2.2"
                strokeLinecap="round"
                fill="none"
              />
              {/* 3D Inner Basket Cavity */}
              <ellipse cx="90" cy="42" rx="58" ry="14" fill="#7A491C" stroke="#3A2E3F" strokeWidth="2.2" />

              {/* Collected Items Visible Inside the 3D Basket! */}
              {collectedIds.includes('milk-1') && (
                <rect x="44" y="18" width="16" height="26" rx="4" fill="#FFFFFF" stroke="#3A2E3F" strokeWidth="1.8" />
              )}
              {collectedIds.includes('milk-2') && (
                <rect x="64" y="16" width="16" height="28" rx="4" fill="#B5DCF8" stroke="#3A2E3F" strokeWidth="1.8" />
              )}
              {collectedIds.includes('cheese') && (
                <polygon points="84,38 98,22 110,34 110,42 84,42" fill="#FFE680" stroke="#3A2E3F" strokeWidth="1.8" />
              )}
              {collectedIds.includes('apple') && (
                <circle cx="122" cy="31" r="10.5" fill="#E85A70" stroke="#3A2E3F" strokeWidth="1.8" />
              )}
              {collectedIds.includes('bread') && (
                <ellipse cx="96" cy="36" rx="19" ry="9.5" fill="#DF9B4E" stroke="#3A2E3F" strokeWidth="1.8" />
              )}

              {/* Front 3D Tapered Wicker Basket Body */}
              <path
                d="M32 42 C32 49, 148 49, 148 42 L134 83 C132 88, 115 90, 90 90 C65 90, 48 88, 46 83 Z"
                fill="url(#basketWicker3D)"
                stroke="#3A2E3F"
                strokeWidth="2.4"
              />
              {/* Rolled Wicker Rim */}
              <ellipse cx="90" cy="42" rx="60" ry="6" fill="none" stroke="#FFE8AD" strokeWidth="3.5" />
              <path d="M38 56 Q90 64 142 56" stroke="#9C5E1E" strokeWidth="2.2" fill="none" />
              <path d="M42 70 Q90 78 138 70" stroke="#9C5E1E" strokeWidth="2.2" fill="none" />
            </svg>
          </div>

          {/* 3D Interactive Brass Checkout Counter Bell (`Bell3DIcon`) */}
          <button
            type="button"
            onClick={handleRingCheckoutBell}
            className={`w-24 h-24 soft-3d-card border-[3px] flex flex-col items-center justify-center gap-1 transition-all ${
              isAllListCollected
                ? 'bg-gradient-to-b from-[#FFF4B8] via-[#FAD066] to-[#E59838] border-[#3E3242] animate-bounce shadow-[0_0_25px_#FAD066]'
                : 'bg-[#FFF9ED]/95 border-[#D9C8B2]'
            }`}
            aria-label="Kasa Ziline Bas"
          >
            <Bell3DIcon isRinging={isAllListCollected} className="w-13 h-13" />
            <div className="flex items-center gap-1">
              <span className="text-xs font-black text-[#3E2C18]">
                {collectedIds.length}/{LIST_REQUIRED_IDS.length}
              </span>
              <Star3DIcon className="w-4 h-4" />
            </div>
          </button>
        </div>
      </div>

      {/* VICTORY MODAL */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-[#FFF9ED] border-4 border-[#E5C278] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
            <div className="flex items-center justify-center gap-3 mb-1 z-10">
              <GroceryItemSVG id="milk-1" className="w-12 h-12 animate-bounce" />
              <Star3DIcon className="w-12 h-12 animate-pulse" />
              <GroceryItemSVG id="apple" className="w-12 h-12 animate-bounce" />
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
