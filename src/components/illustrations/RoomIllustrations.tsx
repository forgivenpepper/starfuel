import React from 'react';
import { DropZoneCategory, ItemIconId } from '../../types/game';

interface DropZoneIllustrationProps {
  category: DropZoneCategory;
  isHighlighted?: boolean;
  placedCount?: number;
  className?: string;
}

const DROP_ZONE_SPRITES: Record<DropZoneCategory, { src: string; alt: string }> = {
  laundry: {
    src: '/assets/sprites/laundry.png',
    alt: 'Hasır Çamaşır Sepeti',
  },
  bookshelf: {
    src: '/assets/sprites/bookshelf.png',
    alt: 'Ahşap Kitaplık ve Oyuncak Rafı',
  },
  trash: {
    src: '/assets/sprites/trash.png',
    alt: 'Pedallı Çöp Kutusu',
  },
};

/**
 * Classic Realistic Children's Picture-Book Target Furniture Illustrations:
 * - laundry: Hand-painted woven wicker laundry hamper with pink knit sweater sleeve
 * - bookshelf: Hand-painted warm oak wooden nursery bookcase with storybooks & potted plant
 * - trash: Hand-painted vintage mint-green enamel pedal bin with brass handle
 */
export const DropZoneIllustration: React.FC<DropZoneIllustrationProps> = ({
  category,
  isHighlighted = false,
  placedCount = 0,
  className = 'w-20 h-20',
}) => {
  const sprite = DROP_ZONE_SPRITES[category];

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      {isHighlighted && (
        <div className="pointer-events-none absolute inset-1 rounded-full bg-[#FFE28A]/60 blur-md animate-pulse" />
      )}
      <img
        src={sprite.src}
        alt={sprite.alt}
        draggable={false}
        className={`w-full h-full object-contain transition-transform duration-300 ${
          isHighlighted
            ? 'scale-110 drop-shadow-[0_8px_14px_rgba(245,190,88,0.75)]'
            : 'drop-shadow-[0_7px_10px_rgba(42,26,16,0.38)]'
        }`}
      />
      {placedCount > 0 && (
        <div className="pointer-events-none absolute -top-1 -left-1 px-1.5 py-0.5 rounded-full bg-[#FFF9ED] border border-[#D4A052] text-[10px] font-black text-[#5C3D1E] shadow-sm">
          +{placedCount}
        </div>
      )}
    </div>
  );
};

interface RoomItemIllustrationProps {
  iconId: ItemIconId;
  className?: string;
}

const ROOM_ITEM_SPRITES: Record<ItemIconId, { src: string; alt: string }> = {
  'striped-sock': {
    src: '/assets/sprites/striped-sock.png',
    alt: 'Çizgili Yün Çorap',
  },
  'space-tshirt': {
    src: '/assets/sprites/space-tshirt.png',
    alt: 'Uzaylı Tişört',
  },
  storybook: {
    src: '/assets/sprites/storybook.png',
    alt: 'Masal Kitabı',
  },
  'toy-rocket': {
    src: '/assets/sprites/toy-rocket.png',
    alt: 'Ahşap Oyuncak Roket',
  },
  'teddy-bear': {
    src: '/assets/sprites/teddy-bear.png',
    alt: 'Peluş Oyuncak Ayı',
  },
  'banana-peel': {
    src: '/assets/sprites/banana-peel.png',
    alt: 'Muz Kabuğu',
  },
  'crumpled-paper': {
    src: '/assets/sprites/crumpled-paper.png',
    alt: 'Buruşuk Resim Kağıdı',
  },
  'juice-box': {
    src: '/assets/sprites/juice-box.png',
    alt: 'Boş Meyve Suyu Kutusu',
  },
};

/**
 * Classic Realistic Children's Picture-Book Bedroom Item Illustrations
 * Hand-painted watercolor, gouache, and colored-pencil cutouts.
 */
export const RoomItemIllustration: React.FC<RoomItemIllustrationProps> = ({
  iconId,
  className = 'w-14 h-14',
}) => {
  const sprite = ROOM_ITEM_SPRITES[iconId];

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      <img
        src={sprite.src}
        alt={sprite.alt}
        draggable={false}
        className="w-full h-full object-contain drop-shadow-[0_6px_9px_rgba(38,24,14,0.42)]"
      />
    </div>
  );
};
