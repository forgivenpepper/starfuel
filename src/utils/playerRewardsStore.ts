import { useEffect, useState } from 'react';

export type ZumiAccessoryId = 'none' | 'chef-hat' | 'star-crown' | 'space-goggles' | 'sleep-cap';
export type RocketTrailId = 'gold' | 'rainbow' | 'mint';

export interface StickerDefinition {
  id: string;
  title: string;
  sprite: string;
  badgeColor: string;
  unlockHint: string;
}

export interface PlacedSticker {
  uid: string;
  stickerId: string;
  /** Position in percentage on the free-decorate sticker board (10 - 90) */
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

export interface ZumiAccessoryOption {
  id: ZumiAccessoryId;
  label: string;
  unlockRequirement: number; // total stickers needed
  accent: string;
}

export interface RocketTrailOption {
  id: RocketTrailId;
  label: string;
  unlockRequirement: number;
  previewGrad: string;
}

export const STICKER_CATALOG: StickerDefinition[] = [
  {
    id: 'sticker-teddy',
    title: 'Peluş Ayıcık',
    sprite: '/assets/sprites/teddy-bear.png',
    badgeColor: '#FDE8EF',
    unlockHint: 'Oda Toplama',
  },
  {
    id: 'sticker-cat',
    title: 'Turuncu Kedicik',
    sprite: '/assets/sprites/ginger-cat.png',
    badgeColor: '#FFF0E0',
    unlockHint: 'Uyku & Dostluk',
  },
  {
    id: 'sticker-rocket',
    title: 'Pırıltı-7 Roketi',
    sprite: '/assets/sprites/welcome-rocket-2d.png?v=4',
    badgeColor: '#EDE8FF',
    unlockHint: 'Uzay Yolcusu',
  },
  {
    id: 'sticker-lamp',
    title: 'Mantar Lamba',
    sprite: '/assets/sprites/mushroom-lamp.png',
    badgeColor: '#FFF4DA',
    unlockHint: 'Gece Işığı',
  },
  {
    id: 'sticker-book',
    title: 'Sihirli Masal',
    sprite: '/assets/sprites/storybook.png',
    badgeColor: '#F2E8FF',
    unlockHint: 'Masal Kahramanı',
  },
  {
    id: 'sticker-egg',
    title: 'Minik Şef Tavası',
    sprite: '/assets/sprites/skillet-egg.png',
    badgeColor: '#FFF5DC',
    unlockHint: 'Kahvaltı Şefi',
  },
  {
    id: 'sticker-apple',
    title: 'Kırmızı Elma',
    sprite: '/assets/sprites/apple.png',
    badgeColor: '#FFE8EC',
    unlockHint: 'Sağlıklı Beslenme',
  },
  {
    id: 'sticker-milk',
    title: 'Taze Süt',
    sprite: '/assets/sprites/milk-1.png',
    badgeColor: '#E8F7FF',
    unlockHint: 'Mandıra Yıldızı',
  },
  {
    id: 'sticker-bread',
    title: 'Sıcak Köy Ekmeği',
    sprite: '/assets/sprites/bread.png',
    badgeColor: '#FFF0D8',
    unlockHint: 'Fırın Ustası',
  },
  {
    id: 'sticker-pillow',
    title: 'Bulut Yastık',
    sprite: '/assets/sprites/pillow-blanket.png',
    badgeColor: '#EDF6FF',
    unlockHint: 'Düzenli Oda',
  },
  {
    id: 'sticker-tshirt',
    title: 'Uzay Tişörtü',
    sprite: '/assets/sprites/space-tshirt.png',
    badgeColor: '#EAFBF2',
    unlockHint: 'Çamaşır Kahramanı',
  },
  {
    id: 'sticker-planet',
    title: 'Zumi Gezegeni',
    sprite: '/assets/sprites/welcome-planet-2d.png',
    badgeColor: '#E6FBF0',
    unlockHint: 'Galaksi Kâşifi',
  },
];

export const ZUMI_ACCESSORIES: ZumiAccessoryOption[] = [
  { id: 'none', label: 'Doğal Zumi', unlockRequirement: 0, accent: '#9B85E8' },
  { id: 'star-crown', label: 'Yıldız Tacı', unlockRequirement: 1, accent: '#F4B426' },
  { id: 'chef-hat', label: 'Şef Şapkası', unlockRequirement: 2, accent: '#FF9858' },
  { id: 'space-goggles', label: 'Uzay Gözlüğü', unlockRequirement: 3, accent: '#48B8E8' },
  { id: 'sleep-cap', label: 'Uyku Beresi', unlockRequirement: 4, accent: '#B87CF6' },
];

export const ROCKET_TRAILS: RocketTrailOption[] = [
  {
    id: 'gold',
    label: 'Altın Yıldız',
    unlockRequirement: 0,
    previewGrad: 'linear-gradient(90deg, #FFE47A, #F6A623)',
  },
  {
    id: 'mint',
    label: 'Nane Kuyruklu',
    unlockRequirement: 2,
    previewGrad: 'linear-gradient(90deg, #8CF5D2, #36C296)',
  },
  {
    id: 'rainbow',
    label: 'Gökkuşağı İzi',
    unlockRequirement: 3,
    previewGrad: 'linear-gradient(90deg, #FF8FB1, #FFE066, #7CE5B2, #85C7FF)',
  },
];

export interface PlayerRewardsState {
  unlockedStickerIds: string[];
  placedStickers: PlacedSticker[];
  boardSceneId: 'meadow' | 'bedroom' | 'cosmos';
  equippedAccessory: ZumiAccessoryId;
  equippedRocketTrail: RocketTrailId;
  bonusStars: number;
  lastDailyChestDate: string | null;
  unseenStickerCount: number;
}

const STORAGE_KEY = 'yildiz_yakiti_rewards_v1';

const DEFAULT_STATE: PlayerRewardsState = {
  unlockedStickerIds: ['sticker-rocket'],
  placedStickers: [
    {
      uid: 'init-1',
      stickerId: 'sticker-rocket',
      x: 50,
      y: 48,
      scale: 1,
      rotation: -6,
    },
  ],
  boardSceneId: 'cosmos',
  equippedAccessory: 'none',
  equippedRocketTrail: 'gold',
  bonusStars: 0,
  lastDailyChestDate: null,
  unseenStickerCount: 0,
};

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

type Listener = () => void;

class PlayerRewardsStore {
  private state: PlayerRewardsState = DEFAULT_STATE;
  private listeners = new Set<Listener>();

