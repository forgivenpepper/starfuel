import React from 'react';

interface IconProps {
  className?: string;
}

const ink = '#3A2E3F';

/**
 * Comprehensive AAA 3D Volumetric Watercolor-Clay Storybook Icon Library
 * Every icon is hand-crafted with multi-stop 3D spherical/cylindrical gradients,
 * specular highlights, and warm sepia ink contours — zero flat system emojis anywhere.
 */

/** 3D Plump Golden Star */
export const Star3DIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className}>
    <defs>
      <radialGradient id="star3DGrad" cx="35%" cy="28%" r="70%">
        <stop offset="0%" stopColor="#FFFDF5" />
        <stop offset="35%" stopColor="#FFE484" />
        <stop offset="78%" stopColor="#F2AE38" />
        <stop offset="100%" stopColor="#C47B1B" />
      </radialGradient>
    </defs>
    <path
      d="M20 3.5 L24.8 13.2 L35.5 14.8 L27.6 22.4 L29.5 33.2 L20 28 L10.5 33.2 L12.4 22.4 L4.5 14.8 L15.2 13.2 Z"
      fill="url(#star3DGrad)"
      stroke={ink}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <circle cx="17" cy="14" r="2.2" fill="#FFFFFF" opacity="0.9" />
  </svg>
);

/** 3D Miniature Pırıltı-7 Rocket Icon */
export const Rocket3DIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className}>
    <defs>
      <linearGradient id="miniRocketHull" x1="12" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#E4ECFA" />
        <stop offset="100%" stopColor="#9EB2DE" />
      </linearGradient>
    </defs>
    <path d="M17 33 Q22 43 27 33 Z" fill="#FFE07D" stroke={ink} strokeWidth="1.6" />
    <path d="M14 23 L7 31 L15 30 Z" fill="#E87A90" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M30 23 L37 31 L29 30 Z" fill="#C9566D" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
    <path
      d="M22 5 C31 13, 33 24, 29 33 L15 33 C11 24, 13 13, 22 5 Z"
      fill="url(#miniRocketHull)"
      stroke={ink}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path d="M22 5 C26 9, 28 13, 29 16 L15 16 C16 13, 18 9, 22 5 Z" fill="#9E85D8" stroke={ink} strokeWidth="1.8" />
    <circle cx="22" cy="23" r="4.5" fill="#8CE8D8" stroke={ink} strokeWidth="1.8" />
    <circle cx="20.8" cy="21.8" r="1.4" fill="#FFFFFF" />
  </svg>
);

/** 3D Zumi's Home Planet with Spotted Mushroom Cottage */
export const HomePlanet3DIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className}>
    <defs>
      <radialGradient id="miniHomePlanet" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#D6FCE4" />
        <stop offset="50%" stopColor="#68C496" />
        <stop offset="100%" stopColor="#2E7552" />
      </radialGradient>
    </defs>
    <circle cx="24" cy="28" r="14" fill="url(#miniHomePlanet)" stroke={ink} strokeWidth="2" />
    <path d="M17 16 L17 9 L31 9 L31 16 Z" fill="#FFF8EB" stroke={ink} strokeWidth="1.8" />
    <path d="M13 10 C13 2, 35 2, 35 10 Z" fill="#E87A90" stroke={ink} strokeWidth="1.9" />
    <circle cx="20" cy="6.5" r="1.6" fill="#FFFFFF" />
    <circle cx="27" cy="6" r="1.8" fill="#FFFFFF" />
    <ellipse
      cx="24"
      cy="28"
      rx="21"
      ry="5.5"
      transform="rotate(-14 24 28)"
      stroke="#FFE07D"
      strokeWidth="2.2"
      strokeDasharray="7 4"
      fill="none"
    />
  </svg>
);

/** 3D Open Storybook Icon */
export const Storybook3DIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className}>
    <path
      d="M5 12 C12 10, 19 11, 22 14 C25 11, 32 10, 39 12 L39 34 C32 32, 25 33, 22 36 C19 33, 12 32, 5 34 Z"
      fill="#E57A8E"
      stroke={ink}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      d="M7 10 C13 8, 19 9, 22 12 L22 33 C19 30, 13 29, 7 31 Z"
      fill="#FFFDF8"
      stroke={ink}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M37 10 C31 8, 25 9, 22 12 L22 33 C25 30, 31 29, 37 31 Z"
      fill="#FFF6E5"
      stroke={ink}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="30" cy="20" r="3" fill="#FFE07D" stroke={ink} strokeWidth="1.2" />
    <line x1="11" y1="17" x2="18" y2="17" stroke="#B89E82" strokeWidth="1.6" strokeLinecap="round" />
    <line x1="11" y1="22" x2="17" y2="22" stroke="#B89E82" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** 3D Rolled Star-Map Scroll Icon */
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

/** 3D Golden Reception / Checkout Counter Bell */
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

/** 3D Fluffy Pillow & Bed Sparkle Icon */
export const Bed3DIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className}>
    <rect x="6" y="16" width="32" height="20" rx="6" fill="#F29CA8" stroke={ink} strokeWidth="2.2" />
    <rect x="9" y="11" width="16" height="11" rx="5" fill="#FFFDF8" stroke={ink} strokeWidth="2" />
    <path d="M6 25 L38 25" stroke="#FFE07D" strokeWidth="3" />
    <path d="M34 6 L35.5 10 L39.5 11.5 L35.5 13 L34 17 L32.5 13 L28.5 11.5 L32.5 10 Z" fill="#FFE07D" stroke={ink} strokeWidth="1.2" />
  </svg>
);

/** 3D Sparkle Dust / Feather Brush Icon */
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

/** 3D Golden Padlock Icon */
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

/** 3D Sound / Speaker Wave Icon */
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

/** 3D Glowing Heart Icon */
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

/** 3D Brass Telescope Icon */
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

/** 3D Breakfast Plate & Cup Mini Icon */
export const Plate3DIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className}>
    <ellipse cx="22" cy="24" rx="17" ry="12" fill="#FFFDF8" stroke={ink} strokeWidth="2.2" />
    <ellipse cx="22" cy="24" rx="12" ry="8" fill="#F5E4C4" />
    <circle cx="20" cy="23" r="5" fill="#F5A623" stroke={ink} strokeWidth="1.5" />
    <circle cx="18.8" cy="21.8" r="1.4" fill="#FFFFFF" />
  </svg>
);
