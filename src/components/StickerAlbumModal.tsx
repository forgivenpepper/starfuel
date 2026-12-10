import React, { useEffect, useRef, useState } from 'react';
import {
  ROCKET_TRAILS,
  STICKER_CATALOG,
  ZUMI_ACCESSORIES,
  playerRewardsStore,
  usePlayerRewards,
} from '../utils/playerRewardsStore';
import { AlienCharacter } from './illustrations/SpaceIllustrations';
import { Star3DIcon } from './illustrations/StorybookIcons';
import { soundEngine } from '../utils/soundEngine';
import { spawnSparkleBurstAt } from '../utils/dragFlight';

interface StickerAlbumModalProps {
  onClose: () => void;
}

const BOARD_SCENES = [
  { id: 'cosmos' as const, label: 'Uzay', bg: '/assets/welcome-story-backdrop.jpg' },
  { id: 'bedroom' as const, label: 'Oda', bg: '/assets/laundry-closet-bg.jpg' },
  { id: 'meadow' as const, label: 'Bahçe', bg: '/assets/welcome-hero-illustrated.jpg' },
];

/**
 * Zumi's Interactive Sticker Book & Wardrobe ("Çıkartma Albümü & Zumi Dolabı")
 * - Tab 1: Free-decorate Sticker Board where kids place & drag unlocked shiny stickers onto 3 scenes!
 * - Tab 2: Zumi Accessories (Star Crown, Chef Hat, Space Goggles, Sleep Cap) & Rocket Exhaust Trails!
 */
