import React from 'react';

interface AlienProps {
  mood?: 'normal' | 'excited' | 'cheering';
  className?: string;
}

/**
 * Ultra-Detailed 3D Volumetric Watercolor-Clay Illustration: "Uzaylı Zumi"
 * Includes:
 * - Explorer backpack with rolled-up golden star map & brass buckle peeking behind shoulders
 * - Glass astronaut bubble-collar ring with brass rivets
 * - 6 clipped wet-on-wet watercolor body washes + 3D rim lighting
 * - Fluted botanical ears with inner veining & freckles
 * - Stitched canvas overalls with brass buttons & glowing star crystal in front pocket
 * - Fringed knit scarf, laced explorer boots with treaded soles, and multi-iris glossy eyes.
 */
export const AlienCharacter: React.FC<AlienProps> = ({
  mood = 'normal',
  className = 'w-28 h-28',
}) => {
  const isCheering = mood === 'cheering' || mood === 'excited';
  const ink = '#3A2E3F';

  return (
    <svg
      viewBox="0 0 190 195"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <clipPath id="zumiSilhouetteClip">
          <path d="M95 44 C124 44, 139 61, 136 85 C135 97, 144 114, 139 136 C134 153, 117 160, 95 160 C73 160, 56 153, 51 136 C46 114, 55 97, 54 85 C51 61, 66 44, 95 44 Z" />
        </clipPath>

        {/* 3D Spherical Celadon-Sage Watercolor Wash */}
        <radialGradient id="zumiBaseWash" cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#F5FFF8" />
          <stop offset="32%" stopColor="#C4F0D5" />
          <stop offset="68%" stopColor="#7EC8A4" />
          <stop offset="92%" stopColor="#4F9A7A" />
          <stop offset="100%" stopColor="#3B7D63" />
        </radialGradient>

        {/* Sunlit Warm Lemon-Ochre Wet-on-Wet Wash (Top Left Specular Volume) */}
        <radialGradient id="zumiSunBloom" cx="25%" cy="20%" r="55%">
          <stop offset="0%" stopColor="#FFFAD4" stopOpacity="0.88" />
          <stop offset="55%" stopColor="#D7F4C8" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#9EDBB8" stopOpacity="0" />
        </radialGradient>

        {/* Deep Viridian-Teal 3D Ambient Occlusion Shadow (Bottom Right) */}
        <radialGradient id="zumiViridianShade" cx="82%" cy="84%" r="62%">
          <stop offset="0%" stopColor="#2B6B5D" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#4D9681" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7CC4A6" stopOpacity="0" />
        </radialGradient>

        {/* Rose-Madder Watercolor Cheek & Chin Bleed */}
        <radialGradient id="zumiRoseBleed" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E8748C" stopOpacity="0.78" />
          <stop offset="55%" stopColor="#F4AEBC" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#F4AEBC" stopOpacity="0" />
        </radialGradient>

        {/* Inner Fluted Ear Peach-Rose Wash */}
        <linearGradient id="zumiEarInner" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE0E6" />
          <stop offset="58%" stopColor="#EA96A8" />
          <stop offset="100%" stopColor="#C46A7E" />
        </linearGradient>

        {/* Multi-Layered Glossy Iris Gradient */}
        <radialGradient id="zumiIrisGrad" cx="42%" cy="36%" r="64%">
          <stop offset="0%" stopColor="#655991" />
          <stop offset="52%" stopColor="#322952" />
          <stop offset="86%" stopColor="#1B1530" />
          <stop offset="100%" stopColor="#4F3E78" />
        </radialGradient>

        {/* Explorer Overalls Warm Ochre Canvas Wash */}
        <linearGradient id="zumiPocketWash" x1="65" y1="115" x2="125" y2="156" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF9EB" />
          <stop offset="52%" stopColor="#F2DCB4" />
          <stop offset="100%" stopColor="#D4B27E" />
        </linearGradient>

        {/* Knitted Berry-Wisteria Scarf Wash */}
        <linearGradient id="zumiScarfWash" x1="45" y1="102" x2="145" y2="124" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D0C0F8" />
          <stop offset="48%" stopColor="#9E85D8" />
          <stop offset="100%" stopColor="#DF829B" />
        </linearGradient>

        {/* Antenna Star Lantern Glow */}
        <radialGradient id="zumiLanternGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor="#FFE28A" stopOpacity="0.92" />
          <stop offset="70%" stopColor="#F2A463" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#F2A463" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 1. Ambient 3D Floor Shadow & Watercolor Splatters */}
      <g filter="url(#wc-paint)">
        <ellipse cx="95" cy="176" rx="52" ry="10" fill="#1C1632" fillOpacity="0.48" />
        <circle cx="95" cy="20" r="25" fill="url(#zumiLanternGlow)" />
        <circle cx="28" cy="54" r="3" fill="#FFE28A" fillOpacity="0.65" />
        <circle cx="162" cy="50" r="2.6" fill="#EA96A8" fillOpacity="0.65" />
      </g>

      {/* 2. Main 3D Painted Character Assembly */}
      <g filter="url(#wc-soft)">
        {/* 3D Explorer Backpack & Rolled Star-Map Peeking Behind Shoulders! */}
        <g>
          {/* Rolled Parchment Star-Map sticking out on top-left of backpack */}
          <g transform="rotate(-24 52 94)">
            <rect x="40" y="84" width="22" height="10" rx="5" fill="#FFF6DE" stroke={ink} strokeWidth="1.8" />
            <ellipse cx="42" cy="89" rx="2.5" ry="4.5" fill="#D9B37C" stroke={ink} strokeWidth="1.3" />
            <line x1="51" y1="84" x2="51" y2="94" stroke="#E06D82" strokeWidth="2" />
          </g>
          {/* Left & Right Backpack Side Pouches */}
          <rect x="41" y="96" width="16" height="34" rx="8" fill="#C97A50" stroke={ink} strokeWidth="2" />
          <rect x="133" y="96" width="16" height="34" rx="8" fill="#B0633C" stroke={ink} strokeWidth="2" />
          {/* Little Brass Buckle on Backpack */}
          <circle cx="142" cy="112" r="2.5" fill="#FAD47B" stroke={ink} strokeWidth="1.2" />
        </g>

        {/* Curly Botanical Antenna Stalk with 3D Highlight */}
        <path
          d="M95 46 C94 34, 99 27, 95 19"
          stroke="#6EB897"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M92.5 45 C91.5 34, 96.5 27, 93 19"
          stroke="#FFFAD4"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.8"
        />
        <path
          d="M95 46 C94 34, 99 27, 95 19"
          stroke={ink}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* 3D Star-Lantern Tip */}
        <path
          d="M95 7 L98.4 14.8 L106.5 15.8 L100.2 21.2 L102 29.2 L95 25 L88 29.2 L89.8 21.2 L83.5 15.8 L91.6 14.8 Z"
          fill="#FFE07D"
          stroke={ink}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="93.8" cy="18" r="2.6" fill="#FFFFFF" />

        {/* Left & Right Sculpted Fluted Leaf-Ears */}
        <g>
          {/* Left Ear */}
          <path
            d="M56 76 C37 66, 17 71, 16 84 C15 95, 34 100, 54 93 Z"
            fill="#84CCA9"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M53 80 C38 73, 23 76, 22 84 C22 90, 36 93, 52 89 Z"
            fill="url(#zumiEarInner)"
          />
          <path d="M52 84 C40 82, 30 83, 24 85" stroke={ink} strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />

          {/* Right Ear */}
          <path
            d="M134 76 C153 66, 173 71, 174 84 C175 95, 156 100, 136 93 Z"
            fill="#72BA97"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M137 80 C152 73, 167 76, 168 84 C168 90, 154 93, 138 89 Z"
            fill="url(#zumiEarInner)"
          />
          <path d="M138 84 C150 82, 160 83, 166 85" stroke={ink} strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        </g>

        {/* 3D Explorer Laced Boots with Treaded Rubber Soles & Toe Caps */}
        <g>
          {/* Left Boot */}
          <path
            d="M61 151 L83 151 L85 168 C85 172, 79 175, 68 175 L56 175 C50 175, 48 170, 51 163 C53 159, 58 157, 61 151 Z"
            fill="#C97B52"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Cream Rubber Toe Cap */}
          <path d="M51 163 C53 159, 60 160, 62 166 L62 174 L53 174 C49 174, 49 167, 51 163 Z" fill="#FFF6E5" stroke={ink} strokeWidth="1.5" />
          <path d="M50 171 L85 171" stroke="#FFF6E5" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M50 171 L85 171" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="62" y1="158" x2="70" y2="160" stroke="#FFFDF7" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="60" y1="163" x2="68" y2="165" stroke="#FFFDF7" strokeWidth="1.8" strokeLinecap="round" />

          {/* Right Boot */}
          <path
            d="M107 151 L129 151 L129 157 C132 157, 137 159, 139 163 C142 170, 140 175, 134 175 L122 175 C111 175, 105 172, 105 168 Z"
            fill="#B56840"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M139 163 C137 159, 130 160, 128 166 L128 174 L137 174 C141 174, 141 167, 139 163 Z" fill="#F2E4CC" stroke={ink} strokeWidth="1.5" />
          <path d="M105 171 L140 171" stroke="#FFF6E5" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M105 171 L140 171" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="120" y1="160" x2="128" y2="158" stroke="#FFFDF7" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="122" y1="165" x2="130" y2="163" stroke="#FFFDF7" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        {/* Sculpted 3D Arms with Little Fingers */}
        {isCheering ? (
          <>
            <path
              d="M52 110 C35 98, 24 82, 27 65 C28 59, 35 58, 38 63 C40 58, 46 60, 45 66 C43 77, 48 89, 57 99 Z"
              fill="#9ADBB9"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M138 110 C155 98, 166 82, 163 65 C162 59, 155 58, 152 63 C150 58, 144 60, 145 66 C147 77, 142 89, 133 99 Z"
              fill="#78C09D"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <>
            <path
              d="M52 108 C37 116, 28 130, 32 140 C34 145, 41 144, 43 138 C46 130, 50 123, 56 118 Z"
              fill="#9ADBB9"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M138 108 C153 98, 163 84, 159 70 C157 65, 151 65, 149 70 C146 66, 141 68, 142 74 C143 84, 139 93, 132 100 Z"
              fill="#78C09D"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Sculpted Multi-Layered 3D Watercolor Body (Clipped) */}
        <g clipPath="url(#zumiSilhouetteClip)">
          <rect x="40" y="40" width="110" height="125" fill="url(#zumiBaseWash)" />
          <circle cx="70" cy="58" r="50" fill="url(#zumiSunBloom)" />
          <circle cx="122" cy="130" r="60" fill="url(#zumiViridianShade)" />

          {/* 3D Left Edge Specular Rim Light */}
          <path
            d="M55 52 C48 76, 46 112, 54 146"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.35"
            fill="none"
          />

          {/* Rosy Watercolor Cheek Blooms */}
          <circle cx="59" cy="93" r="14.5" fill="url(#zumiRoseBleed)" />
          <circle cx="131" cy="93" r="14.5" fill="url(#zumiRoseBleed)" />

          {/* Explorer Overalls Canvas Bib & Shoulder Straps */}
          <path
            d="M62 114 C78 119, 112 119, 128 114 L124 159 L66 159 Z"
            fill="url(#zumiPocketWash)"
            stroke={ink}
            strokeWidth="2"
          />
          {/* Brass Overalls Buttons */}
          <circle cx="69" cy="121" r="3" fill="#FAD47B" stroke={ink} strokeWidth="1.4" />
          <circle cx="121" cy="121" r="3" fill="#FAD47B" stroke={ink} strokeWidth="1.4" />

          {/* Stitched Front Kangaroo Pocket */}
          <path
            d="M75 127 L115 127 L112 149 C111 152, 104 154, 95 154 C86 154, 79 152, 78 149 Z"
            fill="#E8CE9E"
            stroke={ink}
            strokeWidth="1.8"
          />
          <path d="M78 130 L112 130" stroke="#9C7A54" strokeWidth="1.4" strokeDasharray="3 3" />

          {/* Tiny Glowing 3D Star Crystal Peeking Out of Pocket */}
          <path
            d="M95 120 L97.5 125.5 L103 126.2 L98.8 130 L100 135.5 L95 132.5 L90 135.5 L91.2 130 L87 126.2 L92.5 125.5 Z"
            fill="#FFE07D"
            stroke={ink}
            strokeWidth="1.4"
          />

          {/* Sepia Fountain-Pen Cross-Hatching along Right Shadow */}
          <g stroke={ink} strokeWidth="1.1" opacity="0.28" strokeLinecap="round">
            <line x1="127" y1="76" x2="136" y2="72" />
            <line x1="129" y1="82" x2="138" y2="78" />
            <line x1="130" y1="88" x2="139" y2="84" />
            <line x1="129" y1="124" x2="139" y2="120" />
            <line x1="128" y1="130" x2="138" y2="126" />
          </g>
        </g>

        {/* Sculpted Body Hand-Drawn Sepia Outline */}
        <path
          d="M95 44 C124 44, 139 61, 136 85 C135 97, 144 114, 139 136 C134 153, 117 160, 95 160 C73 160, 56 153, 51 136 C46 114, 55 97, 54 85 C51 61, 66 44, 95 44 Z"
          stroke={ink}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Cute Watercolor Cheek Freckles */}
        <g fill="#538A72" opacity="0.7">
          <circle cx="55" cy="91" r="1.4" />
          <circle cx="60" cy="94" r="1.2" />
          <circle cx="52" cy="95" r="1.2" />
          <circle cx="135" cy="91" r="1.4" />
          <circle cx="130" cy="94" r="1.2" />
          <circle cx="138" cy="95" r="1.2" />
        </g>

        {/* Cozy Hand-Knitted Striped Scarf with Fringe & Brass Star Clasp */}
        <g>
          <path
            d="M112 112 C119 122, 123 133, 119 142 L131 139 C133 129, 128 118, 120 110 Z"
            fill="#E2889E"
            stroke={ink}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="120" y1="142" x2="119" y2="147" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="124" y1="141" x2="124" y2="146" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="129" y1="140" x2="130" y2="145" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />

          <path
            d="M50 105 C70 117, 120 117, 140 105 C142 110, 140 116, 135 118 C113 127, 77 127, 55 118 C50 116, 48 110, 50 105 Z"
            fill="url(#zumiScarfWash)"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M67 111 L65 120" stroke="#FFFDF7" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <path d="M83 114 L82 123" stroke="#FFFDF7" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <path d="M107 114 L108 123" stroke="#FFFDF7" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <path d="M123 111 L125 120" stroke="#FFFDF7" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />

          <circle cx="95" cy="117" r="6.8" fill="#FFE07D" stroke={ink} strokeWidth="1.8" />
          <circle cx="93.5" cy="115.5" r="2" fill="#FFFFFF" />
        </g>
      </g>

      {/* 3. Expressive 3D Glossy Storybook Eyes (With Natural Blinking!) & Smile */}
      <g>
        {/* Forehead Little Third Star-Gem Eye */}
        <ellipse cx="95" cy="62" rx="7.8" ry="6.8" fill="#FFFDF7" stroke={ink} strokeWidth="1.8" />
        <circle cx="95" cy="62" r="5" fill="url(#zumiIrisGrad)" />
        <circle cx="93.2" cy="60.3" r="1.9" fill="#FFFFFF" />

        {/* Left & Right Large Storybook Eyes with Blinking Group */}
        <g className="animate-zumi-blink">
          {/* Left Large Storybook Eye */}
          <ellipse cx="73" cy="80" rx="13.8" ry="14.2" fill="#FFFDF7" stroke={ink} strokeWidth="2.1" />
          <circle cx="74" cy="80.5" r="10.8" fill="url(#zumiIrisGrad)" />
          <path d="M67 84 A8 8 0 0 0 81 84" stroke="#FAD47B" strokeWidth="2" strokeLinecap="round" opacity="0.85" fill="none" />
          <circle cx="69.5" cy="75.8" r="4.2" fill="#FFFFFF" />
          <circle cx="78" cy="84.5" r="2" fill="#FFFFFF" opacity="0.92" />
          <path d="M59 73 Q73 64 86 73" stroke={ink} strokeWidth="1.6" strokeLinecap="round" fill="none" />

          {/* Right Large Storybook Eye */}
          <ellipse cx="117" cy="80" rx="13.8" ry="14.2" fill="#FFFDF7" stroke={ink} strokeWidth="2.1" />
          <circle cx="116" cy="80.5" r="10.8" fill="url(#zumiIrisGrad)" />
          <path d="M109 84 A8 8 0 0 0 123 84" stroke="#FAD47B" strokeWidth="2" strokeLinecap="round" opacity="0.85" fill="none" />
          <circle cx="111.5" cy="75.8" r="4.2" fill="#FFFFFF" />
          <circle cx="120" cy="84.5" r="2" fill="#FFFFFF" opacity="0.92" />
          <path d="M104 73 Q117 64 131 73" stroke={ink} strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </g>

        <path d="M64 61 Q72 58 79 62" stroke={ink} strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <path d="M111 62 Q118 58 126 61" stroke={ink} strokeWidth="2.2" strokeLinecap="round" fill="none" />

        {/* Translucent 3D Glass Astronaut Bubble-Helmet Highlight Arc around Head */}
        <path
          d="M46 66 A 52 50 0 0 1 136 56"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.32"
          fill="none"
        />

        {/* Cute Button Nose */}
        <path d="M93 87 Q95 85 97 87" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />

        {/* Expressive Smile */}
        {isCheering ? (
          <g>
            <path
              d="M83 94 Q95 108 107 94 Z"
              fill="#D96880"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M88 100 Q95 96 102 100 Q95 105 88 100 Z" fill="#F6B0BE" />
          </g>
        ) : (
          <path
            d="M84 94 Q95 102 106 94"
            stroke={ink}
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </g>
    </svg>
  );
};

