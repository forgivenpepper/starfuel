import React from 'react';
import { GalaxyConfig, GalaxyId } from '../data/galaxies';
import {
  FairySparkleStar,
  Star3DIcon,
  StarSlotEmptyIcon,
} from './illustrations/StorybookIcons';

interface GalaxyPortalProps {
  galaxy: GalaxyConfig;
  completedCount: number;
  totalCount: number;
  floatDelay?: string;
  isRecommended?: boolean;
  onSelect: (galaxy: GalaxyConfig) => void;
}

interface ClassVisualStyle {
  domeOverlay: string;
  ringMain: string;
  ringHighlight: string;
  bannerBg: string;
  bannerBorder: string;
  bannerText: string;
  classDot: string;
  sceneImg: string;
  sceneHint: string;
}

const CLASS_STYLES: Record<GalaxyId, ClassVisualStyle> = {
  'ev-isleri': {
    domeOverlay: 'rgba(138, 114, 172, 0.14)',
    ringMain: '#9B82B8',
    ringHighlight: '#2B241D',
    bannerBg: '#F6F0E0',
    bannerBorder: '#2B241D',
    bannerText: '#2B241D',
    classDot: '#7B6399',
    sceneImg: '/assets/laundry-closet-bg.jpg',
    sceneHint: 'Oda & Düzen',
  },
  'el-lezzeti': {
    domeOverlay: 'rgba(218, 168, 84, 0.16)',
    ringMain: '#DFB459',
    ringHighlight: '#2B241D',
    bannerBg: '#F6F0E0',
    bannerBorder: '#2B241D',
    bannerText: '#2B241D',
    classDot: '#C87D32',
    sceneImg: '/assets/kitchen-3d.jpg',
    sceneHint: 'Mutfak',
  },
  'carsi-saglik': {
    domeOverlay: 'rgba(74, 134, 153, 0.15)',
    ringMain: '#5D98AA',
    ringHighlight: '#2B241D',
    bannerBg: '#F6F0E0',
    bannerBorder: '#2B241D',
    bannerText: '#2B241D',
    classDot: '#4A8699',
    sceneImg: '/assets/market-3d.jpg',
    sceneHint: 'Çarşı',
  },
  'masal-gece': {
    domeOverlay: 'rgba(185, 67, 49, 0.13)',
    ringMain: '#C86755',
    ringHighlight: '#2B241D',
    bannerBg: '#F6F0E0',
    bannerBorder: '#2B241D',
    bannerText: '#2B241D',
    classDot: '#B94331',
    sceneImg: '/assets/bedroom-3d.jpg',
    sceneHint: 'Uyku & Masal',
  },
};

/**
 * Hand-Drawn Sketchbook Class Medallion ("Eskiz Sınıf Dünyası")
 * Drawn directly on pale-yellow sketch paper with dark charcoal ink double-rings,
 * diagonal pencil cross-hatch shadows, 3-object storytelling cluster, and ink-stamped star slots.
 */
