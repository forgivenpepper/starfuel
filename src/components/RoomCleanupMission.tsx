import React, { useEffect, useRef, useState } from 'react';
import { DropZoneCategory, ItemIconId, MissionConfig, RoomItemData } from '../types/game';
import {
  DropZoneIllustration,
  RoomItemIllustration,
} from './illustrations/RoomIllustrations';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  Bed3DIcon,
  Rocket3DIcon,
  SparkleBrush3DIcon,
  Star3DIcon,
} from './illustrations/StorybookIcons';
import { WatercolorWashCanvas } from './illustrations/WatercolorFilters';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { soundEngine } from '../utils/soundEngine';

interface RoomCleanupMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
}

interface ActiveDragState {
  item: RoomItemData;
  pointerId: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

interface VisualHintState {
  itemIcon: ItemIconId;
  targetCategory: DropZoneCategory;
}

/**
 * 3D Perspective Floor Coordinates for the 8 scattered toys/items
 */
const FLOOR_3D_POSITIONS: Record<string, { x: number; y: number }> = {
  'item-sock': { x: 18, y: 42 },
  'item-book': { x: 46, y: 38 },
  'item-tshirt': { x: 76, y: 44 },
  'item-rocket': { x: 20, y: 58 },
  'item-banana': { x: 50, y: 54 },
  'item-teddy': { x: 80, y: 58 },
  'item-paper': { x: 32, y: 71 },
  'item-juice': { x: 68, y: 71 },
};

/**
 * Deeply Interactive 3D Cutaway Dollhouse Bedroom Mission:
 * 1. Drag & drop the 8 scattered items into the 3 reactive 3D containers (Laundry, Bookshelf, Trash)
 * 2. Interactive Messy 3D Bed: tap the rumpled blanket/pillow bubble (`🛏️✨`) to make the bed neatly!
 * 3. Interactive Dusty 3D Rug: tap the 2 dust puff clouds (`🫧✨`) on the rug to sparkle-clean the rug!
 * 4. Interactive Room Props:
 *    - Tap the 3D Mushroom Night-Lamp to toggle warm golden bedside lighting
 *    - Tap the Sleeping 3D Ginger Cat on the windowsill to hear it purr & stretch
 *    - Tap the 3D Cuckoo Wall Clock to make the cuckoo bird pop out and chime
 *    - Tap the 3D Hanging Planet Mobile to spin the planets!
 */
export const RoomCleanupMission: React.FC<RoomCleanupMissionProps> = ({
  mission,
  onCompleteMission,
}) => {
  const [placedItemIds, setPlacedItemIds] = useState<string[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const [hoveredZone, setHoveredZone] = useState<DropZoneCategory | null>(null);
  const [celebratingZone, setCelebratingZone] = useState<DropZoneCategory | null>(null);
  const [bouncingItemId, setBouncingItemId] = useState<string | null>(null);
  const [visualHint, setVisualHint] = useState<VisualHintState | null>(null);
  const [showPraiseStar, setShowPraiseStar] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  // Interactive Room Tasks & Props State
  const [isBedMade, setIsBedMade] = useState<boolean>(false);
  const [cleanedDustIds, setCleanedDustIds] = useState<number[]>([]);
  const [isLampOn, setIsLampOn] = useState<boolean>(true);
  const [isCatAwake, setIsCatAwake] = useState<boolean>(false);
  const [isClockChirping, setIsClockChirping] = useState<boolean>(false);
  const [isMobileSpinning, setIsMobileSpinning] = useState<boolean>(false);

  const dropZoneRefs = useRef<Record<DropZoneCategory, HTMLDivElement | null>>({
    laundry: null,
    bookshelf: null,
    trash: null,
  });

  const totalItems = mission.items.length;
  const totalRoomTasks = totalItems + 1 + 2; // 8 items + 1 bed + 2 rug dust spots = 11 interactive tasks
  const completedRoomTasks =
    placedItemIds.length + (isBedMade ? 1 : 0) + cleanedDustIds.length;

  const nextUnplacedItem = mission.items.find((it) => !placedItemIds.includes(it.id));

  /** Dynamic smart voice & visual hint when the child taps Zumi inside the room! */
  const handleAskZumiRoomHint = () => {
    if (nextUnplacedItem) {
      setVisualHint({
        itemIcon: nextUnplacedItem.iconId,
        targetCategory: nextUnplacedItem.category,
      });
      soundEngine.speakTurkish(nextUnplacedItem.gentleHint);
    } else if (!isBedMade) {
      soundEngine.speakTurkish(
        'Bak, sağdaki yatak hala biraz dağınık! Yatağın üzerindeki parlayan düğmeye dokunup yatağımızı düzeltelim!'
      );
    } else if (cleanedDustIds.length < 2) {
      soundEngine.speakTurkish(
        'Halının üzerindeki toz bulutlarına dokunarak halıyı pırıl pırıl yapalım!'
      );
    } else {
      soundEngine.speakTurkish('Harikasın! Odamız pırıl pırıl oldu!');
    }
  };

  useEffect(() => {
    soundEngine.speakTurkish(
      'Odamızı toplayalım! Eşyaları doğru kutulara sürükle, dağınık yatağa ve halıdaki tozlara dokunarak odayı pırıl pırıl yap!'
    );
  }, []);

  /** Checks if all 8 items + bed + rug dust are completed */
  const checkFullRoomCompletion = (
    nextPlacedCount: number,
    nextBedMade: boolean,
    nextDustCount: number
  ) => {
    if (nextPlacedCount === totalItems && nextBedMade && nextDustCount === 2) {
      setTimeout(() => {
        soundEngine.playMissionComplete();
        soundEngine.speakTurkish(
          'Harika iş çıkardın! Yatağımız, halımız ve tüm oyuncaklarımız tertemiz oldu!'
        );
        setShowVictoryModal(true);
      }, 550);
    }
  };

  /** Interactive Task: Make the Messy 3D Bed */
  const handleMakeBed = () => {
    if (isBedMade) return;
    soundEngine.playSparkleAction();
    setIsBedMade(true);
    setShowPraiseStar(true);
    soundEngine.speakTurkish('Yaşasın! Yatağımızı düzelttik, yastıklar kabardı!');
    setTimeout(() => setShowPraiseStar(false), 750);
    checkFullRoomCompletion(placedItemIds.length, true, cleanedDustIds.length);
  };

  /** Interactive Task: Wipe/Sparkle-Clean Dust Puff on the 3D Rug */
  const handleCleanDustSpot = (spotId: number) => {
    if (cleanedDustIds.includes(spotId)) return;
    soundEngine.playSparkleAction();
    const nextDust = [...cleanedDustIds, spotId];
    setCleanedDustIds(nextDust);
    setShowPraiseStar(true);
    if (nextDust.length === 2) {
      soundEngine.speakTurkish('Halımız pırıl pırıl parlıyor!');
    }
    setTimeout(() => setShowPraiseStar(false), 700);
    checkFullRoomCompletion(placedItemIds.length, isBedMade, nextDust.length);
  };

  /** Interactive Prop: Toggle 3D Mushroom Nightstand Lamp */
  const handleToggleLamp = () => {
    soundEngine.playPickup();
    setIsLampOn((prev) => !prev);
  };

  /** Interactive Prop: Pet the Sleeping 3D Ginger Cat */
  const handleTapCat = () => {
    soundEngine.playCatMeow();
    setIsCatAwake(true);
    setTimeout(() => setIsCatAwake(false), 1800);
  };

  /** Interactive Prop: Tap the 3D Cuckoo Wall Clock */
  const handleTapClock = () => {
    soundEngine.playCuckooClock();
    setIsClockChirping(true);
    setTimeout(() => setIsClockChirping(false), 1400);
  };

  /** Interactive Prop: Spin the 3D Hanging Solar System Mobile */
  const handleTapMobile = () => {
    soundEngine.playSparkleAction();
    setIsMobileSpinning(true);
    setTimeout(() => setIsMobileSpinning(false), 1600);
  };

  /** Generous child-friendly drop detection */
  const findDropZoneAtPoint = (clientX: number, clientY: number): DropZoneCategory | null => {
    const categories: DropZoneCategory[] = ['laundry', 'bookshelf', 'trash'];
    const hitPadding = 22;

    for (const cat of categories) {
      const el = dropZoneRefs.current[cat];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left - hitPadding &&
        clientX <= rect.right + hitPadding &&
        clientY >= rect.top - hitPadding &&
        clientY <= rect.bottom + hitPadding
      ) {
        return cat;
      }
    }
    return null;
  };

  /** Places an item into a target container with pure visual feedback for 5-7 year olds */
  const attemptPlaceItem = (item: RoomItemData, targetCategory: DropZoneCategory) => {
    if (item.category === targetCategory) {
      const nextPlaced = [...placedItemIds, item.id];
      setPlacedItemIds(nextPlaced);
      setSelectedItemId(null);
      setVisualHint(null);
      setCelebratingZone(targetCategory);
      setShowPraiseStar(true);
      soundEngine.playCorrectDrop(nextPlaced.length);

      setTimeout(() => {
        setCelebratingZone((prev) => (prev === targetCategory ? null : prev));
        setShowPraiseStar(false);
      }, 750);

      if (nextPlaced.length === totalItems && (!isBedMade || cleanedDustIds.length < 2)) {
        soundEngine.speakTurkish(
          'Tüm eşyaları topladın! Şimdi yatağın ve halının üzerindeki parlayan balonlara dokun!'
        );
      }

      checkFullRoomCompletion(nextPlaced.length, isBedMade, cleanedDustIds.length);
    } else {
      soundEngine.playGentleBounce();
      setBouncingItemId(item.id);
      setVisualHint({
        itemIcon: item.iconId,
        targetCategory: item.category,
      });
      soundEngine.speakTurkish(item.gentleHint);

      setTimeout(() => {
        setBouncingItemId((prev) => (prev === item.id ? null : prev));
      }, 650);
    }
  };

  const handlePointerDownItem = (e: React.PointerEvent<HTMLButtonElement>, item: RoomItemData) => {
    if (placedItemIds.includes(item.id)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    soundEngine.playPickup();
    setSelectedItemId(item.id);
    setDragState({
      item,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
    });
  };

  const handlePointerMoveItem = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    e.preventDefault();

    const zone = findDropZoneAtPoint(e.clientX, e.clientY);
    setHoveredZone(zone);
    setDragState((prev) =>
      prev
        ? {
            ...prev,
            currentX: e.clientX,
            currentY: e.clientY,
          }
        : null
    );
  };

  const handlePointerUpItem = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    e.preventDefault();

    const movedDistance = Math.hypot(
      e.clientX - dragState.startX,
      e.clientY - dragState.startY
    );
    const targetZone = findDropZoneAtPoint(e.clientX, e.clientY);

    setHoveredZone(null);
    const droppedItem = dragState.item;
    setDragState(null);

    if (targetZone) {
      attemptPlaceItem(droppedItem, targetZone);
    } else if (movedDistance > 25) {
      soundEngine.playGentleBounce();
    }
  };

