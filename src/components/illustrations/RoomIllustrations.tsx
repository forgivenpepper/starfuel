import React from 'react';
import { DropZoneCategory, ItemIconId } from '../../types/game';

interface DropZoneIllustrationProps {
  category: DropZoneCategory;
  isHighlighted?: boolean;
  placedCount?: number;
  className?: string;
}

/**
 * Studio-Grade 3D Volumetric Clay-Watercolor Target Furniture Illustrations:
 * - laundry: 3D Cylindrical Woven Hamper with elliptical inner rim depth, rope handles & clothes piling inside
 * - bookshelf: 3D Isometric Wooden Bookcase with side depth plane, top crown thickness & recessed 3D cubbies
 * - trash: 3D Cylindrical Enamel Pedal Bin with domed 3D specular lid, foot pedal & animated open state on hover
 */
export const DropZoneIllustration: React.FC<DropZoneIllustrationProps> = ({
  category,
  isHighlighted = false,
  placedCount = 0,
  className = 'w-20 h-20',
}) => {
  const ink = '#3A2E3F';

  switch (category) {
    case 'laundry':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className}>
          <defs>
            {/* 3D Cylindrical Wicker Lighting (Bright left-center, deep warm shadow right) */}
            <linearGradient id="hamper3DCyl" x1="18" y1="50" x2="102" y2="55" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5C97B" />
              <stop offset="28%" stopColor="#FFE6AC" />
              <stop offset="68%" stopColor="#DFA452" />
              <stop offset="100%" stopColor="#A86B24" />
            </linearGradient>
            {/* 3D Inner Basket Cavity Shadow */}
            <linearGradient id="hamper3DInner" x1="25" y1="30" x2="95" y2="45" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7A4918" />
              <stop offset="100%" stopColor="#B87A38" />
            </linearGradient>
            {/* 3D Draped Pink Knitwear */}
            <radialGradient id="cloth3DPink" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFE8EE" />
              <stop offset="50%" stopColor="#F08CA0" />
              <stop offset="100%" stopColor="#B84B62" />
            </radialGradient>
          </defs>

          {/* 3D Floor Ambient Occlusion Contact Shadow */}
          <ellipse cx="60" cy="105" rx="42" ry="9" fill="#3D271D" fillOpacity="0.35" />
          <ellipse cx="60" cy="104" rx="34" ry="6" fill="#2A1912" fillOpacity="0.3" />

          <g filter="url(#wc-soft)">
            {/* Floating 3D Iridescent Soap Bubbles */}
            <g>
              <circle cx="24" cy="20" r="6" fill="#E4F7FC" stroke="#76B4CC" strokeWidth="1.4" />
              <circle cx="22" cy="18" r="2" fill="#FFFFFF" />
              <circle cx="94" cy="17" r="4.5" fill="#FCE8F0" stroke="#D97E95" strokeWidth="1.3" />
              <circle cx="92.5" cy="15.5" r="1.5" fill="#FFFFFF" />
            </g>

            {/* 3D Twisted Rope Side Handles */}
            <path
              d="M22 48 C10 48, 10 64, 24 65"
              stroke="#F2CA85"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M22 48 C10 48, 10 64, 24 65"
              stroke={ink}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M98 48 C110 48, 110 64, 96 65"
              stroke="#C4883C"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M98 48 C110 48, 110 64, 96 65"
              stroke={ink}
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* 3D Elliptical Basket Opening Back Rim & Deep Cavity */}
            <ellipse
              cx="60"
              cy="38"
              rx="40"
              ry="12"
              fill="url(#hamper3DInner)"
              stroke={ink}
              strokeWidth="2.2"
            />

            {/* Dynamic Clothes Piled Inside as Child Places Items! */}
            <ellipse cx="64" cy="36" rx="22" ry="9" fill="#9E87E0" stroke={ink} strokeWidth="1.8" />
            {placedCount >= 1 && (
              <ellipse cx="48" cy="33" rx="18" ry="8" fill="#F294A6" stroke={ink} strokeWidth="1.8" />
            )}
            {placedCount >= 2 && (
              <ellipse cx="62" cy="29" rx="19" ry="8" fill="#8570C9" stroke={ink} strokeWidth="1.8" />
            )}

            {/* Main 3D Cylindrical Tapered Wicker Body */}
            <path
              d="M20 38 C20 45, 100 45, 100 38 L89 96 C87 103, 75 106, 60 106 C45 106, 33 103, 31 96 Z"
              fill="url(#hamper3DCyl)"
              stroke={ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* 3D Curved Wicker Weave Ribs Following Cylinder Perspective */}
            <g stroke="#8C5418" strokeWidth="2.2" strokeLinecap="round" opacity="0.62">
              <path d="M24 56 C44 64, 76 64, 96 56" fill="none" />
              <path d="M27 72 C45 80, 75 80, 93 72" fill="none" />
              <path d="M30 87 C46 94, 74 94, 90 87" fill="none" />
              <line x1="38" y1="45" x2="42" y2="101" />
              <line x1="52" y1="47" x2="54" y2="104" />
              <line x1="68" y1="47" x2="66" y2="104" />
              <line x1="82" y1="45" x2="78" y2="101" />
            </g>

            {/* 3D Rolled Front Rim Torus */}
            <path
              d="M17 38 C17 47, 103 47, 103 38 C103 33, 98 33, 95 36 C78 42, 42 42, 25 36 C22 33, 17 33, 17 38 Z"
              fill={isHighlighted ? '#FFFDF5' : '#FFE8AD'}
              stroke={ink}
              strokeWidth="2.2"
            />

            {/* 3D Overhanging Draped Knit Sweater Sleeve on Front-Left Rim */}
            <path
              d="M26 36 C32 28, 48 30, 52 41 L47 58 C41 61, 32 58, 30 50 Z"
              fill="url(#cloth3DPink)"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M33 51 L45 54" stroke="#FFFDF7" strokeWidth="2" strokeDasharray="2.5 2.5" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'bookshelf':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className}>
          <defs>
            {/* 3D Isometric Front Wood Face */}
            <linearGradient id="bookcase3DFront" x1="16" y1="15" x2="86" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5D1A6" />
              <stop offset="55%" stopColor="#D99E66" />
              <stop offset="100%" stopColor="#B87A42" />
            </linearGradient>
            {/* 3D Isometric Right Side Depth Plane (Darker for true 3D box volume) */}
            <linearGradient id="bookcase3DSide" x1="86" y1="15" x2="104" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B87D48" />
              <stop offset="100%" stopColor="#855228" />
            </linearGradient>
          </defs>

          {/* 3D Floor Shadow */}
          <ellipse cx="62" cy="106" rx="44" ry="8.5" fill="#3D271D" fillOpacity="0.35" />

          <g filter="url(#wc-soft)">
            {/* 3D Right Side Depth Panel of the Bookcase */}
            <polygon
              points="86,20 102,13 102,94 86,102"
              fill="url(#bookcase3DSide)"
              stroke={ink}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />

            {/* 3D Top Thickness Roof Plane of the Bookcase */}
            <polygon
              points="16,20 32,13 102,13 86,20"
              fill="#FCE2BE"
              stroke={ink}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />

            {/* Main 3D Front Bookcase Face */}
            <rect
              x="16"
              y="20"
              width="70"
              height="82"
              rx="5"
              fill="url(#bookcase3DFront)"
              stroke={ink}
              strokeWidth="2.4"
            />

            {/* Upper 3D Recessed Cubby with Visible Left & Bottom Inner Depth */}
            <rect x="22" y="26" width="58" height="31" rx="3" fill="#59361E" stroke={ink} strokeWidth="1.8" />
            {/* Cubby 3D Inner Left Wall & Floor Thickness */}
            <polygon points="22,26 28,29 28,52 22,57" fill="#8C5A36" />
            <polygon points="22,57 28,52 80,52 80,57" fill="#A66E44" />

            {/* Lower 3D Recessed Cubby with Inner 3D Depth */}
            <rect x="22" y="64" width="58" height="31" rx="3" fill="#59361E" stroke={ink} strokeWidth="1.8" />
            <polygon points="22,64 28,67 28,90 22,95" fill="#8C5A36" />
            <polygon points="22,95 28,90 80,90 80,95" fill="#A66E44" />

            {/* 3D Books & Toys on Top Cubby */}
            <g>
              {/* 3D Book 1 */}
              <rect x="28" y="32" width="9" height="23" rx="1.5" fill="#F08A9C" stroke={ink} strokeWidth="1.6" />
              <rect x="37" y="30" width="9.5" height="25" rx="1.5" fill="#78B6E0" stroke={ink} strokeWidth="1.6" />
              <circle cx="41.7" cy="42" r="2.2" fill="#FAD47B" />
              <rect
                x="49"
                y="32"
                width="9"
                height="23"
                rx="1.5"
                transform="rotate(-12 49 32)"
                fill="#FAD47B"
                stroke={ink}
                strokeWidth="1.6"
              />
              {/* 3D Potted Plant on Right of Top Shelf */}
              <path d="M67 45 L77 45 L75 55 L69 55 Z" fill="#E07D60" stroke={ink} strokeWidth="1.5" />
              <circle cx="69" cy="42" r="4" fill="#78C79A" stroke={ink} strokeWidth="1.4" />
              <circle cx="75" cy="41" r="4" fill="#58A87A" stroke={ink} strokeWidth="1.4" />
            </g>

            {/* Lower Shelf: Dynamic Tidied Toys + Glowing 3D Star */}
            <g>
              <rect x="27" y="84" width="22" height="8" rx="2" fill="#B5A1E5" stroke={ink} strokeWidth="1.5" />
              {placedCount >= 1 && (
                <rect x="29" y="76" width="18" height="8" rx="2" fill="#F29CA8" stroke={ink} strokeWidth="1.5" />
              )}
              <path
                d="M65 69 L68.2 76 L75.8 76.8 L70 81.8 L71.8 89.2 L65 85 L58.2 89.2 L60 81.8 L54.2 76.8 L61.8 76 Z"
                fill={isHighlighted ? '#FFFDF7' : '#FAD47B'}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </svg>
      );

    case 'trash':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className}>
          <defs>
            {/* 3D Cylindrical Mint-Enamel Shading (Bright left highlight, deep sage right shadow) */}
            <linearGradient id="bin3DCyl" x1="22" y1="50" x2="98" y2="55" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#BCEAD2" />
              <stop offset="28%" stopColor="#E8FCF1" />
              <stop offset="68%" stopColor="#7EC7A4" />
              <stop offset="100%" stopColor="#488C6D" />
            </linearGradient>
            {/* 3D Domed Enamel Lid Gradient */}
            <radialGradient id="bin3DLid" cx="38%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#C4F2DA" />
              <stop offset="100%" stopColor="#5CA684" />
            </radialGradient>
          </defs>

          {/* 3D Floor Contact Shadow */}
          <ellipse cx="60" cy="105" rx="38" ry="8.5" fill="#2A3D34" fillOpacity="0.35" />

          <g filter="url(#wc-soft)">
            {/* Dark Inner Bin Opening (Visible when Lid Lifts on Hover!) */}
            <ellipse
              cx="60"
              cy="40"
              rx="34"
              ry="9"
              fill="#2A4A3C"
              stroke={ink}
              strokeWidth="2"
            />

            {/* 3D Domed Enamel Lid (Tilts open playfully when hovered or celebrating!) */}
            <g
              className="transition-transform duration-300"
              style={{
                transform: isHighlighted ? 'translateY(-9px) rotate(-10deg)' : 'none',
                transformOrigin: '25px 38px',
              }}
            >
              {/* Brass Top Handle */}
              <path
                d="M48 21 L48 15 C48 12, 72 12, 72 15 L72 21"
                stroke="#FAD47B"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M48 21 L48 15 C48 12, 72 12, 72 15 L72 21"
                stroke={ink}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              {/* 3D Dome Lid */}
              <path
                d="M23 37 C23 17, 97 17, 97 37 Z"
                fill="url(#bin3DLid)"
                stroke={ink}
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {/* 3D Lid Rim Collar */}
              <ellipse
                cx="60"
                cy="37"
                rx="38"
                ry="6.5"
                fill="#96DAB8"
                stroke={ink}
                strokeWidth="2.2"
              />
            </g>

            {/* Main 3D Cylindrical Enamel Bin Body */}
            <path
              d="M25 40 C25 46, 95 46, 95 40 L86 96 C85 102, 74 105, 60 105 C46 105, 35 102, 34 96 Z"
              fill="url(#bin3DCyl)"
              stroke={ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* 3D Vertical Specular Enamel Highlight Strip & Fluted Ribs */}
            <path
              d="M36 47 L40 96"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.55"
            />
            <line x1="82" y1="47" x2="78" y2="96" stroke="#3B755B" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />

            {/* 3D Protruding Brass Foot Pedal at Bottom */}
            <ellipse cx="60" cy="102" rx="14" ry="5" fill="#D99B38" stroke={ink} strokeWidth="1.8" />
            <ellipse cx="60" cy="100" rx="14" ry="4.5" fill="#FFE082" stroke={ink} strokeWidth="1.8" />

            {/* 3D Raised Cream Enamel Medallion with Cute Smile & Botanical Sprout */}
            <circle cx="60" cy="68" r="17" fill="#FFFDF7" stroke={ink} strokeWidth="2.2" />
            <path d="M60 54 C55 49, 49 53, 55 57 C57 58, 60 56, 60 54 Z" fill="#68B88E" stroke={ink} strokeWidth="1.3" />
            <path d="M60 54 C65 49, 71 53, 65 57 C63 58, 60 56, 60 54 Z" fill="#8ED4AE" stroke={ink} strokeWidth="1.3" />
            <circle cx="53.5" cy="66" r="2.4" fill={ink} />
            <circle cx="66.5" cy="66" r="2.4" fill={ink} />
            <circle cx="49" cy="70" r="3" fill="#F29CA8" opacity="0.75" />
            <circle cx="71" cy="70" r="3" fill="#F29CA8" opacity="0.75" />
            <path d="M53.5 72.5 Q60 78 66.5 72.5" stroke={ink} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        </svg>
      );
  }
};

