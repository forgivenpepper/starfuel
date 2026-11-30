import React, { useEffect, useState } from 'react';
import { EditableSceneId, useSceneLayout } from '../utils/sceneLayoutStore';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { Speaker3DIcon, Star3DIcon, Storybook3DIcon } from './illustrations/StorybookIcons';
import { soundEngine } from '../utils/soundEngine';

interface RoomStoryBookTriggerProps {
  sceneId: EditableSceneId;
  isEditMode?: boolean;
}

/**
 * Interactive Fairy-Tale Book Object placed inside EVERY room/scene.
 * - Position (X%, Y%), Size (px), and Rotation (°) are fully adjustable in the Level Design Studio (`story-book-prop`).
 * - Clicking it opens the room's multi-page illustrated & voice-narrated Fairy-Tale Booklet!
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
    soundEngine.playSparkleAction();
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

/**
 * Multi-Page Illustrated Hardcover Fairy-Tale Booklet Modal
 * Opens when clicking the Fairy-Tale Book inside any room.
 */
export const RoomStoryBookletModal: React.FC<RoomStoryBookletModalProps> = ({
  sceneId,
  onClose,
}) => {
  const { sceneDef } = useSceneLayout(sceneId);
  const { storyBook } = sceneDef;
  const pages = storyBook.pages.length > 0
    ? storyBook.pages
    : [
        {
          id: 'default-1',
          title: '1. Sayfa',
          text: 'Bir varmış bir yokmuş, Zumi bu odada yıldız yakıtı arıyormuş.',
          illustration: '/assets/sprites/zumi-normal.png',
        },
      ];

  const [pageIndex, setPageIndex] = useState<number>(0);
  const currentPage = pages[Math.min(pageIndex, pages.length - 1)];

  // Narrate the current page aloud when opened or page changes
  useEffect(() => {
    if (currentPage?.text) {
      soundEngine.speakTurkish(currentPage.text);
    }
  }, [pageIndex, currentPage?.text]);

  const handleTurnPage = (nextIdx: number) => {
    soundEngine.playPickup();
    setPageIndex(nextIdx);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120E24]/82 backdrop-blur-md p-3 sm:p-5 select-none"
      onClick={onClose}
    >
      {/* Hardcover Leather-and-Gold Storybook Outer Binding */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[410px] rounded-[34px] bg-gradient-to-b from-[#8C3B4A] via-[#6E2836] to-[#521B26] p-2.5 sm:p-3 border-[4px] border-[#FAD47B] shadow-[0_28px_70px_rgba(0,0,0,0.85)]"
      >
        {/* Gold Corner Book Ornaments */}
        <div className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#FFE28A] rounded-tl-lg" />
        <div className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#FFE28A] rounded-tr-lg" />
        <div className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#FFE28A] rounded-bl-lg" />
        <div className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#FFE28A] rounded-br-lg" />

        {/* Cream Cold-Press Parchment Inner Booklet Page */}
        <div className="relative rounded-[26px] bg-gradient-to-b from-[#FFFDF7] via-[#FFF8E8] to-[#F7E8CA] border-2 border-[#D9B882] p-4 sm:p-5 shadow-[inset_0_0_24px_rgba(166,120,62,0.22)] flex flex-col justify-between min-h-[440px]">
          {/* Top Booklet Header: Title + Voice Replay + Close */}
          <div className="flex items-center justify-between gap-2 border-b-2 border-dashed border-[#E2C696] pb-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#FFF2CC] border-2 border-[#E2B857] flex items-center justify-center shrink-0 shadow-sm">
                <Storybook3DIcon className="w-7 h-7" />
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#B86B28]">
                  {storyBook.subtitle || 'Oda Masal Kitapçığı'}
                </span>
                <h2 className="text-base sm:text-lg font-black text-[#3E2714] truncate">
                  {storyBook.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPickup();
                  soundEngine.speakTurkish(currentPage.text);
                }}
                className="w-10 h-10 soft-3d-pill bg-[#FFF4C8] hover:bg-[#FFE89E] active:scale-90 border-2 border-[#E2B857] flex items-center justify-center shadow"
                title="Masalı Sesli Dinle"
                aria-label="Masalı Sesli Dinle"
              >
                <Speaker3DIcon className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 soft-3d-pill bg-[#FCE4E8] hover:bg-[#F8CCD4] active:scale-90 border-2 border-[#D97E90] text-[#7A2234] font-black text-base flex items-center justify-center shadow"
                title="Kitapçığı Kapat"
                aria-label="Kitapçığı Kapat"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Center Illustrated Storybook Page Area */}
          <div className="my-3 flex-1 flex flex-col items-center justify-center text-center">
            {/* Page Illustration Frame */}
            <div className="relative w-44 h-40 sm:w-48 sm:h-44 rounded-[28px] bg-gradient-to-b from-[#FFFDF9] to-[#F5E6C8] border-2 border-[#E5C996] shadow-inner flex items-center justify-center p-3 mb-3">
              <div className="pointer-events-none absolute inset-2 rounded-[22px] border border-dashed border-[#D9B882]/70" />
              <img
                src={currentPage.illustration || storyBook.coverIllustration}
                alt={currentPage.title}
                draggable={false}
                className="w-32 h-32 sm:w-36 sm:h-36 object-contain drop-shadow-[0_10px_14px_rgba(42,26,14,0.35)] transition-all duration-300"
              />
              {/* Little Zumi Narrator Badge in Corner of Page Illustration */}
              <div className="absolute -bottom-2.5 -right-2.5 w-11 h-11 rounded-full bg-[#FFFDF8] border-2 border-[#E2B857] shadow-md flex items-center justify-center p-0.5">
                <AlienCharacter mood="excited" className="w-9 h-9" />
              </div>
            </div>

            {/* Page Title */}
            <h3 className="text-sm sm:text-base font-black text-[#8C481E] mb-1">
              {currentPage.title}
            </h3>

            {/* Page Story Text */}
            <p className="text-xs sm:text-sm font-bold text-[#3E2C1E] leading-relaxed px-2 max-w-[330px]">
              “{currentPage.text}”
            </p>
          </div>

          {/* Bottom Page Dots & Page Turn Controls */}
          <div className="pt-2 border-t-2 border-dashed border-[#E2C696] flex items-center justify-between gap-2">
            {/* Previous Page Button */}
            <button
              type="button"
              disabled={pageIndex === 0}
              onClick={() => handleTurnPage(Math.max(0, pageIndex - 1))}
              className={`px-3.5 py-2 soft-3d-pill border-2 font-black text-xs flex items-center gap-1 transition ${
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
                className="px-3.5 py-2 soft-3d-pill bg-gradient-to-b from-[#FFF3B0] via-[#FAD066] to-[#E59838] border-2 border-[#4A2E14] text-[#3E2714] font-black text-xs flex items-center gap-1 shadow active:scale-95 transition"
              >
                <span>Sonraki</span>
                <span>▶</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 soft-3d-pill bg-gradient-to-b from-[#B8F5D0] to-[#52B882] border-2 border-[#1E4A32] text-[#143623] font-black text-xs flex items-center gap-1 shadow active:scale-95 transition"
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
