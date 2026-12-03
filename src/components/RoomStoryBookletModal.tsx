import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  EditableSceneId,
  NodeSoundEffect,
  useSceneLayout,
} from '../utils/sceneLayoutStore';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { Speaker3DIcon, Star3DIcon, Storybook3DIcon } from './illustrations/StorybookIcons';
import {
  StoryVoicePreset,
  VoiceOptionInfo,
  soundEngine,
} from '../utils/soundEngine';

function triggerPageSfx(sfx?: NodeSoundEffect) {
  switch (sfx) {
    case 'meow':
      soundEngine.playCatMeow();
      break;
    case 'bell':
      soundEngine.playMissionComplete();
      break;
    case 'sparkle':
      soundEngine.playSparkleAction();
      break;
    case 'drop':
      soundEngine.playCorrectDrop(1);
      break;
    case 'bounce':
      soundEngine.playGentleBounce();
      break;
    case 'pickup':
      soundEngine.playPickup();
      break;
    default:
      break;
  }
}

interface RoomStoryBookTriggerProps {
  sceneId: EditableSceneId;
  isEditMode?: boolean;
}

/**
 * Interactive Fairy-Tale Book Object placed inside EVERY room/scene.
 * - Position (X%, Y%), Size (px), and Rotation (°) are fully adjustable in the Level Design Studio (`story-book-prop`).
 * - Clicking it opens the room's multi-page illustrated & expressive voice-narrated Fairy-Tale Booklet!
 */
