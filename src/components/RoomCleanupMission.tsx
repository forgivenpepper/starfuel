import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DropZoneCategory, MissionConfig, RoomItemData } from '../types/game';
import {
  DropZoneIllustration,
  RoomItemIllustration,
} from './illustrations/RoomIllustrations';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import {
  Rocket3DIcon,
  Star3DIcon,
  Storybook3DIcon,
} from './illustrations/StorybookIcons';
import { ZumiMissionGuide } from './ZumiMissionGuide';
import { RoomStoryBookletModal } from './RoomStoryBookletModal';
import { soundEngine } from '../utils/soundEngine';
import { spawnSparkleBurstAt } from '../utils/dragFlight';

interface RoomCleanupMissionProps {
  mission: MissionConfig;
  onCompleteMission: (earnedFuel: number) => void;
  isEditMode?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
}

interface GridPos {
  r: number;
  c: number;
}

interface MazeItemPlacement {
  itemId: string;
  r: number;
  c: number;
}

type ObstacleKind = 'cat' | 'quilt' | 'lamp' | 'towel';

interface MazeRoundConfig {
  id: number;
  title: string;
  badge: string;
  voiceIntro: string;
  /** 5x5 grid: '#' = organic painted bedroom prop, '.' = luminous cream walkway track */
  grid: string[];
  start: GridPos;
  doorwayCols: Record<DropZoneCategory, number>;
  obstacleKinds: Record<string, ObstacleKind>;
  items: MazeItemPlacement[];
}

const MAZE_ROUNDS: MazeRoundConfig[] = [
  {
    id: 1,
    title: '1. Oda',
    badge: 'Tur 1 / 2',
    voiceIntro:
      'Yerdeki üç eşyayı sırayla al ve üstteki kutularına götür! Eşyaya dokun veya ok tuşlarıyla yürü.',
    grid: [
      '.#.#.',
      '.....',
      '#.#.#',
      '.....',
      '.#.#.',
    ],
    start: { r: 4, c: 2 },
    doorwayCols: {
      laundry: 0,
      bookshelf: 2,
      trash: 4,
    },
    obstacleKinds: {
      '0-1': 'quilt',
      '0-3': 'lamp',
      '2-0': 'towel',
      '2-2': 'cat',
      '2-4': 'quilt',
      '4-1': 'lamp',
      '4-3': 'towel',
    },
    items: [
      { itemId: 'item-sock', r: 4, c: 0 },
      { itemId: 'item-book', r: 1, c: 3 },
      { itemId: 'item-banana', r: 4, c: 4 },
    ],
  },
  {
    id: 2,
    title: '2. Oda',
    badge: 'Tur 2 / 2',
    voiceIntro:
      'Harikasın! Şimdi ikinci odadaki üç eşyayı da labirentten geçirip kutularına taşıyalım!',
    grid: [
      '.#.#.',
      '.#...',
      '...#.',
      '#.#..',
      '....#',
    ],
    start: { r: 4, c: 2 },
    doorwayCols: {
      laundry: 0,
      bookshelf: 2,
      trash: 4,
    },
    obstacleKinds: {
      '0-1': 'lamp',
      '0-3': 'quilt',
      '1-1': 'towel',
      '2-3': 'cat',
      '3-0': 'quilt',
      '3-2': 'lamp',
      '4-4': 'towel',
    },
    items: [
      { itemId: 'item-teddy', r: 4, c: 0 },
      { itemId: 'item-tshirt', r: 2, c: 4 },
      { itemId: 'item-juice', r: 2, c: 0 },
    ],
  },
];

const STATION_ORDER: DropZoneCategory[] = ['laundry', 'bookshelf', 'trash'];

const STATION_META: Record<
  DropZoneCategory,
  {
    shortLabel: string;
    fullLabel: string;
    rugPadBg: string;
    rugPadBorder: string;
    archAccent: string;
    doorWash: string;
    pillBg: string;
    pillText: string;
    beamFrom: string;
    sparkColor: string;
  }
> = {
  laundry: {
    shortLabel: 'Çamaşır',
    fullLabel: 'Çamaşır Sepeti',
    rugPadBg: 'rgba(253, 224, 234, 0.88)',
    rugPadBorder: '#EC9CB5',
    archAccent: '#E27496',
    doorWash: '#FFEBF2',
    pillBg: 'bg-white/95 border-[#F2B5C8]',
    pillText: 'text-[#8E2A4A]',
    beamFrom: 'rgba(246, 152, 180, 0.42)',
    sparkColor: '#F48FB1',
  },
  bookshelf: {
    shortLabel: 'Kitaplık',
    fullLabel: 'Kitaplık',
    rugPadBg: 'rgba(254, 240, 206, 0.9)',
    rugPadBorder: '#E5B458',
    archAccent: '#D8921F',
    doorWash: '#FFF5DC',
    pillBg: 'bg-white/95 border-[#EED089]',
    pillText: 'text-[#7C460C]',
    beamFrom: 'rgba(247, 198, 94, 0.46)',
    sparkColor: '#FFD166',
  },
  trash: {
    shortLabel: 'Çöp',
    fullLabel: 'Çöp Kutusu',
    rugPadBg: 'rgba(216, 245, 231, 0.88)',
    rugPadBorder: '#79C7A5',
    archAccent: '#42AA7D',
    doorWash: '#E6FAF0',
    pillBg: 'bg-white/95 border-[#9CD8BE]',
    pillText: 'text-[#186243]',
    beamFrom: 'rgba(110, 211, 167, 0.42)',
    sparkColor: '#72D5A8',
  },
};

const OBSTACLE_ART: Record<
  ObstacleKind,
  {
    src: string;
    alt: string;
    matBg: string;
    matRing: string;
    scaleClass: string;
    warmGlow?: boolean;
    interactiveCat?: boolean;
  }
> = {
  cat: {
    src: '/assets/sprites/ginger-cat.png',
    alt: 'Uyuyan Turuncu Kedicik',
    matBg: 'rgba(253, 222, 204, 0.78)',
    matRing: 'rgba(232, 174, 144, 0.65)',
    scaleClass: 'w-[96%] h-[96%]',
    interactiveCat: true,
  },
  quilt: {
    src: '/assets/sprites/pillow-blanket.png',
    alt: 'Yorgan ve Bulut Yastık',
    matBg: 'rgba(232, 222, 252, 0.78)',
    matRing: 'rgba(190, 170, 236, 0.6)',
    scaleClass: 'w-[96%] h-[96%]',
  },
  lamp: {
    src: '/assets/sprites/mushroom-lamp.png',
    alt: 'Mantar Gece Lambası',
    matBg: 'rgba(254, 238, 198, 0.8)',
    matRing: 'rgba(234, 194, 114, 0.65)',
    scaleClass: 'w-[88%] h-[88%]',
    warmGlow: true,
  },
  towel: {
    src: '/assets/sprites/laundry-clean-towel.png',
    alt: 'Katlı Yumuşak Battaniye',
    matBg: 'rgba(212, 242, 228, 0.78)',
    matRing: 'rgba(146, 206, 178, 0.6)',
    scaleClass: 'w-[92%] h-[92%]',
  },
};

