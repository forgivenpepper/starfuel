import React from 'react';
import { Rocket3DIcon, Star3DIcon } from './illustrations/StorybookIcons';

interface PortalTransitionProps {
  direction: 'entering' | 'returning';
}

/**
 * Purely Visual 3D Watercolor Portal Vortex Transition (Zero system emojis!)
 */
export const PortalTransition: React.FC<PortalTransitionProps> = ({ direction }) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#18152E]/94 backdrop-blur-md overflow-hidden">
      {/* Swirling 3D Watercolor Vortex Rings */}
      <div className="relative w-72 h-72 flex items-center justify-center">
        <div
          className="absolute inset-0 rounded-full border-8 border-dashed border-[#C8B7F2]/80 animate-portal-vortex"
          style={{ filter: 'url(#wc-paint)' }}
        />
        <div
          className="absolute inset-6 rounded-full border-8 border-dotted border-[#FAD47B]/92 animate-portal-vortex"
          style={{ animationDelay: '0.12s', filter: 'url(#wc-paint)' }}
        />
        <div
          className="absolute inset-12 rounded-full border-4 border-[#A9E5C3]/88 animate-portal-vortex"
          style={{ animationDelay: '0.24s', filter: 'url(#wc-paint)' }}
        />

        {/* Center 3D Glowing Crystal Orb with Custom 3D Artwork */}
        <div
          className="w-28 h-28 rounded-full bg-gradient-to-br from-[#9D85D8] via-[#E8A5B8] to-[#FAD47B] border-4 border-[#FFFDF7] flex items-center justify-center shadow-[0_0_60px_rgba(247,208,122,0.88)] animate-pulse"
          style={{
            boxShadow:
              '0 0 60px rgba(247,208,122,0.88), inset -6px -8px 14px rgba(35,20,65,0.45), inset 5px 5px 12px rgba(255,255,255,0.75)',
          }}
        >
          {direction === 'entering' ? (
            <Star3DIcon className="w-14 h-14 animate-spin" />
          ) : (
            <Rocket3DIcon className="w-14 h-14 animate-bounce" />
          )}
        </div>
      </div>
    </div>
  );
};
