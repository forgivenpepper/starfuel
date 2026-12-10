import React from 'react';

interface IconProps {
  className?: string;
}

const ink = '#2B241D';

/**
 * Children's Hand-Drawn Sketchbook Icon Library
 * Crisp charcoal-brown ink outlines (#2B241D), warm ochre/terracotta/sage marker fills,
 * and delicate pencil cross-hatch shading directly matching our pale-yellow sketch paper.
 */

/** Hand-Drawn Ink & Ochre Colored-Pencil Star */
export const Star3DIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className}>
    {/* Soft Pencil Offset Cast Shadow */}
    <path
      d="M23.5 6 L28.8 15.5 L39.5 17.2 L31.8 24.8 L33.6 35.5 L23.5 30.3 L13.4 35.5 L15.2 24.8 L7.5 17.2 L18.2 15.5 Z"
      fill="#2B241D"
      opacity="0.16"
    />
    {/* Hand-Inked Ochre Star Body */}
    <path
      d="M22 4.5 L27.5 14.3 L38.3 15.9 L30.4 23.6 L32.2 34.4 L22 29.2 L11.8 34.4 L13.6 23.6 L5.7 15.9 L16.5 14.3 Z"
      fill="#ECC15C"
      stroke="#2B241D"
      strokeWidth="2.4"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    {/* Hand-Drawn Diagonal Pencil Hatching inside lower-right side */}
    <path
      d="M25.5 19 L30 22 M23.5 23 L29.5 27 M22 27.5 L26 30"
      stroke="#9C6B1E"
      strokeWidth="1.4"
      strokeLinecap="round"
      opacity="0.6"
    />
    {/* Crisp Little Dry-Highlight Stroke */}
    <path
      d="M19.8 11.5 L17.6 15.6"
      stroke="#FFF7DF"
      strokeWidth="2.1"
      strokeLinecap="round"
      opacity="0.9"
    />
  </svg>
);

/** Hand-Drawn Unfilled Pencil-Outline Star Slot */
export const StarSlotEmptyIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className}>
    <path
      d="M22 5.5 L27.3 14.9 L37.6 16.4 L30.1 23.7 L31.8 34 L22 29 L12.2 34 L13.9 23.7 L6.4 16.4 L16.7 14.9 Z"
      fill="#EAE2CD"
      stroke="#7E7260"
      strokeWidth="2.2"
      strokeDasharray="3.5 2.5"
      strokeLinejoin="round"
    />
  </svg>
);

/** Hand-Inked 4-Point Sketchbook Doodle Star */
export const FairySparkleStar: React.FC<{
  className?: string;
  tone?: 'gold' | 'pearl' | 'mint';
}> = ({ className = 'w-5 h-5', tone = 'gold' }) => {
  const fill =
    tone === 'gold'
      ? '#ECC15C'
      : tone === 'mint'
      ? '#8FB373'
      : '#F6EED9';

  return (
    <svg viewBox="0 0 32 32" fill="none" className={className}>
      <path
        d="M16 3 C17 10.5 18.8 13.2 29 16 C18.8 18.8 17 21.5 16 29 C15 21.5 13.2 18.8 3 16 C13.2 13.2 15 10.5 16 3 Z"
        fill={fill}
        stroke="#2B241D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/** Miniature Pırıltı-7 Rocket Storybook Illustration Icon */
export const Rocket3DIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <img
    src="/assets/sprites/pirilti-spaceship.png"
    alt="Pırıltı-7 Roketi"
    draggable={false}
    className={`object-contain select-none drop-shadow-sm ${className}`}
  />
);

/** Zumi's Home Planet Storybook Illustration Icon */
export const HomePlanet3DIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <img
    src="/assets/sprites/zumi-home-planet.png"
    alt="Zumi-Yuvası Gezegeni"
    draggable={false}
    className={`object-contain select-none drop-shadow-sm ${className}`}
  />
);

/** Open Fairy-Tale Storybook Illustration Icon */
export const Storybook3DIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <img
    src="/assets/sprites/storybook.png"
    alt="Masal Kitabı"
    draggable={false}
    className={`object-contain select-none drop-shadow-sm ${className}`}
  />
);

/** Rolled Star-Map Scroll Icon */
export const Map3DIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className}>
    <path
      d="M6 10 L16 7 L28 10 L38 7 L38 33 L28 36 L16 33 L6 36 Z"
      fill="#FFF9EB"
      stroke={ink}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <line x1="16" y1="7" x2="16" y2="33" stroke="#D9B882" strokeWidth="1.6" />
    <line x1="28" y1="10" x2="28" y2="36" stroke="#D9B882" strokeWidth="1.6" />
    <path
      d="M11 27 Q22 22 31 15"
      stroke="#E56E84"
      strokeWidth="2.4"
      strokeDasharray="3 3"
      strokeLinecap="round"
      fill="none"
    />
    <circle cx="31" cy="15" r="4" fill="#68C496" stroke={ink} strokeWidth="1.6" />
  </svg>
);

