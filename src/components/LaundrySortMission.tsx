import React, { useEffect, useRef, useState } from 'react';
import { MissionConfig } from '../types/game';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  Rocket3DIcon,
  SparkleBrush3DIcon,
  Star3DIcon,
} from './illustrations/StorybookIcons';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { RoomStoryBookTrigger } from './RoomStoryBookletModal';
import { soundEngine } from '../utils/soundEngine';
import {
  computeDragTilt,
  flySpriteToTarget,
  spawnSparkleBurstAt,
} from '../utils/dragFlight';

interface LaundrySortMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
  isEditMode?: boolean;
}

type LaundryTarget = 'dirty-hamper' | 'clean-shelf';

interface LaundryGarment {
  id: string;
  name: string;
  kind: 'dirty' | 'clean';
  target: LaundryTarget;
  sprite: string;
  tiltDeg: number;
  /** Dedicated slot (0..11) across the 3 illustrated wooden wardrobe shelves (4 per shelf) */
  shelfSlot?: number;
}

/**
 * 24 Distinct Interleaved Laundry Items (12 Dirty/Wrinkled + 12 Clean/Folded/Sparkling!)
 * Every single item uses genuine stain-preserving / star-preserving transparent PNG artwork
 * (zero artificial CSS hue-rotate!) gliding gently in an endless loop along the wooden belt!
 */
const LAUNDRY_GARMENTS: LaundryGarment[] = [
  // Cycle 1
  {
    id: 'dirty-tshirt-1',
    name: 'Çamurlu Mavi Tişört',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-tshirt.png',
    tiltDeg: -8,
  },
  {
    id: 'clean-pajama-1',
    name: 'Katlı Yıldızlı Pijama',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-pajama.png',
    tiltDeg: 2,
    shelfSlot: 0,
  },
  {
    id: 'dirty-socks-1',
    name: 'Kirli Kırmızı Çorap',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-socks.png',
    tiltDeg: 7,
  },
  {
    id: 'clean-tshirt-1',
    name: 'Katlı Nane Tişört',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-tshirt.png',
    tiltDeg: -2,
    shelfSlot: 1,
  },
  {
    id: 'dirty-pants-1',
    name: 'Çamurlu Kot Pantolon',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-pants.png',
    tiltDeg: -6,
  },
  {
    id: 'clean-sweater-1',
    name: 'Katlı Mor Kazak',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-sweater.png',
    tiltDeg: 2,
    shelfSlot: 2,
  },
  {
    id: 'dirty-sweater-1',
    name: 'Reçelli Sarı Kazak',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-sweater.png',
    tiltDeg: 8,
  },
  {
    id: 'clean-towel-1',
    name: 'Katlı Bulutlu Havlu',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-towel.png',
    tiltDeg: -1,
    shelfSlot: 3,
  },

  // Cycle 2
  {
    id: 'dirty-tshirt-2',
    name: 'Çamurlu Pembe Tişört',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-tshirt-pink.png',
    tiltDeg: -9,
  },
  {
    id: 'clean-pants-1',
    name: 'Katlı Mercan Şort',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-pants.png',
    tiltDeg: 2,
    shelfSlot: 4,
  },
  {
    id: 'dirty-socks-2',
    name: 'Kirli Mavi Çorap',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-socks-blue.png',
    tiltDeg: 6,
  },
  {
    id: 'clean-pajama-2',
    name: 'Katlı Pembe Pijama',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-pajama-pink.png',
    tiltDeg: -2,
    shelfSlot: 5,
  },
  {
    id: 'dirty-pants-2',
    name: 'Çamurlu Yeşil Pantolon',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-pants-olive.png',
    tiltDeg: -7,
  },
  {
    id: 'clean-tshirt-2',
    name: 'Katlı Mavi Tişört',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-tshirt-sky.png',
    tiltDeg: 1,
    shelfSlot: 6,
  },
  {
    id: 'dirty-sweater-2',
    name: 'Reçelli Mavi Kazak',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-sweater-blue.png',
    tiltDeg: 9,
  },
  {
    id: 'clean-sweater-2',
    name: 'Katlı Pembe Kazak',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-sweater-rose.png',
    tiltDeg: -2,
    shelfSlot: 7,
  },

  // Cycle 3
  {
    id: 'dirty-tshirt-3',
    name: 'Çamurlu Yeşil Tişört',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-tshirt-mint.png',
    tiltDeg: -7,
  },
  {
    id: 'clean-pants-2',
    name: 'Katlı Kot Şort',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-pants-blue.png',
    tiltDeg: 2,
    shelfSlot: 8,
  },
  {
    id: 'dirty-sweater-3',
    name: 'Reçelli Nane Kazak',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-sweater-mint.png',
    tiltDeg: 7,
  },
  {
    id: 'clean-tshirt-3',
    name: 'Katlı Şeftali Tişört',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-tshirt-peach.png',
    tiltDeg: -1,
    shelfSlot: 9,
  },
  {
    id: 'dirty-socks-3',
    name: 'Kirli Çizgili Çorap',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-socks.png',
    tiltDeg: -8,
  },
  {
    id: 'clean-sweater-3',
    name: 'Katlı Nane Kazak',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-sweater-mint.png',
    tiltDeg: 2,
    shelfSlot: 10,
  },
  {
    id: 'dirty-pants-3',
    name: 'Çamurlu Kot Pantolon',
    kind: 'dirty',
    target: 'dirty-hamper',
    sprite: '/assets/sprites/laundry-dirty-pants.png',
    tiltDeg: 6,
  },
  {
    id: 'clean-towel-2',
    name: 'Katlı Sarı Havlu',
    kind: 'clean',
    target: 'clean-shelf',
    sprite: '/assets/sprites/laundry-clean-towel.png',
    tiltDeg: -2,
    shelfSlot: 11,
  },
];