const SUN_MOTES = [
  { left: '16%', top: '22%', size: 8, delay: '0s' },
  { left: '34%', top: '16%', size: 6, delay: '1.2s' },
  { left: '52%', top: '26%', size: 9, delay: '2.1s' },
  { left: '78%', top: '18%', size: 7, delay: '0.7s' },
  { left: '86%', top: '40%', size: 6, delay: '1.8s' },
];

function isCellWalkable(grid: string[], r: number, c: number): boolean {
  if (r < 0 || r >= grid.length) return false;
  if (c < 0 || c >= grid[0].length) return false;
  return grid[r][c] !== '#';
}

function findShortestPath(grid: string[], start: GridPos, goal: GridPos): GridPos[] {
  if (start.r === goal.r && start.c === goal.c) return [];
  if (!isCellWalkable(grid, goal.r, goal.c)) return [];

  const rows = grid.length;
  const cols = grid[0].length;
  const visited = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  const parent: (GridPos | null)[][] = Array.from({ length: rows }, () =>
    Array<GridPos | null>(cols).fill(null)
  );

  const queue: GridPos[] = [start];
  visited[start.r][start.c] = true;

  const dirs: GridPos[] = [
    { r: -1, c: 0 },
    { r: 1, c: 0 },
    { r: 0, c: -1 },
    { r: 0, c: 1 },
  ];

  let found = false;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.r === goal.r && cur.c === goal.c) {
      found = true;
      break;
    }
    for (const d of dirs) {
      const nr = cur.r + d.r;
      const nc = cur.c + d.c;
      if (isCellWalkable(grid, nr, nc) && !visited[nr][nc]) {
        visited[nr][nc] = true;
        parent[nr][nc] = cur;
        queue.push({ r: nr, c: nc });
      }
    }
  }

  if (!found) return [];

  const path: GridPos[] = [];
  let trace: GridPos | null = goal;
  while (trace && !(trace.r === start.r && trace.c === start.c)) {
    path.push(trace);
    trace = parent[trace.r][trace.c];
  }
  path.reverse();
  return path;
}

/**
 * Organic Hand-Painted Bedroom Prop Resting Directly on a Soft Woven Round Mat (Zero Stiff Box Frames!)
 */
const OrganicBedroomObstacle: React.FC<{
  kind: ObstacleKind;
  isCatPurring: boolean;
  onPetCat?: (e: React.PointerEvent) => void;
}> = ({ kind, isCatPurring, onPetCat }) => {
  const art = OBSTACLE_ART[kind];

  return (
    <div
      onPointerDown={art.interactiveCat ? onPetCat : undefined}
      className={`relative w-full h-full flex items-center justify-center select-none ${
        art.interactiveCat ? 'cursor-pointer' : ''
      }`}
    >
      {/* Soft Organic Oval Floor Mat Cushion Under the Painted Prop */}
      <div
        className="pointer-events-none absolute inset-[5px] rounded-[20px]"
        style={{
          background: art.matBg,
          border: `1.5px solid ${art.matRing}`,
          boxShadow: 'inset 0 2px 5px rgba(255,255,255,0.72), 0 3px 6px rgba(102,72,44,0.12)',
        }}
      />

      {/* Warm Golden Lantern Halo Behind Mushroom Lamp */}
      {art.warmGlow && (
        <div className="pointer-events-none absolute -inset-1 rounded-full bg-[#FFE28A]/65 blur-md animate-pulse" />
      )}

      {/* Grounded Contact Shadow Under Prop */}
      <div className="pointer-events-none absolute bottom-1.5 w-[70%] h-2.5 rounded-full bg-[#6A4524]/28 blur-[2.5px]" />

      {/* Real Hand-Painted Watercolor Bedroom Illustration Popping Freely in 2.5D */}
      <img
        src={art.src}
        alt={art.alt}
        draggable={false}
        className={`${art.scaleClass} object-contain relative z-10 -mt-0.5 drop-shadow-[0_6px_8px_rgba(74,46,24,0.26)] transition-transform duration-300 ${
          art.interactiveCat && isCatPurring ? 'scale-112 animate-wiggle' : ''
        }`}
      />

      {art.interactiveCat && isCatPurring && (
        <span className="pointer-events-none absolute -top-2 right-0 z-20 text-[14px] animate-bounce">
          💛
        </span>
      )}
    </div>
  );
};

/**
 * Görev 1: "Oda Toplama Labirenti" — Güneşli Yıldızlı Çocuk Odası 2.5D Masal Labirenti
 * - Tam ekran güneşli, yıldız duvar kağıtlı gerçek çocuk odası illüstrasyonu (`/assets/laundry-closet-bg.jpg`)
 * - Kutusuz, odanın içinde özgürce duran 3 büyük el boyaması hedef istasyonu (Çamaşır Sepeti, Kitaplık, Çöp Kutusu)
 * - Pastel örgülü oyun halısı üzerinde akıcı krem koridor yolu ve organik el boyaması yatak odası engelleri
 * - Hareketli altın kurdele rota izi, güneş tozları, peri ayak izleri ve ultra-minimal cam alt kontrol çubuğu!
 */
