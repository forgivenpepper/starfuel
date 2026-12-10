import React, { useState } from 'react';
import { GALAXIES, GalaxyConfig, GalaxyId } from '../data/galaxies';
import { GalaxyPortal } from './GalaxyPortal';
import { AlienCharacter, ZumiPose } from './illustrations/SpaceIllustrations';
import {
  FairySparkleStar,
  Rocket3DIcon,
  Star3DIcon,
  Storybook3DIcon,
} from './illustrations/StorybookIcons';
import { RoomStoryBookTrigger } from './RoomStoryBookletModal';
import { soundEngine } from '../utils/soundEngine';
import {
  playerRewardsStore,
  usePlayerRewards,
} from '../utils/playerRewardsStore';
import { spawnSparkleBurstAt } from '../utils/dragFlight';
import { StickerAlbumModal } from './StickerAlbumModal';
import { ColoringCornerModal } from './ColoringCornerModal';
import {
  getSceneBackgroundStyle,
  sceneLayoutStore,
  useSceneLayout,
} from '../utils/sceneLayoutStore';
import {
  CustomScenePropsLayer,
  SceneEditorCanvasOverlay,
} from './LevelDesignStudio';

export interface GalaxyZoomTarget {
  id: GalaxyId;
  x: number;
  y: number;
  glow: string;
  primary: string;
}

interface SpaceBaseScreenProps {
  alienName: string;
  shipName: string;
  fuel: number;
  maxFuel: number;
  completedMissionIds: string[];
  isCharging: boolean;
  lastAddedFuel: number;
  zoomingGalaxy?: GalaxyZoomTarget | null;
  zoomOutState?: { x: number; y: number; active: boolean } | null;
  onSelectGalaxy: (galaxy: GalaxyConfig, origin: { x: number; y: number }) => void;
  onOpenMap: (tab?: 'map' | 'story') => void;
  onLaunchFinaleFlight?: () => void;
  onResetGame: () => void;
  isEditMode?: boolean;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
}

const COSMOS_TWINKLES = [
  { x: 11, y: 14, size: 3, delay: '0s', dur: '2.8s' },
  { x: 48, y: 12, size: 2.5, delay: '0.9s', dur: '3.2s' },
  { x: 89, y: 16, size: 3.2, delay: '0.4s', dur: '2.5s' },
  { x: 8, y: 38, size: 2.2, delay: '1.3s', dur: '3.4s' },
  { x: 52, y: 37, size: 2.8, delay: '0.6s', dur: '2.9s' },
  { x: 92, y: 40, size: 2.4, delay: '1.6s', dur: '3.1s' },
  { x: 48, y: 60, size: 2.6, delay: '0.2s', dur: '2.7s' },
  { x: 86, y: 63, size: 2.2, delay: '1.1s', dur: '3.5s' },
];

const FUEL_PARTICLES = [
  { id: 1, startX: '-80px', startY: '220px', delay: '0s' },
  { id: 2, startX: '65px', startY: '240px', delay: '0.12s' },
  { id: 3, startX: '-35px', startY: '260px', delay: '0.24s' },
  { id: 4, startX: '45px', startY: '200px', delay: '0.36s' },
  { id: 5, startX: '0px', startY: '230px', delay: '0.48s' },
  { id: 6, startX: '-60px', startY: '190px', delay: '0.6s' },
];

/**
 * 3D Watercolor-Gouache Space Base Screen
 * Presents the 4 Swirling Storybook Galaxies (Ev İşleri, El Lezzeti, Çarşı & Sağlık, Masal & Gece)
 * floating above Zumi & Pırıltı-7 on the asteroid landing pad!
 */