  constructor() {
    this.load();
  }

  private load() {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PlayerRewardsState>;
        this.state = {
          ...DEFAULT_STATE,
          ...parsed,
          unlockedStickerIds: Array.isArray(parsed.unlockedStickerIds)
            ? parsed.unlockedStickerIds
            : DEFAULT_STATE.unlockedStickerIds,
          placedStickers: Array.isArray(parsed.placedStickers)
            ? parsed.placedStickers
            : DEFAULT_STATE.placedStickers,
        };
      }
    } catch {
      this.state = DEFAULT_STATE;
    }
  }

  private save() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore quota error
    }
  }

  private emit() {
    this.save();
    this.listeners.forEach((fn) => fn());
  }

  public getState(): PlayerRewardsState {
    return this.state;
  }

  public subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public unlockRandomNewSticker(): StickerDefinition {
    const locked = STICKER_CATALOG.filter(
      (s) => !this.state.unlockedStickerIds.includes(s.id)
    );
    const chosen =
      locked.length > 0
        ? locked[Math.floor(Math.random() * locked.length)]
        : STICKER_CATALOG[Math.floor(Math.random() * STICKER_CATALOG.length)];

    const isNew = !this.state.unlockedStickerIds.includes(chosen.id);
    this.state = {
      ...this.state,
      unlockedStickerIds: isNew
        ? [...this.state.unlockedStickerIds, chosen.id]
        : this.state.unlockedStickerIds,
      unseenStickerCount: isNew
        ? this.state.unseenStickerCount + 1
        : this.state.unseenStickerCount,
    };
    this.emit();
    return chosen;
  }

  public isDailyChestReady(): boolean {
    return this.state.lastDailyChestDate !== getTodayKey();
  }

  public claimDailyChest(): { sticker: StickerDefinition; bonusStars: number } {
    const sticker = this.unlockRandomNewSticker();
    this.state = {
      ...this.state,
      lastDailyChestDate: getTodayKey(),
      bonusStars: this.state.bonusStars + 5,
    };
    this.emit();
    return { sticker, bonusStars: 5 };
  }

  public addBonusStars(amount: number) {
    this.state = {
      ...this.state,
      bonusStars: this.state.bonusStars + amount,
    };
    this.emit();
  }

  public markStickersSeen() {
    if (this.state.unseenStickerCount === 0) return;
    this.state = { ...this.state, unseenStickerCount: 0 };
    this.emit();
  }

  public equipAccessory(id: ZumiAccessoryId) {
    this.state = { ...this.state, equippedAccessory: id };
    this.emit();
  }

  public equipRocketTrail(id: RocketTrailId) {
    this.state = { ...this.state, equippedRocketTrail: id };
    this.emit();
  }

  public setBoardScene(scene: 'meadow' | 'bedroom' | 'cosmos') {
    this.state = { ...this.state, boardSceneId: scene };
    this.emit();
  }

  public placeStickerOnBoard(stickerId: string, x?: number, y?: number) {
    const px = x ?? Math.round(22 + Math.random() * 56);
    const py = y ?? Math.round(22 + Math.random() * 54);
    const rot = Math.round(-12 + Math.random() * 24);
    const next: PlacedSticker = {
      uid: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      stickerId,
      x: px,
      y: py,
      scale: 1,
      rotation: rot,
    };
    this.state = {
      ...this.state,
      placedStickers: [...this.state.placedStickers.slice(-17), next],
    };
    this.emit();
  }

  public movePlacedSticker(uid: string, x: number, y: number) {
    this.state = {
      ...this.state,
      placedStickers: this.state.placedStickers.map((p) =>
        p.uid === uid
          ? {
              ...p,
              x: Math.min(92, Math.max(8, x)),
              y: Math.min(90, Math.max(10, y)),
            }
          : p
      ),
    };
    this.emit();
  }

  public removePlacedSticker(uid: string) {
    this.state = {
      ...this.state,
      placedStickers: this.state.placedStickers.filter((p) => p.uid !== uid),
    };
    this.emit();
  }

  public clearBoard() {
    this.state = {
      ...this.state,
      placedStickers: [],
    };
    this.emit();
  }
}

export const playerRewardsStore = new PlayerRewardsStore();

export function usePlayerRewards(): PlayerRewardsState {
  const [state, setState] = useState<PlayerRewardsState>(() =>
    playerRewardsStore.getState()
  );

  useEffect(() => {
    return playerRewardsStore.subscribe(() => {
      setState(playerRewardsStore.getState());
    });
  }, []);

  return state;
}
