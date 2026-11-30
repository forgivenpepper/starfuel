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
    <header className="w-full px-3.5 pt-3 pb-1 z-30 flex items-center gap-2">
      {/* Big Friendly 3D Home Button (Only shown inside Mission Room) */}
      {showHomeButton && onBackToBase && (
        <button
          type="button"
          onClick={onBackToBase}
          aria-label="Uzay Üssüne Dön"
          className="w-12 h-12 p-2 soft-3d-pill bg-[#FFF9ED] hover:bg-[#FFF2D6] active:scale-90 border-2 border-[#E2C285] flex items-center justify-center shrink-0 transition-transform"
        >
          <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
            <path
              d="M16 7 L6 18 L16 29 M7 18 L30 18"
              stroke="#5A465C"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}

      {/* Main 3D Glass & Watercolor Star-Fuel Capsule (Tapping it also opens the Journey Map!) */}
      <div
        onClick={onOpenMap}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onOpenMap();
        }}
        className="flex-1 soft-3d-pill bg-[#FFF9ED]/95 border-2 border-[#E5C98E] px-2.5 py-1.5 flex items-center gap-2.5 cursor-pointer hover:brightness-102 active:scale-[0.99] transition"
        title="Yolculuk Haritasını Gör"
      >
        {/* 3D Spinning/Glowing Star Medallion */}
        <div
          className={`relative w-10 h-10 rounded-full bg-gradient-to-b from-[#FFF3B8] via-[#FAD06C] to-[#E29B38] border-2 border-[#6B4E2E] shadow-[0_4px_10px_rgba(226,155,56,0.45),inset_0_2px_4px_#FFFFFF] flex items-center justify-center shrink-0 transition-transform duration-300 ${
            isCharging ? 'scale-115 animate-bounce' : ''
          }`}
        >
          <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
            <path
              d="M18 4 L22 12.8 L31.5 14 L24.5 20.5 L26.3 30 L18 25.2 L9.7 30 L11.5 20.5 L4.5 14 L14 12.8 Z"
              fill="#FFFDF8"
              stroke="#6B4E2E"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* 3D Cylindrical Liquid Star-Fuel Tube */}
        <div className="flex-1 h-7 bg-[#E5D9C3] rounded-full p-1 border-2 border-[#7A6352]/60 shadow-[inset_0_3px_6px_rgba(70,50,35,0.28)] relative overflow-hidden flex items-center">
          {/* 3D Glowing Liquid Fill */}
          <div
            className="h-full rounded-full transition-all duration-500 ease-out relative overflow-hidden"
            style={{
              width: `${Math.max(12, percentage)}%`,
              background:
                percentage >= 100
                  ? 'linear-gradient(180deg, #C8F7DC 0%, #7ED9A6 50%, #4FB380 100%)'
                  : 'linear-gradient(180deg, #FFF5BA 0%, #FAD066 50%, #E59838 100%)',
              boxShadow: isCharging
                ? '0 0 16px rgba(126, 217, 166, 0.9)'
                : '0 2px 6px rgba(229, 152, 56, 0.45)',
            }}
          >
            <div className="absolute inset-x-2 top-0.5 h-2 bg-white/70 rounded-full" />
          </div>

          {/* Milestone Dots inside the Tube */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-evenly px-3">
            {[33, 66].map((mark, idx) => {
              const reached = percentage >= mark;
              return (
                <div
                  key={idx}
                  className={`w-3 h-3 rounded-full transition-transform duration-300 flex items-center justify-center ${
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

        {/* Destination Home Planet Mini Emblem at End of Fuel Bar! */}
        <div
          className={`w-9 h-9 rounded-full border-2 border-[#3E3242] flex items-center justify-center shrink-0 shadow-sm transition-transform ${
            percentage >= 100
              ? 'bg-[#8CE8B8] scale-110 animate-bounce'
              : 'bg-[#D6F2E2]'
          }`}
        >
          <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
            <circle cx="18" cy="20" r="10" fill="#68C496" stroke="#3E3242" strokeWidth="1.6" />
            {/* Tiny Mushroom Roof House on Top of Home Planet */}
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
        className="w-12 h-12 p-2 soft-3d-pill bg-gradient-to-b from-[#FFF8DC] to-[#F5D68E] hover:brightness-105 active:scale-90 border-2 border-[#C99B42] flex items-center justify-center shrink-0 transition-transform relative"
        title="Gezegen Haritası"
      >
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none">
          {/* Rolled 3D Watercolor Map Scroll & Dotted Planet Trail */}
          <path
            d="M6 9 L14 6 L22 9 L30 6 L30 27 L22 30 L14 27 L6 30 Z"
            fill="#FFF9EB"
            stroke="#3E3242"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="14" y1="6" x2="14" y2="27" stroke="#D9B882" strokeWidth="1.5" />
          <line x1="22" y1="9" x2="22" y2="30" stroke="#D9B882" strokeWidth="1.5" />
          {/* Dotted route to green home planet on map icon */}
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
        className="w-11 h-11 p-2 soft-3d-pill bg-[#FFF9ED] hover:bg-[#FFF2D6] active:scale-90 border-2 border-[#E2C285] flex items-center justify-center text-[#5A465C] shrink-0 transition-transform"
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

      {/* Level Design Studio (Bölüm Tasarla) Toggle Button */}
      {onToggleEditMode && (
        <button
          type="button"
          onClick={onToggleEditMode}
          aria-label="Bölüm Tasarım Aracını Aç/Kapat"
          title="🛠️ Bölüm Tasarım Stüdyosu (Konum ve Boyut Ayarla)"
          className={`h-11 px-2.5 soft-3d-pill border-2 flex items-center justify-center gap-1 shrink-0 font-black text-xs transition-all ${
            isEditMode
              ? 'bg-[#38BDF8] border-[#0F172A] text-[#0F172A] shadow-[0_0_16px_#38BDF8] scale-105'
              : 'bg-[#1E293B] hover:bg-[#334155] border-[#38BDF8]/80 text-[#38BDF8]'
          }`}
        >
          <span>🛠️</span>
          <span className="hidden sm:inline">{isEditMode ? 'Editör Açık' : 'Tasarla'}</span>
        </button>
      )}
    </header>
  );
};
