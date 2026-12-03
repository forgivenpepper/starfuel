import React from 'react';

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
 * Child-Friendly (Age 5-7) Visual 3D Star Fuel Header
 * Includes:
 * - Big 3D Back/Home button (when inside Mission Room)
 * - 3D Liquid Star-Fuel Capsule ending with Zumi's Home Planet icon at the 100% goal mark
 * - Big 3D Star-Journey Map button (opens Zumi's Home Planet Map)
 * - Big 3D Sound toggle button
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

  return (
    <header className="w-full px-3 pt-2.5 pb-1 z-30 flex items-center gap-1.5">
      {/* Big Friendly 3D Back Button */}
      {showHomeButton && onBackToBase && (
        <button
          type="button"
          onClick={onBackToBase}
          aria-label="Geri Dön"
          className="w-10 h-10 p-2 soft-3d-pill bg-white hover:bg-[#FFF9ED] active:scale-90 border-2 border-[#E8C882] flex items-center justify-center shrink-0 transition-transform"
        >
          <svg viewBox="0 0 36 36" className="w-5 h-5" fill="none">
            <path
              d="M16 7 L6 18 L16 29 M7 18 L30 18"
              stroke="#5A465C"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}

      {/* Main 3D Glass & Watercolor Star-Fuel Capsule */}
      <div
        onClick={onOpenMap}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onOpenMap();
        }}
        className="flex-1 soft-3d-pill bg-white border-2 border-[#E8C882] px-2 py-1 flex items-center gap-2 cursor-pointer hover:brightness-102 active:scale-[0.99] transition"
        title="Yolculuk Haritasını Gör"
      >
        {/* 3D Glowing Star Medallion */}
        <div
          className={`relative w-9 h-9 rounded-full bg-gradient-to-b from-[#FFF3B8] via-[#FAD06C] to-[#E29B38] border-2 border-[#6B4E2E] shadow-[0_4px_10px_rgba(226,155,56,0.45),inset_0_2px_4px_#FFFFFF] flex items-center justify-center shrink-0 transition-transform duration-300 ${
            isCharging ? 'scale-115 animate-gentle-bob' : ''
          }`}
        >
          <svg viewBox="0 0 36 36" className="w-5 h-5" fill="none">
            <path
              d="M18 4 L22 12.8 L31.5 14 L24.5 20.5 L26.3 30 L18 25.2 L9.7 30 L11.5 20.5 L4.5 14 L14 12.8 Z"
              fill="#FFFDF8"
              stroke="#6B4E2E"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* 3D Cylindrical Liquid Star-Fuel Tube with Shimmer */}
        <div className="flex-1 h-6 bg-[#E5D9C3] rounded-full p-0.5 border-2 border-[#7A6352]/55 shadow-[inset_0_3px_6px_rgba(70,50,35,0.28)] relative overflow-hidden flex items-center">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out relative overflow-hidden"
            style={{
              width: `${Math.max(14, percentage)}%`,
              background:
                percentage >= 100
                  ? 'linear-gradient(180deg, #C8F7DC 0%, #7ED9A6 50%, #4FB380 100%)'
                  : 'linear-gradient(180deg, #FFF5BA 0%, #FAD066 50%, #E59838 100%)',
              boxShadow: isCharging
                ? '0 0 16px rgba(126, 217, 166, 0.9)'
                : '0 2px 6px rgba(229, 152, 56, 0.45)',
            }}
          >
            <div className="absolute inset-x-1.5 top-0.5 h-1.5 bg-white/75 rounded-full" />
            <div className="pointer-events-none absolute inset-y-0 w-8 bg-gradient-to-r from-transparent via-white/55 to-transparent animate-shimmer-sweep" />
          </div>

          {/* Milestone Dots inside the Tube */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-evenly px-3">
            {[33, 66].map((mark, idx) => {
              const reached = percentage >= mark;
              return (
                <div
                  key={idx}
                  className={`w-2.5 h-2.5 rounded-full transition-transform duration-300 flex items-center justify-center ${
                    reached ? 'bg-white scale-110 shadow-[0_0_6px_#FFF]' : 'bg-[#8C7765]/35'
                  }`}
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full ${
                      reached ? 'bg-[#E59838]' : 'bg-[#FFFDF8]/60'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Destination Home Planet Mini Emblem */}
        <div
          className={`w-8 h-8 rounded-full border-2 border-[#3E3242] flex items-center justify-center shrink-0 shadow-sm transition-transform ${
            percentage >= 100
              ? 'bg-[#8CE8B8] scale-110 animate-gentle-bob'
              : 'bg-[#D6F2E2]'
          }`}
        >
          <svg viewBox="0 0 36 36" className="w-5 h-5" fill="none">
            <circle cx="18" cy="20" r="10" fill="#68C496" stroke="#3E3242" strokeWidth="1.6" />
            <path d="M13 11 L13 7 L23 7 L23 11 Z" fill="#FFF8EB" stroke="#3E3242" strokeWidth="1.3" />
            <path d="M11 7 C11 1, 25 1, 25 7 Z" fill="#E87A90" stroke="#3E3242" strokeWidth="1.4" />
            <ellipse
              cx="18"
              cy="20"
              rx="15"
              ry="4"
              transform="rotate(-14 18 20)"
              stroke="#FAD47B"
              strokeWidth="1.8"
              fill="none"
            />
          </svg>
        </div>
      </div>

      {/* Big Tactile 3D Star-Journey Map Button */}
      <button
        type="button"
        onClick={onOpenMap}
        aria-label="Zumi'nin Gezegen Haritasını Aç"
        className="w-10 h-10 p-1.5 soft-3d-pill bg-gradient-to-b from-[#FFF8DC] to-[#F5D68E] hover:brightness-105 active:scale-90 border-2 border-[#C99B42] flex items-center justify-center shrink-0 transition-transform relative"
        title="Gezegen Haritası"
      >
        <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
          <path
            d="M6 9 L14 6 L22 9 L30 6 L30 27 L22 30 L14 27 L6 30 Z"
            fill="#FFF9EB"
            stroke="#3E3242"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="14" y1="6" x2="14" y2="27" stroke="#D9B882" strokeWidth="1.5" />
          <line x1="22" y1="9" x2="22" y2="30" stroke="#D9B882" strokeWidth="1.5" />
          <path
            d="M10 23 Q18 19 25 13"
            stroke="#D96B82"
            strokeWidth="2"
            strokeDasharray="2.5 2.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="25" cy="13" r="3.5" fill="#68C496" stroke="#3E3242" strokeWidth="1.4" />
        </svg>
      </button>

      {/* Big Tactile 3D Sound Button */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
        className="w-10 h-10 p-2 soft-3d-pill bg-white hover:bg-[#FFF9ED] active:scale-90 border-2 border-[#E8C882] flex items-center justify-center text-[#5A465C] shrink-0 transition-transform"
      >
        {isMuted ? (
          <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#D96B82]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#D4882A]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        )}
      </button>

      {/* Harmonized Storybook Level Design Studio Button */}
      {onToggleEditMode && (
        <button
          type="button"
          onClick={onToggleEditMode}
          aria-label="Bölüm Tasarım Stüdyosunu Aç/Kapat"
          title="🛠️ Bölüm Tasarım Stüdyosu"
          className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 text-sm transition-all active:scale-90 ${
            isEditMode
              ? 'bg-gradient-to-b from-[#7DD3FC] to-[#38BDF8] border-white text-[#0F172A] shadow-[0_0_16px_rgba(56,189,248,0.8)] scale-105'
              : 'soft-3d-pill bg-white border-[#E8C882] text-[#4A3219] hover:bg-[#FFF9ED]'
          }`}
        >
          <span>🛠️</span>
        </button>
      )}
    </header>
  );
};
