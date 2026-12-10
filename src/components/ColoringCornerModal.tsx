import React, { useEffect, useState } from 'react';
import { Star3DIcon } from './illustrations/StorybookIcons';
import { soundEngine } from '../utils/soundEngine';
import { spawnSparkleBurstAt } from '../utils/dragFlight';

interface ColoringCornerModalProps {
  onClose: () => void;
}

type ColoringPageId = 'rocket' | 'cat' | 'planet';

const CRAYON_COLORS = [
  { id: 'coral', hex: '#FF7EA4', label: 'Pembe' },
  { id: 'sun', hex: '#FFD64F', label: 'Sarı' },
  { id: 'mint', hex: '#6ADDB0', label: 'Yeşil' },
  { id: 'sky', hex: '#62C2F8', label: 'Mavi' },
  { id: 'lavender', hex: '#B488FA', label: 'Mor' },
  { id: 'peach', hex: '#FFA266', label: 'Turuncu' },
  { id: 'red', hex: '#F26464', label: 'Kırmızı' },
  { id: 'cream', hex: '#FFF4D4', label: 'Krem' },
];

const PAGES: { id: ColoringPageId; label: string }[] = [
  { id: 'rocket', label: 'Pırıltı-7' },
  { id: 'cat', label: 'Kedicik' },
  { id: 'planet', label: 'Gezegen' },
];

/**
 * Calm, Joyful Tap-to-Fill Storybook Coloring Corner ("Yıldız Boyama Köşesi")
 * Kids aged 5-7 pick a bright crayon color and tap any area to fill it cleanly without going outside the lines!
 */