export const GalaxyPortal: React.FC<GalaxyPortalProps> = ({
  galaxy,
  completedCount,
  totalCount,
  floatDelay = '0s',
  isRecommended = false,
  onSelect,
}) => {
  const isAllDone = totalCount > 0 && completedCount >= totalCount;
  const style = CLASS_STYLES[galaxy.id] || CLASS_STYLES['ev-isleri'];
  const visibleStars = Math.max(1, Math.min(totalCount || 3, 5));

  return (
    <button
      type="button"
      onClick={() => onSelect(galaxy)}
      style={{ animationDelay: floatDelay }}
      className="group relative flex flex-col items-center focus:outline-none transition-transform duration-300 ease-out hover:scale-105 active:scale-95 cursor-pointer galaxy-orb-drift"
      aria-label={`${galaxy.title} — ${style.sceneHint}`}
    >
      {/* Clean, Simple, Bold Round Sketchbook Class Stamp (Pinned with Masking Tape!) */}
      <div className="relative flex items-center justify-center">
        {/* Tiny Hand-Sketched Kraft Masking Tape Strip at Top */}
        <div
          className="pointer-events-none absolute -top-2 left-1/2 z-40 w-10 h-3.5 rounded-[3px] border-[1.5px] border-[#2B241D]/60 shadow-sm"
          style={{
            backgroundColor: 'rgba(232, 206, 148, 0.85)',
            transform: `translateX(-50%) rotate(${galaxy.id === 'ev-isleri' || galaxy.id === 'carsi-saglik' ? '-5deg' : '5deg'})`,
          }}
        />

        {/* Pulsing Dashed Ring ONLY on Recommended Class */}
        {isRecommended && !isAllDone && (
          <div className="pointer-events-none absolute -inset-2.5 rounded-full border-[2.5px] border-dashed border-[#B94331] animate-pulse-ring" />
        )}

        {/* BIG, CLEAN, SOLID CREAM-WHITE ROUND STAMP WITH CLASS-COLORED DRY-MARKER INNER RIM */}
        <div
          className="relative w-[138px] h-[138px] sm:w-[146px] sm:h-[146px] rounded-full flex items-center justify-center border-[4px] border-[#2B241D] transition-transform duration-200 group-hover:scale-[1.04] group-active:translate-y-1"
          style={{
            backgroundColor: '#FFFDF7',
            boxShadow: isAllDone
              ? 'inset 0 0 0 8px #D7E8C5, 4px 7px 0 #2B241D'
              : `inset 0 0 0 8px ${
                  galaxy.id === 'ev-isleri'
                    ? '#E2D6EE'
                    : galaxy.id === 'el-lezzeti'
                      ? '#F7E3A8'
                      : galaxy.id === 'carsi-saglik'
                        ? '#CFE5EB'
                        : '#F1D4CD'
                }, 4px 7px 0 #2B241D`,
          }}
        >
          {/* Single Big, Crystal-Clear Hero Class Icon (Zero Overlapping Clutter!) */}
          <img
            src={galaxy.vignetteSprites.main}
            alt={galaxy.title}
            draggable={false}
            className="relative z-10 w-[88px] h-[88px] sm:w-[94px] sm:h-[94px] object-contain drop-shadow-[2px_3px_0_rgba(43,36,29,0.22)] transition-transform duration-200 group-hover:scale-105"
          />
        </div>

        {/* Completed Check Stamp (Top-Right) */}
        {isAllDone && (
          <div className="absolute -top-1 -right-1 z-30 w-9 h-9 rounded-full bg-[#6D8B4E] text-[#FFFDF7] border-[2.5px] border-[#2B241D] shadow-[2px_2px_0_#2B241D] flex items-center justify-center text-[16px] font-extrabold">
            ✓
          </div>
        )}
      </div>

      {/* CLEAN, BIG CLASS TITLE + SIMPLE STARS */}
      <div
        className="mt-2 z-30 rounded-2xl px-4 py-1.5 border-[2.5px] border-[#2B241D] flex flex-col items-center gap-1 shadow-[0_4px_0_#2B241D]"
        style={{
          backgroundColor: isAllDone ? '#DFECD0' : '#FFFDF7',
        }}
      >
        <div className="flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#2B241D]"
            style={{ backgroundColor: isAllDone ? '#6D8B4E' : style.classDot }}
          />
          <span className="font-storybook text-[15.5px] font-extrabold leading-none whitespace-nowrap text-[#2B241D]">
            {galaxy.shortTitle}
          </span>
        </div>

        <div className="flex items-center justify-center gap-1">
          {Array.from({ length: visibleStars }).map((_, idx) => {
            const filled = idx < completedCount;
            return filled ? (
              <span key={idx}>
                <Star3DIcon className="w-4 h-4" />
              </span>
            ) : (
              <span key={idx}>
                <StarSlotEmptyIcon className="w-3.5 h-3.5" />
              </span>
            );
          })}
        </div>
      </div>
    </button>
  );
};
