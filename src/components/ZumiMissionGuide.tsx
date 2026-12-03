import React, { useEffect, useState } from 'react';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { Speaker3DIcon, Star3DIcon } from './illustrations/StorybookIcons';
import { soundEngine } from '../utils/soundEngine';

interface ZumiMissionGuideProps {
  mood?: 'normal' | 'excited' | 'cheering';
  /** Visual picture content shown inside Zumi's thought/speech cloud */
  visualBubble: React.ReactNode;
  /** Turkish voice narration spoken when the child taps Zumi or the speaker button */
  voiceText: string;
  /** Optional progress counter e.g. "5 / 11" */
  progressLabel?: string;
  onAskHint?: () => void;
}

/**
 * In-Mission 3D Zumi Companion & Narrator ("Görevde Zumi Rehber")
 * Places Zumi visibly inside every mission on a glowing 3D Star Hover-Pad!
 * - Animates Zumi bouncing & talking whenever Zumi narrates in Turkish (`isSpeaking`)
 * - Shows a clear visual picture-hint bubble beside Zumi for 5-7 year olds
 * - Tapping Zumi makes Zumi wave, speak the current step out loud, and guide the child!
 */
export const ZumiMissionGuide: React.FC<ZumiMissionGuideProps> = ({
  mood = 'normal',
  visualBubble,
  voiceText,
  progressLabel,
  onAskHint,
}) => {
  const [isSpeaking, setIsSpeaking] = useState<boolean>(soundEngine.isSpeaking());

  useEffect(() => {
    return soundEngine.subscribeSpeaking((speaking) => {
      setIsSpeaking(speaking);
    });
  }, []);

  const handleTapZumi = () => {
    soundEngine.playPickup();
    if (onAskHint) {
      onAskHint();
    } else {
      soundEngine.speakTurkish(voiceText);
    }
  };

  return (
    <div className="relative z-30 flex items-center gap-1.5 px-2.5 pt-1.5 pointer-events-auto">
      {/* 3D Zumi Standing on a Floating Golden Star Hover-Pad */}
      <button
        type="button"
        onClick={handleTapZumi}
        aria-label="Zumi'yi Dinle ve İpucu Al"
        className={`group relative flex flex-col items-center focus:outline-none cursor-pointer shrink-0 transition-transform duration-300 ${
          isSpeaking ? 'scale-108 animate-bounce' : 'hover:scale-105 animate-float-slow'
        }`}
        title="Zumi'ye Dokun — Anlatsın!"
      >
        {/* Sound Wave Halo around Zumi when actively speaking */}
        {isSpeaking && (
          <div className="pointer-events-none absolute -inset-1 rounded-full border-2 border-[#FFE07D] animate-ping opacity-70" />
        )}

        {/* Zumi Character Illustration (Enlarged In-Mission Plan!) */}
        <AlienCharacter
          mood={isSpeaking || mood === 'cheering' ? 'cheering' : mood}
          className="w-18 h-18 sm:w-20 sm:h-20 drop-shadow-[0_6px_8px_rgba(25,18,44,0.45)] relative z-10"
        />

        {/* 3D Floating Star Hover-Disk under Zumi's Boots */}
        <svg
          viewBox="0 0 80 22"
          className="w-15 h-4 -mt-2.5 relative z-0"
          fill="none"
          filter="url(#wc-soft)"
        >
          <ellipse cx="40" cy="14" rx="34" ry="7" fill="#FAD47B" fillOpacity="0.45" />
          <ellipse
            cx="40"
            cy="10"
            rx="30"
            ry="6"
            fill="#FFE28A"
            stroke="#3A2E3F"
            strokeWidth="2"
          />
          <ellipse
            cx="40"
            cy="9"
            rx="22"
            ry="3.5"
            fill="#FFFDF8"
          />
        </svg>

        {/* Custom 3D Speaker Badge on Zumi's Hover-Pad */}
        <span
          className={`absolute -bottom-1 -right-1 z-20 w-7 h-7 rounded-full border-2 border-[#3A2E3F] flex items-center justify-center shadow-md transition-transform ${
            isSpeaking
              ? 'bg-[#7ED9A6] scale-115 animate-pulse'
              : 'bg-[#FFF4B8] group-hover:scale-110'
          }`}
        >
          <Speaker3DIcon className="w-4 h-4" />
        </span>
      </button>

      {/* Zumi's Interactive Visual Speech Cloud Bubble */}
      <button
        type="button"
        onClick={handleTapZumi}
        className={`relative flex-1 soft-3d-pill px-4 py-2.5 border-[2.5px] flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
          isSpeaking
            ? 'bg-white border-[#52AD82] shadow-[0_8px_22px_rgba(82,173,130,0.4)] scale-[1.01]'
            : 'bg-white border-[#E8C882] hover:bg-[#FFFDF8]'
        }`}
        title="Tekrar Dinlemek İçin Dokun"
      >
        {/* Speech pointer triangle pointing left toward Zumi's mouth */}
        <div
          className={`w-3.5 h-3.5 rotate-45 absolute -left-2 top-1/2 -translate-y-1/2 border-l-[2.5px] border-b-[2.5px] ${
            isSpeaking
              ? 'bg-white border-[#52AD82]'
              : 'bg-white border-[#E8C882]'
          }`}
        />

        {/* Visual Icon Diagram inside Zumi's Speech Cloud */}
        <div className="flex-1 flex items-center justify-center gap-1.5 min-w-0">
          {visualBubble}
        </div>

        {/* Optional Progress Star Pill on Right of Bubble */}
        {progressLabel && (
          <div className="px-2.5 py-0.5 rounded-full bg-[#FBF0D1] border border-[#E2C285] text-xs font-black text-[#6E4D23] flex items-center gap-1 shrink-0">
            <span>{progressLabel}</span>
            <Star3DIcon className="w-4 h-4" />
          </div>
        )}
      </button>
    </div>
  );
};