export const ColoringCornerModal: React.FC<ColoringCornerModalProps> = ({ onClose }) => {
  const [pageId, setPageId] = useState<ColoringPageId>('rocket');
  const [selectedColor, setSelectedColor] = useState<string>(CRAYON_COLORS[0].hex);
  const [fills, setFills] = useState<Record<string, string>>({});

  useEffect(() => {
    soundEngine.speakTurkish(
      'Yıldız Boyama Köşesine hoş geldin! Aşağıdan bir renk seç ve resmin istediğin yerine dokun!'
    );
  }, []);

  const getFill = (regionKey: string, fallback = '#FFFFFF') =>
    fills[`${pageId}-${regionKey}`] || fallback;

  const paintRegion = (regionKey: string, e: React.MouseEvent<SVGElement>) => {
    setFills((prev) => ({ ...prev, [`${pageId}-${regionKey}`]: selectedColor }));
    soundEngine.playSparkleAction();
    spawnSparkleBurstAt(e.clientX, e.clientY, selectedColor);
  };

  const resetCurrentPage = () => {
    soundEngine.playPickup();
    setFills((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith(`${pageId}-`)) delete next[k];
      });
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#181430]/75 backdrop-blur-md p-3 select-none">
      <div className="w-full max-w-[404px] rounded-[30px] bg-gradient-to-b from-[#FFFFFF] to-[#F7F3FF] border-[3px] border-white shadow-[0_24px_54px_rgba(20,14,52,0.45)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2.5 border-b border-[#EAE2FA]">
          <div className="flex items-center gap-2">
            <Star3DIcon className="w-6 h-6" />
            <div>
              <h2 className="font-storybook text-[17px] font-extrabold text-[#34255E] leading-tight">
                Yıldız Boyama Köşesi
              </h2>
              <p className="text-[11px] font-bold text-[#74659B]">
                Renk seç ve dokunarak boya!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playPickup();
              onClose();
            }}
            className="w-9 h-9 rounded-full bg-white border border-[#E0D6F5] text-[#4E3C82] font-extrabold text-sm shadow-sm hover:scale-105 active:scale-95 transition flex items-center justify-center"
            aria-label="Kapat"
          >
            ✕
          </button>
        </div>

        {/* Page Switcher + Reset */}
        <div className="px-4 pt-2.5 pb-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {PAGES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  soundEngine.playPickup();
                  setPageId(p.id);
                }}
                className={`px-3 py-1 rounded-full text-[12px] font-extrabold transition ${
                  pageId === p.id
                    ? 'bg-[#6F54D8] text-white shadow-sm'
                    : 'bg-white border border-[#E4DCF6] text-[#584688]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={resetCurrentPage}
            className="px-2.5 py-1 rounded-full bg-white border border-[#EADAE6] text-[11px] font-bold text-[#8E3B5A]"
          >
            Sıfırla
          </button>
        </div>

        {/* Interactive Tap-to-Fill Coloring Paper */}
        <div className="px-4 py-2">
          <div className="w-full h-[270px] rounded-[24px] bg-[#FFFDF9] border-[2.5px] border-[#EAE0FA] shadow-inner flex items-center justify-center p-3">
            {pageId === 'rocket' && (
              <svg viewBox="0 0 240 240" className="w-full h-full cursor-pointer">
                {/* Sky Background */}
                <rect
                  x="8"
                  y="8"
                  width="224"
                  height="224"
                  rx="24"
                  fill={getFill('sky', '#F5F8FF')}
                  stroke="#D8D0EE"
                  strokeWidth="2.5"
                  onClick={(e) => paintRegion('sky', e)}
                />
                {/* Stars */}
                <path
                  d="M42 42 L46 52 L56 54 L48 61 L50 72 L42 66 L34 72 L36 61 L28 54 L38 52 Z"
                  fill={getFill('star1', '#FFF8D6')}
                  stroke="#4B3B72"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  onClick={(e) => paintRegion('star1', e)}
                />
                <path
                  d="M196 52 L199 60 L207 62 L201 68 L202 76 L196 72 L190 76 L191 68 L185 62 L193 60 Z"
                  fill={getFill('star2', '#FFF8D6')}
                  stroke="#4B3B72"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  onClick={(e) => paintRegion('star2', e)}
                />
                {/* Rocket Flame */}
                <path
                  d="M100 176 C96 202 110 218 120 224 C130 218 144 202 140 176 Z"
                  fill={getFill('flame', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  onClick={(e) => paintRegion('flame', e)}
                />
                {/* Left & Right Fins */}
                <path
                  d="M84 132 C62 146 56 172 64 188 L88 172 Z"
                  fill={getFill('finL', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  onClick={(e) => paintRegion('finL', e)}
                />
                <path
                  d="M156 132 C178 146 184 172 176 188 L152 172 Z"
                  fill={getFill('finR', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  onClick={(e) => paintRegion('finR', e)}
                />
                {/* Rocket Body */}
                <path
                  d="M120 24 C150 48 162 92 156 174 L84 174 C78 92 90 48 120 24 Z"
                  fill={getFill('body', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                  onClick={(e) => paintRegion('body', e)}
                />
                {/* Rocket Nose Cone */}
                <path
                  d="M120 24 C136 37 146 54 150 72 L90 72 C94 54 104 37 120 24 Z"
                  fill={getFill('nose', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  onClick={(e) => paintRegion('nose', e)}
                />
                {/* Porthole Rim & Glass */}
                <circle
                  cx="120"
                  cy="116"
                  r="24"
                  fill={getFill('rim', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3"
                  onClick={(e) => paintRegion('rim', e)}
                />
                <circle
                  cx="120"
                  cy="116"
                  r="15"
                  fill={getFill('window', '#EFF8FF')}
                  stroke="#4B3B72"
                  strokeWidth="2.6"
                  onClick={(e) => paintRegion('window', e)}
                />
              </svg>
            )}

            {pageId === 'cat' && (
              <svg viewBox="0 0 240 240" className="w-full h-full cursor-pointer">
                <rect
                  x="8"
                  y="8"
                  width="224"
                  height="224"
                  rx="24"
                  fill={getFill('bg', '#FFF9F0')}
                  stroke="#D8D0EE"
                  strokeWidth="2.5"
                  onClick={(e) => paintRegion('bg', e)}
                />
                {/* Round Cushion */}
                <ellipse
                  cx="120"
                  cy="182"
                  rx="88"
                  ry="32"
                  fill={getFill('cushion', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3.2"
                  onClick={(e) => paintRegion('cushion', e)}
                />
                {/* Cat Body */}
                <ellipse
                  cx="132"
                  cy="144"
                  rx="54"
                  ry="40"
                  fill={getFill('body', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3.2"
                  onClick={(e) => paintRegion('body', e)}
                />
                {/* Curled Tail */}
                <path
                  d="M174 156 C198 152 204 128 186 120 C176 116 170 124 176 132 C182 138 178 144 166 146 Z"
                  fill={getFill('tail', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3"
                  onClick={(e) => paintRegion('tail', e)}
                />
                {/* Ears */}
                <path
                  d="M64 102 L58 64 L92 84 Z"
                  fill={getFill('earL', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  onClick={(e) => paintRegion('earL', e)}
                />
                <path
                  d="M126 84 L152 64 L148 104 Z"
                  fill={getFill('earR', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  onClick={(e) => paintRegion('earR', e)}
                />
                {/* Cat Head */}
                <circle
                  cx="104"
                  cy="120"
                  r="42"
                  fill={getFill('head', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3.2"
                  onClick={(e) => paintRegion('head', e)}
                />
                {/* Sleeping Eyes & Cute Smile */}
                <path d="M84 118 Q91 124 98 118" stroke="#4B3B72" strokeWidth="3" strokeLinecap="round" fill="none" />
                <path d="M110 118 Q117 124 124 118" stroke="#4B3B72" strokeWidth="3" strokeLinecap="round" fill="none" />
                <circle
                  cx="104"
                  cy="128"
                  r="4.5"
                  fill={getFill('nose', '#FFB5C8')}
                  stroke="#4B3B72"
                  strokeWidth="2"
                  onClick={(e) => paintRegion('nose', e)}
                />
              </svg>
            )}

            {pageId === 'planet' && (
              <svg viewBox="0 0 240 240" className="w-full h-full cursor-pointer">
                <rect
                  x="8"
                  y="8"
                  width="224"
                  height="224"
                  rx="24"
                  fill={getFill('space', '#F3F0FF')}
                  stroke="#D8D0EE"
                  strokeWidth="2.5"
                  onClick={(e) => paintRegion('space', e)}
                />
                {/* Back Ring */}
                <ellipse
                  cx="120"
                  cy="126"
                  rx="94"
                  ry="28"
                  transform="rotate(-14 120 126)"
                  fill="none"
                  stroke={getFill('ring', '#FFE282')}
                  strokeWidth="14"
                  onClick={(e) => paintRegion('ring', e)}
                />
                {/* Planet Sphere */}
                <circle
                  cx="120"
                  cy="124"
                  r="64"
                  fill={getFill('sphere', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3.4"
                  onClick={(e) => paintRegion('sphere', e)}
                />
                {/* Mushroom Cottage Roof & Base */}
                <rect
                  x="104"
                  y="60"
                  width="32"
                  height="26"
                  rx="6"
                  fill={getFill('houseBase', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="2.8"
                  onClick={(e) => paintRegion('houseBase', e)}
                />
                <path
                  d="M90 64 C90 36 150 36 150 64 Z"
                  fill={getFill('roof', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  onClick={(e) => paintRegion('roof', e)}
                />
                {/* Cute Crater Dots */}
                <circle
                  cx="92"
                  cy="134"
                  r="14"
                  fill={getFill('spot1', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="2.6"
                  onClick={(e) => paintRegion('spot1', e)}
                />
                <circle
                  cx="148"
                  cy="144"
                  r="11"
                  fill={getFill('spot2', '#FFFFFF')}
                  stroke="#4B3B72"
                  strokeWidth="2.6"
                  onClick={(e) => paintRegion('spot2', e)}
                />
              </svg>
            )}
          </div>
        </div>

        {/* Big Kid-Friendly Crayon Palette */}
        <div className="px-4 pb-4 pt-1">
          <div className="grid grid-cols-8 gap-1.5">
            {CRAYON_COLORS.map((c) => {
              const active = selectedColor === c.hex;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playPickup();
                    setSelectedColor(c.hex);
                  }}
                  aria-label={c.label}
                  className={`h-10 rounded-full border-[3px] transition-transform cursor-pointer ${
                    active
                      ? 'border-[#3A2866] scale-115 shadow-md -translate-y-1'
                      : 'border-white shadow-sm hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