const TOTAL_DIRTY = LAUNDRY_GARMENTS.filter((g) => g.kind === 'dirty').length; // 12
const TOTAL_CLEAN = LAUNDRY_GARMENTS.filter((g) => g.kind === 'clean').length; // 12
const SLOT_GAP = 104;
const SLIDER_SPEED_PX_PER_SEC = 27; // calm, soothing child-friendly conveyor speed

interface DragState {
  item: LaundryGarment;
  pointerId: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  lastX: number;
  tilt: number;
}

/**
 * Boutique Illustrated Laundry & Closet Sorting Mini-Game ("Çamaşır ve Dolap Düzeni")
 * - 24 richly illustrated garments (12 dirty/wrinkled/stained + 12 clean/neatly-folded/sparkling)
 *   glide slowly on a sculpted honey-wood infinite looping conveyor belt (with Pause/Play control).
 * - Dirty & wrinkled garments visibly pile inside the woven Kirli Sepeti hamper.
 * - Clean folded garments fly cleanly onto 3 real wooden shelves (4 per shelf = 12) inside
 *   our hand-painted Honey-Oak Wardrobe Closet with golden freshness sparkles & combo streaks!
 */
export const LaundrySortMission: React.FC<LaundrySortMissionProps> = ({
  mission,
  onCompleteMission,
  isEditMode = false,
}) => {
  const [sortedDirtyIds, setSortedDirtyIds] = useState<string[]>([]);
  const [sortedCleanIds, setSortedCleanIds] = useState<string[]>([]);
  const [flyingIds, setFlyingIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bouncingId, setBouncingId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<LaundryTarget | null>(null);
  const [celebratingTarget, setCelebratingTarget] = useState<LaundryTarget | null>(null);
  const [stageBanner, setStageBanner] = useState<string | null>(null);
  const [streak, setStreak] = useState<number>(0);

  // Infinite slow loop conveyor state
  const [scrollOffset, setScrollOffset] = useState<number>(0);
  const [trackViewportWidth, setTrackViewportWidth] = useState<number>(380);
  const [isHoverPaused, setIsHoverPaused] = useState<boolean>(false);
  const [isManualPaused, setIsManualPaused] = useState<boolean>(false);

  // Final Stage Polish Steps
  const [isHamperSoaped, setIsHamperSoaped] = useState<boolean>(false);
  const [isShelfSparkled, setIsShelfSparkled] = useState<boolean>(false);
  const [showPraise, setShowPraise] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const sliderTrackRef = useRef<HTMLDivElement | null>(null);
  const hamperDockRef = useRef<HTMLDivElement | null>(null);
  const wardrobeRef = useRef<HTMLDivElement | null>(null);
  const shelfDockRef = useRef<HTMLDivElement | null>(null);
  const shelfSlotRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const allSortedIds = [...sortedDirtyIds, ...sortedCleanIds];
  const remainingGarments = LAUNDRY_GARMENTS.filter(
    (g) => !allSortedIds.includes(g.id) && !flyingIds.includes(g.id)
  );

  const isSortingComplete = allSortedIds.length >= LAUNDRY_GARMENTS.length;
  const isFinalPolishDone = isHamperSoaped && isShelfSparkled;
  const polishCount = (isHamperSoaped ? 1 : 0) + (isShelfSparkled ? 1 : 0);

  const nextHintItem = remainingGarments[0] || null;

  useEffect(() => {
    const updateWidth = () => {
      if (sliderTrackRef.current) {
        setTrackViewportWidth(sliderTrackRef.current.clientWidth || 380);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const pauseSliderRef = useRef<boolean>(false);
  pauseSliderRef.current =
    isHoverPaused ||
    isManualPaused ||
    Boolean(dragState) ||
    Boolean(selectedId) ||
    isSortingComplete ||
    showVictoryModal;

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!pauseSliderRef.current) {
        setScrollOffset((prev) => prev + SLIDER_SPEED_PX_PER_SEC * dt);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    soundEngine.speakTurkish(
      'Çamaşır bandımız dönmeye başladı! Kirli ve buruşuk kıyafetleri kirli sepetine, temiz katlı parlayan kıyafetleri üç katlı ahşap dolap rafına dizelim!'
    );
    return () => {
      soundEngine.stopNarration();
    };
  }, []);

  const flashBanner = (msg: string) => {
    setStageBanner(msg);
    setTimeout(() => setStageBanner((prev) => (prev === msg ? null : prev)), 2100);
  };

  const prevSortingCompleteRef = useRef(false);
  useEffect(() => {
    if (isSortingComplete && !prevSortingCompleteRef.current) {
      prevSortingCompleteRef.current = true;
      soundEngine.playSparkleAction();
      flashBanner('Harika! Şimdi sepeti ve dolabı parlat ✨');
      setTimeout(() => {
        soundEngine.speakTurkish(
          'İnanılmazsın! Yirmi dört kıyafetin hepsini doğru ayırdın! Şimdi kirli sepetini köpükle yıkamaya hazırla ve ahşap dolabını parlat!'
        );
      }, 450);
    }
  }, [isSortingComplete]);

  useEffect(() => {
    if (isSortingComplete && isFinalPolishDone && !showVictoryModal) {
      const timer = setTimeout(() => {
        soundEngine.playMissionComplete();
        soundEngine.speakTurkish(
          'Tebrikler! Tüm kirliler sepete, on iki temiz katlı kıyafet üç katlı dolap rafına pırıl pırıl dizildi! Otuz yıldız yakıtı kazandın!'
        );
        setShowVictoryModal(true);
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [isSortingComplete, isFinalPolishDone, showVictoryModal]);

  const detectTargetAtPoint = (clientX: number, clientY: number): LaundryTarget | null => {
    const pad = 22;
    const inside = (el: HTMLElement | null) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return (
        clientX >= r.left - pad &&
        clientX <= r.right + pad &&
        clientY >= r.top - pad &&
        clientY <= r.bottom + pad
      );
    };

    if (inside(hamperDockRef.current)) return 'dirty-hamper';
    if (inside(wardrobeRef.current) || inside(shelfDockRef.current)) return 'clean-shelf';
    return null;
  };

  const commitSortedGarment = (item: LaundryGarment, target: LaundryTarget) => {
    if (target === 'dirty-hamper') {
      setSortedDirtyIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    } else {
      setSortedCleanIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    }

    const newTotal = allSortedIds.length + 1;
    const nextStreak = streak + 1;
    setStreak(nextStreak);

    soundEngine.playCorrectDrop(Math.min(12, newTotal));
    setCelebratingTarget(target);
    setShowPraise(true);

    const landingEl =
      target === 'clean-shelf' && item.shelfSlot !== undefined
        ? shelfSlotRefs.current[item.shelfSlot] || wardrobeRef.current
        : hamperDockRef.current;
    if (landingEl) {
      const rect = landingEl.getBoundingClientRect();
      spawnSparkleBurstAt(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        target === 'clean-shelf' ? '#7CE5AF' : '#FAD47B'
      );
    }

    // Milestone & combo celebrations
    if (newTotal === 12) {
      flashBanner('Yarısı bitti! Harikasın ✨');
      soundEngine.speakTurkish('Yarısını bitirdin bile! Dolabımız ne güzel doluyor!');
    } else if (newTotal === 20) {
      flashBanner('Son 4 kıyafet! ⭐');
      soundEngine.speakTurkish('Çok az kaldı, son dört kıyafet!');
    } else if (nextStreak === 5) {
      flashBanner('x5 Süper Seri! ⭐');
      soundEngine.speakTurkish('Beş tane üst üste doğru! Süpersin!');
    } else if (nextStreak === 10) {
      flashBanner('x10 Şampiyon! 🏆');
      soundEngine.speakTurkish('On tane üst üste doğru! Gerçek bir düzen şampiyonusun!');
    } else if (newTotal === 4) {
      soundEngine.speakTurkish('Harika gidiyorsun! Kirliler sepete, temiz katlılar rafa!');
    }

    setTimeout(() => setCelebratingTarget(null), 480);
    setTimeout(() => setShowPraise(false), 900);
  };

  const attemptSortGarment = (
    item: LaundryGarment,
    target: LaundryTarget,
    sourceRect?: DOMRect | null
  ) => {
    if (allSortedIds.includes(item.id) || flyingIds.includes(item.id)) return;

    if (item.target !== target) {
      setStreak(0);
      soundEngine.playGentleBounce();
      setBouncingId(item.id);
      setTimeout(() => setBouncingId((prev) => (prev === item.id ? null : prev)), 620);
      if (item.kind === 'dirty') {
        soundEngine.speakTurkish(
          'Ay, bu kıyafet kirli ve buruşuk! Temiz rafa değil, kirli sepetine koyalım!'
        );
      } else {
        soundEngine.speakTurkish(
          'Dur! Bu kıyafet tertemiz ve katlı! Kirli sepetine değil, ahşap dolap rafına dizelim!'
        );
      }
      return;
    }

    setSelectedId(null);

    const fromRect = sourceRect || itemRefs.current[item.id]?.getBoundingClientRect() || null;
    const destEl =
      target === 'clean-shelf' && item.shelfSlot !== undefined
        ? shelfSlotRefs.current[item.shelfSlot] || wardrobeRef.current
        : hamperDockRef.current;
    const toRect = destEl?.getBoundingClientRect() || null;

    if (fromRect && toRect) {
      setFlyingIds((prev) => [...prev, item.id]);
      flySpriteToTarget({
        spriteUrl: item.sprite,
        fromRect,
        toRect,
        size: target === 'clean-shelf' ? 58 : 62,
        durationMs: 360,
        onArrive: () => {
          setFlyingIds((prev) => prev.filter((id) => id !== item.id));
          commitSortedGarment(item, target);
        },
      });
    } else {
      commitSortedGarment(item, target);
    }
  };

  const handlePointerDownItem = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: LaundryGarment
  ) => {
    if (isEditMode || flyingIds.includes(item.id)) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    soundEngine.playPickup();
    setSelectedId(item.id);
    setDragState({
      item,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      lastX: e.clientX,
      tilt: 0,
    });
  };

  const handlePointerMoveItem = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    e.preventDefault();
    setHoveredTarget(detectTargetAtPoint(e.clientX, e.clientY));
    setDragState((prev) => {
      if (!prev) return null;
      const stepDx = e.clientX - prev.lastX;
      return {
        ...prev,
        currentX: e.clientX,
        currentY: e.clientY,
        lastX: e.clientX,
        tilt: computeDragTilt(stepDx, prev.tilt),
      };
    });
  };

  const handlePointerUpItem = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    e.preventDefault();
    const moved = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    const dropTarget = detectTargetAtPoint(e.clientX, e.clientY);
    const releaseRect = new DOMRect(e.clientX - 42, e.clientY - 42, 84, 84);
    const draggedItem = dragState.item;

    setHoveredTarget(null);
    setDragState(null);

    if (dropTarget) {
      attemptSortGarment(draggedItem, dropTarget, releaseRect);
    } else if (moved > 26) {
      soundEngine.playGentleBounce();
      setSelectedId(null);
    }
  };

  const handleTapTarget = (target: LaundryTarget) => {
    if (!selectedId) return;
    const item = LAUNDRY_GARMENTS.find((g) => g.id === selectedId);
    if (item) {
      attemptSortGarment(item, target);
    }
  };

  const handleSoapHamper = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isSortingComplete || isHamperSoaped) return;
    setIsHamperSoaped(true);
    soundEngine.playSparkleAction();
    if (hamperDockRef.current) {
      const r = hamperDockRef.current.getBoundingClientRect();
      spawnSparkleBurstAt(r.left + r.width / 2, r.top + r.height / 3, '#7DD3FC');
    }
    soundEngine.speakTurkish(
      isShelfSparkled
        ? 'Yaşasın! Kirli sepeti köpüklü yıkamaya hazır, her yer tertemiz!'
        : 'Harika! Kirli sepeti yıkamaya hazır! Şimdi ahşap dolap rafını parlat!'
    );
  };

  const handleSparkleShelf = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isSortingComplete || isShelfSparkled) return;
    setIsShelfSparkled(true);
    soundEngine.playSparkleAction();
    if (wardrobeRef.current) {
      const r = wardrobeRef.current.getBoundingClientRect();
      spawnSparkleBurstAt(r.left + r.width / 2, r.top + r.height / 2, '#FFE07D');
    }
    soundEngine.speakTurkish(
      isHamperSoaped
        ? 'Pırıl pırıl! Üç katlı dolabımız mis gibi parladı!'
        : 'Süper! Temiz dolap rafımız parladı! Şimdi kirli sepetini yıkamaya hazırla!'
    );
  };

  const sortedDirtyGarments = sortedDirtyIds
    .map((id) => LAUNDRY_GARMENTS.find((g) => g.id === id))
    .filter((g): g is LaundryGarment => Boolean(g));

  const getCleanItemInSlot = (slotIdx: number): LaundryGarment | null => {
    const found = LAUNDRY_GARMENTS.find(
      (g) => g.shelfSlot === slotIdx && sortedCleanIds.includes(g.id)
    );
    return found || null;
  };

  const isShelfHighlighted =
    hoveredTarget === 'clean-shelf' || celebratingTarget === 'clean-shelf';
  const isHamperHighlighted =
    hoveredTarget === 'dirty-hamper' || celebratingTarget === 'dirty-hamper';

  const virtualTrackLen = Math.max(
    trackViewportWidth + SLOT_GAP,
    remainingGarments.length * SLOT_GAP
  );

  const SHELF_ROWS = [
    { rowIndex: 0, topPct: 19.5, heightPct: 19.8, slots: [0, 1, 2, 3] },
    { rowIndex: 1, topPct: 42.5, heightPct: 19.8, slots: [4, 5, 6, 7] },
    { rowIndex: 2, topPct: 65.5, heightPct: 19.8, slots: [8, 9, 10, 11] },
  ];

  return (
    <div className="relative flex-1 flex flex-col px-3 pb-3 pt-1 overflow-hidden select-none">
      {/* FULL-SCREEN SUNLIT DRESSING & CLOSET CORNER STAGE */}
      <div className="relative flex-1 soft-3d-card border-[4px] border-[#FFFDF8] overflow-hidden bg-[#FDF5E8] flex flex-col justify-between">
        {/* Sunlit 9:16 Children's Dressing Room Backdrop + Gentle Sunbeam Sparkles */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/assets/laundry-closet-bg.jpg"
            alt="Çamaşır ve Dolap Köşesi"
            className="w-full h-full object-cover object-center"
          />
          {/* Gentle ambient morning sunlight motes floating in window ray */}
          {[
            { left: '16%', top: '28%', delay: '0s' },
            { left: '26%', top: '38%', delay: '1.1s' },
            { left: '12%', top: '46%', delay: '0.6s' },
            { left: '84%', top: '30%', delay: '1.5s' },
          ].map((m, i) => (
            <span
              key={i}
              style={{ left: m.left, top: m.top, animationDelay: m.delay }}
              className="absolute w-2 h-2 rounded-full bg-[#FFF7D4]/85 shadow-[0_0_8px_#FFE89E] animate-twinkle"
            />
          ))}
          {isShelfSparkled && isHamperSoaped && (
            <div className="absolute inset-0 bg-[#FFF4C2]/22 animate-pulse" />
          )}
        </div>

        {/* ============================================================
            1. TOP HUD: ZUMI GUIDE + COMPACT PROGRESS RIBBON + STREAK PILL
           ============================================================ */}
        <div className="relative z-20 flex flex-col gap-1 shrink-0">
          <ZumiMissionGuide
            mood={showPraise || showVictoryModal ? 'cheering' : 'normal'}
            progressLabel={`${allSortedIds.length}/${LAUNDRY_GARMENTS.length}`}
            voiceText="Kirli ve buruşuk kıyafetleri kirli sepetine, temiz katlı parlayan kıyafetleri üç katlı ahşap dolap rafına dizelim!"
            onAskHint={() => {
              if (nextHintItem) {
                if (nextHintItem.kind === 'dirty') {
                  soundEngine.speakTurkish(
                    `Dönen banttan ${nextHintItem.name} yakala ve sol alttaki kirli sepetine sürükle!`
                  );
                } else {
                  soundEngine.speakTurkish(
                    `Dönen banttan ${nextHintItem.name} yakala ve üç katlı ahşap dolap rafına diz!`
                  );
                }
              } else if (!isHamperSoaped) {
                soundEngine.speakTurkish('Kirli sepetindeki köpük butonuna dokunup yıkamaya hazırla!');
              } else if (!isShelfSparkled) {
                soundEngine.speakTurkish('Ahşap dolaptaki yıldız butonuna dokunup temiz rafları parlat!');
              }
            }}
            visualBubble={
              nextHintItem ? (
                <div className="flex items-center gap-1.5">
                  <img
                    src={nextHintItem.sprite}
                    alt={nextHintItem.name}
                    className="w-8 h-8 object-contain"
                  />
                  <span className="text-xs font-bold text-[#B67A24]">→</span>
                  {nextHintItem.kind === 'dirty' ? (
                    <img
                      src="/assets/sprites/laundry.png"
                      alt="Kirli Sepeti"
                      className="w-7 h-7 object-contain"
                    />
                  ) : (
                    <img
                      src="/assets/sprites/laundry-wardrobe-shelf.png"
                      alt="Dolap Rafı"
                      className="w-7 h-7 object-contain"
                    />
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <SparkleBrush3DIcon className="w-6 h-6 animate-bounce" />
                  <span className="text-[12px] font-bold text-[#4A2D12]">
                    {isFinalPolishDone ? 'Tertemiz! ✨' : 'Son Dokunuş!'}
                  </span>
                </div>
              )
            }
          />

          {/* Compact 3-Metric Progress Ribbon */}
          <div className="mx-2.5 flex items-center justify-between gap-1.5 scene-stage-ribbon rounded-full px-2.5 py-1">
            <div
              className={`flex-1 py-0.5 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-bold transition-all ${
                sortedDirtyIds.length >= TOTAL_DIRTY
                  ? 'bg-[#E6FAF0] text-[#1A5839] border border-[#7CE0AD]'
                  : 'bg-[#FFF3CC] text-[#4E2F12] border border-[#E6B24C]'
              }`}
            >
              <span>Sepet</span>
              <span>
                {sortedDirtyIds.length}/{TOTAL_DIRTY}
              </span>
              {sortedDirtyIds.length >= TOTAL_DIRTY && <span>✓</span>}
            </div>

            <div
              className={`flex-1 py-0.5 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-bold transition-all ${
                sortedCleanIds.length >= TOTAL_CLEAN
                  ? 'bg-[#E6FAF0] text-[#1A5839] border border-[#7CE0AD]'
                  : 'bg-[#EDFBF3] text-[#185235] border border-[#9FE2BE]'
              }`}
            >
              <span>Raf</span>
              <span>
                {sortedCleanIds.length}/{TOTAL_CLEAN}
              </span>
              {sortedCleanIds.length >= TOTAL_CLEAN && <span>✓</span>}
            </div>

            <div
              className={`flex-1 py-0.5 px-2 rounded-full flex items-center justify-center gap-1 text-[11px] font-bold transition-all ${
                isFinalPolishDone
                  ? 'bg-[#E6FAF0] text-[#1A5839] border border-[#7CE0AD]'
                  : isSortingComplete
                  ? 'bg-[#FFF3CC] text-[#4E2F12] border border-[#E6B24C]'
                  : 'bg-[#F4EFE6] text-[#8C7A6B]'
              }`}
            >
              <span>Parlat</span>
              <span>{polishCount}/2</span>
              {isFinalPolishDone && <span>✓</span>}
            </div>
          </div>
        </div>

        {/* Live Combo Streak Pill (Appears when 3+ sorted accurately in a row!) */}
        {streak >= 3 && !isSortingComplete && (
          <div className="pointer-events-none absolute top-[122px] right-3 z-30 px-2.5 py-0.5 rounded-full bg-[#FFF6D6] border border-[#E6B24C] shadow-md flex items-center gap-1 animate-pop-in">
            <Star3DIcon className="w-3.5 h-3.5" />
            <span className="font-storybook text-[11px] font-bold text-[#6E4012]">
              x{streak} Seri
            </span>
          </div>
        )}

        {/* Stage Transition Celebration Toast */}
        {stageBanner && (
          <div className="pointer-events-none absolute inset-x-0 top-28 z-40 flex justify-center animate-bounce">
            <div className="soft-3d-pill bg-white border border-[#E8C87A] px-4 py-1.5 shadow-xl flex items-center gap-1.5">
              <Star3DIcon className="w-5 h-5" />
              <span className="font-storybook text-[13px] font-bold text-[#3E240A]">
                {stageBanner}
              </span>
            </div>
          </div>
        )}

        {/* Interactive Fairy-Tale Book Trigger Tucked Near Left Corner */}
        <RoomStoryBookTrigger sceneId={mission.id || 'level-laundry-sort'} isEditMode={isEditMode} />

        {/* ============================================================
            2. ILLUSTRATED 3-SHELF HONEY-OAK WOODEN WARDROBE CLOSET
               12 Clean, Neatly Folded, Sparkling Clothes Stack Across All 3 Shelves!
           ============================================================ */}
        <div className="relative z-15 flex-1 flex flex-col items-center justify-center px-3 pt-0.5 min-h-0">
          <div
            ref={wardrobeRef}
            onClick={() => handleTapTarget('clean-shelf')}
            className={`relative w-full max-w-[306px] aspect-[780/724] cursor-pointer transition-all duration-300 ${
              isShelfHighlighted
                ? 'scale-[1.03] drop-shadow-[0_0_22px_rgba(124,229,175,0.95)]'
                : 'drop-shadow-[0_14px_22px_rgba(68,42,18,0.28)]'
            }`}
            aria-label="Üç Katlı Temiz Dolap Rafı"
          >
            {/* Hand-Painted 2.5D Wooden Wardrobe Closet Illustration */}
            <img
              src="/assets/sprites/laundry-wardrobe-shelf.png"
              alt="Üç Katlı Ahşap Dolap"
              draggable={false}
              className="w-full h-full object-contain select-none pointer-events-none"
            />

            {/* Soft Golden Polish Shimmer Over Entire Cabinet when Sparkled */}
            {isShelfSparkled && (
              <>
                <div className="pointer-events-none absolute inset-[14%] rounded-2xl bg-gradient-to-tr from-[#A8F5CC]/25 via-[#FFF3B0]/38 to-transparent animate-pulse" />
                <span className="storybook-star-spark top-[14%] left-[18%] w-4 h-4" />
                <span
                  className="storybook-star-spark top-[38%] right-[16%] w-4 h-4"
                  style={{ animationDelay: '0.6s' }}
                />
                <span
                  className="storybook-star-spark bottom-[20%] left-[22%] w-3.5 h-3.5"
                  style={{ animationDelay: '1.1s' }}
                />
              </>
            )}

            {/* Live Clean Folded Clothes Stacked Across the 3 Illustrated Wooden Shelves! */}
            {SHELF_ROWS.map((row) => (
              <div
                key={row.rowIndex}
                style={{
                  left: '16.5%',
                  width: '67%',
                  top: `${row.topPct}%`,
                  height: `${row.heightPct}%`,
                }}
                className="absolute grid grid-cols-4 gap-0.5 items-end"
              >
                {row.slots.map((slotIdx) => {
                  const placed = getCleanItemInSlot(slotIdx);
                  return (
                    <div
                      key={slotIdx}
                      ref={(el) => {
                        shelfSlotRefs.current[slotIdx] = el;
                      }}
                      className={`relative h-full flex items-end justify-center pb-[3px] rounded-md transition-all ${
                        !placed && dragState?.item.kind === 'clean'
                          ? 'bg-[#86E3B4]/34 border border-dashed border-[#3EA875]/80'
                          : ''
                      }`}
                    >
                      {placed && (
                        <div className="relative w-full h-full flex items-end justify-center animate-scale-item-drop">
                          {/* Soft grounding shadow directly on the wooden shelf plank */}
                          <div className="pointer-events-none absolute bottom-0 w-[82%] h-1.5 rounded-full bg-[#4F3112]/38 blur-[1.5px]" />
                          <span
                            className="asset-twinkle-spark top-0 right-0.5 w-2.5 h-2.5"
                            style={{ animationDelay: `${(slotIdx % 4) * 0.45}s` }}
                          />
                          <img
                            src={placed.sprite}
                            alt={placed.name}
                            draggable={false}
                            className="relative z-10 w-[95%] h-[95%] object-contain drop-shadow-[0_3px_4px_rgba(44,28,12,0.28)]"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}

            {/* Stage 3 Final Action Button Directly Over the Full 3-Shelf Wardrobe */}
            {isSortingComplete && !isShelfSparkled && (
              <div className="absolute inset-0 z-20 flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleSparkleShelf}
                  className="scene-action-pill-gold px-5 py-2.5 text-[14px] flex items-center gap-1.5 animate-gentle-bob shadow-xl"
                >
                  <Star3DIcon className="w-5 h-5" />
                  <span>Dolabı Parlat</span>
                </button>
              </div>
            )}

            {isShelfSparkled && (
              <div className="absolute top-[16%] right-[14%] z-20 px-2.5 py-0.5 rounded-full bg-[#E6FAF0] border border-[#6BC496] text-[11px] font-bold text-[#154A30] shadow-sm animate-pop-in">
                Pırıl Pırıl ✓
              </div>
            )}
          </div>
        </div>

        {/* ============================================================
            3. COZY HONEY-WOOD INFINITE LOOP LAUNDRY SLIDER BELT
               Warm wooden rail frame, moving slats, Pause/Play control & 24 natural PNGs!
           ============================================================ */}
        <div className="relative z-25 shrink-0 px-2.5 pb-1.5">
          {/* Sculpted Warm Wood Outer Frame Around Conveyor Track */}
          <div className="relative rounded-[24px] p-[4px] bg-gradient-to-b from-[#DFB278] via-[#C69052] to-[#A46E34] shadow-[0_8px_20px_rgba(62,40,18,0.24)]">
            {/* Decorative Brass End-Bolts */}
            <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#FFE89E] border border-[#8A561E] z-30" />
            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#FFE89E] border border-[#8A561E] z-30" />

            {/* Compact Pause / Play Loop Button on Top-Right of Belt */}
            {!isSortingComplete && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPickup();
                  setIsManualPaused((p) => !p);
                }}
                aria-label={isManualPaused ? 'Bandı Başlat' : 'Bandı Durdur'}
                title={isManualPaused ? 'Bandı Başlat' : 'Bandı Durdur'}
                className="absolute -top-3 right-3 z-30 px-2.5 py-0.5 rounded-full bg-white border border-[#DEC498] shadow-sm text-[11px] font-bold text-[#5C3A16] hover:bg-[#FFF9ED] active:scale-95 transition flex items-center gap-1"
              >
                <span>{isManualPaused ? '▶' : '⏸'}</span>
                <span>{isManualPaused ? 'Devam' : 'Durdur'}</span>
              </button>
            )}

            <div
              ref={sliderTrackRef}
              onMouseEnter={() => setIsHoverPaused(true)}
              onMouseLeave={() => setIsHoverPaused(false)}
              className={`relative w-full h-[108px] rounded-[20px] overflow-hidden border border-[#F5E4C4] transition-colors ${
                isSortingComplete
                  ? 'bg-[#EDFBF3]'
                  : 'bg-gradient-to-b from-[#FFFDF8] via-[#FFF9ED] to-[#F7E8CC]'
              }`}
            >
              {/* Moving Cozy Wooden Conveyor Slats along Bottom Edge */}
              {!isSortingComplete && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-4 border-t border-[#E4C58E]"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, #E2B878 0px, #E2B878 14px, #F4DEC0 14px, #F4DEC0 28px)',
                    backgroundPositionX: `${-(scrollOffset % 28)}px`,
                  }}
                />
              )}

              {/* Soft Edge Vignette Masks on Left & Right */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-7 z-20 bg-gradient-to-r from-[#FFF9ED] to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-7 z-20 bg-gradient-to-l from-[#FFF9ED] to-transparent" />

              {/* Moving Infinite Loop Garments */}
              {remainingGarments.length > 0 ? (
                remainingGarments.map((item, idx) => {
                  const rawPos =
                    (((idx * SLOT_GAP - scrollOffset) % virtualTrackLen) + virtualTrackLen) %
                      virtualTrackLen -
                    SLOT_GAP;

                  if (rawPos < -SLOT_GAP || rawPos > trackViewportWidth + SLOT_GAP) {
                    return null;
                  }

                  const isDraggingThis = dragState?.item.id === item.id;
                  const isSelected = selectedId === item.id;
                  const isBouncing = bouncingId === item.id;

                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        itemRefs.current[item.id] = el;
                      }}
                      type="button"
                      onPointerDown={(e) => handlePointerDownItem(e, item)}
                      onPointerMove={handlePointerMoveItem}
                      onPointerUp={handlePointerUpItem}
                      onPointerCancel={handlePointerUpItem}
                      style={{
                        left: `${rawPos}px`,
                        top: '50%',
                        width: '96px',
                        height: '94px',
                        transform: `translate3d(0, -54%, 0) rotate(${item.tiltDeg}deg)`,
                        opacity: isDraggingThis ? 0.16 : 1,
                        touchAction: 'none',
                      }}
                      className={`absolute flex flex-col items-center justify-center focus:outline-none ${
                        isSelected
                          ? 'z-15 scale-110 cursor-grab'
                          : 'z-10 hover:scale-108 cursor-grab'
                      }`}
                      aria-label={item.name}
                    >
                      {/* Soft grounded conveyor shadow */}
                      <div className="pointer-events-none absolute bottom-1 w-[70%] h-2.5 rounded-full bg-[#5C3D1E]/24 blur-[2px]" />

                      {/* Dirty animated cartoon wisps vs Clean fresh sparkles */}
                      {item.kind === 'dirty' ? (
                        <>
                          <svg
                            viewBox="0 0 24 28"
                            className="dirty-wisp absolute -top-1 left-2 w-4 h-5 text-[#8C7B48]"
                            fill="none"
                          >
                            <path
                              d="M9 24 C5 19, 13 14, 9 8 C7 5, 10 3, 12 2"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                            />
                          </svg>
                          <svg
                            viewBox="0 0 18 22"
                            style={{ animationDelay: '0.8s' }}
                            className="dirty-wisp absolute top-0 right-2 w-3.5 h-4 text-[#9A8550]"
                            fill="none"
                          >
                            <path
                              d="M9 19 C6 15, 12 10, 8 4"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                            />
                          </svg>
                        </>
                      ) : (
                        <>
                          <span
                            className="storybook-star-spark -top-0.5 right-1 w-3.5 h-3.5"
                            style={{ animationDelay: `${(idx % 4) * 0.4}s` }}
                          />
                          <span
                            className="asset-twinkle-spark bottom-2 left-1"
                            style={{ animationDelay: `${(idx % 3) * 0.55}s` }}
                          />
                        </>
                      )}

                      <div
                        className={`relative z-10 w-[86px] h-[86px] flex items-center justify-center ${
                          isBouncing ? 'animate-wiggle' : ''
                        }`}
                      >
                        <img
                          src={item.sprite}
                          alt={item.name}
                          draggable={false}
                          className={`w-full h-full object-contain ${
                            isSelected
                              ? 'asset-sparkle-glow-active'
                              : item.kind === 'clean'
                              ? 'asset-sparkle-glow'
                              : 'drop-shadow-[0_5px_6px_rgba(62,40,20,0.3)]'
                          }`}
                        />
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="w-full h-full flex items-center justify-center gap-2 text-[#1A5839] font-storybook font-bold text-[15px]">
                  <Star3DIcon className="w-6 h-6 animate-bounce" />
                  <span>Tüm 24 çamaşır ayrıldı! Şimdi parlat!</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ============================================================
            4. BOTTOM FOREGROUND: ENLARGED DUAL DROP DOCKS
               LEFT: KİRLİ SEPETİ (12 Dirty + Soap Bubbles) | RIGHT: TEMİZ RAF (12 Clean)
           ============================================================ */}
        <div className="relative z-20 shrink-0 grid grid-cols-2 gap-2.5 px-2.5 pb-2.5 pt-1 bg-gradient-to-t from-[#3B2616]/52 via-[#5C3D22]/15 to-transparent">
          {/* LEFT DOCK: KİRLİ SEPETİ */}
          <div
            ref={hamperDockRef}
            onClick={() => handleTapTarget('dirty-hamper')}
            className={`relative rounded-[24px] min-h-[116px] pt-1.5 pb-2 px-2.5 border-[2.5px] bg-white flex flex-col items-center justify-between cursor-pointer transition-spring ${
              isHamperHighlighted
                ? 'scale-[1.04] -translate-y-1.5 border-[#D9822B] ring-4 ring-[#FAD47B] shadow-[0_14px_24px_rgba(245,190,82,0.55)]'
                : 'border-[#E6C794] scene-drop-pod'
            }`}
          >
            {/* Stage 3 Soap Bubble Button */}
            {isSortingComplete && !isHamperSoaped && (
              <div className="absolute inset-0 z-30 rounded-[22px] bg-white/65 backdrop-blur-[1px] flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleSoapHamper}
                  className="scene-action-pill-gold px-3.5 py-2 text-[12.5px] flex items-center gap-1.5 animate-gentle-bob"
                >
                  <span>🫧</span>
                  <span>Yıkamaya Hazırla</span>
                </button>
              </div>
            )}

            {/* Iridescent Rising Soap Bubbles When Hamper is Ready for Wash! */}
            {isHamperSoaped && (
              <>
                <span
                  className="soap-bubble-rise absolute left-5 top-4 w-4 h-4 z-20"
                  style={{ animationDelay: '0s' }}
                />
                <span
                  className="soap-bubble-rise absolute right-8 top-3 w-5 h-5 z-20"
                  style={{ animationDelay: '0.7s' }}
                />
                <span
                  className="soap-bubble-rise absolute left-1/2 top-5 w-3.5 h-3.5 z-20"
                  style={{ animationDelay: '1.3s' }}
                />
                <div className="absolute top-1.5 right-2 z-20 px-2 py-0.5 rounded-full bg-[#E8F7FF] border border-[#7DD3FC] text-[10px] font-bold text-[#145374] animate-pop-in">
                  Yıkanacak ✓
                </div>
              </>
            )}

            <div className="relative flex items-center justify-center">
              {/* Layered pile of real dirty wrinkled clothes peeking out of the hamper rim! */}
              {sortedDirtyGarments.length > 0 && (
                <div className="absolute -top-2 inset-x-0 flex items-center justify-center z-0">
                  {sortedDirtyGarments.slice(-5).map((d, idx) => (
                    <img
                      key={d.id}
                      src={d.sprite}
                      alt=""
                      draggable={false}
                      style={{
                        transform: `rotate(${(idx - 2) * 14}deg)`,
                      }}
                      className="w-8 h-8 -mx-2 object-contain animate-pop-in"
                    />
                  ))}
                </div>
              )}
              <img
                src="/assets/sprites/laundry.png"
                alt="Kirli Çamaşır Sepeti"
                draggable={false}
                className="relative z-10 w-[74px] h-[74px] object-contain drop-shadow-[0_6px_8px_rgba(52,32,14,0.3)]"
              />
            </div>

            <div className="w-full flex items-center justify-between gap-1 bg-[#FFF8EB] px-2.5 py-1 rounded-full border border-[#ECD6AE]">
              <span className="font-storybook text-[12px] font-bold text-[#5C3A16] whitespace-nowrap">
                Kirli Sepeti
              </span>
              <span className="font-storybook text-[11.5px] font-bold text-[#9A5D18]">
                {sortedDirtyIds.length}/{TOTAL_DIRTY}
              </span>
            </div>
          </div>

          {/* RIGHT DOCK: TEMİZ RAF MIRROR DROP TARGET */}
          <div
            ref={shelfDockRef}
            onClick={() => handleTapTarget('clean-shelf')}
            className={`relative rounded-[24px] min-h-[116px] pt-1.5 pb-2 px-2.5 border-[2.5px] bg-white flex flex-col items-center justify-between cursor-pointer transition-spring ${
              isShelfHighlighted
                ? 'scale-[1.04] -translate-y-1.5 border-[#3EA875] ring-4 ring-[#8EE6B8] shadow-[0_14px_24px_rgba(82,184,130,0.48)]'
                : 'border-[#B8E6CD] scene-drop-pod'
            }`}
          >
            <div className="relative flex-1 w-full flex items-center justify-center">
              <img
                src="/assets/sprites/laundry-wardrobe-shelf.png"
                alt="Temiz Dolap Rafı"
                draggable={false}
                className="w-[74px] h-[70px] object-contain drop-shadow-[0_5px_7px_rgba(44,28,12,0.22)]"
              />
              {sortedCleanIds.length > 0 && (
                <div className="absolute -top-1 right-1 px-2 py-0.5 rounded-full bg-[#E6FAF0] border border-[#7CE0AD] text-[10px] font-bold text-[#154A30] shadow-sm">
                  ✨ {sortedCleanIds.length}
                </div>
              )}
            </div>

            <div className="w-full flex items-center justify-between gap-1 bg-[#EDFBF3] px-2.5 py-1 rounded-full border border-[#BDE9CF]">
              <span className="font-storybook text-[12px] font-bold text-[#185235] whitespace-nowrap">
                Temiz Raf
              </span>
              <span className="font-storybook text-[11.5px] font-bold text-[#1A6B44]">
                {sortedCleanIds.length}/{TOTAL_CLEAN}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* UNCLIPPED FLOATING DRAG GHOST + LIVE TURKISH GARMENT NAME CHIP */}
      {dragState && (
        <div
          style={{
            position: 'fixed',
            left: `${dragState.currentX}px`,
            top: `${dragState.currentY}px`,
            zIndex: 95,
            pointerEvents: 'none',
            transform: 'translate(-50%, -50%)',
            willChange: 'transform',
          }}
          className="flex flex-col items-center"
        >
          <span
            className={`mb-1 px-2.5 py-0.5 rounded-full text-[11.5px] font-bold shadow-md whitespace-nowrap border ${
              dragState.item.kind === 'clean'
                ? 'bg-[#EDFBF3] border-[#7CE0AD] text-[#154A30]'
                : 'bg-[#FFF5E4] border-[#E6B86C] text-[#5C3410]'
            }`}
          >
            {dragState.item.name}
          </span>
          <div
            style={{
              width: '104px',
              height: '104px',
              transform: `scale(1.18) rotate(${dragState.tilt.toFixed(1)}deg)`,
            }}
          >
            <img
              src={dragState.item.sprite}
              alt={dragState.item.name}
              draggable={false}
              className="w-full h-full object-contain asset-sparkle-glow-active"
            />
          </div>
        </div>
      )}

      {/* CLEAN MINIMAL VICTORY MODAL */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/72 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-white border border-[#EDE1C8] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
            <div className="flex items-center justify-center gap-2.5 mb-1 z-10">
              <img
                src="/assets/sprites/laundry-clean-pajama.png"
                alt=""
                className="w-10 h-10 object-contain"
              />
              <Star3DIcon className="w-12 h-12" />
              <img
                src="/assets/sprites/laundry-clean-sweater-rose.png"
                alt=""
                className="w-10 h-10 object-contain"
              />
            </div>
            <h3 className="z-10 text-[22px] font-bold text-[#2D1E12] mt-1">Tertemiz Oldu!</h3>
            <p className="z-10 text-[13.5px] font-semibold text-[#6F5842]">
              24 kıyafet ayrıldı, 3 katlı dolabımız doldu!
            </p>
            <div className="my-2 z-10">
              <AlienCharacter mood="cheering" pose="hop" className="w-32 h-32" />
            </div>
            <div className="w-full rounded-full bg-[#ECFBF2] border border-[#BDE9CF] px-4 py-2 mb-5 z-10 flex items-center justify-center gap-2">
              <Star3DIcon className="w-6 h-6" />
              <span className="font-storybook text-[16px] font-bold text-[#1A5839]">
                +{mission.fuelReward} Yıldız Yakıtı
              </span>
            </div>
            <button
              type="button"
              onClick={() => onCompleteMission(mission.fuelReward)}
              className="z-10 w-full py-3.5 px-5 storybook-cta-btn text-[17px] flex items-center justify-center gap-2.5"
            >
              <Rocket3DIcon className="w-6 h-6" />
              <span>Yakıtı Götür</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