export const StickerAlbumModal: React.FC<StickerAlbumModalProps> = ({ onClose }) => {
  const rewards = usePlayerRewards();
  const [activeTab, setActiveTab] = useState<'stickers' | 'wardrobe'>('stickers');
  const [draggingUid, setDraggingUid] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    playerRewardsStore.markStickersSeen();
    soundEngine.speakTurkish(
      'Çıkartma albümüne hoş geldin! Kazandığın çıkartmaları panona yapıştırabilir veya Zumiye şapka seçebilirsin!'
    );
  }, []);

  const currentScene =
    BOARD_SCENES.find((s) => s.id === rewards.boardSceneId) || BOARD_SCENES[0];

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingUid || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    playerRewardsStore.movePlacedSticker(draggingUid, x, y);
  };

  const handleBoardPointerUp = () => {
    setDraggingUid(null);
  };

  const unlockedCount = rewards.unlockedStickerIds.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#181430]/75 backdrop-blur-md p-3 select-none">
      <div className="relative w-full max-w-[404px] max-h-[92vh] rounded-[30px] bg-gradient-to-b from-[#FFFFFF] to-[#F7F3FF] border-[3px] border-white shadow-[0_24px_54px_rgba(20,14,52,0.45)] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2.5 border-b border-[#EAE2FA]">
          <div className="flex items-center gap-2">
            <Star3DIcon className="w-6 h-6" />
            <div>
              <h2 className="font-storybook text-[17px] font-extrabold text-[#34255E] leading-tight">
                Çıkartma &amp; Zumi Dolabı
              </h2>
              <p className="text-[11px] font-bold text-[#74659B]">
                {unlockedCount} / {STICKER_CATALOG.length} Çıkartma Açık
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

        {/* Clean 2-Tab Switcher */}
        <div className="px-4 pt-2.5 pb-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playPickup();
              setActiveTab('stickers');
            }}
            className={`flex-1 py-2 rounded-full text-[13px] font-extrabold transition ${
              activeTab === 'stickers'
                ? 'bg-[#6F54D8] text-white shadow-[0_6px_14px_rgba(111,84,216,0.35)]'
                : 'bg-white border border-[#E4DCF6] text-[#584688]'
            }`}
          >
            Çıkartma Panosu
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playPickup();
              setActiveTab('wardrobe');
            }}
            className={`flex-1 py-2 rounded-full text-[13px] font-extrabold transition ${
              activeTab === 'wardrobe'
                ? 'bg-[#6F54D8] text-white shadow-[0_6px_14px_rgba(111,84,216,0.35)]'
                : 'bg-white border border-[#E4DCF6] text-[#584688]'
            }`}
          >
            Zumi Aksesuarları
          </button>
        </div>

        {/* TAB 1: FREE-DECORATE STICKER BOARD */}
        {activeTab === 'stickers' ? (
          <div className="flex-1 flex flex-col px-4 pb-4 overflow-y-auto gap-2.5">
            {/* Scene Background Picker + Clear */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                {BOARD_SCENES.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playPickup();
                      playerRewardsStore.setBoardScene(sc.id);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition ${
                      rewards.boardSceneId === sc.id
                        ? 'bg-[#FFF3C4] border border-[#E5B03A] text-[#6B4208]'
                        : 'bg-white border border-[#E5DDF5] text-[#66568E]'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>

              {rewards.placedStickers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPickup();
                    playerRewardsStore.clearBoard();
                  }}
                  className="px-2.5 py-1 rounded-full bg-white border border-[#F0D6DF] text-[11px] font-bold text-[#9C3A58]"
                >
                  Temizle
                </button>
              )}
            </div>

            {/* Interactive Drag-and-Drop Sticker Canvas */}
            <div
              ref={boardRef}
              onPointerMove={handleBoardPointerMove}
              onPointerUp={handleBoardPointerUp}
              onPointerLeave={handleBoardPointerUp}
              className="relative w-full h-[212px] rounded-[22px] border-[2.5px] border-white shadow-[0_10px_22px_rgba(64,48,118,0.16)] overflow-hidden touch-none"
            >
              <img
                src={currentScene.bg}
                alt={currentScene.label}
                draggable={false}
                className="w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-white/10" />

              {rewards.placedStickers.length === 0 && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="px-3.5 py-1.5 rounded-full bg-white/90 text-[12px] font-bold text-[#523E80] shadow-sm">
                    Alttaki çıkartmalara dokun, buraya yapışsın!
                  </span>
                </div>
              )}

              {rewards.placedStickers.map((ps) => {
                const def = STICKER_CATALOG.find((s) => s.id === ps.stickerId);
                if (!def) return null;
                return (
                  <div
                    key={ps.uid}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setDraggingUid(ps.uid);
                      soundEngine.playPickup();
                    }}
                    onDoubleClick={() => playerRewardsStore.removePlacedSticker(ps.uid)}
                    style={{
                      left: `${ps.x}%`,
                      top: `${ps.y}%`,
                      transform: `translate(-50%, -50%) rotate(${ps.rotation}deg) scale(${
                        draggingUid === ps.uid ? 1.18 : ps.scale
                      })`,
                    }}
                    className="absolute w-16 h-16 cursor-grab active:cursor-grabbing transition-transform duration-100"
                    title="Sürükle veya çift dokunarak kaldır"
                  >
                    <img
                      src={def.sprite}
                      alt={def.title}
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_6px_10px_rgba(32,20,64,0.34)]"
                    />
                  </div>
                );
              })}
            </div>

            {/* Sticker Collection Tray */}
            <div className="grid grid-cols-4 gap-2">
              {STICKER_CATALOG.map((st) => {
                const unlocked = rewards.unlockedStickerIds.includes(st.id);
                return (
                  <button
                    key={st.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={(e) => {
                      if (!unlocked) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      spawnSparkleBurstAt(
                        rect.left + rect.width / 2,
                        rect.top + rect.height / 2,
                        '#FFE066'
                      );
                      soundEngine.playSparkleAction();
                      playerRewardsStore.placeStickerOnBoard(st.id);
                    }}
                    className={`relative rounded-[16px] p-1.5 border-[2px] flex flex-col items-center justify-center gap-0.5 transition ${
                      unlocked
                        ? 'bg-white border-[#E4DAF8] hover:scale-105 active:scale-95 shadow-sm cursor-pointer'
                        : 'bg-[#F0ECF8] border-[#E3DCF0] opacity-55 cursor-not-allowed'
                    }`}
                    title={unlocked ? `${st.title} — Panoya ekle` : `Görev tamamlayarak aç: ${st.unlockHint}`}
                  >
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center p-1"
                      style={{ backgroundColor: unlocked ? st.badgeColor : '#E5E0F0' }}
                    >
                      <img
                        src={st.sprite}
                        alt={st.title}
                        draggable={false}
                        className={`w-full h-full object-contain ${
                          unlocked ? '' : 'brightness-0 opacity-25'
                        }`}
                      />
                    </div>
                    <span className="text-[9.5px] font-bold text-[#4B3A76] truncate w-full text-center">
                      {unlocked ? st.title : 'Kilitli'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* TAB 2: ZUMI ACCESSORIES & ROCKET TRAILS */
          <div className="flex-1 flex flex-col px-4 pb-4 overflow-y-auto gap-3">
            {/* Live Preview of Dressed-Up Zumi */}
            <div className="relative rounded-[22px] bg-gradient-to-b from-[#EAF5FF] via-[#F2EAFF] to-[#FFF7E6] border-[2px] border-white shadow-inner py-3 flex flex-col items-center justify-center">
              <AlienCharacter mood="cheering" pose="wave" className="w-32 h-32" />
              <span className="mt-1 px-3 py-0.5 rounded-full bg-white/95 border border-[#E5DDF6] text-[12px] font-extrabold text-[#47347A]">
                {ZUMI_ACCESSORIES.find((a) => a.id === rewards.equippedAccessory)?.label}
              </span>
            </div>

            {/* Accessories Selector */}
            <div>
              <p className="text-[12px] font-extrabold text-[#574585] mb-1.5">
                Zumi&apos;nin Aksesuarı
              </p>
              <div className="grid grid-cols-2 gap-2">
                {ZUMI_ACCESSORIES.map((acc) => {
                  const unlocked = unlockedCount >= acc.unlockRequirement;
                  const active = rewards.equippedAccessory === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={(e) => {
                        if (!unlocked) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        spawnSparkleBurstAt(
                          rect.left + rect.width / 2,
                          rect.top + rect.height / 2,
                          acc.accent
                        );
                        soundEngine.playSparkleAction();
                        playerRewardsStore.equipAccessory(acc.id);
                      }}
                      className={`rounded-[16px] px-3 py-2 border-[2px] flex items-center justify-between gap-2 text-left transition ${
                        active
                          ? 'bg-[#F5F0FF] border-[#785CE0] ring-2 ring-[#D9CCFF]'
                          : unlocked
                          ? 'bg-white border-[#E5DDF6] hover:bg-[#FAF8FF]'
                          : 'bg-[#F1EEF8] border-[#E4DEF0] opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: acc.accent }}
                        />
                        <span className="text-[12px] font-extrabold text-[#3B2A68]">
                          {acc.label}
                        </span>
                      </div>
                      {!unlocked && (
                        <span className="text-[10px] font-bold text-[#7C6D9F]">
                          {acc.unlockRequirement}★
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Rocket Exhaust Trail Selector */}
            <div>
              <p className="text-[12px] font-extrabold text-[#574585] mb-1.5">
                Pırıltı-7 Yıldız İzi
              </p>
              <div className="grid grid-cols-3 gap-2">
                {ROCKET_TRAILS.map((tr) => {
                  const unlocked = unlockedCount >= tr.unlockRequirement;
                  const active = rewards.equippedRocketTrail === tr.id;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        if (!unlocked) return;
                        soundEngine.playSparkleAction();
                        playerRewardsStore.equipRocketTrail(tr.id);
                      }}
                      className={`rounded-[16px] p-2 border-[2px] flex flex-col items-center gap-1.5 transition ${
                        active
                          ? 'bg-[#F5F0FF] border-[#785CE0] ring-2 ring-[#D9CCFF]'
                          : unlocked
                          ? 'bg-white border-[#E5DDF6]'
                          : 'bg-[#F1EEF8] border-[#E4DEF0] opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <div
                        className="w-full h-3 rounded-full shadow-inner"
                        style={{ background: tr.previewGrad }}
                      />
                      <span className="text-[10.5px] font-extrabold text-[#3B2A68]">
                        {tr.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