export const SpaceBaseScreen: React.FC<SpaceBaseScreenProps> = ({
  fuel,
  maxFuel,
  completedMissionIds,
  isCharging,
  zoomingGalaxy = null,
  zoomOutState = null,
  onSelectGalaxy,
  onOpenMap,
  onLaunchFinaleFlight,
  onResetGame,
  isEditMode = false,
  selectedNodeId = null,
  onSelectNode,
}) => {
  const fuelPercent = Math.min(100, Math.round((fuel / maxFuel) * 100));
  const { getNode, sceneDef } = useSceneLayout('space-base');
  const bgVisual = getSceneBackgroundStyle(sceneDef.atmosphere);
  const zumiNode = getNode('zumi-base');
  const shipNode = getNode('ship-base');
  const rewards = usePlayerRewards();
  const [tapPose, setTapPose] = useState<ZumiPose | null>(null);
  const [zumiHeartPop, setZumiHeartPop] = useState<boolean>(false);
  const [rocketBoost, setRocketBoost] = useState<boolean>(false);
  const [wishStarCaught, setWishStarCaught] = useState<boolean>(false);
  const [isStickerModalOpen, setIsStickerModalOpen] = useState<boolean>(false);
  const [isColoringOpen, setIsColoringOpen] = useState<boolean>(false);
  const [dailyRewardBanner, setDailyRewardBanner] = useState<string | null>(null);

  const isDailyChestReady = playerRewardsStore.isDailyChestReady();

  // Compute live staggered galaxy nodes & identify first uncompleted class to softly invite kids
  const galaxyNodes = GALAXIES.map((g) => {
    const node = getNode(`portal-galaxy-${g.id}`);
    const levels = sceneLayoutStore.getScenesForGalaxy(g.id);
    const done = levels.filter((lvl) => completedMissionIds.includes(lvl.id)).length;
    return { galaxy: g, node, levels, done };
  });

  const recommendedGalaxyId =
    galaxyNodes.find((entry) => entry.levels.length > 0 && entry.done < entry.levels.length)
      ?.galaxy.id ?? null;

  // Build silky sweeping S-curve Milky-Way stream connecting all 4 class worlds down to Pırıltı-7
  const g0 = galaxyNodes[0].node;
  const g1 = galaxyNodes[1].node;
  const g2 = galaxyNodes[2].node;
  const g3 = galaxyNodes[3].node;
  const sx = (pct: number) => (pct / 100) * 400;
  const sy = (pct: number) => (pct / 100) * 680;
  const cosmicStreamPath = `M ${sx(g0.x)} ${sy(g0.y)} C ${sx(g0.x + 22)} ${sy(
    g0.y - 4
  )}, ${sx(g1.x - 18)} ${sy(g1.y - 5)}, ${sx(g1.x)} ${sy(g1.y)} C ${sx(
    g1.x + 10
  )} ${sy(g1.y + 13)}, ${sx(g2.x - 8)} ${sy(g2.y - 12)}, ${sx(g2.x)} ${sy(
    g2.y
  )} C ${sx(g2.x + 20)} ${sy(g2.y + 8)}, ${sx(g3.x - 18)} ${sy(g3.y - 6)}, ${sx(
    g3.x
  )} ${sy(g3.y)} C ${sx(g3.x + 4)} ${sy(g3.y + 11)}, ${sx(shipNode.x + 8)} ${sy(
    shipNode.y - 12
  )}, ${sx(shipNode.x)} ${sy(shipNode.y - 4)}`;

  const handleTapZumiVoice = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    spawnSparkleBurstAt(rect.left + rect.width / 2, rect.top + rect.height * 0.35, '#FFE07D');
    soundEngine.playSparkleAction();
    const playfulPoses: ZumiPose[] = ['hop', 'giggle', 'hero', 'peek'];
    setTapPose(playfulPoses[Math.floor(Math.random() * playfulPoses.length)]);
    setZumiHeartPop(true);
    setTimeout(() => setZumiHeartPop(false), 1100);
    setTimeout(() => setTapPose(null), 2400);
    if (fuelPercent >= 100) {
      soundEngine.speakTurkish(
        'Yaşasın! Yakıtımız tamamen doldu! Rokete dokun, Ev Gezegenime uçalım!'
      );
    } else {
      soundEngine.speakTurkish(
        'Merhaba! Ben Zumi! Ev İşleri, El Lezzeti, Çarşı ve Sağlık ya da Masal Galaksilerinden birine dokun, içindeki eğlenceli görevlerle yıldız yakıtı toplayalım!'
      );
    }
  };

  const handleTapRocket = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isEditMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sparkColor =
      rewards.equippedRocketTrail === 'rainbow'
        ? '#FF8FB6'
        : rewards.equippedRocketTrail === 'mint'
        ? '#6CE0B0'
        : '#FFE066';
    spawnSparkleBurstAt(rect.left + rect.width / 2, rect.bottom - 14, sparkColor);
    soundEngine.playSparkleAction();
    setRocketBoost(true);
    setTimeout(() => setRocketBoost(false), 900);

    if (fuelPercent >= 100 && onLaunchFinaleFlight) {
      setTimeout(() => onLaunchFinaleFlight(), 320);
    } else {
      soundEngine.speakTurkish(
        'Pırıltı Yedi hazır bekliyor! Galaksilerden biraz daha yıldız yakıtı toplayalım!'
      );
    }
  };

  const handleCatchWishStar = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (wishStarCaught) return;
    const rect = e.currentTarget.getBoundingClientRect();
    spawnSparkleBurstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, '#FFE066');
    soundEngine.playCorrectDrop(3);
    playerRewardsStore.addBonusStars(1);
    setWishStarCaught(true);
    setDailyRewardBanner('Dilek Yıldızı Yakalandı! +1 ★');
    setTimeout(() => setDailyRewardBanner(null), 1800);
    setTimeout(() => setWishStarCaught(false), 14000);
  };

  const handleOpenDailyChest = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!isDailyChestReady) {
      setIsStickerModalOpen(true);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    spawnSparkleBurstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, '#FFD55A');
    soundEngine.playMissionComplete();
    const res = playerRewardsStore.claimDailyChest();
    setDailyRewardBanner(`Günün Sürprizi: ${res.sticker.title}!`);
    soundEngine.speakTurkish(
      `Harika! Günün sürpriz sandığından ${res.sticker.title} çıkartması çıktı!`
    );
    setTimeout(() => setDailyRewardBanner(null), 2800);
  };

  const totalBridgeStars = 5;
  const litBridgeStars = Math.max(1, Math.round((fuelPercent / 100) * totalBridgeStars));

  const cameraOrigin = zoomingGalaxy
    ? `${zoomingGalaxy.x}% ${zoomingGalaxy.y}%`
    : zoomOutState
    ? `${zoomOutState.x}% ${zoomOutState.y}%`
    : '50% 42%';

  const cameraTransform = zoomingGalaxy
    ? 'translate3d(0,0,0) scale(2.85)'
    : zoomOutState && !zoomOutState.active
    ? 'translate3d(0,0,0) scale(1.78)'
    : 'translate3d(0,0,0) scale(1)';

  const cameraOpacity = zoomingGalaxy
    ? 0
    : zoomOutState && !zoomOutState.active
    ? 0
    : 1;

  const cameraTransition = zoomingGalaxy
    ? 'transform 720ms cubic-bezier(0.22, 1, 0.36, 1), opacity 480ms ease-in 180ms'
    : zoomOutState && !zoomOutState.active
    ? 'none'
    : 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease-out';

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden select-none">
      {/* GPU-Accelerated Camera Rig Layer: Silky zoom-in & zoom-out with zero stutter */}
      <div
        style={{
          transformOrigin: cameraOrigin,
          transform: cameraTransform,
          opacity: cameraOpacity,
          transition: cameraTransition,
          willChange: 'transform, opacity',
        }}
        className="relative flex-1 flex flex-col justify-between px-3.5 pb-3 pt-[60px] overflow-hidden"
      >
      {/* Pure Pale-Yellowish Fibrous Sketch Paper Map + Hand-Drawn Ink Meadow Island */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          backgroundColor: '#F2EAD4',
          backgroundImage: `url('/assets/sketch-paper-tile.jpg')`,
          backgroundSize: '340px 340px',
        }}
      >
        {/* Faint Graphite Notebook Margin, Compass Circles & Sketched Sky Doodles */}
        <svg
          viewBox="0 0 440 820"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 w-full h-full"
          fill="none"
        >
          <rect
            x="14"
            y="14"
            width="412"
            height="792"
            rx="16"
            stroke="#9E927D"
            strokeWidth="1.2"
            strokeDasharray="6 6"
            opacity="0.5"
          />
          <circle cx="220" cy="310" r="195" stroke="#A69A83" strokeWidth="1" strokeDasharray="4 6" opacity="0.45" />
          <circle cx="220" cy="310" r="115" stroke="#A69A83" strokeWidth="1" strokeDasharray="3 5" opacity="0.38" />
          {/* Little hand-drawn ink clouds */}
          <path
            d="M40 124 C34 124 29 119 31 113 C32 107 38 104 44 106 C48 97 60 95 68 101 C75 98 84 103 84 111 C90 112 93 119 88 124 Z"
            fill="#FAF5E6"
            stroke="#2B241D"
            strokeWidth="1.8"
          />
          <path
            d="M342 138 C336 138 332 133 334 127 C335 122 340 119 346 121 C350 113 361 111 368 117 C374 115 382 119 382 126 C388 127 390 134 386 138 Z"
            fill="#FAF5E6"
            stroke="#2B241D"
            strokeWidth="1.8"
          />
          {/* Hand-drawn tiny pencil stars */}
          {[
            { x: 186, y: 112 },
            { x: 258, y: 174 },
            { x: 96, y: 360 },
            { x: 356, y: 392 },
            { x: 214, y: 446 },
          ].map((s, i) => (
            <path
              key={i}
              transform={`translate(${s.x}, ${s.y}) scale(0.65)`}
              d="M0 -10 L2.8 -3 L10 -2 L4.6 2.8 L6 10 L0 6 L-6 10 L-4.6 2.8 L-10 -2 L-2.8 -3 Z"
              fill="#ECC15C"
              stroke="#2B241D"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          ))}
        </svg>

        {bgVisual.tintOpacity > 0 && (
          <div
            style={{
              backgroundColor: bgVisual.tintColor,
              opacity: bgVisual.tintOpacity * 0.45,
            }}
            className="absolute inset-0 pointer-events-none transition-all duration-300"
          />
        )}

        {/* Hand-Drawn Ink & Colored-Pencil Meadow Landing Hill for Zumi & Pırıltı-7 */}
        <svg
          viewBox="0 0 440 270"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[36%]"
          fill="none"
        >
          {/* Main Hand-Inked Sage Meadow Hilltop */}
          <path
            d="M-14 176 Q116 124 234 148 T454 144 L454 282 L-14 282 Z"
            fill="#B7C794"
            stroke="#2B241D"
            strokeWidth="2.6"
          />
          <path
            d="M-14 214 Q145 178 286 202 T454 196 L454 282 L-14 282 Z"
            fill="#9EB379"
            stroke="#2B241D"
            strokeWidth="2.4"
          />
          {/* Diagonal pencil cross-hatching along the hill */}
          <g stroke="#4E6136" strokeWidth="1.2" opacity="0.45">
            <path d="M24 226 L44 246 M58 220 L78 240 M94 216 L114 236 M322 222 L342 242 M360 218 L380 238" />
          </g>

          {/* Hand-Drawn Cream Sandstone Rocket Landing Pad */}
          <ellipse cx="282" cy="184" rx="86" ry="26" fill="#2B241D" opacity="0.14" />
          <ellipse
            cx="282"
            cy="180"
            rx="84"
            ry="25"
            fill="#F4E5BF"
            stroke="#2B241D"
            strokeWidth="2.4"
          />
          <ellipse
            cx="282"
            cy="180"
            rx="64"
            ry="17"
            stroke="#B94331"
            strokeWidth="2"
            strokeDasharray="7 6"
            opacity="0.75"
          />

          {/* Hand-Inked Meadow Daisies & Grass Tufts */}
          {[
            { x: 64, y: 168 },
            { x: 112, y: 196 },
            { x: 368, y: 170 },
          ].map((fl, idx) => (
            <g key={idx} transform={`translate(${fl.x}, ${fl.y})`}>
              <path d="M-5 8 L-2 0 M0 8 L0 -2 M5 8 L2 1" stroke="#2B241D" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="0" cy="-4" r="5" fill="#FAF5E6" stroke="#2B241D" strokeWidth="1.5" />
              <circle cx="0" cy="-4" r="2" fill="#ECC15C" />
            </g>
          ))}

          {/* Hand-Inked Cozy Star Lantern on Right */}
          <g transform="translate(366, 110)" stroke="#2B241D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="8" y="20" width="5" height="46" rx="2" fill="#C48F47" />
            <path d="M10.5 22 C10.5 10, 26 10, 26 20" stroke="#2B241D" strokeWidth="2.6" fill="none" />
            <rect x="20" y="20" width="12" height="15" rx="4" fill="#ECC15C" />
          </g>
        </svg>

        {/* Hand-Inked Doodle Stars Floating Across the Sketch Paper */}
        {COSMOS_TWINKLES.map((st, idx) => (
          <div
            key={idx}
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              width: `${st.size * 5.5}px`,
              height: `${st.size * 5.5}px`,
              animationDelay: st.delay,
              animationDuration: st.dur,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 orb-star-twinkle opacity-85"
          >
            <FairySparkleStar
              className="w-full h-full"
              tone={idx % 3 === 0 ? 'gold' : idx % 3 === 1 ? 'pearl' : 'mint'}
            />
          </div>
        ))}
      </div>

      {/* Hand-Drawn Dashed Ink S-Curve Trail Connecting All 4 Class Worlds on Sketch Paper */}
      <svg
        viewBox="0 0 400 680"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      >
        {/* Warm dry-marker highlight under-stroke */}
        <path
          d={cosmicStreamPath}
          stroke="#E6C987"
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          opacity="0.5"
        />
        {/* Hand-drawn charcoal ink dashed path */}
        <path
          d={cosmicStreamPath}
          stroke="#2B241D"
          strokeWidth="3"
          strokeDasharray="8 9"
          strokeLinecap="round"
          fill="none"
          className="galaxy-stream-flow"
          opacity="0.82"
        />
      </svg>

      {/* ============================================================
          CLEAN MINIMAL JOURNEY STRIP (Frosted White Pill + Story Trigger)
         ============================================================ */}
      <div className="relative z-20 flex items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onOpenMap('map');
          }}
          className="flex-1 soft-3d-pill bg-white/95 hover:bg-white active:scale-[0.99] border border-[#EAE4F8] px-3 py-1.5 flex items-center justify-between gap-2 transition"
          title="Zumi'nin Ev Yolculuğu Haritasını Aç"
        >
          <div className="flex items-center gap-1 shrink-0">
            <Rocket3DIcon className="w-5 h-5" />
          </div>

          <div className="flex-1 flex items-center justify-evenly px-1 relative">
            <div className="absolute inset-x-2 h-0.5 border-b-2 border-dashed border-[#DFD6F2]" />
            {Array.from({ length: totalBridgeStars }).map((_, idx) => {
              const isLit = idx < litBridgeStars;
              const isCurrentShipNode = idx === litBridgeStars - 1;
              return (
                <div
                  key={idx}
                  className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-500 ${
                    isCurrentShipNode
                      ? 'bg-[#FFE58A] border-2 border-[#E59D2C] scale-115 shadow-[0_0_10px_rgba(255,214,96,0.75)]'
                      : isLit
                      ? 'bg-[#FFF5CC] border border-[#EBC76E]'
                      : 'bg-[#F4F1FA] border border-[#E2DCF0]'
                  }`}
                >
                  {isLit ? (
                    <Star3DIcon className="w-3.5 h-3.5" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C8C0DB]" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="relative flex items-center gap-1 bg-[#EBFBF2] border border-[#ADE8C9] rounded-full px-2 py-0.5 shrink-0">
            <img
              src="/assets/sprites/welcome-planet-2d.png"
              alt="Ev Gezegeni"
              draggable={false}
              className="w-6 h-6 object-contain"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onOpenMap('story');
          }}
          aria-label="Zumi'nin Hikâyesini İzle ve Dinle"
          className="w-10 h-10 rounded-full bg-[#FFFDF7] hover:bg-[#FAF4E4] border-[2px] border-[#2B241D] shadow-[2px_3px_0_#2B241D] active:translate-y-0.5 flex items-center justify-center shrink-0 transition"
          title="Zumi'nin Hikâyesi"
        >
          <Storybook3DIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Flying Star Fuel Particles Animation when Charging */}
      {isCharging && (
        <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex justify-center">
          {FUEL_PARTICLES.map((p) => (
            <div
              key={p.id}
              className="w-9 h-9 flex items-center justify-center"
              style={
                {
                  '--start-x': p.startX,
                  '--start-y': p.startY,
                  animation: `fuel-particle 1.2s ease-in-out ${p.delay} infinite`,
                } as React.CSSProperties
              }
            >
              <Star3DIcon className="w-8 h-8" />
            </div>
          ))}
        </div>
      )}

      {/* ============================================================
          4 FLOWING 2.5D ILLUSTRATED CLASS WORLDS
          (Ev İşleri, El Lezzeti, Çarşı & Sağlık, Masal & Gece)
         ============================================================ */}
      {galaxyNodes.map(({ galaxy, node: gNode, levels: galaxyLevels, done: completedCount }, gIdx) => {
        const isTargetZooming = zoomingGalaxy?.id === galaxy.id;
        const isOtherWhileZooming = Boolean(zoomingGalaxy && zoomingGalaxy.id !== galaxy.id);

        return (
          <div
            key={galaxy.id}
            style={{
              left: `${gNode.x}%`,
              top: `${gNode.y}%`,
              transform: `translate(-50%, -50%) rotate(${gNode.rotation}deg) scale(${
                (gNode.size / 95) * (isTargetZooming ? 1.15 : 1)
              })`,
              opacity: isOtherWhileZooming ? 0.08 : 1,
              transition:
                'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 340ms ease-out',
            }}
            className={`absolute ${isTargetZooming ? 'z-30' : 'z-20'}`}
          >
            <GalaxyPortal
              galaxy={galaxy}
              completedCount={completedCount}
              totalCount={galaxyLevels.length}
              floatDelay={`${gIdx * -1.45}s`}
              isRecommended={recommendedGalaxyId === galaxy.id}
              onSelect={(g) => {
                if (isEditMode || zoomingGalaxy) return;
                onSelectGalaxy(g, { x: gNode.x, y: gNode.y });
              }}
            />
          </div>
        );
      })}

      <div className="flex-1" />

      {/* Interactive Tappable Floating Wish Star in Upper Sky */}
      {!wishStarCaught && !zoomingGalaxy && (
        <button
          type="button"
          onClick={handleCatchWishStar}
          style={{ left: '51%', top: '16.5%' }}
          className="absolute z-20 -translate-x-1/2 -translate-y-1/2 p-1.5 cursor-pointer focus:outline-none hover:scale-125 active:scale-90 transition-transform orb-star-twinkle"
          aria-label="Dilek Yıldızını Yakala"
          title="Dilek Yıldızına Dokun!"
        >
          <FairySparkleStar className="w-7 h-7 drop-shadow-[0_0_10px_rgba(255,228,120,0.95)]" tone="gold" />
        </button>
      )}

      {/* Subtle Floating Celebration Toast (Daily Chest / Wish Star) */}
      {dailyRewardBanner && (
        <div className="pointer-events-none absolute top-[106px] left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full bg-white/96 border-[2px] border-[#F0C85E] shadow-[0_10px_22px_rgba(62,42,118,0.24)] flex items-center gap-1.5 whitespace-nowrap animate-galaxy-levels-enter">
          <Star3DIcon className="w-4.5 h-4.5" />
          <span className="font-storybook text-[12.5px] font-extrabold text-[#4E3178]">
            {dailyRewardBanner}
          </span>
        </div>
      )}

      {/* Canonical Zumi Grounded Cleanly on Meadow Grass Beside Pırıltı-7 */}
      <button
        type="button"
        onClick={handleTapZumiVoice}
        style={{
          left: `${zumiNode.x}%`,
          top: `${zumiNode.y}%`,
          width: `${Math.round(zumiNode.size * 1.12)}px`,
          height: `${Math.round(zumiNode.size * 1.12)}px`,
          transform: `translate(-50%, -50%) rotate(${zumiNode.rotation}deg)`,
        }}
        className="absolute z-20 flex flex-col items-center justify-center focus:outline-none cursor-pointer hover:scale-105 active:scale-96 transition-transform duration-300 ease-out"
        title="Zumi'yi Sev ve Dinle"
      >
        {/* Grounded Warm Contact Shadow Directly Under Boots */}
        <div className="pointer-events-none absolute bottom-2 w-[62%] h-4 rounded-full bg-[#2A5834]/34 blur-[4px]" />
        {zumiHeartPop && (
          <span className="pointer-events-none absolute -top-2 right-2 z-30 text-[18px] animate-bounce">
            💛
          </span>
        )}
        <AlienCharacter
          mood={
            isCharging || fuelPercent >= 100
              ? 'cheering'
              : completedMissionIds.length > 0
              ? 'excited'
              : 'normal'
          }
          pose={tapPose ?? (isCharging || fuelPercent >= 100 ? 'hop' : 'wave')}
          className="w-full h-full relative z-10"
        />
      </button>

      {/* Ultra-Detailed 2.5D Illustrated Pırıltı-7 Rocket Grounded on Sandstone Pad (Interactive Boost & Launch!) */}
      <div
        style={{
          left: `${shipNode.x}%`,
          top: `${shipNode.y}%`,
          width: `${Math.round(shipNode.size * 1.08)}px`,
          height: `${Math.round(shipNode.size * 1.08)}px`,
          transform: `translate(-50%, -50%) rotate(${shipNode.rotation}deg)`,
        }}
        className="absolute z-20 flex flex-col items-center justify-center"
      >
        {(isCharging || rocketBoost) && (
          <div
            className="pointer-events-none absolute inset-0 rounded-full blur-2xl animate-pulse"
            style={{
              background:
                rewards.equippedRocketTrail === 'rainbow'
                  ? 'radial-gradient(circle, rgba(255,143,182,0.65), rgba(124,229,178,0.55), transparent)'
                  : rewards.equippedRocketTrail === 'mint'
                  ? 'rgba(116, 238, 194, 0.65)'
                  : 'rgba(255, 226, 138, 0.65)',
            }}
          />
        )}
        <div className="pointer-events-none absolute bottom-2.5 w-[68%] h-4 rounded-full bg-[#684C24]/28 blur-[4px]" />
        <button
          type="button"
          onClick={handleTapRocket}
          className={`relative z-10 w-full h-full flex items-center justify-center focus:outline-none cursor-pointer transition-transform duration-300 ${
            rocketBoost ? '-translate-y-4 scale-108' : 'hover:scale-104 active:scale-96'
          }`}
          title={fuelPercent >= 100 ? 'Ev Gezegenine Uç!' : 'Pırıltı-7 Motorunu Çalıştır'}
        >
          <img
            src="/assets/sprites/welcome-rocket-2d.png?v=4"
            alt="Pırıltı-7 Uzay Gemisi"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_12px_16px_rgba(44,36,102,0.26)] zumi-pose-float"
          />
        </button>

        {fuelPercent >= 100 && onLaunchFinaleFlight && (
          <button
            type="button"
            onClick={onLaunchFinaleFlight}
            className="absolute -top-4 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1 rounded-full bg-[#ECC15C] border-[2.5px] border-[#2B241D] text-[12px] font-extrabold text-[#2B241D] shadow-[2px_3px_0_#2B241D] whitespace-nowrap animate-bounce cursor-pointer"
          >
            Eve Uç!
          </button>
        )}

        {fuelPercent > 20 && (
          <button
            type="button"
            onClick={onResetGame}
            aria-label="Yeniden Başlat"
            className="absolute -bottom-1 right-1 z-20 w-8 h-8 rounded-full bg-[#FFFDF7] border-[2px] border-[#2B241D] shadow-[2px_2px_0_#2B241D] text-[#2B241D] flex items-center justify-center active:scale-95"
            title="Baştan Oyna"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
        )}
      </div>

      {/* Compact Floating Hand-Inked Sketchbook Toy Dock: Album, Coloring, Surprise */}
      <div className="relative z-30 flex items-center justify-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            setIsStickerModalOpen(true);
          }}
          className="relative px-3.5 py-1.5 rounded-full bg-[#FFFDF7] hover:bg-[#FAF4E4] active:translate-y-0.5 border-[2.5px] border-[#2B241D] shadow-[2.5px_3px_0_#2B241D] flex items-center gap-1.5 text-[13px] font-extrabold text-[#2B241D] transition cursor-pointer"
        >
          <Star3DIcon className="w-4 h-4" />
          <span>Albüm &amp; Dolap</span>
          {rewards.unseenStickerCount > 0 && (
            <span className="absolute -top-1.5 -right-1 w-5 h-5 rounded-full bg-[#B94331] border-[1.5px] border-[#2B241D] text-[#FFFDF7] text-[10px] font-black flex items-center justify-center animate-bounce">
              {rewards.unseenStickerCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            setIsColoringOpen(true);
          }}
          className="px-3.5 py-1.5 rounded-full bg-[#FFFDF7] hover:bg-[#FAF4E4] active:translate-y-0.5 border-[2.5px] border-[#2B241D] shadow-[2.5px_3px_0_#2B241D] flex items-center gap-1.5 text-[13px] font-extrabold text-[#2B241D] transition cursor-pointer"
        >
          <svg viewBox="0 0 20 20" className="w-4 h-4 text-[#B94331]" fill="none">
            <path
              d="M14.5 3.5 L16.5 5.5 L7.5 14.5 L4 16 L5.5 12.5 Z"
              fill="currentColor"
              stroke="#2B241D"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
          <span>Boyama</span>
        </button>

        {isDailyChestReady && (
          <button
            type="button"
            onClick={handleOpenDailyChest}
            className="px-3.5 py-1.5 rounded-full bg-[#ECC15C] hover:brightness-105 active:translate-y-0.5 border-[2.5px] border-[#2B241D] shadow-[2.5px_3px_0_#2B241D] flex items-center gap-1 text-[13px] font-extrabold text-[#2B241D] animate-gentle-bob transition cursor-pointer"
          >
            <Star3DIcon className="w-4 h-4" />
            <span>Sürpriz</span>
          </button>
        )}
      </div>

      {/* Sticker Album & Zumi Wardrobe Modal */}
      {isStickerModalOpen && (
        <StickerAlbumModal onClose={() => setIsStickerModalOpen(false)} />
      )}

      {/* Calm Finger-Painting Coloring Corner Modal */}
      {isColoringOpen && (
        <ColoringCornerModal onClose={() => setIsColoringOpen(false)} />
      )}

      {/* Interactive Space Base Fairy-Tale Book */}
      <RoomStoryBookTrigger sceneId="space-base" isEditMode={isEditMode} />

      {/* Extra Custom Storybook Props Added in Level Editor */}
      <CustomScenePropsLayer sceneId="space-base" isEditMode={isEditMode} />

      {/* Direct Canvas Drag & Resize Overlay when Edit Mode is Active */}
      {isEditMode && onSelectNode && (
        <SceneEditorCanvasOverlay
          sceneId="space-base"
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
      )}
      </div>

      {/* Luminous Starlight Warp Ring & Nebula Glow Overlay during Galaxy Zoom-In */}
      {zoomingGalaxy && (
        <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          <div
            style={{
              left: `${zoomingGalaxy.x}%`,
              top: `${zoomingGalaxy.y}%`,
              background: `radial-gradient(circle, #FFFDF7 0%, ${zoomingGalaxy.primary} 35%, ${zoomingGalaxy.glow} 65%, transparent 100%)`,
            }}
            className="absolute w-44 h-44 rounded-full animate-galaxy-warp-flash"
          />
          <div
            style={{
              left: `${zoomingGalaxy.x}%`,
              top: `${zoomingGalaxy.y}%`,
              borderColor: zoomingGalaxy.primary,
            }}
            className="absolute w-48 h-48 rounded-full border-[5px] border-dashed animate-galaxy-star-ring"
          />
        </div>
      )}
    </div>
  );
};
