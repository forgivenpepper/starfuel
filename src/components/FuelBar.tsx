import React from 'react';
import { Star3DIcon } from './illustrations/StorybookIcons';

interface FuelBarProps {
  fuel: number;
  maxFuel: number;
  isCharging?: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenMap: () => void;
  showHomeButton?: boolean;
  onBackToBase?: () => void;
  isEditMode?: boolean;
  onToggleEditMode?: () => void;
}

/**
 * Boutique Frosted-Glass Game Top Bar ("Üst Bar")
 * - Unified crisp pure-white elevated surfaces with consistent 44px height & spacing
 * - Liquid Star-Fuel progress gauge with live percentage badge & 2.5D Home Planet goal
 * - Clean custom vector icons (zero raw emojis or jagged strokes)
 */
export const FuelBar: React.FC<FuelBarProps> = ({
  fuel,
  maxFuel,
  isCharging = false,
  isMuted,
  onToggleMute,
  onOpenMap,
  showHomeButton = false,
  onBackToBase,
  isEditMode = false,
  onToggleEditMode,
}) => {
  const percentage = Math.min(100, Math.max(0, Math.round((fuel / maxFuel) * 100)));
  const isFull = percentage >= 100;

  return (
    <header className="w-full px-3 pt-2.5 pb-1.5 z-30 flex items-center gap-2 select-none">
      {/* Crisp Minimal Back Button */}
      {showHomeButton && onBackToBase && (
        <button
          type="button"
          onClick={onBackToBase}
          aria-label="Geri Dön"
          title="Geri Dön"
          className="w-11 h-11 rounded-full bg-[#F7F2E6] border-[2px] border-[#2B241D] shadow-[2px_3px_0_#2B241D] hover:bg-[#FFFBF0] hover:-translate-y-0.5 active:translate-y-0.5 flex items-center justify-center shrink-0 text-[#2B241D] transition-all"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      )}

      {/* Main Boutique Star-Fuel Progress Capsule */}
      <button
        type="button"
        onClick={onOpenMap}
        className="group flex-1 h-11 rounded-full bg-[#F7F2E6] border-[2px] border-[#2B241D] shadow-[2px_3px_0_#2B241D] hover:bg-[#FFFBF0] active:translate-y-0.5 px-1.5 flex items-center gap-2 cursor-pointer transition-all min-w-0"
        title="Yolculuk Haritasını Gör"
        aria-label={`Yıldız Yakıtı yüzde ${percentage}. Yolculuk haritasını aç.`}
      >
        {/* Warm Golden Star Crest */}
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
            isCharging
              ? 'bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] scale-110 shadow-[0_0_14px_rgba(245,158,11,0.65)] animate-gentle-bob'
              : 'bg-gradient-to-b from-[#FFF6C8] to-[#F6C445] shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_2px_6px_rgba(218,155,36,0.28)]'
          }`}
        >
          <Star3DIcon className="w-5 h-5" />
        </div>

        {/* Liquid Star-Fuel Gauge + Crisp Percentage */}
        <div className="flex-1 flex flex-col justify-center gap-0.5 min-w-0">
          <div className="w-full h-3.5 rounded-full bg-[#E6DEC9] border-[1.5px] border-[#2B241D] p-[1.5px] relative overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out relative overflow-hidden"
              style={{
                width: `${Math.max(12, percentage)}%`,
                background: isFull
                  ? 'repeating-linear-gradient(-45deg, #6D8B4E 0px, #6D8B4E 6px, #7E9D5C 6px, #7E9D5C 10px)'
                  : 'repeating-linear-gradient(-45deg, #DFB459 0px, #DFB459 6px, #E8C472 6px, #E8C472 10px)',
              }}
            />
          </div>

          <div className="flex items-center justify-between px-0.5 leading-none">
            <span className="font-storybook text-[10px] font-bold text-[#7D6854] tracking-wide">
              Yıldız Yakıtı
            </span>
            <span
              className={`font-storybook text-[10.5px] font-extrabold ${
                isFull ? 'text-[#186A42]' : 'text-[#A86410]'
              }`}
            >
              %{percentage}
            </span>
          </div>
        </div>

        {/* 2.5D Home Planet Goal Emblem */}
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
            isFull
              ? 'bg-[#DCFCE7] ring-2 ring-[#4CC587] scale-108 animate-gentle-bob'
              : 'bg-[#EEFBF3] border border-[#BDE9CF]'
          }`}
        >
          <img
            src="/assets/sprites/welcome-planet-2d.png"
            alt="Ev Gezegeni"
            draggable={false}
            className="w-6 h-6 object-contain"
          />
        </div>
      </button>

      {/* Unified Utility Action Pill Group (Map, Sound, Studio — Hand-Inked Sketchbook Pill!) */}
      <div className="h-11 rounded-full bg-[#F7F2E6] border-[2px] border-[#2B241D] shadow-[2px_3px_0_#2B241D] px-1 flex items-center gap-0.5 shrink-0">
        {/* Star-Journey Map Button */}
        <button
          type="button"
          onClick={onOpenMap}
          aria-label="Zumi'nin Gezegen Haritasını Aç"
          title="Gezegen Haritası"
          className="w-9 h-9 rounded-full bg-[#FFF7DF] hover:bg-[#FFEDC0] active:scale-90 text-[#9A5D14] flex items-center justify-center transition"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-[18px] h-[18px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
            <line x1="9" y1="3" x2="9" y2="18" />
            <line x1="15" y1="6" x2="15" y2="21" />
          </svg>
        </button>

        {/* Sound Mute / Unmute Button */}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
          title={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
          className={`w-9 h-9 rounded-full active:scale-90 flex items-center justify-center transition ${
            isMuted
              ? 'bg-[#FFF1F3] text-[#C83757] hover:bg-[#FDE2E7]'
              : 'hover:bg-[#F7F2EA] text-[#4E3B2B]'
          }`}
        >
          {isMuted ? (
            <svg
              viewBox="0 0 24 24"
              className="w-[18px] h-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              className="w-[18px] h-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
        </button>

        {/* Clean Level Design Studio Toggle Button (Minimal Sliders Icon — Zero Raw Emoji!) */}
        {onToggleEditMode && (
          <button
            type="button"
            onClick={onToggleEditMode}
            aria-label="Bölüm Tasarım Stüdyosunu Aç/Kapat"
            title="Bölüm Tasarım Stüdyosu"
            className={`w-9 h-9 rounded-full active:scale-90 flex items-center justify-center transition ${
              isEditMode
                ? 'bg-[#38BDF8] text-white shadow-[0_0_12px_rgba(56,189,248,0.65)]'
                : 'hover:bg-[#F7F2EA] text-[#5C4938]'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-[18px] h-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="4" y1="21" x2="4" y2="14" />
              <line x1="4" y1="10" x2="4" y2="3" />
              <line x1="12" y1="21" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12" y2="3" />
              <line x1="20" y1="21" x2="20" y2="16" />
              <line x1="20" y1="12" x2="20" y2="3" />
              <line x1="1" y1="14" x2="7" y2="14" />
              <line x1="9" y1="8" x2="15" y2="8" />
              <line x1="17" y1="16" x2="23" y2="16" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
};