/** Golden Reception / Checkout Counter Bell */
export const Bell3DIcon: React.FC<{ isRinging?: boolean; className?: string }> = ({
  isRinging = false,
  className = 'w-12 h-12',
}) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <defs>
      <radialGradient id="bellDome3D" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FFFDF5" />
        <stop offset="35%" stopColor="#FFE484" />
        <stop offset="78%" stopColor="#E5A232" />
        <stop offset="100%" stopColor="#A86B14" />
      </radialGradient>
    </defs>
    {isRinging && (
      <g stroke="#E59838" strokeWidth="2.4" strokeLinecap="round">
        <path d="M10 26 A 14 14 0 0 1 16 14" fill="none" />
        <path d="M54 26 A 14 14 0 0 0 48 14" fill="none" />
      </g>
    )}
    <line x1="32" y1="12" x2="32" y2="20" stroke={ink} strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="32" cy="12" rx="6" ry="3" fill="#FFE07D" stroke={ink} strokeWidth="2" />
    <path
      d="M12 44 C12 24, 52 24, 52 44 Z"
      fill="url(#bellDome3D)"
      stroke={ink}
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path d="M20 34 A 12 12 0 0 1 30 26" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.85" fill="none" />
    <rect x="8" y="44" width="48" height="7" rx="3.5" fill="#5E4638" stroke={ink} strokeWidth="2.2" />
  </svg>
);

/** Fluffy Cloud Pillow & Patchwork Quilt Storybook Illustration Icon */
export const Bed3DIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <img
    src="/assets/sprites/pillow-blanket.png"
    alt="Bulut Yastık ve Yorgan"
    draggable={false}
    className={`object-contain select-none drop-shadow-sm ${className}`}
  />
);

/** Sparkle Dust / Feather Brush Icon */
export const SparkleBrush3DIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className}>
    <circle cx="16" cy="24" r="8" fill="#E4F6FA" stroke="#76B4CC" strokeWidth="1.8" />
    <circle cx="14" cy="22" r="2.5" fill="#FFFFFF" />
    <circle cx="27" cy="27" r="6" fill="#FCE8F0" stroke="#D97E95" strokeWidth="1.8" />
    <circle cx="25.5" cy="25.5" r="1.8" fill="#FFFFFF" />
    <path
      d="M28 7 L30 12.5 L35.5 14.5 L30 16.5 L28 22 L26 16.5 L20.5 14.5 L26 12.5 Z"
      fill="#FFE07D"
      stroke={ink}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

/** Golden Padlock Icon */
export const Padlock3DIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className}>
    <path
      d="M11 16 V11 A7 7 0 0 1 25 11 V16"
      stroke="#FFE07D"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M11 16 V11 A7 7 0 0 1 25 11 V16"
      stroke={ink}
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <rect x="7" y="15" width="22" height="16" rx="5" fill="#FAD066" stroke={ink} strokeWidth="2.2" />
    <circle cx="18" cy="22" r="2.5" fill={ink} />
    <line x1="18" y1="23" x2="18" y2="27" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/** Sound / Speaker Wave Icon */
export const Speaker3DIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className}>
    <path
      d="M15 7 L8 12 H4 V20 H8 L15 25 Z"
      fill="#FAD066"
      stroke={ink}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path d="M20 11 A 6 6 0 0 1 20 21" stroke="#3A8E6B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M24 7 A 11 11 0 0 1 24 25" stroke="#3A8E6B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
  </svg>
);

/** Glowing Heart Icon */
export const Heart3DIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className}>
    <path
      d="M18 30 C18 30, 5 21, 5 12 C5 7.5, 9 4.5, 13 4.5 C15.8 4.5, 18 6.5, 18 8.5 C18 6.5, 20.2 4.5, 23 4.5 C27 4.5, 31 7.5, 31 12 C31 21, 18 30, 18 30 Z"
      fill="#7ED9A6"
      stroke={ink}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <circle cx="11.5" cy="10.5" r="2" fill="#FFFFFF" opacity="0.85" />
  </svg>
);

/** Brass Telescope Icon */
export const Telescope3DIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className}>
    <line x1="22" y1="22" x2="14" y2="38" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
    <line x1="22" y1="22" x2="30" y2="38" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
    <g transform="rotate(-24 22 18)">
      <rect x="6" y="12" width="30" height="10" rx="3" fill="#FAD066" stroke={ink} strokeWidth="2.2" />
      <rect x="32" y="10" width="6" height="14" rx="2" fill="#8CE8D8" stroke={ink} strokeWidth="2" />
      <rect x="4" y="14" width="5" height="6" rx="1.5" fill="#E87A90" stroke={ink} strokeWidth="1.8" />
    </g>
  </svg>
);

/** Breakfast Plate Storybook Illustration Icon */
export const Plate3DIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <img
    src="/assets/sprites/cheese-olives.png"
    alt="Kahvaltı Tabağı"
    draggable={false}
    className={`object-contain select-none drop-shadow-sm ${className}`}
  />
);