export const RoomStoryBookTrigger: React.FC<RoomStoryBookTriggerProps> = ({
  sceneId,
  isEditMode = false,
}) => {
  const { getNode, sceneDef } = useSceneLayout(sceneId);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const bookNode = getNode('story-book-prop');

  if (bookNode.visible === false && !isEditMode) return null;

  const handleOpenBooklet = () => {
    if (isEditMode) return;
    soundEngine.playBookOpenHarp();
    setIsOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpenBooklet}
        style={{
          left: `${bookNode.x}%`,
          top: `${bookNode.y}%`,
          transform: `translate(-50%, -50%) rotate(${bookNode.rotation}deg)`,
        }}
        className="group absolute z-25 flex flex-col items-center justify-center focus:outline-none cursor-pointer hover:scale-110 active:scale-95 transition-transform"
        aria-label={`${sceneDef.storyBook.title} Masal Kitapçığını Aç`}
        title={`📖 ${sceneDef.storyBook.title} (Masal Kitapçığını Aç)`}
      >
        {/* Magical Golden Fairy-Tale Glow Halo */}
        <div className="pointer-events-none absolute -inset-2 rounded-full bg-[#FFE07D]/55 blur-md animate-pulse" />

        {/* Storybook Illustration Sprite */}
        <img
          src={bookNode.sprite || '/assets/sprites/storybook.png'}
          alt={sceneDef.storyBook.title}
          draggable={false}
          style={{ width: `${bookNode.size}px`, height: `${bookNode.size}px` }}
          className="relative z-10 object-contain drop-shadow-[0_6px_10px_rgba(38,24,14,0.48)]"
        />

        {/* Mini "📖 Masal" Ribbon Tag under the Book */}
        <div className="relative z-20 -mt-1.5 px-2 py-0.5 rounded-full bg-gradient-to-b from-[#FFFDF5] to-[#FCE4B8] border-2 border-[#C27A32] shadow-md flex items-center gap-1">
          <Star3DIcon className="w-3 h-3 animate-spin" />
          <span className="text-[9px] font-black text-[#5C3D1E] tracking-tight whitespace-nowrap">
            Masal
          </span>
        </div>
      </button>

      {isOpen && (
        <RoomStoryBookletModal
          sceneId={sceneId}
          onClose={() => {
            soundEngine.stopNarration();
            soundEngine.stopStoryMusic();
            soundEngine.playPickup();
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
};

interface RoomStoryBookletModalProps {
  sceneId: EditableSceneId;
  onClose: () => void;
}

const COVER_THEMES: Record<string, string> = {
  'crimson-gold': 'from-[#8C3B4A] via-[#6E2836] to-[#521B26]',
  'emerald-forest': 'from-[#2A6B52] via-[#1E523E] to-[#143B2C]',
  'royal-night': 'from-[#3B3375] via-[#272154] to-[#191538]',
  'honey-amber': 'from-[#A66324] via-[#874B16] to-[#63340C]',
};

const VOICE_PRESETS: { id: StoryVoicePreset; label: string; icon: string }[] = [
  { id: 'masalci', label: 'Masalcı', icon: '✨' },
  { id: 'zumi', label: 'Zumi', icon: '👽' },
  { id: 'ninni', label: 'Ninni', icon: '🌙' },
];

/**
 * Studio-Grade Interactive Audio-Book Fairy-Tale Modal
 * Features:
 * - Expressive sentence-by-sentence Turkish narrator with breathing pauses & dynamic intonation
 * - Real-time karaoke golden word highlighting as each word is read aloud
 * - Auto-Read / Auto-Page-Turn mode (reads the entire booklet smoothly from start to finish)
 * - Soft fairy-tale music box background ambience (with toggle)
 * - Voice persona switcher (Masalcı / Zumi / Ninni) + Turkish system voice selector
 * - Supports custom user-recorded voice or uploaded MP3/WAV audio per page!
 */
export const RoomStoryBookletModal: React.FC<RoomStoryBookletModalProps> = ({
  sceneId,
  onClose,
}) => {
  const { sceneDef } = useSceneLayout(sceneId);
  const { storyBook } = sceneDef;
  const pages =
    storyBook.pages.length > 0
      ? storyBook.pages
      : [
          {
            id: 'default-1',
            title: '1. Sayfa',
            text: 'Bir varmış, bir yokmuş... Zumi bu odada yıldız yakıtı arıyormuş.',
            illustration: '/assets/sprites/zumi-normal.png',
          },
        ];

  const [pageIndex, setPageIndex] = useState<number>(0);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(-1);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [autoRead, setAutoRead] = useState<boolean>(true);
  const [voicePreset, setVoicePreset] = useState<StoryVoicePreset>(() =>
    soundEngine.getVoicePreset()
  );
  const [musicOn, setMusicOn] = useState<boolean>(() => soundEngine.isStoryMusicEnabled());
  const [showVoiceSettings, setShowVoiceSettings] = useState<boolean>(false);
  const [trVoices, setTrVoices] = useState<VoiceOptionInfo[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>(() =>
    soundEngine.getPreferredVoiceName()
  );

  const autoTurnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentPage = pages[Math.min(pageIndex, pages.length - 1)];
  const words = currentPage.text.trim().split(/\s+/).filter(Boolean);
  const coverGradient =
    COVER_THEMES[storyBook.themeColor || 'crimson-gold'] || COVER_THEMES['crimson-gold'];

  // Subscribe to speaking state & start gentle music box ambience on open
  useEffect(() => {
    const unsub = soundEngine.subscribeSpeaking(setIsSpeaking);
    setTrVoices(soundEngine.getAvailableTurkishVoices());

    if (soundEngine.isStoryMusicEnabled()) {
      soundEngine.startStoryMusic();
    }

    // Re-check voices briefly after mount (browsers sometimes load voices async)
    const vTimer = setTimeout(() => {
      setTrVoices(soundEngine.getAvailableTurkishVoices());
    }, 350);

    return () => {
      unsub();
      clearTimeout(vTimer);
      if (autoTurnTimerRef.current) clearTimeout(autoTurnTimerRef.current);
      soundEngine.stopNarration();
      soundEngine.stopStoryMusic();
    };
  }, []);

  const clearAutoTurn = () => {
    if (autoTurnTimerRef.current) {
      clearTimeout(autoTurnTimerRef.current);
      autoTurnTimerRef.current = null;
    }
  };

  const readCurrentPage = useCallback(
    (targetIdx: number, shouldAutoAdvance: boolean) => {
      clearAutoTurn();
      const page = pages[Math.min(targetIdx, pages.length - 1)];
      if (!page) return;

      setActiveWordIdx(0);
      soundEngine.narrateStoryPage(page.text, page.audioUrl, {
        onWordIndex: (wIdx) => setActiveWordIdx(wIdx),
        onComplete: () => {
          setActiveWordIdx(-1);
          if (shouldAutoAdvance && targetIdx < pages.length - 1) {
            autoTurnTimerRef.current = setTimeout(() => {
              soundEngine.playPageTurn();
              const nextIdx = targetIdx + 1;
              if (pages[nextIdx]?.sfxOnOpen) {
                setTimeout(() => triggerPageSfx(pages[nextIdx].sfxOnOpen), 160);
              }
              setPageIndex(nextIdx);
            }, 950);
          }
        },
      });
    },
    [pages]
  );

  // Trigger narration whenever page changes
  useEffect(() => {
    const startDelay = setTimeout(() => {
      readCurrentPage(pageIndex, autoRead);
    }, 240);

    return () => {
      clearTimeout(startDelay);
      clearAutoTurn();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageIndex]);

  const handleTurnPage = (nextIdx: number) => {
    clearAutoTurn();
    soundEngine.stopNarration();
    soundEngine.playPageTurn();
    if (pages[nextIdx]?.sfxOnOpen) {
      setTimeout(() => triggerPageSfx(pages[nextIdx].sfxOnOpen), 180);
    }
    setPageIndex(nextIdx);
  };

  const handleTogglePlayPause = () => {
    clearAutoTurn();
    if (isSpeaking) {
      soundEngine.stopNarration();
      setActiveWordIdx(-1);
    } else {
      readCurrentPage(pageIndex, autoRead);
    }
  };

  const handleSelectPreset = (preset: StoryVoicePreset) => {
    soundEngine.setVoicePreset(preset);
    setVoicePreset(preset);
    soundEngine.playPickup();
    readCurrentPage(pageIndex, autoRead);
  };

  const handleToggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    soundEngine.setStoryMusicEnabled(next);
    if (next) {
      soundEngine.startStoryMusic();
    } else {
      soundEngine.stopStoryMusic();
    }
  };

  const handleSelectSystemVoice = (voiceName: string) => {
    setSelectedVoiceName(voiceName);
    soundEngine.setPreferredVoiceName(voiceName);
    readCurrentPage(pageIndex, autoRead);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120E24]/84 backdrop-blur-md p-2.5 sm:p-4 select-none"
      onClick={onClose}
    >
      {/* Hardcover Leather-and-Gold Storybook Outer Binding */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[425px] rounded-[34px] bg-gradient-to-b ${coverGradient} p-2.5 sm:p-3 border-[4px] border-[#FAD47B] shadow-[0_28px_70px_rgba(0,0,0,0.88)]`}
      >
        {/* Gold Corner Book Ornaments */}
        <div className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#FFE28A] rounded-tl-lg" />
        <div className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#FFE28A] rounded-tr-lg" />
        <div className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#FFE28A] rounded-bl-lg" />
        <div className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#FFE28A] rounded-br-lg" />

        {/* Crisp Solid Pure White Storybook Inner Page */}
        <div className="relative rounded-[26px] bg-white border-2 border-[#E8C882] p-3.5 sm:p-4 shadow-inner flex flex-col justify-between min-h-[470px]">
          {/* 1. Top Booklet Header: Title + Play/Pause + Music + Close */}
          <div className="flex items-center justify-between gap-1.5 border-b-2 border-dashed border-[#E2C696] pb-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-[#FFF2CC] border-2 border-[#E2B857] flex items-center justify-center shrink-0 shadow-sm">
                <Storybook3DIcon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <span className="block text-[9px] font-extrabold uppercase tracking-wider text-[#B86B28]">
                  {storyBook.subtitle || 'Oda Masal Kitapçığı'}
                </span>
                <h2 className="text-sm sm:text-base font-black text-[#3E2714] truncate">
                  {storyBook.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Background Fairy-Tale Music Toggle */}
              <button
                type="button"
                onClick={handleToggleMusic}
                className={`w-9 h-9 soft-3d-pill border-2 flex items-center justify-center text-sm shadow transition active:scale-90 ${
                  musicOn
                    ? 'bg-[#E6FAEE] border-[#52AD82] text-[#1F6644]'
                    : 'bg-[#F2EAE0] border-[#C9B89C] text-[#8C7A6B] opacity-70'
                }`}
                title={musicOn ? 'Masal Fon Müziğini Kapat' : 'Masal Fon Müziğini Aç'}
                aria-label="Masal Fon Müziği"
              >
                🎵
              </button>

              {/* Play / Pause Narration */}
              <button
                type="button"
                onClick={handleTogglePlayPause}
                className={`w-9 h-9 soft-3d-pill border-2 flex items-center justify-center shadow transition active:scale-90 ${
                  isSpeaking
                    ? 'bg-[#FFE07D] border-[#8C5B32] animate-pulse'
                    : 'bg-[#FFF4C8] hover:bg-[#FFE89E] border-[#E2B857]'
                }`}
                title={isSpeaking ? 'Anlatımı Durdur' : 'Sayfayı Sesli Dinle'}
                aria-label="Sesli Dinle"
              >
                {isSpeaking ? (
                  <span className="text-xs font-black text-[#4A2E14]">⏸</span>
                ) : (
                  <Speaker3DIcon className="w-5 h-5" />
                )}
              </button>

              {/* Close Booklet */}
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 soft-3d-pill bg-[#FCE4E8] hover:bg-[#F8CCD4] active:scale-90 border-2 border-[#D97E90] text-[#7A2234] font-black text-sm flex items-center justify-center shadow"
                title="Kitapçığı Kapat"
                aria-label="Kitapçığı Kapat"
              >
                ✕
              </button>
            </div>
          </div>

          {/* 2. Expressive Storyteller Control Strip (Persona + Auto-Turn + Voice Picker) */}
          <div className="flex items-center justify-between gap-1.5 pt-2 pb-1">
            <div className="flex items-center gap-1 bg-[#F7F1E5] p-0.5 rounded-full border border-[#E5D2AE]">
              {VOICE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black flex items-center gap-0.5 transition ${
                    voicePreset === p.id
                      ? 'bg-white text-[#5C3D1E] shadow-sm border border-[#D4A052]'
                      : 'text-[#8C6D46] hover:text-[#4A2E14]'
                  }`}
                >
                  <span>{p.icon}</span>
                  <span>{p.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = !autoRead;
                  setAutoRead(next);
                  soundEngine.playPickup();
                }}
                className={`px-2 py-0.5 rounded-full border text-[10px] font-black transition ${
                  autoRead
                    ? 'bg-[#DDF7E8] border-[#52AD82] text-[#1E5C3E]'
                    : 'bg-[#F5E7CA] border-[#DFC496] text-[#8C6D46]'
                }`}
                title="Sayfa bitince otomatik olarak sonraki sayfaya geç"
              >
                {autoRead ? '▶ Oto Sayfa' : '⏸ Manuel'}
              </button>

              {trVoices.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowVoiceSettings((v) => !v)}
                  className="px-1.5 py-0.5 rounded-full bg-[#FFFDF8] border border-[#D4A052] text-[10px] font-bold text-[#6E4A1E]"
                  title="Türkçe Anlatıcı Sesini Seç"
                >
                  🎙️
                </button>
              )}
            </div>
          </div>

          {/* Optional System Turkish Voice Selector Drawer */}
          {showVoiceSettings && trVoices.length > 0 && (
            <div className="mb-2 p-2 rounded-2xl bg-white border border-[#E2C285] shadow-sm">
              <label className="block text-[10px] font-extrabold text-[#7A5226] mb-1">
                Türkçe Anlatıcı Sesi Seç ({trVoices.length} ses bulundu):
              </label>
              <select
                value={selectedVoiceName}
                onChange={(e) => handleSelectSystemVoice(e.target.value)}
                className="w-full px-2 py-1 rounded-lg bg-[#FFF8E8] border border-[#D9B882] text-[11px] font-bold text-[#3E2714]"
              >
                <option value="">✨ Otomatik En Doğal Türkçe Ses</option>
                {trVoices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.isNeural ? '⭐ ' : ''}
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 3. Center Illustrated Storybook Page Area with Live Karaoke Highlight */}
          <div className="my-2 flex-1 flex flex-col items-center justify-center text-center">
            {/* Page Illustration Frame */}
            <div className="relative w-44 h-36 sm:w-48 sm:h-40 rounded-[28px] bg-white border-2 border-[#EAD4A4] shadow-[0_8px_20px_rgba(90,62,28,0.1)] flex items-center justify-center p-2.5 mb-2.5">
              <div className="pointer-events-none absolute inset-2 rounded-[22px] border border-dashed border-[#D9B882]/70" />

              {currentPage.audioUrl && currentPage.audioUrl !== '__idb__' ? (
                <div className="absolute -top-2.5 left-3 px-2 py-0.5 rounded-full bg-[#DDF7E8] border border-[#52AD82] text-[9px] font-black text-[#1E5C3E] shadow-sm">
                  🎙️ Özel / Gemini Ses
                </div>
              ) : soundEngine.getAudioProviderForText(currentPage.text) === 'gemini' ? (
                <div className="absolute -top-2.5 left-3 px-2 py-0.5 rounded-full bg-[#EDE9FE] border border-[#8B5CF6] text-[9px] font-black text-[#4C1D95] shadow-sm">
                  ✨ Gemini TTS (Aoede)
                </div>
              ) : soundEngine.hasNeuralAudioForText(currentPage.text) ? (
                <div className="absolute -top-2.5 left-3 px-2 py-0.5 rounded-full bg-[#FFF2CC] border border-[#D4A052] text-[9px] font-black text-[#6E4716] shadow-sm">
                  ✨ Emel Nöral Ses
                </div>
              ) : null}

              <img
                src={currentPage.illustration || storyBook.coverIllustration}
                alt={currentPage.title}
                draggable={false}
                className={`w-28 h-28 sm:w-32 sm:h-32 object-contain drop-shadow-[0_10px_14px_rgba(42,26,14,0.35)] transition-transform duration-500 ${
                  isSpeaking ? 'scale-105' : 'scale-100'
                }`}
              />

              {/* Expressive Live-Talking Zumi Badge in Corner */}
              <button
                type="button"
                onClick={handleTogglePlayPause}
                className={`absolute -bottom-2.5 -right-2.5 w-12 h-12 rounded-full bg-[#FFFDF8] border-2 border-[#E2B857] shadow-md flex items-center justify-center p-0.5 transition-transform ${
                  isSpeaking ? 'scale-110 animate-bounce ring-4 ring-[#FFE07D]/60' : 'hover:scale-105'
                }`}
                title="Zumi'ye Dokun — Tekrar Okusun!"
              >
                <AlienCharacter mood={isSpeaking ? 'cheering' : 'excited'} className="w-10 h-10" />
              </button>

              {/* Animated Audio Soundwave Bars when Narrating */}
              {isSpeaking && (
                <div className="absolute bottom-2 left-3 flex items-end gap-0.5 h-4">
                  <span className="w-1 bg-[#E59838] rounded-full animate-bounce h-2" />
                  <span
                    className="w-1 bg-[#E59838] rounded-full animate-bounce h-4"
                    style={{ animationDelay: '0.12s' }}
                  />
                  <span
                    className="w-1 bg-[#E59838] rounded-full animate-bounce h-3"
                    style={{ animationDelay: '0.24s' }}
                  />
                  <span
                    className="w-1 bg-[#E59838] rounded-full animate-bounce h-2"
                    style={{ animationDelay: '0.32s' }}
                  />
                </div>
              )}
            </div>

            {/* Page Title */}
            <h3 className="text-sm sm:text-base font-black text-[#8C481E] mb-1.5">
              {currentPage.title}
            </h3>

            {/* Interactive Karaoke Word-Highlighted Fairy-Tale Text */}
            <p className="text-xs sm:text-[14px] font-bold leading-relaxed px-2 max-w-[350px] flex flex-wrap justify-center gap-x-1 gap-y-0.5">
              {words.map((word, idx) => {
                const isCurrentWord = isSpeaking && idx === activeWordIdx;
                const isPastWord = isSpeaking && activeWordIdx >= 0 && idx < activeWordIdx;
                return (
                  <span
                    key={idx}
                    className={`px-1 rounded-md transition-all duration-150 ${
                      isCurrentWord
                        ? 'bg-[#FFE07D] text-[#3E220A] scale-105 shadow-sm'
                        : isPastWord
                        ? 'text-[#3E2714]'
                        : isSpeaking
                        ? 'text-[#7A6148]'
                        : 'text-[#3E2C1E]'
                    }`}
                  >
                    {word}
                  </span>
                );
              })}
            </p>
          </div>

          {/* 4. Bottom Page Dots & Page Turn Controls */}
          <div className="pt-2 border-t-2 border-dashed border-[#E2C696] flex items-center justify-between gap-2">
            {/* Previous Page Button */}
            <button
              type="button"
              disabled={pageIndex === 0}
              onClick={() => handleTurnPage(Math.max(0, pageIndex - 1))}
              className={`px-3 py-2 soft-3d-pill border-2 font-black text-xs flex items-center gap-1 transition ${
                pageIndex === 0
                  ? 'bg-[#E8DEC8]/50 border-[#C9B89C] text-[#9E8C72] opacity-45'
                  : 'bg-[#FFFDF8] hover:bg-[#FFF3D6] border-[#8C5B32] text-[#4A2E14] active:scale-95'
              }`}
            >
              <span>◀</span>
              <span>Önceki</span>
            </button>

            {/* Page Indicator Dots */}
            <div className="flex items-center gap-1.5">
              {pages.map((p, idx) => (
                <button
                  key={p.id || idx}
                  type="button"
                  onClick={() => handleTurnPage(idx)}
                  className={`h-3 rounded-full transition-all ${
                    idx === pageIndex
                      ? 'w-7 bg-[#E59838] border-2 border-[#4A2E14]'
                      : 'w-3 bg-[#D9C29C] hover:bg-[#C4A676]'
                  }`}
                  aria-label={`Sayfa ${idx + 1}`}
                />
              ))}
            </div>

            {/* Next Page or Finish Button */}
            {pageIndex < pages.length - 1 ? (
              <button
                type="button"
                onClick={() => handleTurnPage(pageIndex + 1)}
                className="px-3 py-2 soft-3d-pill bg-gradient-to-b from-[#FFF3B0] via-[#FAD066] to-[#E59838] border-2 border-[#4A2E14] text-[#3E2714] font-black text-xs flex items-center gap-1 shadow active:scale-95 transition"
              >
                <span>Sonraki</span>
                <span>▶</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 soft-3d-pill bg-gradient-to-b from-[#B8F5D0] to-[#52B882] border-2 border-[#1E4A32] text-[#143623] font-black text-xs flex items-center gap-1 shadow active:scale-95 transition"
              >
                <Star3DIcon className="w-4 h-4" />
                <span>Bitir</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
