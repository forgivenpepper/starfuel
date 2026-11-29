import React from 'react';

interface PortalTransitionProps {
  direction: 'entering' | 'returning';
}

/**
 * Purely Visual 3D Watercolor Portal Vortex Transition (No heavy reading for 5-7 age group)
 */
export const PortalTransition: React.FC<PortalTransitionProps> = ({ direction }) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1B1833]/92 backdrop-blur-md overflow-hidden">
      {/* Swirling 3D Watercolor Vortex Rings */}
      <div className="relative w-72 h-72 flex items-center justify-center">
        <div
          className="absolute inset-0 rounded-full border-8 border-dashed border-[#C8B7F2]/75 animate-portal-vortex"
          style={{ filter: 'url(#wc-paint)' }}
        />
        <div
          className="absolute inset-6 rounded-full border-8 border-dotted border-[#FAD47B]/90 animate-portal-vortex"
          style={{ animationDelay: '0.12s', filter: 'url(#wc-paint)' }}
        />
        <div
          className="absolute inset-12 rounded-full border-4 border-[#A9E5C3]/85 animate-portal-vortex"
          style={{ animationDelay: '0.24s', filter: 'url(#wc-paint)' }}
        />

        {/* Center 3D Glowing Orb */}
        <div className="w-28 h-28 rounded-full bg-gradient-to-br from-[#9D85D8] via-[#E8A5B8] to-[#FAD47B] border-4 border-[#FFFDF7] flex items-center justify-center shadow-[0_0_55px_rgba(247,208,122,0.85)] animate-pulse">
          <span className="text-4xl animate-bounce">
            {direction === 'entering' ? '🧸' : '🚀'}
          </span>
        </div>
      </div>
    </div>
  );
};