interface SpaceshipProps {
  fuelPercent: number;
  isCharging?: boolean;
  className?: string;
}

/**
 * Ultra-Detailed 3D Volumetric Watercolor-Clay Illustration: "Pırıltı-7 Uzay Gemisi"
 * Includes:
 * - 3D Cylindrical porcelain-enamel & cobalt hull with left specular highlight & right shadow
 * - Copper external fuel conduits / pipes on sides of hull
 * - Panoramic brass-rimmed dome showing quilted captain's chair, steering wheel, control dials & hanging star lantern
 * - Wingtip glowing amber lanterns & brass hydraulic landing struts
 * - Multi-layered billowing watercolor engine smoke & flame clouds
 */
export const SpaceshipIllustration: React.FC<SpaceshipProps> = ({
  fuelPercent,
  isCharging = false,
  className = 'w-44 h-44',
}) => {
  const engineActive = isCharging || fuelPercent >= 50;
  const ink = '#3A2E3F';

  return (
    <svg
      viewBox="0 0 240 230"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <clipPath id="shipHullClip">
          <path d="M120 22 C164 48, 178 104, 162 158 C140 168, 100 168, 78 158 C62 104, 76 48, 120 22 Z" />
        </clipPath>

        {/* 3D Cylindrical Porcelain-to-Cobalt Hull Gradient */}
        <linearGradient id="shipBaseWash" x1="66" y1="90" x2="174" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0EADE" />
          <stop offset="28%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#D5DFF2" />
          <stop offset="100%" stopColor="#8E9FD1" />
        </linearGradient>

        {/* Warm Burnt-Sienna Base Weathering */}
        <linearGradient id="shipSiennaWash" x1="120" y1="125" x2="120" y2="168" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E8C396" stopOpacity="0" />
          <stop offset="100%" stopColor="#D49A6A" stopOpacity="0.48" />
        </linearGradient>

        {/* 3D Terracotta-Rose Fin Wash */}
        <linearGradient id="shipFinWash" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FAD2DA" />
          <stop offset="48%" stopColor="#E27A8D" />
          <stop offset="100%" stopColor="#A84458" />
        </linearGradient>

        {/* 3D Wisteria & Plum Nose Cone Wash */}
        <linearGradient id="shipNoseWash" x1="82" y1="42" x2="158" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C8B8F2" />
          <stop offset="30%" stopColor="#EFE8FF" />
          <stop offset="72%" stopColor="#9A82D4" />
          <stop offset="100%" stopColor="#6950A3" />
        </linearGradient>

        {/* Antique Brass / Copper Trim Wash */}
        <linearGradient id="shipBrassWash" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFF0B8" />
          <stop offset="50%" stopColor="#E5B25D" />
          <stop offset="100%" stopColor="#AD732C" />
        </linearGradient>

        {/* Cockpit Interior Warm Glow */}
        <radialGradient id="shipCockpitInner" cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#3F5675" />
          <stop offset="65%" stopColor="#26334D" />
          <stop offset="100%" stopColor="#192136" />
        </radialGradient>
      </defs>

      {/* 1. Ambient Landing Puddle & Watercolor Splatters */}
      <g filter="url(#wc-paint)">
        <ellipse
          cx="120"
          cy="204"
          rx={engineActive ? '76' : '60'}
          ry="13"
          fill={engineActive ? '#FAD47B' : '#7AA8B8'}
          fillOpacity={engineActive ? '0.52' : '0.28'}
        />
        <circle cx="44" cy="72" r="3" fill="#FAD47B" fillOpacity="0.65" />
        <circle cx="194" cy="84" r="3.5" fill="#EA9CAE" fillOpacity="0.6" />
      </g>

      {/* 2. Multi-Layered 3D Watercolor Plume Clouds & Engine Fire */}
      {engineActive && (
        <g className="animate-engine-flame" filter="url(#wc-paint)">
          <circle cx="92" cy="194" r="17" fill="#F2948A" fillOpacity="0.6" />
          <circle cx="148" cy="194" r="17" fill="#F2948A" fillOpacity="0.6" />
          <circle cx="105" cy="205" r="19" fill="#F7C278" fillOpacity="0.72" />
          <circle cx="135" cy="205" r="19" fill="#F7C278" fillOpacity="0.72" />
          <path d="M90 168 Q120 228 150 168 Z" fill="#FFE07D" fillOpacity="0.95" />
          <path d="M103 168 Q120 210 137 168 Z" fill="#FFFFFF" />
        </g>
      )}

      {/* 3. Main 3D Painted Spaceship Assembly */}
      <g filter="url(#wc-soft)">
        {/* External Copper Side Conduits / Pipes */}
        <path
          d="M72 86 C60 88, 58 114, 70 118"
          stroke="url(#shipBrassWash)"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M72 86 C60 88, 58 114, 70 118"
          stroke={ink}
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M168 86 C180 88, 182 114, 170 118"
          stroke="#B57A32"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M168 86 C180 88, 182 114, 170 118"
          stroke={ink}
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />

        {/* Left & Right Swept 3D Wing Fins with Wingtip Lanterns & Landing Pads */}
        <g>
          {/* Left Wing */}
          <path
            d="M68 114 C36 124, 26 158, 38 184 C52 174, 66 162, 82 154 Z"
            fill="url(#shipFinWash)"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M66 124 C45 134, 37 155, 41 176" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" fill="none" />
          {/* Left Wingtip Amber Lantern */}
          <circle cx="33" cy="146" r="4" fill="#FFE07D" stroke={ink} strokeWidth="1.4" />
          {/* Left Landing Foot Pad */}
          <ellipse cx="38" cy="186" rx="12" ry="5" fill="url(#shipBrassWash)" stroke={ink} strokeWidth="2" />

          {/* Right Wing */}
          <path
            d="M172 114 C204 124, 214 158, 202 184 C188 174, 174 162, 158 154 Z"
            fill="url(#shipFinWash)"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M174 126 C194 136, 202 156, 198 176" stroke="#7A2838" strokeWidth="2" strokeLinecap="round" opacity="0.45" fill="none" />
          {/* Right Wingtip Amber Lantern */}
          <circle cx="207" cy="146" r="4" fill="#FFE07D" stroke={ink} strokeWidth="1.4" />
          {/* Right Landing Foot Pad */}
          <ellipse cx="202" cy="186" rx="12" ry="5" fill="url(#shipBrassWash)" stroke={ink} strokeWidth="2" />
        </g>

        {/* Ribbed 3D Engine Thruster Bell */}
        <path
          d="M90 156 L150 156 L142 175 L98 175 Z"
          fill="#5C648C"
          stroke={ink}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <line x1="94" y1="163" x2="146" y2="163" stroke="#ABB5DE" strokeWidth="2.2" />
        <line x1="96" y1="169" x2="144" y2="169" stroke="#393F5E" strokeWidth="2.2" />

        {/* Clipped Multi-Layered 3D Cylindrical Watercolor Fuselage */}
        <g clipPath="url(#shipHullClip)">
          <rect x="60" y="20" width="120" height="150" fill="url(#shipBaseWash)" />
          <rect x="60" y="120" width="120" height="50" fill="url(#shipSiennaWash)" />

          {/* Nose Cone Cap */}
          <path
            d="M120 22 C138 33, 151 48, 158 66 C135 73, 105 73, 82 66 C89 48, 102 33, 120 22 Z"
            fill="url(#shipNoseWash)"
          />
          {/* 3D Vertical Specular Highlight Strip Down Left-Center of Hull */}
          <path
            d="M104 28 C90 62, 88 112, 95 156"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.52"
            fill="none"
          />

          {/* Brass Collar Band under Nose Cone */}
          <path
            d="M80 63 C105 70, 135 70, 160 63 L162 70 C135 77, 105 77, 78 70 Z"
            fill="url(#shipBrassWash)"
            stroke={ink}
            strokeWidth="1.8"
          />

          {/* Vertical Panel Seam Lines & Sepia Rivets */}
          <path d="M92 72 C86 102, 86 132, 92 158" stroke={ink} strokeWidth="1.3" opacity="0.38" strokeDasharray="6 4" fill="none" />
          <path d="M148 72 C154 102, 154 132, 148 158" stroke={ink} strokeWidth="1.3" opacity="0.38" strokeDasharray="6 4" fill="none" />

          {/* Sepia Cross-Hatching along Right Hull Curve */}
          <g stroke={ink} strokeWidth="1.1" opacity="0.3" strokeLinecap="round">
            <line x1="152" y1="84" x2="164" y2="80" />
            <line x1="154" y1="92" x2="166" y2="88" />
            <line x1="155" y1="100" x2="167" y2="96" />
            <line x1="155" y1="108" x2="167" y2="104" />
            <line x1="154" y1="116" x2="166" y2="112" />
            <line x1="152" y1="124" x2="164" y2="120" />
          </g>
        </g>

        {/* Outer Fuselage Fountain-Pen Contour */}
        <path
          d="M120 22 C164 48, 178 104, 162 158 C140 168, 100 168, 78 158 C62 104, 76 48, 120 22 Z"
          stroke={ink}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Spire Fin Antenna with 3D Ringed Golden Planet Finial */}
        <line x1="120" y1="8" x2="120" y2="23" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="120" cy="8" r="5.2" fill="#FFE07D" stroke={ink} strokeWidth="2" />
        <ellipse cx="120" cy="8" rx="9.5" ry="2.6" transform="rotate(-18 120 8)" stroke={ink} strokeWidth="1.5" fill="none" />

        {/* Panoramic Brass-Rimmed Observatory Porthole Window (With Interior Cockpit!) */}
        <g>
          <circle cx="120" cy="100" r="27.5" fill="url(#shipBrassWash)" stroke={ink} strokeWidth="2.2" />
          <circle cx="120" cy="100" r="22.5" fill="url(#shipCockpitInner)" stroke={ink} strokeWidth="1.8" />

          {/* Cockpit Interior: Quilted Captain's Seat, Dashboard Dials & Hanging Star Lantern */}
          <path
            d="M107 118 C107 106, 133 106, 133 118 Z"
            fill="#E27A8D"
            stroke={ink}
            strokeWidth="1.5"
          />
          <path d="M104 114 Q120 108 136 114" stroke="#FFE07D" strokeWidth="1.8" fill="none" />
          <circle cx="114" cy="114" r="1.5" fill="#7ED9A6" />
          <circle cx="126" cy="114" r="1.5" fill="#F294A6" />

          <line x1="120" y1="78" x2="120" y2="86" stroke="#FFE07D" strokeWidth="1.3" />
          <circle cx="120" cy="88" r="3.2" fill="#FFE07D" />
          <circle cx="120" cy="88" r="6.5" fill="#FFE07D" fillOpacity="0.32" />

          {/* 3D Spherical Glass Glaze & Specular Highlight */}
          <circle cx="120" cy="100" r="22" fill="#9CE5DC" fillOpacity="0.26" />
          <path
            d="M104 86 A17 17 0 0 1 128 82"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.9"
            fill="none"
          />
          <circle cx="101" cy="94" r="2" fill="#FFFFFF" opacity="0.88" />

          {/* Brass Bezel Rivets */}
          <circle cx="120" cy="75.5" r="1.4" fill={ink} />
          <circle cx="120" cy="124.5" r="1.4" fill={ink} />
          <circle cx="95.5" cy="100" r="1.4" fill={ink} />
          <circle cx="144.5" cy="100" r="1.4" fill={ink} />
        </g>

        {/* Belly 3D Star-Fuel Crystal Gauge Tube */}
        <g>
          <rect
            x="92"
            y="136"
            width="56"
            height="15"
            rx="7.5"
            fill="#2E2947"
            stroke={ink}
            strokeWidth="2.2"
          />
          <rect
            x="95"
            y="139"
            width={Math.max(6, Math.min(50, (fuelPercent / 100) * 50))}
            height="9"
            rx="4.5"
            fill={fuelPercent >= 60 ? '#7ED9A6' : '#FFE07D'}
          />
          <line x1="98" y1="141" x2="142" y2="141" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
        </g>

        {/* Hand-Painted Celestial Insignias on Hull Sides */}
        <path
          d="M81 108 A5 5 0 1 0 85 116 A4 4 0 1 1 81 108 Z"
          fill="#FFE07D"
          stroke={ink}
          strokeWidth="1.2"
        />
        <path
          d="M157 108 L158.5 111.5 L162 112 L159.5 114.5 L160 118 L157 116 L154 118 L154.5 114.5 L152 112 L155.5 111.5 Z"
          fill="#FFE07D"
          stroke={ink}
          strokeWidth="1.2"
        />
      </g>
    </svg>
  );
};