  const handleTapDropZone = (category: DropZoneCategory) => {
    if (!selectedItemId) return;
    const item = mission.items.find((it) => it.id === selectedItemId);
    if (!item || placedItemIds.includes(item.id)) return;
    attemptPlaceItem(item, category);
  };

  return (
    <div className="relative flex-1 flex flex-col px-3 pb-3 pt-1 overflow-hidden select-none">
      {/* SEAMLESS FULL-SCREEN 3D CUTAWAY DOLLHOUSE BEDROOM DIORAMA */}
      <div className="relative flex-1 soft-3d-card border-[4px] border-[#FFFDF8] overflow-hidden bg-[#F6EAD8] flex flex-col justify-end">
        {/* Procedural HTML5 Canvas Wet Watercolor Wash Underpainting */}
        <WatercolorWashCanvas variant="nursery-room" />

        {/* 3D Isometric / Corner-Perspective Room SVG Architecture & Rich 3D Storybook Details */}
        <svg
          viewBox="0 0 400 500"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id="wall3DLeft" x1="0" y1="0" x2="145" y2="175" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF9F0" />
              <stop offset="60%" stopColor="#F7E6D4" />
              <stop offset="100%" stopColor="#EAD0BA" />
            </linearGradient>

            <linearGradient id="wall3DRight" x1="145" y1="0" x2="400" y2="195" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E4CCC0" />
              <stop offset="45%" stopColor="#F2DFD8" />
              <stop offset="100%" stopColor="#E6D2DC" />
            </linearGradient>

            <linearGradient id="floor3DGrad" x1="145" y1="160" x2="200" y2="500" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EDD0AE" />
              <stop offset="48%" stopColor="#DFB690" />
              <stop offset="100%" stopColor="#C49268" />
            </linearGradient>

            <linearGradient id="lightBeam3D" x1="40" y1="70" x2="250" y2="360" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFCE8" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#FFF7D6" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#FFF7D6" stopOpacity="0" />
            </linearGradient>

            <radialGradient id="lampGlow3D" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF8C8" stopOpacity="0.88" />
              <stop offset="50%" stopColor="#FAD47B" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#FAD47B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="rug3DGrad" cx="48%" cy="45%" r="52%">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="36%" stopColor="#FCE6C8" />
              <stop offset="70%" stopColor="#F2BFC9" />
              <stop offset="90%" stopColor="#B6DDD0" />
              <stop offset="100%" stopColor="#8EBDB0" />
            </radialGradient>

            <linearGradient id="bedQuilt3D" x1="220" y1="115" x2="385" y2="230" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FAD2DC" />
              <stop offset="55%" stopColor="#E894A6" />
              <stop offset="100%" stopColor="#C76A80" />
            </linearGradient>
          </defs>

          {/* 1. 3D CORNER WALLS, WAINSCOTING PANELS & 3D FLOOR */}
          <polygon points="0,0 145,0 145,162 0,232" fill="url(#wall3DLeft)" />
          <polygon points="145,0 400,0 400,208 145,162" fill="url(#wall3DRight)" />

          <polygon
            points="8,168 145,112 145,151 8,216"
            fill="#EAD2BA"
            stroke="#B89476"
            strokeWidth="1.2"
          />
          <polygon
            points="145,112 392,154 392,195 145,151"
            fill="#DEC4B4"
            stroke="#B89476"
            strokeWidth="1.2"
          />

          <polygon points="0,0 145,0 145,10 0,24" fill="#B88256" stroke="#5E4332" strokeWidth="1.2" />
          <polygon points="145,0 400,0 400,22 145,10" fill="#9E6D44" stroke="#5E4332" strokeWidth="1.2" />

          <polygon points="0,0 8,0 8,228 0,232" fill="#E5C19E" stroke="#7A5A42" strokeWidth="1" />
          <polygon points="392,0 400,0 400,208 392,206" fill="#D4AE8C" stroke="#7A5A42" strokeWidth="1" />

          <line x1="145" y1="10" x2="145" y2="162" stroke="#B89680" strokeWidth="2.2" />

          <polygon points="0,232 145,162 400,208 400,500 0,500" fill="url(#floor3DGrad)" />

          <polygon
            points="8,216 145,151 145,162 8,228"
            fill="#D4AB85"
            stroke="#7A5A42"
            strokeWidth="1.2"
          />
          <polygon
            points="145,151 392,195 392,206 145,162"
            fill="#C29670"
            stroke="#7A5A42"
            strokeWidth="1.2"
          />

          <g stroke="#A67A54" strokeWidth="1.4" opacity="0.48">
            <line x1="0" y1="275" x2="200" y2="172" />
            <line x1="0" y1="330" x2="265" y2="184" />
            <line x1="0" y1="395" x2="335" y2="196" />
            <line x1="35" y1="470" x2="395" y2="208" />
            <line x1="145" y1="495" x2="400" y2="275" />
            <line x1="265" y1="498" x2="400" y2="365" />
            <line x1="55" y1="205" x2="400" y2="278" />
            <line x1="12" y1="268" x2="400" y2="360" />
            <line x1="0" y1="355" x2="400" y2="448" />
          </g>

          {/* 2. 3D HANGING SOLAR SYSTEM MOBILE & OWL WALL CLOCK */}
          <g filter="url(#wc-soft)">
            {/* 3D Owl/Cuckoo Wall Clock */}
            <g>
              <line x1="124" y1="54" x2="124" y2="72" stroke="#7A5A42" strokeWidth="1.3" />
              <circle cx="124" cy="72" r="3" fill="#FAD47B" stroke="#3E3242" strokeWidth="1.2" />
              <line x1="120" y1="54" x2="120" y2="66" stroke="#7A5A42" strokeWidth="1" />
              <ellipse cx="120" cy="67" rx="1.8" ry="3" fill="#8C5B38" />
              <polygon
                points="114,34 124,24 134,32 134,54 114,58"
                fill="#C98A5B"
                stroke="#3E3242"
                strokeWidth="1.6"
              />
              <polyline
                points="111,36 124,22 137,32"
                stroke="#8C5230"
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="124" cy="43" r="6.5" fill="#FFFDF7" stroke="#3E3242" strokeWidth="1.4" />
              <polyline points="124,39 124,43 127,44" stroke="#3E3242" strokeWidth="1.3" strokeLinecap="round" fill="none" />
              {/* Pop-out Cuckoo Bird when tapped! */}
              {isClockChirping && (
                <g>
                  <line x1="124" y1="32" x2="136" y2="28" stroke="#3E3242" strokeWidth="1.5" />
                  <circle cx="138" cy="27" r="4.5" fill="#FAD47B" stroke="#3E3242" strokeWidth="1.3" />
                  <polygon points="142,26 146,27 142,29" fill="#E87A90" />
                </g>
              )}
            </g>

            {/* 3D Hanging Solar System Planet Mobile */}
            <g className={isMobileSpinning ? 'animate-bounce' : 'animate-float-slow'}>
              <line x1="335" y1="16" x2="335" y2="34" stroke="#6E503C" strokeWidth="1.5" />
              <line x1="302" y1="34" x2="368" y2="40" stroke="#C48C5A" strokeWidth="3" strokeLinecap="round" />
              <line x1="335" y1="36" x2="335" y2="54" stroke="#6E503C" strokeWidth="1.2" />
              <circle cx="335" cy="59" r="7.5" fill="#FFE07D" stroke="#3E3242" strokeWidth="1.5" />
              <line x1="306" y1="35" x2="306" y2="50" stroke="#6E503C" strokeWidth="1.2" />
              <circle cx="306" cy="54" r="5" fill="#F094A6" stroke="#3E3242" strokeWidth="1.4" />
              <ellipse cx="306" cy="54" rx="9" ry="2.2" transform="rotate(-15 306 54)" stroke="#FAD47B" strokeWidth="1.5" fill="none" />
              <line x1="364" y1="40" x2="364" y2="55" stroke="#6E503C" strokeWidth="1.2" />
              <circle cx="364" cy="59" r="4.8" fill="#84D4C8" stroke="#3E3242" strokeWidth="1.4" />
            </g>
          </g>

          {/* 3. 3D RECESSED WINDOW + PLEATED DRAPES + INTERACTIVE SLEEPING CAT */}
          <g filter="url(#wc-soft)">
            <polygon
              points="24,46 102,20 102,112 24,146"
              fill="#C79B74"
              stroke="#5E4332"
              strokeWidth="2"
            />
            <polygon points="24,46 34,48 34,135 24,146" fill="#E6C39E" />
            <polygon points="24,146 34,135 102,105 102,112" fill="#F5DEC2" />

            <polygon
              points="34,48 100,25 100,105 34,135"
              fill="#221F44"
              stroke="#5E4332"
              strokeWidth="1.8"
            />
            <circle cx="58" cy="67" r="10.5" fill="#FAD47B" />
            <circle cx="62" cy="64" r="8.5" fill="#221F44" />
            <circle cx="84" cy="52" r="2.2" fill="#FFFDF7" />
            <circle cx="88" cy="80" r="1.8" fill="#FFFDF7" />
            <circle cx="46" cy="100" r="2" fill="#FFFDF7" />

            <line x1="67" y1="36" x2="67" y2="119" stroke="#E6C39E" strokeWidth="3" />
            <line x1="34" y1="91" x2="100" y2="64" stroke="#E6C39E" strokeWidth="3" />

            <path
              d="M16 42 L34 38 C32 68, 36 98, 26 148 L14 152 Z"
              fill="#E894A6"
              stroke="#5E4332"
              strokeWidth="1.6"
            />
            <path d="M15 98 L31 94" stroke="#FAD47B" strokeWidth="3" strokeLinecap="round" />

            <polygon
              points="16,146 106,108 110,115 20,154"
              fill="#E6C39E"
              stroke="#5E4332"
              strokeWidth="1.6"
            />

            <polygon points="36,130 46,126 44,138 38,140" fill="#D97E62" stroke="#3E3242" strokeWidth="1.3" />
            <circle cx="41" cy="124" r="4.5" fill="#78C298" stroke="#3E3242" strokeWidth="1.3" />

            {/* Interactive 3D Ginger Cat on Window Sill */}
            <g className={isCatAwake ? 'animate-bounce' : 'animate-pulse-soft'}>
              <ellipse
                cx="76"
                cy="118"
                rx="14"
                ry="8"
                transform="rotate(-18 76 118)"
                fill="#F09C6B"
                stroke="#3E3242"
                strokeWidth="1.6"
              />
              <circle cx="65" cy={isCatAwake ? '114' : '120'} r="6.5" fill="#F09C6B" stroke="#3E3242" strokeWidth="1.5" />
              <polygon points="60,111 62,104 66,110" fill="#F09C6B" stroke="#3E3242" strokeWidth="1.2" />
              <polygon points="66,110 70,103 71,111" fill="#F09C6B" stroke="#3E3242" strokeWidth="1.2" />
              {isCatAwake && (
                <>
                  <circle cx="63" cy="113" r="1.3" fill="#3E3242" />
                  <circle cx="67.5" cy="113" r="1.3" fill="#3E3242" />
                  <path
                    d="M65 103 C65 103, 59 98, 59 94 C59 91.5, 61.5 90, 63.5 90 C64.5 90, 65 91, 65 92 C65 91, 65.5 90, 66.5 90 C68.5 90, 71 91.5, 71 94 C71 98, 65 103, 65 103 Z"
                    fill="#E86478"
                    stroke="#3E3242"
                    strokeWidth="1"
                  />
                </>
              )}
              <path
                d="M88 114 C95 112, 96 120, 86 122"
                stroke="#F09C6B"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M88 114 C95 112, 96 120, 86 122"
                stroke="#3E3242"
                strokeWidth="1.3"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          </g>

          {/* 4. 3D BEDSIDE NIGHTSTAND & INTERACTIVE 3D MUSHROOM NIGHT-LAMP */}
          {isLampOn && <circle cx="212" cy="118" r="75" fill="url(#lampGlow3D)" />}

          <g filter="url(#wc-soft)">
            <polygon
              points="188,136 226,143 226,176 188,168"
              fill="#D49B6A"
              stroke="#3E3242"
              strokeWidth="1.7"
            />
            <polygon
              points="188,136 200,128 236,135 226,143"
              fill="#F5D7B2"
              stroke="#3E3242"
              strokeWidth="1.7"
            />
            <polygon
              points="226,143 236,135 236,167 226,176"
              fill="#A87448"
              stroke="#3E3242"
              strokeWidth="1.7"
            />
            <circle cx="207" cy="154" r="2.2" fill="#FAD47B" stroke="#3E3242" strokeWidth="1" />

            <path
              d="M206 134 L216 134 L214 119 L208 119 Z"
              fill="#FFFDF7"
              stroke="#3E3242"
              strokeWidth="1.5"
            />
            <path
              d="M196 121 C196 105, 226 105, 226 121 Z"
              fill={isLampOn ? '#FFE07D' : '#C9B89E'}
              stroke="#3E3242"
              strokeWidth="1.7"
            />
            <circle cx="206" cy="113" r="2.2" fill="#FFFDF7" />
            <circle cx="216" cy="115" r="1.8" fill="#FFFDF7" />
          </g>

          {/* 5. 3D PLUSH OVAL RUG (SPARKLES WHEN CLEANED!) */}
          <g filter="url(#wc-soft)">
            <ellipse cx="196" cy="276" rx="148" ry="64" fill="#8C6248" fillOpacity="0.42" />
            <ellipse cx="196" cy="273" rx="146" ry="62" fill="#759E90" stroke="#5E4332" strokeWidth="1.6" />
            <ellipse cx="196" cy="269" rx="144" ry="60" fill="url(#rug3DGrad)" stroke="#5E4332" strokeWidth="1.6" />
            <ellipse
              cx="196"
              cy="269"
              rx="114"
              ry="46"
              stroke="#D98496"
              strokeWidth="2.2"
              strokeDasharray="10 7"
              fill="none"
              opacity="0.75"
            />
            <ellipse
              cx="196"
              cy="269"
              rx="78"
              ry="30"
              stroke="#6AA696"
              strokeWidth="2"
              strokeDasharray="7 7"
              fill="none"
              opacity="0.7"
            />

            {/* 3D Cozy Bunny Slippers */}
            <g>
              <ellipse cx="288" cy="236" rx="9" ry="5.5" transform="rotate(-12 288 236)" fill="#FFFDF7" stroke="#3E3242" strokeWidth="1.5" />
              <ellipse cx="283" cy="232" rx="3.5" ry="1.8" transform="rotate(-25 283 232)" fill="#F2ABB8" stroke="#3E3242" strokeWidth="1.1" />
              <ellipse cx="305" cy="242" rx="9" ry="5.5" transform="rotate(-8 305 242)" fill="#FFFDF7" stroke="#3E3242" strokeWidth="1.5" />
              <ellipse cx="300" cy="238" rx="3.5" ry="1.8" transform="rotate(-20 300 238)" fill="#F2ABB8" stroke="#3E3242" strokeWidth="1.1" />
            </g>

            {/* 3D Wooden Toy Blocks & Miniature 3D Wooden Toy Train on Curved Track */}
            <g>
              <polygon points="32,216 44,211 54,216 42,221" fill="#FCE59E" stroke="#3E3242" strokeWidth="1.4" />
              <polygon points="32,216 42,221 42,233 32,228" fill="#E57A8E" stroke="#3E3242" strokeWidth="1.4" />
              <polygon points="42,221 54,216 54,228 42,233" fill="#7EB8DA" stroke="#3E3242" strokeWidth="1.4" />

              {/* Curved Wooden Train Track Arc near Rug Edge */}
              <path
                d="M64 238 Q115 215 168 222"
                stroke="#C99668"
                strokeWidth="4.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M64 238 Q115 215 168 222"
                stroke="#7A5238"
                strokeWidth="3"
                strokeDasharray="2 5"
                fill="none"
              />
              {/* 3D Wooden Toy Locomotive on Track */}
              <rect x="86" y="213" width="16" height="11" rx="2.5" fill="#E86478" stroke="#3E3242" strokeWidth="1.4" />
              <rect x="88" y="207" width="7" height="7" rx="1.5" fill="#78B6E0" stroke="#3E3242" strokeWidth="1.3" />
              <rect x="97" y="208" width="4" height="6" rx="1" fill="#FAD47B" stroke="#3E3242" strokeWidth="1.2" />
              <circle cx="90" cy="225" r="3" fill="#3E3242" />
              <circle cx="99" cy="225" r="3" fill="#3E3242" />
            </g>
          </g>

          {/* 6. 3D WOODEN FLOATING WALL SHELF & FAIRY LIGHT GARLAND */}
          <g filter="url(#wc-soft)">
            <path d="M145 18 Q245 48 365 24" stroke="#6E503C" strokeWidth="1.4" fill="none" />
            <circle cx="178" cy="28" r="3.5" fill="#FFF7C2" />
            <circle cx="218" cy="34" r="3.5" fill="#FFF7C2" />
            <circle cx="262" cy="36" r="3.5" fill="#FFF7C2" />
            <circle cx="308" cy="33" r="3.5" fill="#FFF7C2" />

            <polygon points="164,66 254,81 254,89 164,74" fill="#B8988E" fillOpacity="0.45" />
            <polygon
              points="160,60 250,75 258,70 168,55"
              fill="#F5DEC2"
              stroke="#5E4332"
              strokeWidth="1.5"
            />
            <polygon
              points="160,60 250,75 250,81 160,66"
              fill="#C99668"
              stroke="#5E4332"
              strokeWidth="1.5"
            />

            {placedItemIds.includes('item-book') && (
              <rect
                x="172"
                y="39"
                width="15"
                height="21"
                rx="2"
                fill="#6699CC"
                stroke="#3E3242"
                strokeWidth="1.6"
              />
            )}
            {placedItemIds.includes('item-rocket') && (
              <path
                d="M206 34 C213 42, 214 52, 212 63 L200 63 C198 52, 199 42, 206 34 Z"
                fill="#FAF3E6"
                stroke="#3E3242"
                strokeWidth="1.6"
              />
            )}
            {placedItemIds.includes('item-teddy') && (
              <g>
                <circle cx="234" cy="52" r="7.5" fill="#D99E6A" stroke="#3E3242" strokeWidth="1.6" />
                <circle cx="228" cy="46" r="3.2" fill="#D99E6A" stroke="#3E3242" strokeWidth="1.3" />
                <circle cx="240" cy="46" r="3.2" fill="#D99E6A" stroke="#3E3242" strokeWidth="1.3" />
              </g>
            )}
          </g>

          {/* 7. 3D PERSPECTIVE COZY BED (RUMPLED vs NEATLY MADE WHEN TAPPED!) */}
          <g filter="url(#wc-soft)">
            <polygon
              points="232,190 395,222 368,256 205,218"
              fill="#7A5238"
              fillOpacity="0.38"
            />

            <polygon
              points="272,88 392,112 392,188 272,162"
              fill="#B59EE0"
              stroke="#3E3242"
              strokeWidth="2"
            />
            <polygon
              points="272,88 279,84 396,107 392,112"
              fill="#D4C5F5"
              stroke="#3E3242"
              strokeWidth="1.6"
            />
            <circle cx="275" cy="83" r="4.5" fill="#FAD47B" stroke="#3E3242" strokeWidth="1.5" />
            <circle cx="392" cy="105" r="4.5" fill="#FAD47B" stroke="#3E3242" strokeWidth="1.5" />

            {/* Pillows: Crooked when messy, plump & aligned when bed is made! */}
            <path
              d={
                isBedMade
                  ? 'M276 130 C280 116, 316 122, 324 138 C318 148, 280 142, 276 130 Z'
                  : 'M270 138 C275 122, 312 118, 318 134 C312 146, 274 148, 270 138 Z'
              }
              fill="#FFFDF7"
              stroke="#3E3242"
              strokeWidth="1.8"
            />
            <path
              d={
                isBedMade
                  ? 'M332 141 C336 127, 372 134, 380 150 C374 160, 336 153, 332 141 Z'
                  : 'M336 136 C344 124, 378 138, 382 154 C372 162, 338 148, 336 136 Z'
              }
              fill="#FCE8EE"
              stroke="#3E3242"
              strokeWidth="1.8"
            />

            {/* Star Pillow */}
            {isBedMade && (
              <path
                d="M324 128 L327 135 L335 136 L329 141 L331 148 L324 144 L317 148 L319 141 L313 136 L321 135 Z"
                fill="#FFE07D"
                stroke="#3E3242"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            )}

            {/* Bed Mattress & Patchwork Quilt (Rumpled fold when messy, smooth when made!) */}
            <polygon
              points="222,166 272,136 390,160 344,198"
              fill={isBedMade ? 'url(#bedQuilt3D)' : '#FFF8EB'}
              stroke="#3E3242"
              strokeWidth="2"
            />
            {!isBedMade && (
              /* Rumpled bunched-up quilt at foot of bed waiting to be pulled up */
              <path
                d="M218 168 C245 148, 315 162, 352 192 L344 226 L222 194 Z"
                fill="url(#bedQuilt3D)"
                stroke="#3E3242"
                strokeWidth="2"
              />
            )}
            {isBedMade && (
              <>
                <polygon
                  points="222,166 344,198 344,228 222,194"
                  fill="#C76A80"
                  stroke="#3E3242"
                  strokeWidth="2"
                />
                <polygon
                  points="344,198 390,160 390,188 344,228"
                  fill="#9E4B60"
                  stroke="#3E3242"
                  strokeWidth="2"
                />
                <polygon
                  points="248,172 296,142 326,148 278,180"
                  fill="#FAD47B"
                  fillOpacity="0.78"
                />
                <polygon
                  points="248,172 278,180 278,209 248,201"
                  fill="#E2A84B"
                  fillOpacity="0.78"
                />
              </>
            )}

            <rect x="226" y="194" width="7" height="14" rx="2" fill="#8C5B38" stroke="#3E3242" strokeWidth="1.5" />
            <rect x="338" y="226" width="7" height="14" rx="2" fill="#8C5B38" stroke="#3E3242" strokeWidth="1.5" />
          </g>

          {/* 8. VOLUMETRIC 3D WINDOW LIGHT RAYS & FLOATING FIREFLY MOTES */}
          <polygon
            points="34,48 100,25 295,310 115,355"
            fill="url(#lightBeam3D)"
          />
          <g className="animate-twinkle">
            <circle cx="88" cy="142" r="2.2" fill="#FFFDF7" opacity="0.85" />
            <circle cx="132" cy="185" r="2.5" fill="#FFE07D" opacity="0.8" />
            <circle cx="114" cy="224" r="1.8" fill="#FFFDF7" opacity="0.75" />
            <circle cx="174" cy="242" r="2.2" fill="#FFE07D" opacity="0.8" />
          </g>
        </svg>

        {/* ============================================================
            INTERACTIVE ROOM HOTSPOTS (Cat, Lamp, Clock, Mobile, Bed, Rug Dust!)
           ============================================================ */}
        {/* Hotspot: Tap Sleeping Cat on Windowsill */}
        <button
          type="button"
          onClick={handleTapCat}
          style={{ left: '18%', top: '23%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-14 h-12 rounded-full z-10 focus:outline-none"
          aria-label="Uyuyan Kediye Dokun"
          title="Kediye Dokun"
        />

        {/* Hotspot: Tap Cuckoo Wall Clock */}
        <button
          type="button"
          onClick={handleTapClock}
          style={{ left: '31%', top: '9%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-14 rounded-full z-10 focus:outline-none"
          aria-label="Guguklu Saate Dokun"
          title="Guguklu Saat"
        />

        {/* Hotspot: Tap Solar System Mobile */}
        <button
          type="button"
          onClick={handleTapMobile}
          style={{ left: '83%', top: '10%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-20 h-16 rounded-full z-10 focus:outline-none"
          aria-label="Gezegen Dönencesine Dokun"
          title="Gezegen Dönencesi"
        />

        {/* Hotspot: Tap Mushroom Nightstand Lamp */}
        <button
          type="button"
          onClick={handleToggleLamp}
          style={{ left: '53%', top: '24%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-14 rounded-full z-10 focus:outline-none"
          aria-label="Gece Lambasını Aç Kapat"
          title="Gece Lambası"
        />

        {/* INTERACTIVE TASK BUTTON: Make the Messy 3D Bed! */}
        {!isBedMade && (
          <button
            type="button"
            onClick={handleMakeBed}
            style={{ left: '77%', top: '31%' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 soft-3d-pill bg-[#FFF9ED] hover:bg-[#FFF0C8] active:scale-90 border-2 border-[#E5B85C] px-2.5 py-1.5 flex items-center gap-1 shadow-lg animate-bounce"
            aria-label="Yatağı Düzelt"
          >
            <Bed3DIcon className="w-7 h-7" />
          </button>
        )}

        {/* INTERACTIVE TASK BUTTONS: 2 Dust Puffs on the 3D Rug to Wipe/Sparkle Clean! */}
        {[
          { id: 1, left: '36%', top: '53%' },
          { id: 2, left: '63%', top: '56%' },
        ].map((spot) => {
          if (cleanedDustIds.includes(spot.id)) return null;
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => handleCleanDustSpot(spot.id)}
              style={{ left: spot.left, top: spot.top }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-15 w-13 h-13 rounded-full bg-[#FFF9ED]/85 hover:bg-[#FFF9ED] active:scale-75 border-2 border-dashed border-[#C99B42] flex items-center justify-center shadow-md animate-pulse transition"
              aria-label="Halıdaki Tozu Temizle"
            >
              <SparkleBrush3DIcon className="w-8 h-8" />
            </button>
          );
        })}

        {/* TOP IN-MISSION ZUMI COMPANION & LIVE NARRATOR */}
        <div className="absolute top-1.5 inset-x-1 z-30">
          <ZumiMissionGuide
            mood={showPraiseStar ? 'cheering' : 'normal'}
            progressLabel={`${completedRoomTasks}/${totalRoomTasks}`}
            voiceText="Odamızı toplayalım! Eşyaları doğru kutulara sürükle, yatağa ve halıdaki tozlara dokun!"
            onAskHint={handleAskZumiRoomHint}
            visualBubble={
              visualHint ? (
                <div className="flex items-center gap-1.5">
                  <RoomItemIllustration iconId={visualHint.itemIcon} className="w-8 h-8" />
                  <span className="text-base font-black text-[#C27A32]">➜</span>
                  <DropZoneIllustration
                    category={visualHint.targetCategory}
                    isHighlighted
                    className="w-9 h-9"
                  />
                </div>
              ) : showPraiseStar ? (
                <div className="flex items-center gap-1.5">
                  <Star3DIcon className="w-6 h-6 animate-bounce" />
                  <Star3DIcon className="w-7 h-7 animate-pulse" />
                  <Star3DIcon className="w-6 h-6 animate-bounce" />
                </div>
              ) : nextUnplacedItem ? (
                <div className="flex items-center gap-1.5">
                  <RoomItemIllustration iconId={nextUnplacedItem.iconId} className="w-8 h-8" />
                  <span className="text-sm font-black text-[#C27A32]">➜</span>
                  <DropZoneIllustration
                    category={nextUnplacedItem.category}
                    isHighlighted
                    className="w-8 h-8"
                  />
                </div>
              ) : !isBedMade ? (
                <div className="flex items-center gap-1.5">
                  <Bed3DIcon className="w-7 h-7" />
                  <Star3DIcon className="w-5 h-5 animate-spin" />
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <SparkleBrush3DIcon className="w-7 h-7" />
                  <Star3DIcon className="w-5 h-5 animate-spin" />
                </div>
              )
            }
          />
        </div>

        {/* 9. 8 TACTILE 3D TOYS/ITEMS ON THE 3D FLOOR */}
        {mission.items.map((item) => {
          const isPlaced = placedItemIds.includes(item.id);
          if (isPlaced) return null;

          const isDraggingThis = dragState?.item.id === item.id;
          const isSelected = selectedItemId === item.id;
          const isBouncing = bouncingItemId === item.id;

          const pos = FLOOR_3D_POSITIONS[item.id] || {
            x: item.initialX,
            y: item.initialY,
          };

          const deltaX = isDraggingThis ? dragState.currentX - dragState.startX : 0;
          const deltaY = isDraggingThis ? dragState.currentY - dragState.startY : 0;

          return (
            <button
              key={item.id}
              type="button"
              onPointerDown={(e) => handlePointerDownItem(e, item)}
              onPointerMove={handlePointerMoveItem}
              onPointerUp={handlePointerUpItem}
              onPointerCancel={handlePointerUpItem}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: isDraggingThis
                  ? `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(1.26)`
                  : `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                touchAction: 'none',
              }}
              className={`absolute flex flex-col items-center justify-center w-22 h-22 sm:w-24 sm:h-24 rounded-full cursor-grab active:cursor-grabbing focus:outline-none ${
                isDraggingThis
                  ? 'z-40 toy-3d-dragging'
                  : isSelected
                  ? 'z-20 bg-[#FFFDF7]/65 ring-4 ring-[#FAD47B] toy-3d-shadow scale-110 transition-all duration-200'
                  : 'z-10 hover:scale-110 toy-3d-shadow transition-all duration-200'
              } ${isBouncing ? 'animate-wiggle' : ''}`}
              aria-label={item.name}
            >
              {!isDraggingThis && (
                <div className="pointer-events-none absolute bottom-1.5 w-14 h-3.5 rounded-full bg-[#4A3222]/32 blur-[2px]" />
              )}
              <RoomItemIllustration
                iconId={item.iconId}
                className="w-16 h-16 sm:w-18 sm:h-18 relative z-10"
              />
            </button>
          );
        })}

        {/* 10. FOREGROUND 3D FURNITURE TARGET PODS STANDING IN THE 3D ROOM */}
        <div className="relative z-20 grid grid-cols-3 gap-2.5 sm:gap-3 px-2.5 pb-2.5 pt-2 bg-gradient-to-t from-[#8C5B38]/35 via-[#A8744C]/15 to-transparent">
          {mission.dropZones.map((zone) => {
            const isHovered = hoveredZone === zone.id;
            const isCelebrating = celebratingZone === zone.id;
            const itemsForZone = mission.items.filter((it) => it.category === zone.id);
            const placedCount = itemsForZone.filter((it) => placedItemIds.includes(it.id)).length;
            const totalForZone = itemsForZone.length;

            const categorySampleIcon: ItemIconId =
              zone.id === 'laundry'
                ? 'space-tshirt'
                : zone.id === 'bookshelf'
                ? 'teddy-bear'
                : 'banana-peel';

            return (
              <div
                key={zone.id}
                ref={(el) => {
                  dropZoneRefs.current[zone.id] = el;
                }}
                onClick={() => handleTapDropZone(zone.id)}
                className={`relative rounded-[28px] pt-1.5 pb-2 px-1.5 border-[2.5px] bg-gradient-to-b ${
                  zone.bgGradient
                }/90 backdrop-blur-[2px] flex flex-col items-center justify-between transition-all duration-200 cursor-pointer ${
                  isHovered
                    ? 'scale-108 -translate-y-2.5 shadow-[0_16px_30px_rgba(245,204,126,0.85)]'
                    : isCelebrating
                    ? 'scale-108 shadow-[0_16px_30px_rgba(138,209,176,0.9)]'
                    : 'hover:scale-[1.03] shadow-[0_10px_20px_rgba(68,45,28,0.28)]'
                }`}
                style={{
                  borderColor: isHovered || isCelebrating ? '#3E3242' : zone.borderColor,
                }}
              >
                <div
                  className="absolute -top-2.5 -right-1.5 w-9 h-9 rounded-full bg-[#FFFDF8] border-2 shadow-md flex items-center justify-center z-20"
                  style={{ borderColor: zone.borderColor }}
                >
                  <RoomItemIllustration iconId={categorySampleIcon} className="w-6 h-6" />
                </div>

                {isCelebrating && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-30">
                    <div className="w-24 h-24 rounded-full bg-[#FAD47B]/65 animate-star-burst flex items-center justify-center">
                      <Star3DIcon className="w-10 h-10" />
                    </div>
                  </div>
                )}

                <div className="relative flex flex-col items-center">
                  <DropZoneIllustration
                    category={zone.id}
                    isHighlighted={isHovered || isCelebrating}
                    placedCount={placedCount}
                    className="w-20 h-20 sm:w-22 sm:h-22 relative z-10"
                  />
                </div>

                <div className="flex items-center justify-center gap-1 bg-[#FFFDF8]/95 px-2.5 py-1 rounded-full border border-[#D9C8B2] shadow-inner">
                  {Array.from({ length: totalForZone }).map((_, idx) => {
                    const isFilled = idx < placedCount;
                    return (
                      <div
                        key={idx}
                        className={`transition-transform duration-300 ${
                          isFilled ? 'scale-110' : 'opacity-25 grayscale'
                        }`}
                      >
                        <Star3DIcon className="w-4 h-4" />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 11. CHILD-FRIENDLY VISUAL CELEBRATION MODAL */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-[#FFF9ED] border-4 border-[#E5C278] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
            <div className="pointer-events-none absolute -top-10 -left-10 w-36 h-36 rounded-full bg-[#FAD47B]/35 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 -right-10 w-36 h-36 rounded-full bg-[#A9E5C3]/40 blur-2xl" />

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
              aria-label="Yakıtı Gemiye Gönder"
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