interface RoomItemIllustrationProps {
  iconId: ItemIconId;
  className?: string;
}

/**
 * 3D Volumetric Clay-Watercolor Toy & Object Illustrations for 5-7 Year Olds
 * High-contrast 3D lighting, specular highlights, and tactile storybook volume.
 */
export const RoomItemIllustration: React.FC<RoomItemIllustrationProps> = ({
  iconId,
  className = 'w-16 h-16',
}) => {
  const ink = '#3A2E3F';
  const stickerRim = '#FFFDF8';

  switch (iconId) {
    case 'striped-sock':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <defs>
            <clipPath id="sockClip">
              <path d="M42 14 C51 13, 62 14, 67 16 L65 52 C65 65, 56 75, 42 78 L24 79 C15 79, 11 71, 14 63 C17 56, 26 53, 37 51 L39 16 Z" />
            </clipPath>
            <linearGradient id="wcSockBase" x1="15" y1="14" x2="72" y2="80" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE0E8" />
              <stop offset="38%" stopColor="#F28CA0" />
              <stop offset="100%" stopColor="#B84862" />
            </linearGradient>
          </defs>

          <g filter="url(#wc-soft)">
            <path
              d="M42 14 C51 13, 62 14, 67 16 L65 52 C65 65, 56 75, 42 78 L24 79 C15 79, 11 71, 14 63 C17 56, 26 53, 37 51 L39 16 Z"
              stroke={stickerRim}
              strokeWidth="8"
              strokeLinejoin="round"
            />

            <g clipPath="url(#sockClip)">
              <rect x="10" y="10" width="65" height="75" fill="url(#wcSockBase)" />
              <rect x="36" y="12" width="34" height="11" fill="#FAD47B" />
              <path d="M36 30 Q52 34 68 30 L68 38 Q52 42 36 38 Z" fill="#FFF9EC" />
              <path d="M36 44 Q52 48 68 44 L68 51 Q52 55 36 51 Z" fill="#FAD47B" />
              <circle cx="62" cy="62" r="14" fill="#F5C469" stroke={ink} strokeWidth="1.6" strokeDasharray="3 2" />
              <circle cx="20" cy="70" r="14" fill="#F5C469" stroke={ink} strokeWidth="1.6" strokeDasharray="3 2" />
              {/* 3D Cylindrical Left Specular Highlight & Right Shadow */}
              <path d="M42 16 L47 16 L44 68 L39 68 Z" fill="#FFFFFF" fillOpacity="0.32" />
              <path d="M58 14 L68 14 L66 78 L52 78 Z" fill="#6E2236" fillOpacity="0.28" />
            </g>

            <line x1="45" y1="15" x2="45" y2="22" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
            <line x1="51" y1="15" x2="51" y2="22" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
            <line x1="57" y1="15" x2="57" y2="22" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
            <line x1="62" y1="15" x2="62" y2="22" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />

            <path
              d="M42 14 C51 13, 62 14, 67 16 L65 52 C65 65, 56 75, 42 78 L24 79 C15 79, 11 71, 14 63 C17 56, 26 53, 37 51 L39 16 Z"
              stroke={ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case 'space-tshirt':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <defs>
            <linearGradient id="wcTeeWash" x1="20" y1="16" x2="82" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EAE0FF" />
              <stop offset="45%" stopColor="#A992E8" />
              <stop offset="100%" stopColor="#6950B0" />
            </linearGradient>
          </defs>

          <g filter="url(#wc-soft)">
            <path
              d="M31 19 L39 18 C43 25, 57 25, 61 18 L69 19 L87 34 L76 48 L66 41 L67 79 C55 81, 45 81, 33 79 L34 41 L24 48 L13 34 Z"
              stroke={stickerRim}
              strokeWidth="8"
              strokeLinejoin="round"
            />
            <path
              d="M31 19 L39 18 C43 25, 57 25, 61 18 L69 19 L87 34 L76 48 L66 41 L67 79 C55 81, 45 81, 33 79 L34 41 L24 48 L13 34 Z"
              fill="url(#wcTeeWash)"
            />
            {/* 3D Soft Left Shoulder Highlight */}
            <path d="M20 34 L38 22 L38 68 L34 68 Z" fill="#FFFFFF" fillOpacity="0.22" />

            <path
              d="M37 19 C43 28, 57 28, 63 19"
              stroke="#FAD47B"
              strokeWidth="4.2"
              strokeLinecap="round"
              fill="none"
            />
            <line x1="16" y1="32" x2="26" y2="45" stroke="#FAD47B" strokeWidth="3.5" />
            <line x1="84" y1="32" x2="74" y2="45" stroke="#FAD47B" strokeWidth="3.5" />

            {/* 3D Ringed Saturn Graphic */}
            <circle cx="50" cy="51" r="11" fill="#FAD47B" stroke={ink} strokeWidth="1.8" />
            <circle cx="46.5" cy="47.5" r="3" fill="#FFFDF7" opacity="0.8" />
            <ellipse
              cx="50"
              cy="51"
              rx="18.5"
              ry="5"
              transform="rotate(-18 50 51)"
              stroke="#FFFDF7"
              strokeWidth="2.8"
              fill="none"
            />
            <ellipse
              cx="50"
              cy="51"
              rx="18.5"
              ry="5"
              transform="rotate(-18 50 51)"
              stroke={ink}
              strokeWidth="1.2"
              fill="none"
            />

            <path
              d="M31 19 L39 18 C43 25, 57 25, 61 18 L69 19 L87 34 L76 48 L66 41 L67 79 C55 81, 45 81, 33 79 L34 41 L24 48 L13 34 Z"
              stroke={ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case 'storybook':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <defs>
            <linearGradient id="wcTomeCover" x1="18" y1="14" x2="78" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B8DEFA" />
              <stop offset="48%" stopColor="#629ED4" />
              <stop offset="100%" stopColor="#356396" />
            </linearGradient>
          </defs>

          <g filter="url(#wc-soft)">
            <path
              d="M26 15 L74 12 C77 12, 79 14, 79 17 L79 73 C79 76, 77 78, 74 78 L26 82 C21 82, 18 78, 18 73 L18 22 C18 18, 21 15, 26 15 Z"
              stroke={stickerRim}
              strokeWidth="8"
              strokeLinejoin="round"
            />

            <path
              d="M42 76 L40 91 L45 87 L50 91 L48 76 Z"
              fill="#E56880"
              stroke={ink}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />

            {/* 3D Page Block Thickness */}
            <path
              d="M20 72 C20 68, 24 67, 28 67 L77 64 L78 75 L26 79 C21 79, 20 76, 20 72 Z"
              fill="#FFF9EB"
              stroke={ink}
              strokeWidth="2"
            />
            <line x1="25" y1="71" x2="75" y2="68" stroke="#C7B69E" strokeWidth="1.3" />
            <line x1="25" y1="74.5" x2="75" y2="71.5" stroke="#C7B69E" strokeWidth="1.3" />

            {/* 3D Front Cover */}
            <path
              d="M25 15 L75 12 C77 12, 78 14, 78 16 L78 65 L26 69 C21 69, 19 66, 19 62 L19 21 C19 17, 21 15, 25 15 Z"
              fill="url(#wcTomeCover)"
              stroke={ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* 3D Rounded Spine */}
            <path
              d="M25 15 L32 14.5 L32 68.5 L25 69 C21 69, 19 66, 19 62 L19 21 C19 17, 21 15, 25 15 Z"
              fill="#2E4E7D"
              stroke={ink}
              strokeWidth="2"
            />
            <line x1="19" y1="26" x2="32" y2="25.5" stroke="#FAD47B" strokeWidth="2.2" />
            <line x1="19" y1="56" x2="32" y2="55.5" stroke="#FAD47B" strokeWidth="2.2" />

            {/* 3D Embossed Golden Star on Cover */}
            <path
              d="M55 26 L58.5 34.5 L67.5 35.5 L60.5 41.2 L62.5 50 L55 45.2 L47.5 50 L49.5 41.2 L42.5 35.5 L51.5 34.5 Z"
              fill="#FFE07D"
              stroke={ink}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <circle cx="53.5" cy="36.5" r="2" fill="#FFFDF7" />
          </g>
        </svg>
      );

    case 'toy-rocket':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <defs>
            <linearGradient id="wcToyWood3D" x1="30" y1="40" x2="70" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5E4CA" />
              <stop offset="30%" stopColor="#FFFDF8" />
              <stop offset="75%" stopColor="#DFBE92" />
              <stop offset="100%" stopColor="#B88E5C" />
            </linearGradient>
          </defs>

          <g filter="url(#wc-soft)">
            <path
              d="M50 12 C67 28, 70 50, 64 70 L78 76 L72 56 M50 12 C33 28, 30 50, 36 70 L22 76 L28 56"
              stroke={stickerRim}
              strokeWidth="8"
              strokeLinejoin="round"
            />
            <path
              d="M50 12 C67 28, 70 50, 64 70 L36 70 C30 50, 33 28, 50 12 Z"
              stroke={stickerRim}
              strokeWidth="8"
            />

            <path
              d="M41 70 C41 80, 46 86, 50 89 C54 86, 59 80, 59 70 Z"
              fill="#FAD47B"
              stroke={ink}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path d="M45 70 Q50 81 55 70 Z" fill="#F08A78" />

            <path
              d="M34 52 L18 68 L21 76 L37 68 Z"
              fill="#F08296"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M66 52 L82 68 L79 76 L63 68 Z"
              fill="#C75268"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* 3D Turned Wooden Fuselage */}
            <path
              d="M50 12 C67 28, 70 50, 64 70 L36 70 C30 50, 33 28, 50 12 Z"
              fill="url(#wcToyWood3D)"
              stroke={ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            <path
              d="M50 12 C59 20, 64 29, 66 35 C55 38, 45 38, 34 35 C36 29, 41 20, 50 12 Z"
              fill="#E56E84"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* 3D Specular Highlight along Left Curve */}
            <path d="M45 19 C39 30, 37 46, 39 60" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.65" fill="none" />

            <circle cx="50" cy="49" r="9.5" fill="#FAD47B" stroke={ink} strokeWidth="2" />
            <circle cx="50" cy="49" r="6.8" fill="#8CD6CE" stroke={ink} strokeWidth="1.5" />
            <circle cx="47.8" cy="46.8" r="2.4" fill="#FFFDF7" />
          </g>
        </svg>
      );

    case 'teddy-bear':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <defs>
            <radialGradient id="wcHeirloomFur3D" cx="35%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#FFE2B8" />
              <stop offset="48%" stopColor="#DFA068" />
              <stop offset="85%" stopColor="#B0703C" />
              <stop offset="100%" stopColor="#854E24" />
            </radialGradient>
            <radialGradient id="wcCorduroyPatch" cx="42%" cy="35%" r="62%">
              <stop offset="0%" stopColor="#FFFDF7" />
              <stop offset="70%" stopColor="#F2DEC0" />
              <stop offset="100%" stopColor="#D6B48C" />
            </radialGradient>
          </defs>

          <g filter="url(#wc-soft)">
            <circle cx="29" cy="24" r="11.5" stroke={stickerRim} strokeWidth="7" />
            <circle cx="71" cy="24" r="11.5" stroke={stickerRim} strokeWidth="7" />
            <circle cx="50" cy="40" r="21" stroke={stickerRim} strokeWidth="7" />
            <ellipse cx="50" cy="68" rx="22" ry="17" stroke={stickerRim} strokeWidth="7" />

            <circle cx="29" cy="24" r="11" fill="url(#wcHeirloomFur3D)" stroke={ink} strokeWidth="2.3" />
            <circle cx="29" cy="24" r="6" fill="url(#wcCorduroyPatch)" stroke={ink} strokeWidth="1.3" strokeDasharray="2 2" />
            <circle cx="71" cy="24" r="11" fill="url(#wcHeirloomFur3D)" stroke={ink} strokeWidth="2.3" />
            <circle cx="71" cy="24" r="6" fill="url(#wcCorduroyPatch)" stroke={ink} strokeWidth="1.3" strokeDasharray="2 2" />

            <ellipse
              cx="26"
              cy="61"
              rx="10"
              ry="6.5"
              transform="rotate(-24 26 61)"
              fill="url(#wcHeirloomFur3D)"
              stroke={ink}
              strokeWidth="2.2"
            />
            <ellipse
              cx="74"
              cy="61"
              rx="10"
              ry="6.5"
              transform="rotate(24 74 61)"
              fill="url(#wcHeirloomFur3D)"
              stroke={ink}
              strokeWidth="2.2"
            />

            <ellipse cx="50" cy="68" rx="20" ry="16" fill="url(#wcHeirloomFur3D)" stroke={ink} strokeWidth="2.4" />
            <ellipse
              cx="50"
              cy="69"
              rx="12"
              ry="10"
              fill="url(#wcCorduroyPatch)"
              stroke="#8C5B32"
              strokeWidth="1.3"
              strokeDasharray="3 2"
            />

            <circle cx="33" cy="79" r="8.5" fill="url(#wcHeirloomFur3D)" stroke={ink} strokeWidth="2.2" />
            <circle cx="33" cy="79.5" r="4.8" fill="url(#wcCorduroyPatch)" />
            <circle cx="67" cy="79" r="8.5" fill="url(#wcHeirloomFur3D)" stroke={ink} strokeWidth="2.2" />
            <circle cx="67" cy="79.5" r="4.8" fill="url(#wcCorduroyPatch)" />

            <circle cx="50" cy="40" r="20.5" fill="url(#wcHeirloomFur3D)" stroke={ink} strokeWidth="2.4" />
            <path d="M50 20 L50 33" stroke="#7A4C28" strokeWidth="1.3" strokeDasharray="2.5 2" />

            <circle cx="35" cy="44" r="4.5" fill="#F08298" opacity="0.72" />
            <circle cx="65" cy="44" r="4.5" fill="#F08298" opacity="0.72" />

            <ellipse cx="50" cy="45" rx="9.5" ry="7.2" fill="url(#wcCorduroyPatch)" stroke={ink} strokeWidth="1.8" />
            <ellipse cx="50" cy="42.5" rx="4" ry="2.8" fill="#523424" />
            <circle cx="48.8" cy="41.8" r="1.1" fill="#FFFDF7" />
            <path d="M50 45.3 L50 48.5 M46 48 Q50 50.5 54 48" stroke={ink} strokeWidth="1.6" strokeLinecap="round" fill="none" />

            <circle cx="40.5" cy="36" r="3.3" fill={ink} />
            <circle cx="39.5" cy="35" r="1.2" fill="#FFFDF7" />
            <circle cx="59.5" cy="36" r="3.3" fill={ink} />
            <circle cx="58.5" cy="35" r="1.2" fill="#FFFDF7" />

            <path
              d="M41 54 L50 58 L41 62 Z M59 54 L50 58 L59 62 Z"
              fill="#E56E84"
              stroke={ink}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <circle cx="50" cy="58" r="2.8" fill="#FAD47B" stroke={ink} strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'banana-peel':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <defs>
            <linearGradient id="wcBananaSkin" x1="20" y1="16" x2="78" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5B5" />
              <stop offset="45%" stopColor="#FAD05A" />
              <stop offset="88%" stopColor="#D6952B" />
              <stop offset="100%" stopColor="#9E6418" />
            </linearGradient>
            <linearGradient id="wcBananaPith" x1="20" y1="30" x2="75" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="100%" stopColor="#F2DFB2" />
            </linearGradient>
          </defs>

          <g filter="url(#wc-soft)">
            <path
              d="M47 18 C47 38, 28 54, 13 64 C28 70, 42 63, 49 50 C54 64, 68 71, 84 64 C70 53, 55 38, 52 18 Z M49 22 C49 48, 43 68, 49 82 C56 68, 53 48, 50 22 Z"
              stroke={stickerRim}
              strokeWidth="8"
              strokeLinejoin="round"
            />

            <path
              d="M48 20 C46 39, 28 54, 13 64 C27 70, 42 63, 49 49 Z"
              fill="url(#wcBananaPith)"
              stroke={ink}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <path
              d="M13 64 C27 70, 42 63, 49 49 C43 58, 28 63, 13 64 Z"
              fill="url(#wcBananaSkin)"
            />

            <path
              d="M51 20 C53 39, 70 53, 84 64 C70 70, 55 63, 49 49 Z"
              fill="url(#wcBananaPith)"
              stroke={ink}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <path
              d="M84 64 C70 70, 55 63, 49 49 C55 58, 70 63, 84 64 Z"
              fill="url(#wcBananaSkin)"
            />

            <path
              d="M47 19 C43 44, 40 68, 49 83 C58 68, 56 44, 52 19 Z"
              fill="url(#wcBananaSkin)"
              stroke={ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M48.5 22 C46.5 45, 46.5 65, 48.5 80" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" fill="none" />
            <circle cx="48" cy="48" r="1.8" fill="#8C5828" opacity="0.65" />
            <circle cx="51" cy="56" r="1.3" fill="#8C5828" opacity="0.65" />
            <circle cx="47.5" cy="66" r="2" fill="#8C5828" opacity="0.6" />

            <path
              d="M44 13 L55 13 L53 21 L46 21 Z"
              fill="#7A523B"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case 'crumpled-paper':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <g filter="url(#wc-soft)">
            <path
              d="M27 24 L50 14 L73 24 L82 48 L69 73 L42 80 L19 65 L15 41 Z"
              stroke={stickerRim}
              strokeWidth="7.5"
              strokeLinejoin="round"
            />

            <path
              d="M27 24 L50 14 L73 24 L82 48 L69 73 L42 80 L19 65 L15 41 Z"
              fill="#FFFDF8"
              stroke={ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* High-Contrast 3D Faceted Origami Paper Shading */}
            <polygon points="50,14 73,24 56,42 36,34" fill="#F5EEE2" />
            <polygon points="73,24 82,48 56,42" fill="#DFD5C8" />
            <polygon points="82,48 69,73 51,57 56,42" fill="#C9BEB0" />
            <polygon points="15,41 36,34 51,57 19,65" fill="#EFE7DA" />
            <polygon points="19,65 51,57 69,73 42,80" fill="#D8CEC0" />

            <g stroke="#7CA8D6" strokeWidth="1.6" strokeLinecap="round" opacity="0.75">
              <path d="M26 30 L47 23 L65 31" fill="none" />
              <path d="M21 48 L38 43 L56 49 L74 44" fill="none" />
              <path d="M27 63 L48 59 L63 67" fill="none" />
            </g>

            <g stroke="#8C7F75" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="27,24 36,34 50,14" fill="none" />
              <polyline points="36,34 56,42 73,24" fill="none" />
              <polyline points="15,41 36,34 51,57 82,48" fill="none" />
              <polyline points="19,65 51,57 69,73" fill="none" />
              <line x1="56" y1="42" x2="51" y2="57" />
            </g>

            <path
              d="M27 24 L50 14 L73 24 L82 48 L69 73 L42 80 L19 65 L15 41 Z"
              stroke={ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
              fill="none"
            />
          </g>
        </svg>
      );

    case 'juice-box':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <defs>
            <linearGradient id="wcCartonFront" x1="22" y1="26" x2="68" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E0FAE8" />
              <stop offset="48%" stopColor="#8ED9A8" />
              <stop offset="100%" stopColor="#58A876" />
            </linearGradient>
          </defs>

          <g filter="url(#wc-soft)">
            <path
              d="M55 26 L59 12 L73 9 M24 30 L32 23 L68 23 L76 30 L76 78 C76 81, 74 83, 71 83 L29 83 C26 83, 24 81, 24 78 Z"
              stroke={stickerRim}
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <path
              d="M54 25 L59 12 L73 9"
              stroke="#FFFDF7"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M54 25 L59 12 L73 9"
              stroke="#F29488"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="3 4"
              fill="none"
            />
            <path
              d="M54 25 L59 12 L73 9"
              stroke={ink}
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />

            <polygon
              points="24,30 32,23 68,23 60,30"
              fill="#C8F2D6"
              stroke={ink}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <polygon
              points="68,23 76,30 60,30"
              fill="#78C294"
              stroke={ink}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <polygon
              points="64,30 76,30 76,80 64,83"
              fill="#4D9468"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            <rect
              x="24"
              y="30"
              width="40"
              height="53"
              rx="3"
              fill="url(#wcCartonFront)"
              stroke={ink}
              strokeWidth="2.4"
            />

            <rect x="28" y="36" width="32" height="8" rx="3" fill="#FFFDF7" stroke={ink} strokeWidth="1.4" />
            <line x1="33" y1="40" x2="55" y2="40" stroke="#589E72" strokeWidth="2" strokeLinecap="round" />

            <circle cx="44" cy="62" r="11.5" fill="#FAD47B" stroke={ink} strokeWidth="1.9" />
            <circle cx="44" cy="62" r="8" fill="#F29B6B" />
            <line x1="44" y1="54" x2="44" y2="70" stroke="#FFFDF7" strokeWidth="1.2" />
            <line x1="36" y1="62" x2="52" y2="62" stroke="#FFFDF7" strokeWidth="1.2" />
            <path
              d="M44 50 C47 45, 54 46, 51 51 C49 53, 45 52, 44 50 Z"
              fill="#64B382"
              stroke={ink}
              strokeWidth="1.4"
            />
          </g>
        </svg>
      );
  }
};