export const RoomCleanupMission: React.FC<RoomCleanupMissionProps> = ({
  mission,
  onCompleteMission,
}) => {
  const [roundIndex, setRoundIndex] = useState<number>(0);
  const currentRound = MAZE_ROUNDS[roundIndex];

  const [isStoryOpen, setIsStoryOpen] = useState<boolean>(false);
  const [zumiPos, setZumiPos] = useState<GridPos>(currentRound.start);
  const [facingLeft, setFacingLeft] = useState<boolean>(false);
  const [isStepping, setIsStepping] = useState<boolean>(false);
  const [bumpWiggle, setBumpWiggle] = useState<boolean>(false);
  const [isCatPurring, setIsCatPurring] = useState<boolean>(false);

  const [carriedItemId, setCarriedItemId] = useState<string | null>(null);
  const [collectedItemIds, setCollectedItemIds] = useState<string[]>([]);
  const [celebratingStation, setCelebratingStation] = useState<DropZoneCategory | null>(null);
  const [scorePopStation, setScorePopStation] = useState<{ cat: DropZoneCategory; id: number } | null>(null);
  const [hintPath, setHintPath] = useState<GridPos[]>([]);
  const [footsteps, setFootsteps] = useState<{ key: string; r: number; c: number; id: number }[]>([]);
  const [roundTransitionBanner, setRoundTransitionBanner] = useState<string | null>(null);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  const mazeBoardRef = useRef<HTMLDivElement | null>(null);
  const stationRefs = useRef<Record<DropZoneCategory, HTMLButtonElement | null>>({
    laundry: null,
    bookshelf: null,
    trash: null,
  });

  const walkQueueRef = useRef<GridPos[]>([]);
  const walkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPointerDraggingRef = useRef<boolean>(false);
  const lastDragCellRef = useRef<string | null>(null);
  const stepSeqRef = useRef<number>(0);

  const zumiPosRef = useRef<GridPos>(zumiPos);
  zumiPosRef.current = zumiPos;
  const carriedItemIdRef = useRef<string | null>(carriedItemId);
  carriedItemIdRef.current = carriedItemId;
  const collectedIdsRef = useRef<string[]>(collectedItemIds);
  collectedIdsRef.current = collectedItemIds;
  const roundIdxRef = useRef<number>(roundIndex);
  roundIdxRef.current = roundIndex;

  const itemsById = useMemo(() => {
    const map: Record<string, RoomItemData> = {};
    for (const it of mission.items) {
      map[it.id] = it;
    }
    return map;
  }, [mission.items]);

  const carriedItem = carriedItemId ? itemsById[carriedItemId] ?? null : null;

  const roundRemainingPlacements = useMemo(
    () =>
      currentRound.items.filter(
        (p) => !collectedItemIds.includes(p.itemId) && carriedItemId !== p.itemId
      ),
    [currentRound, collectedItemIds, carriedItemId]
  );

  const allMazeItemIds = useMemo(
    () => MAZE_ROUNDS.flatMap((r) => r.items.map((it) => it.itemId)),
    []
  );

  const totalAllItems = allMazeItemIds.length;

  const clearWalkQueue = useCallback(() => {
    walkQueueRef.current = [];
    if (walkTimerRef.current) {
      clearTimeout(walkTimerRef.current);
      walkTimerRef.current = null;
    }
    setIsStepping(false);
  }, []);

  useEffect(() => {
    soundEngine.speakTurkish(MAZE_ROUNDS[0].voiceIntro);
    return () => {
      if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
    };
  }, []);

  const triggerBoardSparkle = useCallback((r: number, c: number, color: string) => {
    const boardEl = mazeBoardRef.current;
    if (!boardEl) return;
    const rect = boardEl.getBoundingClientRect();
    const round = MAZE_ROUNDS[roundIdxRef.current];
    const rows = round.grid.length;
    const cols = round.grid[0].length;
    const cx = rect.left + ((c + 0.5) / cols) * rect.width;
    const cy = rect.top + ((r + 0.5) / rows) * rect.height;
    spawnSparkleBurstAt(cx, cy, color);
  }, []);

  const triggerStationSparkle = useCallback((cat: DropZoneCategory, color: string) => {
    const el = stationRefs.current[cat];
    if (!el) return;
    const rect = el.getBoundingClientRect();
    spawnSparkleBurstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, color);
  }, []);

  const triggerBumpFeedback = useCallback(() => {
    soundEngine.playGentleBounce();
    setBumpWiggle(true);
    setTimeout(() => setBumpWiggle(false), 400);
  }, []);

  const handlePetSleepingCat = useCallback((e: React.PointerEvent) => {
    e.stopPropagation();
    soundEngine.playCatMeow();
    spawnSparkleBurstAt(e.clientX, e.clientY, '#FF9EBB');
    setIsCatPurring(true);
    setTimeout(() => setIsCatPurring(false), 1100);
  }, []);

  const computePathToStation = useCallback(
    (round: MazeRoundConfig, from: GridPos, cat: DropZoneCategory) => {
      return findShortestPath(round.grid, from, { r: 0, c: round.doorwayCols[cat] });
    },
    []
  );

  const showSmartHintPath = useCallback(
    (speak = true) => {
      const round = MAZE_ROUNDS[roundIdxRef.current];
      const curPos = zumiPosRef.current;
      const curCarriedId = carriedItemIdRef.current;

      if (curCarriedId) {
        const item = itemsById[curCarriedId];
        if (!item) return;
        const path = computePathToStation(round, curPos, item.category);
        setHintPath(path);
        if (speak) {
          soundEngine.speakTurkish(item.gentleHint);
        }
        return;
      }

      const uncollected = round.items.filter(
        (p) => !collectedIdsRef.current.includes(p.itemId)
      );
      if (uncollected.length === 0) return;

      let bestPath: GridPos[] = [];
      let bestItem: RoomItemData | null = null;
      for (const p of uncollected) {
        const path = findShortestPath(round.grid, curPos, { r: p.r, c: p.c });
        if (bestPath.length === 0 || (path.length > 0 && path.length < bestPath.length)) {
          bestPath = path;
          bestItem = itemsById[p.itemId] ?? null;
        }
      }
      setHintPath(bestPath);
      if (speak && bestItem) {
        soundEngine.speakTurkish(
          `Altın yolu takip edip ${bestItem.name} eşyasını alalım!`
        );
      }
    },
    [computePathToStation, itemsById]
  );

  const deliverToStation = useCallback(
    (cat: DropZoneCategory) => {
      const round = MAZE_ROUNDS[roundIdxRef.current];
      const curCarriedId = carriedItemIdRef.current;
      if (!curCarriedId) return false;

      const carried = itemsById[curCarriedId];
      if (!carried) return false;

      if (carried.category === cat) {
        const nextCollected = [...collectedIdsRef.current, curCarriedId];
        setCollectedItemIds(nextCollected);
        collectedIdsRef.current = nextCollected;
        setCarriedItemId(null);
        carriedItemIdRef.current = null;
        setHintPath([]);
        setCelebratingStation(cat);
        setScorePopStation({ cat, id: Date.now() });
        setTimeout(() => setCelebratingStation(null), 950);

        soundEngine.playCorrectDrop(nextCollected.length);
        triggerStationSparkle(cat, STATION_META[cat].sparkColor);

        const isRoundFinished = round.items.every((p) =>
          nextCollected.includes(p.itemId)
        );
        if (isRoundFinished) {
          const nextRoundIdx = roundIdxRef.current + 1;
          if (nextRoundIdx < MAZE_ROUNDS.length) {
            setRoundTransitionBanner('1. Oda Tertemiz! 2. Odaya Geçiliyor...');
            soundEngine.playSparkleAction();
            soundEngine.speakTurkish(
              'Harikasın! Birinci oda tertemiz oldu! Şimdi ikinci odaya geçelim!'
            );
            setTimeout(() => {
              const nextRound = MAZE_ROUNDS[nextRoundIdx];
              setRoundIndex(nextRoundIdx);
              roundIdxRef.current = nextRoundIdx;
              setZumiPos(nextRound.start);
              zumiPosRef.current = nextRound.start;
              setHintPath([]);
              setFootsteps([]);
              setFacingLeft(false);
              setRoundTransitionBanner(null);
            }, 1300);
          } else {
            setTimeout(() => {
              soundEngine.playMissionComplete();
              soundEngine.speakTurkish(
                'Muhteşem! Bütün eşyaları doğru kutulara taşıdın ve kırk yıldız yakıtı kazandın!'
              );
              setShowVictoryModal(true);
            }, 520);
          }
        } else {
          soundEngine.speakTurkish(`Süper! ${carried.name} yerine yerleşti!`);
        }
        return true;
      } else {
        triggerBumpFeedback();
        const guidePath = computePathToStation(round, zumiPosRef.current, carried.category);
        setHintPath(guidePath);
        soundEngine.speakTurkish(carried.gentleHint);
        return true;
      }
    },
    [computePathToStation, itemsById, triggerBumpFeedback, triggerStationSparkle]
  );

  const handleArriveAtCell = useCallback(
    (pos: GridPos): boolean => {
      const round = MAZE_ROUNDS[roundIdxRef.current];
      const curCarriedId = carriedItemIdRef.current;
      const curCollected = collectedIdsRef.current;

      if (!curCarriedId) {
        const foundPlacement = round.items.find(
          (p) => p.r === pos.r && p.c === pos.c && !curCollected.includes(p.itemId)
        );
        if (foundPlacement) {
          const item = itemsById[foundPlacement.itemId];
          setCarriedItemId(foundPlacement.itemId);
          carriedItemIdRef.current = foundPlacement.itemId;
          soundEngine.playPickup();
          triggerBoardSparkle(pos.r, pos.c, '#FFE07D');

          if (item) {
            const pathToGoal = computePathToStation(round, pos, item.category);
            setHintPath(pathToGoal);
            const targetName = STATION_META[item.category].fullLabel;
            soundEngine.speakTurkish(`${item.name}! Şimdi üstteki ${targetName} kutusuna götürelim!`);
          }
          return true;
        }
      }

      if (curCarriedId && pos.r === 0) {
        for (const cat of STATION_ORDER) {
          if (round.doorwayCols[cat] === pos.c) {
            return deliverToStation(cat);
          }
        }
      }

      return false;
    },
    [computePathToStation, deliverToStation, itemsById, triggerBoardSparkle]
  );

  const stepToCell = useCallback(
    (nextPos: GridPos): boolean => {
      const round = MAZE_ROUNDS[roundIdxRef.current];
      const prevPos = zumiPosRef.current;

      if (nextPos.r === -1 && prevPos.r === 0 && carriedItemIdRef.current) {
        for (const cat of STATION_ORDER) {
          if (round.doorwayCols[cat] === prevPos.c) {
            deliverToStation(cat);
            return false;
          }
        }
      }

      if (!isCellWalkable(round.grid, nextPos.r, nextPos.c)) {
        triggerBumpFeedback();
        return false;
      }

      if (nextPos.c < prevPos.c) setFacingLeft(true);
      else if (nextPos.c > prevPos.c) setFacingLeft(false);

      stepSeqRef.current += 1;
      const stepId = stepSeqRef.current;
      setFootsteps((prev) => [
        ...prev.slice(-3),
        { key: `${prevPos.r}-${prevPos.c}-${stepId}`, r: prevPos.r, c: prevPos.c, id: stepId },
      ]);

      setZumiPos(nextPos);
      zumiPosRef.current = nextPos;
      setIsStepping(true);

      setHintPath((prev) =>
        prev.length > 0 && prev[0].r === nextPos.r && prev[0].c === nextPos.c
          ? prev.slice(1)
          : prev
      );

      const triggeredEvent = handleArriveAtCell(nextPos);
      return !triggeredEvent;
    },
    [deliverToStation, handleArriveAtCell, triggerBumpFeedback]
  );

  const pumpWalkQueue = useCallback(() => {
    if (walkQueueRef.current.length === 0) {
      walkTimerRef.current = null;
      setIsStepping(false);
      return;
    }

    const nextStep = walkQueueRef.current.shift()!;
    const shouldContinue = stepToCell(nextStep);
    if (!shouldContinue) {
      walkQueueRef.current = [];
      walkTimerRef.current = null;
      setTimeout(() => setIsStepping(false), 160);
      return;
    }

    if (walkQueueRef.current.length > 0) {
      walkTimerRef.current = setTimeout(pumpWalkQueue, 145);
    } else {
      walkTimerRef.current = null;
      setTimeout(() => setIsStepping(false), 160);
    }
  }, [stepToCell]);

  const walkToTarget = useCallback(
    (target: GridPos) => {
      if (showVictoryModal || roundTransitionBanner) return;
      const round = MAZE_ROUNDS[roundIdxRef.current];
      if (!isCellWalkable(round.grid, target.r, target.c)) return;

      if (
        target.r === zumiPosRef.current.r &&
        target.c === zumiPosRef.current.c &&
        target.r === 0 &&
        carriedItemIdRef.current
      ) {
        for (const cat of STATION_ORDER) {
          if (round.doorwayCols[cat] === target.c) {
            deliverToStation(cat);
            return;
          }
        }
      }

      clearWalkQueue();
      const path = findShortestPath(round.grid, zumiPosRef.current, target);
      if (path.length === 0) return;

      walkQueueRef.current = path;
      pumpWalkQueue();
    },
    [clearWalkQueue, deliverToStation, pumpWalkQueue, roundTransitionBanner, showVictoryModal]
  );

  const handleDirectionalMove = useCallback(
    (dr: number, dc: number) => {
      if (showVictoryModal || roundTransitionBanner) return;
      clearWalkQueue();
      const cur = zumiPosRef.current;
      stepToCell({ r: cur.r + dr, c: cur.c + dc });
      setTimeout(() => setIsStepping(false), 165);
    },
    [clearWalkQueue, roundTransitionBanner, showVictoryModal, stepToCell]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showVictoryModal || roundTransitionBanner) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        handleDirectionalMove(-1, 0);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleDirectionalMove(1, 0);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleDirectionalMove(0, -1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleDirectionalMove(0, 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDirectionalMove, roundTransitionBanner, showVictoryModal]);

  const getCellFromClientPoint = (clientX: number, clientY: number): GridPos | null => {
    const el = mazeBoardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const round = MAZE_ROUNDS[roundIdxRef.current];
    const rows = round.grid.length;
    const cols = round.grid[0].length;
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    if (relX < 0 || relY < 0 || relX > rect.width || relY > rect.height) return null;
    const c = Math.min(cols - 1, Math.max(0, Math.floor((relX / rect.width) * cols)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor((relY / rect.height) * rows)));
    return { r, c };
  };

  const handleBoardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (showVictoryModal || roundTransitionBanner) return;
    const cell = getCellFromClientPoint(e.clientX, e.clientY);
    if (!cell) return;

    isPointerDraggingRef.current = true;
    lastDragCellRef.current = `${cell.r}-${cell.c}`;
    e.currentTarget.setPointerCapture(e.pointerId);

    const cur = zumiPosRef.current;
    const dist = Math.abs(cell.r - cur.r) + Math.abs(cell.c - cur.c);
    if (dist === 1) {
      clearWalkQueue();
      stepToCell(cell);
      setTimeout(() => setIsStepping(false), 160);
    } else if (dist > 1) {
      walkToTarget(cell);
    }
  };

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDraggingRef.current || showVictoryModal || roundTransitionBanner) return;
    const cell = getCellFromClientPoint(e.clientX, e.clientY);
    if (!cell) return;

    const key = `${cell.r}-${cell.c}`;
    if (key === lastDragCellRef.current) return;
    lastDragCellRef.current = key;

    const cur = zumiPosRef.current;
    const dist = Math.abs(cell.r - cur.r) + Math.abs(cell.c - cur.c);
    if (dist === 1 && isCellWalkable(currentRound.grid, cell.r, cell.c)) {
      clearWalkQueue();
      stepToCell(cell);
      setTimeout(() => setIsStepping(false), 150);
    }
  };

  const handleBoardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isPointerDraggingRef.current = false;
    lastDragCellRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const rows = currentRound.grid.length;
  const cols = currentRound.grid[0].length;
  const svgW = 500;
  const svgH = 460;
  const cellW = svgW / cols;
  const cellH = svgH / rows;

  const ribbonPoints = useMemo(() => {
    if (hintPath.length === 0) return '';
    const pts: { x: number; y: number }[] = [
      { x: (zumiPos.c + 0.5) * cellW, y: (zumiPos.r + 0.5) * cellH },
      ...hintPath.map((p) => ({
        x: (p.c + 0.5) * cellW,
        y: (p.r + 0.5) * cellH,
      })),
    ];
    const last = hintPath[hintPath.length - 1];
    if (last && last.r === 0 && carriedItem) {
      pts.push({ x: (last.c + 0.5) * cellW, y: 10 });
    }
    return pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  }, [hintPath, zumiPos, cellW, cellH, carriedItem]);

  const nextPickableItem = roundRemainingPlacements[0]
    ? itemsById[roundRemainingPlacements[0].itemId] ?? null
    : null;

  const zumiGuideBubble = carriedItem ? (
    <div className="flex items-center gap-2">
      <div className="w-9 h-9 rounded-xl bg-[#FFF6DC] border-[2px] border-[#ECC66E] flex items-center justify-center shrink-0">
        <RoomItemIllustration iconId={carriedItem.iconId} className="w-7 h-7" />
      </div>
      <span className="text-[15px] font-black text-[#D48D1C]">→</span>
      <div className="w-9 h-9 rounded-xl bg-[#EFFBF4] border-[2px] border-[#8AD1B0] flex items-center justify-center shrink-0">
        <DropZoneIllustration category={carriedItem.category} className="w-7 h-7" />
      </div>
      <span className="text-[13px] font-extrabold text-[#4B321B] leading-tight">
        {STATION_META[carriedItem.category].fullLabel}
      </span>
    </div>
  ) : (
    <div className="flex items-center gap-2">
      {nextPickableItem ? (
        <div className="w-9 h-9 rounded-xl bg-[#FFF6DC] border-[2px] border-[#ECC66E] flex items-center justify-center shrink-0">
          <RoomItemIllustration iconId={nextPickableItem.iconId} className="w-7 h-7" />
        </div>
      ) : (
        <Star3DIcon className="w-7 h-7 shrink-0" />
      )}
      <span className="text-[13px] font-extrabold text-[#4B321B] leading-tight">
        Yerdeki eşyaya yürü!
      </span>
    </div>
  );

  const zumiVoiceText = carriedItem
    ? carriedItem.gentleHint
    : currentRound.voiceIntro;

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden select-none bg-[#FAEAD4]">
      {/* FULL-BLEED SUNLIT STAR-WALLPAPERED KIDS' BEDROOM ILLUSTRATION */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url("/assets/laundry-closet-bg.jpg")' }}
      />
      {/* Gentle Luminous Morning Sunbeam Wash (Keeps the Painted Window & Stars Crisp!) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 26% 24%, rgba(255,252,232,0.28) 0%, transparent 52%), linear-gradient(180deg, rgba(255,250,242,0.16) 0%, rgba(255,246,232,0.12) 45%, rgba(246,225,196,0.34) 100%)',
        }}
      />

      {/* Drifting Sunbeam Dust Motes */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {SUN_MOTES.map((m, idx) => (
          <span
            key={idx}
            className="absolute maze-sun-mote"
            style={{
              left: m.left,
              top: m.top,
              width: `${m.size}px`,
              height: `${m.size}px`,
              animationDelay: m.delay,
            }}
          />
        ))}
      </div>

      {/* Top In-Mission Zumi Companion Guide */}
      <ZumiMissionGuide
        mood={celebratingStation ? 'cheering' : carriedItem ? 'excited' : 'normal'}
        visualBubble={zumiGuideBubble}
        voiceText={zumiVoiceText}
        progressLabel={`${collectedItemIds.length} / ${totalAllItems}`}
        onAskHint={() => showSmartHintPath(true)}
      />

      {/* ============================================================
          MAIN SUNLIT BEDROOM STAGE: FREE-STANDING GOALS + PLAY-RUG MAZE
         ============================================================ */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-3 min-h-0">
        <div className="relative w-full max-w-[392px] flex flex-col">
          {/* 3 FREE-STANDING HAND-PAINTED GOAL STATIONS (NO STIFF BOX FRAMES!) */}
          <div className="grid grid-cols-3 gap-1 px-2 -mb-2 relative z-30">
            {STATION_ORDER.map((cat) => {
              const meta = STATION_META[cat];
              const isTargetActive = carriedItem?.category === cat;
              const isOtherDimmed = carriedItem !== null && !isTargetActive;
              const isCelebrating = celebratingStation === cat;
              const showScorePop = scorePopStation?.cat === cat;

              const catItemsInMaze = allMazeItemIds.filter(
                (id) => itemsById[id]?.category === cat
              );
              const collectedCatItems = catItemsInMaze
                .filter((id) => collectedItemIds.includes(id))
                .map((id) => itemsById[id])
                .filter(Boolean);

              return (
                <button
                  key={cat}
                  ref={(el) => {
                    stationRefs.current[cat] = el;
                  }}
                  type="button"
                  onClick={() => walkToTarget({ r: 0, c: currentRound.doorwayCols[cat] })}
                  className={`relative flex flex-col items-center justify-end pt-2 pb-1 transition-all duration-300 cursor-pointer focus:outline-none active:scale-95 ${
                    isTargetActive
                      ? '-translate-y-1.5 scale-[1.08] z-30'
                      : isCelebrating
                      ? 'scale-[1.1] z-30'
                      : isOtherDimmed
                      ? 'opacity-58 scale-[0.94]'
                      : 'hover:-translate-y-1'
                  }`}
                  title={`${meta.fullLabel} kapısına yürü`}
                >
                  {/* Floating "+1 ★" Score Pop */}
                  {showScorePop && (
                    <span
                      key={scorePopStation.id}
                      className="pointer-events-none absolute -top-2 left-1/2 z-40 px-2.5 py-0.5 rounded-full bg-[#FFE270] border border-[#C98514] text-[11px] font-black text-[#593204] shadow-md maze-score-float"
                    >
                      +1 ★
                    </span>
                  )}

                  {/* Glowing Bouncing Target Tag */}
                  {isTargetActive && (
                    <span className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#FFE066] border-[1.5px] border-[#B87410] text-[10px] font-black text-[#522F04] shadow-md whitespace-nowrap animate-bounce z-30">
                      BURAYA ▼
                    </span>
                  )}

                  {/* Free-Standing Big 70px Hand-Painted Target Sprite Resting on Soft Pastel Floor Pad */}
                  <div className="relative flex items-center justify-center">
                    {/* Radiant Golden Halo When Active Target */}
                    {isTargetActive && (
                      <div className="pointer-events-none absolute -inset-3 rounded-full bg-[#FFE27A]/75 blur-lg animate-pulse" />
                    )}

                    {/* Soft Pastel Oval Floor Cushion Mat Under the Furniture */}
                    <div
                      className="pointer-events-none absolute -bottom-1 w-[82px] h-[22px] rounded-full"
                      style={{
                        background: meta.rugPadBg,
                        border: `1.5px solid ${meta.rugPadBorder}`,
                        boxShadow: '0 4px 10px rgba(96, 62, 34, 0.2)',
                      }}
                    />

                    <DropZoneIllustration
                      category={cat}
                      isHighlighted={isTargetActive || isCelebrating}
                      className="w-[70px] h-[70px] relative z-10"
                    />

                    {/* Live Miniature Delivered Items Tucked Beside Basket */}
                    {collectedCatItems.length > 0 && (
                      <div className="pointer-events-none absolute bottom-0 -right-2 z-20 flex items-center bg-white/95 px-1 py-0.5 rounded-full border border-[#E6D4B8] shadow-md">
                        {collectedCatItems.map((it) => (
                          <RoomItemIllustration
                            key={it.id}
                            iconId={it.iconId}
                            className="w-4 h-4 -ml-1 first:ml-0"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Clean Minimal Translucent Label Pill + Star Pips */}
                  <div
                    className={`relative z-20 -mt-1 px-2.5 py-0.5 rounded-full border shadow-sm flex items-center gap-1 ${meta.pillBg}`}
                  >
                    <span className={`text-[11px] font-extrabold leading-none ${meta.pillText}`}>
                      {meta.shortLabel}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {catItemsInMaze.map((id, idx) => {
                        const filled = idx < collectedCatItems.length;
                        return (
                          <span
                            key={id}
                            className={`transition-transform duration-300 ${
                              filled ? 'scale-110' : 'opacity-25 grayscale'
                            }`}
                          >
                            <Star3DIcon className="w-3 h-3" />
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* BRAIDED PASTEL STORYBOOK PLAY-RUG MAZE BOARD */}
          <div className="relative w-full rounded-[30px] maze-braided-frame p-2">
            {/* Subtle Floating Round Pill Tucked Cleanly on Bottom-Left Rim */}
            <div className="pointer-events-none absolute -top-2.5 right-4 z-30 px-2.5 py-0.5 rounded-full bg-white/95 border border-[#EAD7BC] text-[10px] font-extrabold text-[#6E4A24] shadow-sm">
              {currentRound.badge} · {currentRound.title}
            </div>

            <div
              ref={mazeBoardRef}
              onPointerDown={handleBoardPointerDown}
              onPointerMove={handleBoardPointerMove}
              onPointerUp={handleBoardPointerUp}
              onPointerCancel={handleBoardPointerUp}
              className="relative w-full rounded-[22px] maze-playmat-base border-[2px] border-white/90 shadow-[inset_0_4px_12px_rgba(124,86,48,0.14)] overflow-hidden touch-none"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                aspectRatio: `${svgW} / ${svgH}`,
              }}
            >
              {/* CONTINUOUS SUNLIT CREAM PLAY-TRACK + ORGANIC PAINTED BEDROOM PROPS */}
              {currentRound.grid.map((rowStr, r) =>
                rowStr.split('').map((ch, c) => {
                  const key = `${r}-${c}`;
                  if (ch === '#') {
                    const kind = currentRound.obstacleKinds[key] ?? 'quilt';
                    return (
                      <div key={key} className="relative z-10 w-full h-full">
                        <OrganicBedroomObstacle
                          kind={kind}
                          isCatPurring={isCatPurring}
                          onPetCat={kind === 'cat' ? handlePetSleepingCat : undefined}
                        />
                      </div>
                    );
                  }

                  const openTop = isCellWalkable(currentRound.grid, r - 1, c);
                  const openBottom = isCellWalkable(currentRound.grid, r + 1, c);
                  const openLeft = isCellWalkable(currentRound.grid, r, c - 1);
                  const openRight = isCellWalkable(currentRound.grid, r, c + 1);

                  let doorCat: DropZoneCategory | null = null;
                  if (r === 0) {
                    for (const cat of STATION_ORDER) {
                      if (currentRound.doorwayCols[cat] === c) {
                        doorCat = cat;
                      }
                    }
                  }

                  const itemPlacement = roundRemainingPlacements.find(
                    (p) => p.r === r && p.c === c
                  );
                  const cellItem = itemPlacement ? itemsById[itemPlacement.itemId] : null;
                  const isDoorTargetActive =
                    doorCat !== null && carriedItem?.category === doorCat;

                  const tl = !openTop && !openLeft && !doorCat ? '20px' : '0px';
                  const tr = !openTop && !openRight && !doorCat ? '20px' : '0px';
                  const br = !openBottom && !openRight ? '20px' : '0px';
                  const bl = !openBottom && !openLeft ? '20px' : '0px';

                  return (
                    <div
                      key={key}
                      className="relative w-full h-full flex items-center justify-center"
                    >
                      {/* Seamless Raised Luminous Cream Play-Track */}
                      <div
                        className="pointer-events-none absolute maze-track-surface"
                        style={{
                          top: openTop || doorCat ? 0 : '5px',
                          bottom: openBottom ? 0 : '5px',
                          left: openLeft ? 0 : '5px',
                          right: openRight ? 0 : '5px',
                          borderRadius: `${tl} ${tr} ${br} ${bl}`,
                          background: doorCat
                            ? `linear-gradient(180deg, ${STATION_META[doorCat].doorWash} 0%, #FFFFFF 90%)`
                            : undefined,
                        }}
                      />

                      {/* Soft Stepping-Stone Polka Accent on Open Track */}
                      {!doorCat && !cellItem && (
                        <span className="pointer-events-none relative z-0 w-2 h-2 rounded-full bg-[#EFE0C6]/70" />
                      )}

                      {/* Fairy Spotlight Streaming Down From Active Goal Above */}
                      {doorCat && isDoorTargetActive && (
                        <div
                          className="pointer-events-none absolute inset-x-1 top-0 bottom-1 rounded-b-2xl maze-alcove-spotlight z-10"
                          style={{
                            background: `linear-gradient(180deg, ${STATION_META[doorCat].beamFrom} 0%, rgba(255, 232, 130, 0.16) 72%, transparent 100%)`,
                          }}
                        />
                      )}

                      {/* Color-Matched Entrance Arrow Under Each Big Goal Station */}
                      {doorCat && (
                        <div
                          className={`pointer-events-none relative z-10 flex flex-col items-center justify-center transition-all duration-300 ${
                            isDoorTargetActive ? 'scale-115 -translate-y-0.5' : 'opacity-65'
                          }`}
                        >
                          <svg
                            viewBox="0 0 28 24"
                            className={`w-6 h-5 drop-shadow-sm ${
                              isDoorTargetActive ? 'animate-bounce' : ''
                            }`}
                            fill="none"
                          >
                            <path
                              d="M14 3 L24 15 H18 V21 H10 V15 H4 Z"
                              fill={isDoorTargetActive ? '#F4B426' : STATION_META[doorCat].archAccent}
                              stroke="#FFFFFF"
                              strokeWidth="2"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      )}

                      {/* BIG HAND-PAINTED FLOOR ITEM FLOATING OVER THE CREAM TRACK */}
                      {cellItem && (
                        <div className="relative z-20 w-[94%] h-[94%] flex items-center justify-center animate-gentle-bob">
                          <div className="pointer-events-none absolute bottom-1.5 w-[64%] h-2.5 rounded-full bg-[#7A4E28]/24 blur-[2.5px]" />
                          <div className="pointer-events-none absolute inset-1 rounded-full bg-[#FFE693]/68 blur-[5px]" />
                          <span className="asset-twinkle-spark top-0.5 right-0.5" />
                          <RoomItemIllustration
                            iconId={cellItem.iconId}
                            className="w-full h-full relative z-10 asset-sparkle-glow"
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {/* FADING GOLDEN FAIRY-DUST FOOTSTEPS */}
              {footsteps.map((fs) => (
                <div
                  key={fs.key}
                  className="pointer-events-none absolute z-15 flex items-center justify-center maze-footstep-glow"
                  style={{
                    width: `${100 / cols}%`,
                    height: `${100 / rows}%`,
                    left: `${(fs.c / cols) * 100}%`,
                    top: `${(fs.r / rows) * 100}%`,
                  }}
                >
                  <span className="text-[14px] text-[#EBB038] drop-shadow-[0_0_5px_rgba(255,224,120,0.95)]">
                    ✦
                  </span>
                </div>
              ))}

              {/* ANIMATED GOLDEN RIBBON PATHWAY OVERLAY (SVG) */}
              {ribbonPoints && (
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="pointer-events-none absolute inset-0 w-full h-full z-20"
                  fill="none"
                >
                  <path
                    d={ribbonPoints}
                    stroke="#FFE27A"
                    strokeOpacity="0.54"
                    strokeWidth="20"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={ribbonPoints}
                    stroke="#F0A51D"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="11 13"
                    className="maze-golden-ribbon"
                  />
                  {hintPath.map((p, idx) => (
                    <circle
                      key={`${p.r}-${p.c}-${idx}`}
                      cx={(p.c + 0.5) * cellW}
                      cy={(p.r + 0.5) * cellH}
                      r={idx === hintPath.length - 1 ? 8 : 5}
                      fill="#FFFFFF"
                      stroke="#F0A51D"
                      strokeWidth="2.5"
                    />
                  ))}
                </svg>
              )}

              {/* SMOOTH 60FPS GLIDING CANONICAL ZUMI OVERLAY */}
              <div
                className="pointer-events-none absolute z-30"
                style={{
                  width: `${100 / cols}%`,
                  height: `${100 / rows}%`,
                  left: `${(zumiPos.c / cols) * 100}%`,
                  top: `${(zumiPos.r / rows) * 100}%`,
                  transition:
                    'left 145ms cubic-bezier(0.25, 0.85, 0.45, 1), top 145ms cubic-bezier(0.25, 0.85, 0.45, 1)',
                }}
              >
                <div
                  className={`relative w-full h-full flex items-center justify-center ${
                    bumpWiggle ? 'animate-wiggle' : ''
                  }`}
                >
                  <div className="absolute bottom-[7%] w-[56%] h-2.5 rounded-full bg-[#684422]/28 blur-[2.5px]" />

                  <div
                    className={`w-[120%] h-[120%] -mt-2 transition-transform duration-150 ${
                      isStepping ? '-translate-y-1.5 scale-105' : 'translate-y-0 scale-100'
                    }`}
                  >
                    <AlienCharacter
                      mood={celebratingStation ? 'cheering' : carriedItem ? 'excited' : 'normal'}
                      pose={celebratingStation ? 'hop' : isStepping ? 'giggle' : 'wave'}
                      flip={facingLeft}
                      className="w-full h-full"
                    />
                  </div>

                  {/* Glowing Carried-Item Bubble Floating Beside Zumi */}
                  {carriedItem && (
                    <div className="absolute -top-2.5 -right-1.5 z-40 w-9 h-9 rounded-full bg-white border-[2.5px] border-[#F2BA3B] shadow-[0_5px_14px_rgba(220,152,24,0.6)] flex items-center justify-center animate-gentle-bob">
                      <RoomItemIllustration iconId={carriedItem.iconId} className="w-7 h-7" />
                    </div>
                  )}
                </div>
              </div>

              {/* Round Transition Celebration Overlay */}
              {roundTransitionBanner && (
                <div className="absolute inset-0 z-40 rounded-[20px] bg-white/92 backdrop-blur-[4px] flex flex-col items-center justify-center p-4 text-center animate-galaxy-levels-enter">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Star3DIcon className="w-8 h-8" />
                    <Star3DIcon className="w-10 h-10" />
                    <Star3DIcon className="w-8 h-8" />
                  </div>
                  <p className="font-storybook text-[18px] font-extrabold text-[#4B321B]">
                    {roundTransitionBanner}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================
          AIRY MINIMAL BOTTOM BAR: PROGRESS + QUICK PILLS + COMPASS
         ============================================================ */}
      <div className="relative z-20 shrink-0 px-3.5 pb-2.5 pt-1 flex items-end justify-between gap-2.5">
        {/* Left: Compact Translucent Progress & Quick Action Pills */}
        <div className="flex-1 flex flex-col gap-1.5">
          {/* Quick Action Row: Yol & Masal */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playPickup();
                showSmartHintPath(true);
              }}
              className="px-3 py-1 rounded-full bg-[#FFF7D8]/95 hover:bg-[#FFEEAA] active:scale-95 border border-[#ECC35A] text-[11.5px] font-extrabold text-[#754A0C] shadow-sm flex items-center gap-1 transition"
            >
              <Star3DIcon className="w-3.5 h-3.5" />
              <span>Yolu Göster</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playBookOpenHarp();
                setIsStoryOpen(true);
              }}
              className="px-3 py-1 rounded-full bg-white/92 hover:bg-white active:scale-95 border border-[#E8D5BC] text-[11.5px] font-bold text-[#5C3F24] shadow-sm flex items-center gap-1 transition"
            >
              <Storybook3DIcon className="w-3.5 h-3.5" />
              <span>Masal</span>
            </button>
          </div>

          {/* Sleek Frosted Star Progress Pill */}
          <div className="rounded-[20px] bg-white/90 backdrop-blur-md border border-white px-3.5 py-2 shadow-[0_8px_18px_rgba(92,62,36,0.14)] flex flex-col gap-1">
            <span className="font-storybook text-[12.5px] font-extrabold text-[#4E331A] leading-tight truncate">
              {carriedItem
                ? `${carriedItem.name} → ${STATION_META[carriedItem.category].shortLabel}`
                : 'Eşyaya dokun veya yürü!'}
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalAllItems }).map((_, idx) => {
                const done = idx < collectedItemIds.length;
                return (
                  <span
                    key={idx}
                    className={`transition-transform duration-300 ${
                      done ? 'scale-110' : 'opacity-25 grayscale'
                    }`}
                  >
                    <Star3DIcon className="w-4.5 h-4.5" />
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Sleek Frosted Warm-Cream Compass D-Pad */}
        <div className="shrink-0 relative w-[98px] h-[98px] rounded-full bg-white/88 backdrop-blur-md border-[2px] border-white shadow-[0_10px_22px_rgba(92,62,36,0.18),inset_0_2px_0_rgba(255,255,255,0.98)] p-1.5 grid grid-cols-3 grid-rows-3 gap-1">
          <div />
          <button
            type="button"
            onClick={() => handleDirectionalMove(-1, 0)}
            aria-label="Yukarı Yürü"
            className="maze-dpad-btn"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none">
              <path
                d="M12 6 L5 15 H19 Z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <div />

          <button
            type="button"
            onClick={() => handleDirectionalMove(0, -1)}
            aria-label="Sola Yürü"
            className="maze-dpad-btn"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none">
              <path
                d="M6 12 L15 5 V19 Z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <div className="flex items-center justify-center">
            <span className="w-3.5 h-3.5 rounded-full bg-[#FFE28A] border border-[#E0A52A] shadow-inner" />
          </div>
          <button
            type="button"
            onClick={() => handleDirectionalMove(0, 1)}
            aria-label="Sağa Yürü"
            className="maze-dpad-btn"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none">
              <path
                d="M18 12 L9 5 V19 Z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div />
          <button
            type="button"
            onClick={() => handleDirectionalMove(1, 0)}
            aria-label="Aşağı Yürü"
            className="maze-dpad-btn"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none">
              <path
                d="M12 18 L5 9 H19 Z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <div />
        </div>
      </div>

      {/* Interactive Fairy-Tale Booklet Modal */}
      {isStoryOpen && (
        <RoomStoryBookletModal
          sceneId={mission.id || 'room-cleanup'}
          onClose={() => {
            soundEngine.stopNarration();
            soundEngine.stopStoryMusic();
            soundEngine.playPickup();
            setIsStoryOpen(false);
          }}
        />
      )}

      {/* CHILD-FRIENDLY VISUAL CELEBRATION MODAL */}
      {showVictoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18152E]/72 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs soft-3d-card bg-white border border-[#EDE1C8] p-6 text-center flex flex-col items-center animate-float-slow relative overflow-hidden">
            <div className="flex items-center justify-center gap-2.5 mb-1 z-10">
              <Star3DIcon className="w-9 h-9" />
              <Star3DIcon className="w-12 h-12" />
              <Star3DIcon className="w-9 h-9" />
            </div>

            <h3 className="z-10 text-[22px] font-bold text-[#3E2818] mt-1">Harikasın!</h3>
            <p className="z-10 text-[13.5px] font-semibold text-[#6F5842] mt-0.5">
              Oda labirentini tertemiz topladın!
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
              aria-label="Yakıtı Gemiye Gönder"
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
