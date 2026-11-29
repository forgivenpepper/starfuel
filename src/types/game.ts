export type DropZoneCategory = 'laundry' | 'bookshelf' | 'trash';

export type ItemIconId =
  | 'striped-sock'
  | 'space-tshirt'
  | 'storybook'
  | 'toy-rocket'
  | 'teddy-bear'
  | 'banana-peel'
  | 'crumpled-paper'
  | 'juice-box';

export interface RoomItemData {
  id: string;
  name: string;
  category: DropZoneCategory;
  iconId: ItemIconId;
  points: number;
  /** Initial position in percentage inside the messy floor play area (0-100) */
  initialX: number;
  initialY: number;
  rotation: number;
  gentleHint: string;
}

export interface DropZoneData {
  id: DropZoneCategory;
  title: string;
  subtitle: string;
  accentColor: string;
  bgGradient: string;
  borderColor: string;
  acceptLabel: string;
}

export interface MissionConfig {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  type: 'sorting-room' | 'grocery-milk' | 'breakfast-prep';
  unlocked: boolean;
  badgeText?: string;
  fuelReward: number;
  portalTheme: {
    primary: string;
    secondary: string;
    glow: string;
    ringColor: string;
  };
  position: {
    x: number;
    y: number;
  };
  introSpeech: string;
  completionSpeech: string;
  dropZones: DropZoneData[];
  items: RoomItemData[];
}

export interface MissionDatabase {
  alienName: string;
  shipName: string;
  maxFuel: number;
  initialFuel: number;
  missions: MissionConfig[];
}
