import React, { useEffect, useRef, useState } from 'react';
import {
  BUILTIN_BACKGROUNDS,
  DEFAULT_ATMOSPHERE,
  EditableSceneId,
  NodeIdleAnimation,
  NodeShadowStyle,
  NodeSoundEffect,
  SceneAtmosphereConfig,
  SceneNodeConfig,
  STORYBOOK_ASSET_LIBRARY,
  StoryBookPage,
  getNodeVisualStyle,
  sceneLayoutStore,
  useSceneLayout,
} from '../utils/sceneLayoutStore';
import { RoomStoryBookletModal } from './RoomStoryBookletModal';
import { soundEngine } from '../utils/soundEngine';

/**
 * Compresses an uploaded image file on an offscreen canvas so custom backgrounds
 * and custom object sprites save cleanly into localStorage without hitting browser quota.
 */
function compressImageFileToDataUrl(
  file: File,
  maxDim: number = 1280,
  preserveAlpha: boolean = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const mime = preserveAlpha || file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, 0.85));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function playNodeSoundEffect(sfx?: NodeSoundEffect) {
  switch (sfx) {
    case 'sparkle':
      soundEngine.playSparkleAction();
      break;
    case 'drop':
      soundEngine.playCorrectDrop(2);
      break;
    case 'meow':
      soundEngine.playCatMeow();
      break;
    case 'bell':
      soundEngine.playMissionComplete();
      break;
    case 'bounce':
      soundEngine.playGentleBounce();
      break;
    case 'pickup':
    default:
      soundEngine.playPickup();
      break;
  }
}

/**
 * Renders any extra custom decorative (or interactive in built-in scenes!) storybook props
 * added by the user from the Asset Library, with full support for idle animations, flip, opacity, shadow & sound!
 */
export const CustomScenePropsLayer: React.FC<{
  sceneId: EditableSceneId;
  isEditMode?: boolean;
}> = ({ sceneId, isEditMode = false }) => {
  const { nodes, sceneDef } = useSceneLayout(sceneId);
  const customNodes = Object.values(nodes).filter(
    (n) =>
      n.isCustomProp &&
      n.visible !== false &&
      (sceneDef.isBuiltIn || !n.isInteractiveTask)
  );

  if (customNodes.length === 0) return null;

  return (
    <>
      {customNodes.map((node) => {
        const { style, animClass } = getNodeVisualStyle(node);
        const isClickable = node.isInteractiveTask || Boolean(node.voiceHint);

        return (
          <div
            key={node.id}
            onClick={() => {
              if (isEditMode) return;
              if (isClickable) {
                playNodeSoundEffect(node.soundEffect || 'sparkle');
                if (node.voiceHint) {
                  soundEngine.speakTurkish(node.voiceHint);
                }
              }
            }}
            style={{
              ...style,
              width: `${node.size}px`,
              height: `${node.size}px`,
            }}
            className={`absolute flex flex-col items-center justify-center select-none ${
              isClickable && !isEditMode
                ? 'cursor-pointer pointer-events-auto hover:scale-110 active:scale-95 transition-transform'
                : 'pointer-events-none'
            }`}
          >
            <img
              src={node.sprite}
              alt={node.label}
              draggable={false}
              className={`w-full h-full object-contain ${animClass}`}
            />
            {node.badgeText && (
              <span className="-mt-1 px-1.5 py-0.2 rounded-full bg-[#FFF9ED] border border-[#C27A32] text-[9px] font-black text-[#5C3D1E] shadow-sm whitespace-nowrap">
                {node.badgeText}
              </span>
            )}
          </div>
        );
      })}
    </>
  );
};

interface SceneEditorCanvasOverlayProps {
  sceneId: EditableSceneId;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

/**
 * Pro Interactive Direct-Manipulation Overlay placed inside the active scene container when Edit Mode is ON:
 * - Floating Top Canvas Toolbar: Undo (↩️), Redo (↪️), Snap-to-Grid (🧲), Grid/Ruler (📐), Show All Labels (🏷️)
 * - Direct Drag to Move (with optional Snap-to-Grid)
 * - Bottom-Right Handle (↘) to Resize
 * - Top Handle (↻) to Rotate
 * - Lock indicator (🔒) prevents accidental moves
 */
export const SceneEditorCanvasOverlay: React.FC<SceneEditorCanvasOverlayProps> = ({
  sceneId,
  selectedNodeId,
  onSelectNode,
}) => {
  const { nodes, updateNode, canUndo, canRedo, undo, redo } = useSceneLayout(sceneId);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  const [snapStep, setSnapStep] = useState<number>(0); // 0 = off, 1 = 1%, 2 = 2%, 5 = 5%
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showAllLabels, setShowAllLabels] = useState<boolean>(false);

  const [dragMode, setDragMode] = useState<{
    type: 'move' | 'resize' | 'rotate';
    nodeId: string;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    startSize: number;
    startRotation: number;
  } | null>(null);

  const nodeList = Object.values(nodes).filter((n) => n.visible !== false);
  const activeNode = selectedNodeId ? nodes[selectedNodeId] : null;

  const applySnap = (val: number) => {
    if (!snapStep || snapStep <= 0) return Math.round(val * 10) / 10;
    return Math.round(val / snapStep) * snapStep;
  };

  // Keyboard shortcuts: Arrows to nudge, +/- to resize, R to reset rotation, Ctrl+Z / Ctrl+Y for Undo/Redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }

      if (!selectedNodeId || !nodes[selectedNodeId]) return;
      const node = nodes[selectedNodeId];
      if (node.locked) return;

      const step = e.shiftKey ? 0.1 : 0.5;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        updateNode(selectedNodeId, { x: node.x - step }, true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        updateNode(selectedNodeId, { x: node.x + step }, true);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateNode(selectedNodeId, { y: node.y - step }, true);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateNode(selectedNodeId, { y: node.y + step }, true);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        updateNode(selectedNodeId, { size: node.size + 2 }, true);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        updateNode(selectedNodeId, { size: node.size - 2 }, true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodeId, nodes, updateNode, undo, redo]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMode || e.pointerId !== dragMode.pointerId) return;
    const container = overlayRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    if (dragMode.type === 'move') {
      const dxPct = ((e.clientX - dragMode.startClientX) / rect.width) * 100;
      const dyPct = ((e.clientY - dragMode.startClientY) / rect.height) * 100;
      updateNode(dragMode.nodeId, {
        x: applySnap(dragMode.startX + dxPct),
        y: applySnap(dragMode.startY + dyPct),
      });
    } else if (dragMode.type === 'resize') {
      const deltaPx =
        (e.clientX - dragMode.startClientX + (e.clientY - dragMode.startClientY)) * 0.85;
      updateNode(dragMode.nodeId, {
        size: dragMode.startSize + deltaPx,
      });
    } else if (dragMode.type === 'rotate') {
      const centerX = rect.left + (dragMode.startX / 100) * rect.width;
      const centerY = rect.top + (dragMode.startY / 100) * rect.height;
      const angleRad = Math.atan2(e.clientY - centerY, e.clientX - centerX);
      const angleDeg = Math.round((angleRad * 180) / Math.PI + 90);
      const normalized = ((angleDeg + 540) % 360) - 180;
      updateNode(dragMode.nodeId, {
        rotation: normalized,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragMode && e.pointerId === dragMode.pointerId) {
      setDragMode(null);
    }
  };

  const cycleSnapStep = () => {
    const order = [0, 1, 2, 5];
    const next = order[(order.indexOf(snapStep) + 1) % order.length];
    setSnapStep(next);
  };

  return (
    <div
      ref={overlayRef}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="absolute inset-0 z-50 overflow-hidden select-none"
      style={{ touchAction: 'none' }}
    >
      {/* Calibration Grid + Edge Percentage Ruler Marks */}
      {showGrid && (
        <>
          <div
            className="pointer-events-none absolute inset-0 opacity-28"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
              backgroundSize: '10% 10%',
            }}
          />
          {/* Top Ruler Percentage Numbers */}
          <div className="pointer-events-none absolute top-0 inset-x-0 flex justify-between px-[8%] text-[8px] font-mono text-white/70">
            {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((n) => (
              <span key={n}>{n}%</span>
            ))}
          </div>
          {/* Left Ruler Percentage Numbers */}
          <div className="pointer-events-none absolute left-0.5 inset-y-0 flex flex-col justify-between py-[8%] text-[8px] font-mono text-white/70">
            {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((n) => (
              <span key={n}>{n}%</span>
            ))}
          </div>
        </>
      )}

      {/* Crosshair Alignment Guides for Active Object */}
      {activeNode && (
        <>
          <div
            style={{ left: `${activeNode.x}%` }}
            className="pointer-events-none absolute inset-y-0 w-[1.5px] bg-[#00F0FF]/80 shadow-[0_0_6px_#00F0FF]"
          />
          <div
            style={{ top: `${activeNode.y}%` }}
            className="pointer-events-none absolute inset-x-0 h-[1.5px] bg-[#00F0FF]/80 shadow-[0_0_6px_#00F0FF]"
          />
        </>
      )}

      {/* Floating Interactive On-Canvas Studio Toolbar */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-2.5 left-1/2 -translate-x-1/2 z-50 px-2 py-1 rounded-full bg-[#0F172A]/95 border border-[#38BDF8] shadow-xl flex items-center gap-1"
      >
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          title="Geri Al (Ctrl+Z)"
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            canUndo
              ? 'bg-[#1E293B] hover:bg-[#334155] text-white'
              : 'text-[#475569] cursor-not-allowed'
          }`}
        >
          ↩️
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          title="İleri Al (Ctrl+Y)"
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            canRedo
              ? 'bg-[#1E293B] hover:bg-[#334155] text-white'
              : 'text-[#475569] cursor-not-allowed'
          }`}
        >
          ↪️
        </button>
        <button
          type="button"
          onClick={cycleSnapStep}
          title="Izgaraya Mıknatıslama (Snap-to-Grid)"
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            snapStep > 0
              ? 'bg-[#38BDF8] text-[#0F172A]'
              : 'bg-[#1E293B] text-[#94A3B8] hover:text-white'
          }`}
        >
          🧲 {snapStep > 0 ? `${snapStep}%` : 'Serbest'}
        </button>
        <button
          type="button"
          onClick={() => setShowGrid((p) => !p)}
          title="Cetvel ve Izgarayı Göster/Gizle"
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            showGrid
              ? 'bg-[#38BDF8]/25 text-[#38BDF8] border border-[#38BDF8]/50'
              : 'bg-[#1E293B] text-[#94A3B8]'
          }`}
        >
          📐
        </button>
        <button
          type="button"
          onClick={() => setShowAllLabels((p) => !p)}
          title="Tüm Objelerin Koordinat Etiketlerini Göster"
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            showAllLabels
              ? 'bg-[#F59E0B] text-[#0F172A]'
              : 'bg-[#1E293B] text-[#94A3B8]'
          }`}
        >
          🏷️
        </button>
      </div>

      {/* Interactive Selection, Move, Resize & Rotate Handles for Every Node */}
      {nodeList.map((node) => {
        const isSelected = node.id === selectedNodeId;
        const isAreaBox = node.widthPct !== undefined && node.heightPct !== undefined;
        const isLocked = Boolean(node.locked);

        return (
          <div
            key={node.id}
            onPointerDown={(e) => {
              e.stopPropagation();
              onSelectNode(node.id);
              if (isLocked) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              // Record undo snapshot on drag start
              updateNode(node.id, {}, true);
              setDragMode({
                type: 'move',
                nodeId: node.id,
                pointerId: e.pointerId,
                startClientX: e.clientX,
                startClientY: e.clientY,
                startX: node.x,
                startY: node.y,
                startSize: node.size,
                startRotation: node.rotation,
              });
            }}
            onWheel={(e) => {
              e.stopPropagation();
              onSelectNode(node.id);
              if (isLocked) return;
              const delta = e.deltaY < 0 ? 2 : -2;
              updateNode(node.id, { size: node.size + delta }, true);
            }}
            style={{
              left: `${node.x}%`,
              top: `${node.y}%`,
              width: isAreaBox ? `${node.widthPct}%` : `${Math.max(30, node.size + 10)}px`,
              height: isAreaBox ? `${node.heightPct}%` : `${Math.max(30, node.size + 10)}px`,
              transform: `translate(-50%, -50%) rotate(${node.rotation}deg)`,
            }}
            className={`absolute rounded-xl flex items-center justify-center transition-shadow ${
              isLocked ? 'cursor-not-allowed' : 'cursor-move'
            } ${
              isSelected
                ? isLocked
                  ? 'border-2 border-[#F87171] bg-[#F87171]/15 z-50'
                  : 'border-2 border-[#00F0FF] bg-[#00F0FF]/15 shadow-[0_0_16px_rgba(0,240,255,0.75)] z-50'
                : 'border border-dashed border-[#FFE07D]/85 hover:border-[#00F0FF] bg-black/10 z-40'
            }`}
            title={`${node.label} (X:${node.x}%, Y:${node.y}%, Boyut:${node.size}px)`}
          >
            {/* Center Pinpoint Dot or Lock Badge */}
            {isLocked ? (
              <span className="text-[10px]">🔒</span>
            ) : (
              <div
                className={`w-2 h-2 rounded-full ${
                  isSelected ? 'bg-[#00F0FF] ring-2 ring-white' : 'bg-[#FFE07D]/85'
                }`}
              />
            )}

            {/* Floating Label + Coordinate Tag */}
            {(isSelected || showAllLabels) && (
              <div
                style={{ transform: `rotate(${-node.rotation}deg)` }}
                className={`pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-md border text-[9px] font-bold whitespace-nowrap shadow-lg ${
                  isSelected
                    ? 'bg-[#0F172A]/95 border-[#00F0FF] text-white z-50'
                    : 'bg-[#0F172A]/80 border-[#475569] text-[#CBD5E1]'
                }`}
              >
                {node.label} ({node.x}%, {node.y}% • {node.size}px)
              </div>
            )}

            {/* Top Rotation Handle (↻) */}
            {isSelected && !isLocked && (
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateNode(node.id, {}, true);
                  setDragMode({
                    type: 'rotate',
                    nodeId: node.id,
                    pointerId: e.pointerId,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    startX: node.x,
                    startY: node.y,
                    startSize: node.size,
                    startRotation: node.rotation,
                  });
                }}
                className="absolute -top-3.5 -right-2 w-5 h-5 rounded-full bg-[#F59E0B] border-2 border-[#0F172A] text-[#0F172A] text-[10px] font-black flex items-center justify-center cursor-grab shadow-md hover:scale-125 transition"
                title="Döndürmek İçin Sürükle (↻)"
              >
                ↻
              </div>
            )}

            {/* Bottom-Right Corner Resize Handle (↘) */}
            {isSelected && !isAreaBox && !isLocked && (
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateNode(node.id, {}, true);
                  setDragMode({
                    type: 'resize',
                    nodeId: node.id,
                    pointerId: e.pointerId,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    startX: node.x,
                    startY: node.y,
                    startSize: node.size,
                    startRotation: node.rotation,
                  });
                }}
                className="absolute -bottom-2 -right-2 w-5 h-5 rounded-full bg-[#00F0FF] border-2 border-[#0F172A] text-[#0F172A] text-[10px] font-black flex items-center justify-center cursor-nwse-resize shadow-md hover:scale-125 transition"
                title="Boyutlandırmak İçin Sürükle (↘)"
              >
                ↘
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

interface LevelDesignStudioProps {
  activeSceneId: EditableSceneId;
  selectedNodeId: string | null;
  onSelectScene: (sceneId: EditableSceneId) => void;
  onSelectNode: (nodeId: string | null) => void;
  onCloseStudio: () => void;
}

type StudioSubTab = 'objects' | 'atmosphere' | 'rules' | 'storybook';

/**
 * Comprehensive 4-Tab Game & Level Authoring Studio
 * Gives complete control over every single detail of every scene, object, animation, sound, atmosphere, and storybook!
 */
export const LevelDesignStudio: React.FC<LevelDesignStudioProps> = ({
  activeSceneId,
  selectedNodeId,
  onSelectScene,
  onSelectNode,
  onCloseStudio,
}) => {
  const {
    nodes,
    sceneDef,
    allScenes,
    canUndo,
    canRedo,
    undo,
    redo,
    updateNode,
    duplicateNode,
    updateSceneDef,
    updateAtmosphere,
    updateStoryBook,
  } = useSceneLayout(activeSceneId);

  const [studioTab, setStudioTab] = useState<StudioSubTab>('objects');
  const [showLibrary, setShowLibrary] = useState<boolean>(false);
  const [showChangeSpritePicker, setShowChangeSpritePicker] = useState<boolean>(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importText, setImportText] = useState<string>('');
  const [showNewSceneModal, setShowNewSceneModal] = useState<boolean>(false);
  const [newSceneTitle, setNewSceneTitle] = useState<string>('');
  const [newSceneBg, setNewSceneBg] = useState<string>('/assets/bedroom-3d.jpg');
  const [newSceneFuel, setNewSceneFuel] = useState<number>(30);
  const [newSceneCloneFrom, setNewSceneCloneFrom] = useState<string>('');
  const [bgUrlInput, setBgUrlInput] = useState<string>('');
  const [previewBookletOpen, setPreviewBookletOpen] = useState<boolean>(false);
  const [pageUploadIdx, setPageUploadIdx] = useState<number>(0);

  const bgFileInputRef = useRef<HTMLInputElement | null>(null);
  const newSceneBgInputRef = useRef<HTMLInputElement | null>(null);
  const customSpriteInputRef = useRef<HTMLInputElement | null>(null);
  const replaceSpriteInputRef = useRef<HTMLInputElement | null>(null);
  const pageImageInputRef = useRef<HTMLInputElement | null>(null);

  const nodeList = Object.values(nodes);
  const selectedNode: SceneNodeConfig | null =
    (selectedNodeId && nodes[selectedNodeId]) || nodeList[0] || null;
  const atm: SceneAtmosphereConfig = {
    ...DEFAULT_ATMOSPHERE,
    ...(sceneDef.atmosphere || {}),
  };

  useEffect(() => {
    if (!selectedNodeId || !nodes[selectedNodeId]) {
      const first = Object.keys(nodes)[0] || null;
      if (first) onSelectNode(first);
    }
  }, [activeSceneId, nodes, selectedNodeId, onSelectNode]);

  const showToast = (msg: string) => {
    setCopyFeedback(msg);
    setTimeout(() => setCopyFeedback(null), 2600);
  };

  const handleCopyJSON = () => {
    const json = sceneLayoutStore.exportFullProjectJSON();
    navigator.clipboard?.writeText(json);
    showToast('Tüm Sahneler, Atmosfer ve Masallar Panoya Kopyalandı ✓');
  };

  const handleDownloadJSON = () => {
    const json = sceneLayoutStore.exportFullProjectJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yildiz-yakiti-proje.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Proje JSON Dosyası İndirildi ✓');
  };

  const handleAddLibraryProp = (
    asset: { id: string; label: string; sprite: string },
    asTask: boolean
  ) => {
    const newId = sceneLayoutStore.addCustomProp(activeSceneId, asset, asTask);
    onSelectNode(newId);
    setShowLibrary(false);
    showToast(`${asset.label} Sahneye Eklendi ✓`);
  };

  const handleUploadCustomObjectSprite = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageFileToDataUrl(file, 480, true);
    const cleanName = file.name.replace(/\.[^/.]+$/, '');
    const asTask = !sceneDef.isBuiltIn && activeSceneId !== 'space-base';
    const newId = sceneLayoutStore.addCustomProp(
      activeSceneId,
      {
        id: 'uploaded',
        label: cleanName,
        sprite: dataUrl,
      },
      asTask
    );
    onSelectNode(newId);
    setShowLibrary(false);
    showToast('Özel Obje Görseli Eklendi ✓');
  };

  const handleReplaceSelectedNodeSprite = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedNode) return;
    const dataUrl = await compressImageFileToDataUrl(file, 480, true);
    updateNode(selectedNode.id, { sprite: dataUrl }, true);
    setShowChangeSpritePicker(false);
    showToast('Objenin Görseli Değiştirildi ✓');
  };

  const handleUploadSceneBackground = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageFileToDataUrl(file, 1280, false);
    updateSceneDef({ backgroundUrl: dataUrl });
    showToast('Yeni Arka Plan Görseli Yüklendi ✓');
  };

  const handleUploadStoryPageImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageFileToDataUrl(file, 600, true);
    handleUpdateStoryPage(pageUploadIdx, { illustration: dataUrl });
    showToast('Masal Sayfası Görseli Yüklendi ✓');
  };

  const handleCreateNewScene = () => {
    const createdId = sceneLayoutStore.createCustomScene({
      title: newSceneTitle,
      backgroundUrl: newSceneBg,
      fuelReward: newSceneFuel,
      cloneFromSceneId: newSceneCloneFrom || undefined,
    });
    setShowNewSceneModal(false);
    setNewSceneTitle('');
    setNewSceneCloneFrom('');
    onSelectScene(createdId);
    showToast('Yeni Sahne Kuruldu ve Uzay Üssüne Portalı Eklendi ✓');
  };

  const handleCloneCurrentScene = () => {
    const createdId = sceneLayoutStore.createCustomScene({
      title: `${sceneDef.title} (Kopya)`,
      backgroundUrl: sceneDef.backgroundUrl,
      fuelReward: sceneDef.fuelReward || 30,
      cloneFromSceneId: activeSceneId,
    });
    onSelectScene(createdId);
    showToast('Mevcut Sahne Tüm Objeleriyle Klonlandı ✓');
  };

  // Storybook Page Helpers
  const handleUpdateStoryPage = (idx: number, patch: Partial<StoryBookPage>) => {
    const nextPages = sceneDef.storyBook.pages.map((p, i) =>
      i === idx ? { ...p, ...patch } : p
    );
    updateStoryBook({
      ...sceneDef.storyBook,
      pages: nextPages,
    });
  };

  const handleMoveStoryPage = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= sceneDef.storyBook.pages.length) return;
    const copy = [...sceneDef.storyBook.pages];
    const temp = copy[idx];
    copy[idx] = copy[targetIdx];
    copy[targetIdx] = temp;
    updateStoryBook({
      ...sceneDef.storyBook,
      pages: copy,
    });
  };

  const handleAddStoryPage = () => {
    const nextNum = sceneDef.storyBook.pages.length + 1;
    const newPage: StoryBookPage = {
      id: `page-${Date.now().toString().slice(-4)}`,
      title: `${nextNum}. Sayfa: Yeni Macera`,
      text: 'Zumi bu sayfada yeni bir yıldız sırrı keşfediyor!',
      illustration: '/assets/sprites/zumi-normal.png',
    };
    updateStoryBook({
      ...sceneDef.storyBook,
      pages: [...sceneDef.storyBook.pages, newPage],
    });
  };

  const handleRemoveStoryPage = (idx: number) => {
    if (sceneDef.storyBook.pages.length <= 1) return;
    const nextPages = sceneDef.storyBook.pages.filter((_, i) => i !== idx);
    updateStoryBook({
      ...sceneDef.storyBook,
      pages: nextPages,
    });
  };

  return (
    <aside className="w-full lg:w-[440px] bg-[#141728] border-t-2 lg:border-t-0 lg:border-l-2 border-[#38BDF8]/50 text-[#F8FAFC] flex flex-col max-h-[52dvh] lg:max-h-[94dvh] lg:h-[94dvh] lg:rounded-[30px] shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden select-none z-50">
      {/* Studio Top Bar: Title + Undo/Redo + Play Button */}
      <div className="px-3 py-2 bg-[#0F172A] border-b border-[#334155] flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8] animate-ping shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs font-black tracking-wide text-[#38BDF8] uppercase truncate">
              🛠️ Pro Bölüm & Oyun Stüdyosu
            </h2>
            <p className="text-[9px] text-[#94A3B8] truncate">
              Her Detaya Hakim Ol • Otomatik Kayıt
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            title="Geri Al (Ctrl+Z)"
            className={`px-2 py-1 rounded-lg text-xs font-bold border ${
              canUndo
                ? 'bg-[#1E293B] border-[#475569] text-white hover:bg-[#334155]'
                : 'bg-[#0F172A] border-[#1E293B] text-[#475569] cursor-not-allowed'
            }`}
          >
            ↩️
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            title="İleri Al (Ctrl+Y)"
            className={`px-2 py-1 rounded-lg text-xs font-bold border ${
              canRedo
                ? 'bg-[#1E293B] border-[#475569] text-white hover:bg-[#334155]'
                : 'bg-[#0F172A] border-[#1E293B] text-[#475569] cursor-not-allowed'
            }`}
          >
            ↪️
          </button>
          <button
            type="button"
            onClick={onCloseStudio}
            className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#34D399] to-[#059669] text-[#062E22] font-black text-xs shadow hover:brightness-110 active:scale-95 transition"
          >
            ▶️ Test Et
          </button>
        </div>
      </div>

      {/* 1. Dynamic Scrollable Scene Switcher + "➕ Yeni Sahne" + "📑 Klonla" */}
      <div className="flex items-center gap-1.5 p-2 bg-[#1E293B]/80 border-b border-[#334155] overflow-x-auto">
        {allScenes.map((scene) => {
          const isActive = scene.id === activeSceneId;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => onSelectScene(scene.id)}
              className={`shrink-0 py-1.5 px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-bold transition ${
                isActive
                  ? 'bg-[#38BDF8] text-[#0F172A] shadow-md scale-[1.02]'
                  : 'bg-[#0F172A]/70 text-[#CBD5E1] hover:bg-[#0F172A]'
              }`}
            >
              <img
                src={scene.storyBook?.coverIllustration || '/assets/sprites/storybook.png'}
                alt=""
                className="w-4 h-4 object-contain"
              />
              <span className="max-w-[95px] truncate">{scene.title}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowNewSceneModal(true)}
          className="shrink-0 py-1.5 px-2.5 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-[#0F172A] font-black text-[11px] flex items-center gap-1 shadow hover:brightness-110 active:scale-95 transition"
        >
          <span>➕</span>
          <span>Yeni Sahne</span>
        </button>

        {activeSceneId !== 'space-base' && (
          <button
            type="button"
            onClick={handleCloneCurrentScene}
            title="Bu Sahneyi Tüm Objeleriyle Klonla"
            className="shrink-0 py-1.5 px-2.5 rounded-xl bg-[#334155] hover:bg-[#475569] text-[#E2E8F0] font-bold text-[11px] flex items-center gap-1 transition"
          >
            <span>📑</span>
            <span>Klonla</span>
          </button>
        )}
      </div>

      {/* 2. 4-Tab Pro Inspector Navigation */}
      <div className="grid grid-cols-4 gap-1 px-2 pt-1.5 pb-1.5 bg-[#0F172A]/80 border-b border-[#334155]">
        <button
          type="button"
          onClick={() => setStudioTab('objects')}
          className={`py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition truncate ${
            studioTab === 'objects'
              ? 'bg-[#38BDF8]/25 border border-[#38BDF8] text-white'
              : 'bg-[#1E293B]/60 text-[#94A3B8] hover:text-white'
          }`}
        >
          🎯 Objeler ({nodeList.length})
        </button>
        <button
          type="button"
          onClick={() => setStudioTab('atmosphere')}
          className={`py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition truncate ${
            studioTab === 'atmosphere'
              ? 'bg-[#38BDF8]/25 border border-[#38BDF8] text-white'
              : 'bg-[#1E293B]/60 text-[#94A3B8] hover:text-white'
          }`}
        >
          🖼️ Arka Plan & Işık
        </button>
        <button
          type="button"
          onClick={() => setStudioTab('rules')}
          className={`py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition truncate ${
            studioTab === 'rules'
              ? 'bg-[#38BDF8]/25 border border-[#38BDF8] text-white'
              : 'bg-[#1E293B]/60 text-[#94A3B8] hover:text-white'
          }`}
        >
          ⚙️ Kurallar & Ses
        </button>
        <button
          type="button"
          onClick={() => setStudioTab('storybook')}
          className={`py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition truncate ${
            studioTab === 'storybook'
              ? 'bg-[#F59E0B]/25 border border-[#F59E0B] text-[#FDE68A]'
              : 'bg-[#1E293B]/60 text-[#94A3B8] hover:text-white'
          }`}
        >
          📖 Masal ({sceneDef.storyBook.pages.length})
        </button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {copyFeedback && (
          <div className="p-2 rounded-xl bg-[#065F46] border border-[#34D399] text-[#D1FAE5] text-xs font-bold text-center">
            {copyFeedback}
          </div>
        )}

        {/* ============================================================
            MODAL: CREATE NEW CUSTOM SCENE (OR CLONE FROM EXISTING!)
           ============================================================ */}
        {showNewSceneModal && (
          <div className="p-3 rounded-2xl bg-[#0F172A] border-2 border-[#F59E0B] space-y-2.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-[#FDE68A] uppercase">
                ➕ Yeni Bölüm / Sahne Oluştur
              </h3>
              <button
                type="button"
                onClick={() => setShowNewSceneModal(false)}
                className="text-xs text-[#94A3B8] hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-[10px] font-bold text-[#CBD5E1] block mb-1">
                  Yeni Sahne / Oda Adı:
                </label>
                <input
                  type="text"
                  value={newSceneTitle}
                  onChange={(e) => setNewSceneTitle(e.target.value)}
                  placeholder="Örn: 4. Oda: Oyuncak Atölyesi"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E293B] border border-[#475569] text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[#CBD5E1] block mb-1">
                  Yakıt Ödülü:
                </label>
                <input
                  type="number"
                  min="10"
                  max="100"
                  step="5"
                  value={newSceneFuel}
                  onChange={(e) => setNewSceneFuel(parseInt(e.target.value, 10) || 30)}
                  className="w-full px-2 py-1.5 rounded-lg bg-[#1E293B] border border-[#475569] text-center text-xs font-bold text-[#FDE047]"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#CBD5E1] block mb-1">
                Şablon / Klonlanacak Sahne Seçimi:
              </label>
              <select
                value={newSceneCloneFrom}
                onChange={(e) => setNewSceneCloneFrom(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E293B] border border-[#475569] text-xs text-white"
              >
                <option value="">✨ Sıfırdan Serbest İnteraktif Sahne</option>
                {allScenes
                  .filter((s) => s.id !== 'space-base')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      📑 Şablondan Kopyala: {s.title}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#CBD5E1] block mb-1">
                Arka Plan Seç veya Bilgisayardan Yükle:
              </label>
              <div className="grid grid-cols-4 gap-1.5 mb-2">
                {BUILTIN_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setNewSceneBg(bg.url)}
                    className={`p-1 rounded-lg border text-center transition ${
                      newSceneBg === bg.url
                        ? 'border-[#F59E0B] bg-[#F59E0B]/20'
                        : 'border-[#334155] bg-[#1E293B]'
                    }`}
                  >
                    <img
                      src={bg.url}
                      alt={bg.label}
                      className="w-full h-10 object-cover rounded mb-0.5"
                    />
                    <span className="text-[9px] block truncate">{bg.label}</span>
                  </button>
                ))}
              </div>

              <input
                ref={newSceneBgInputRef}
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const dataUrl = await compressImageFileToDataUrl(file, 1280, false);
                  setNewSceneBg(dataUrl);
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => newSceneBgInputRef.current?.click()}
                className="w-full py-1.5 px-3 rounded-lg bg-[#1E293B] hover:bg-[#334155] border border-dashed border-[#38BDF8] text-[#38BDF8] text-xs font-bold"
              >
                💻 Bilgisayardan Özel Arka Plan Seç...
              </button>
            </div>

            <button
              type="button"
              onClick={handleCreateNewScene}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-[#0F172A] font-black text-xs shadow-lg hover:brightness-110"
            >
              ✨ Sahneyi Kur ve Tasarlamaya Başla
            </button>
          </div>
        )}

        {/* ============================================================
            TAB 1: OBJECTS, LAYERS, VISUAL FX & INTERACTION RULES
           ============================================================ */}
        {studioTab === 'objects' && (
          <>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-extrabold text-[#94A3B8] uppercase">
                  Katmanlar & Objeler ({nodeList.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowLibrary((prev) => !prev)}
                  className="px-2.5 py-1 rounded-lg bg-[#38BDF8]/20 hover:bg-[#38BDF8]/30 border border-[#38BDF8] text-[#38BDF8] text-[11px] font-extrabold transition"
                >
                  {showLibrary ? '✕ Kütüphaneyi Kapat' : '➕ Sahneye Obje Ekle'}
                </button>
              </div>

              {showLibrary && (
                <div className="mb-2.5 p-2.5 rounded-xl bg-[#0F172A] border border-[#38BDF8] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] text-[#94A3B8]">
                      Çizim kütüphanesinden ekleyin veya bilgisayarınızdan PNG yükleyin:
                    </p>
                    <input
                      ref={customSpriteInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadCustomObjectSprite}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => customSpriteInputRef.current?.click()}
                      className="px-2 py-1 rounded bg-[#38BDF8] text-[#0F172A] text-[10px] font-black shrink-0"
                    >
                      💻 PNG Yükle
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto pr-1">
                    {STORYBOOK_ASSET_LIBRARY.map((asset) => (
                      <div
                        key={asset.id}
                        className="p-1.5 rounded-lg bg-[#1E293B] border border-[#475569] flex flex-col items-center gap-1 text-center"
                      >
                        <img
                          src={asset.sprite}
                          alt={asset.label}
                          className="w-7 h-7 object-contain"
                        />
                        <span className="text-[8px] text-[#E2E8F0] leading-tight line-clamp-1">
                          {asset.label}
                        </span>
                        <div className="flex gap-1 w-full">
                          <button
                            type="button"
                            onClick={() => handleAddLibraryProp(asset, true)}
                            className="flex-1 py-0.5 rounded bg-[#38BDF8] text-[#0F172A] text-[8px] font-black"
                            title="Etkileşimli Görev Objesi Olarak Ekle"
                          >
                            +Görev
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddLibraryProp(asset, false)}
                            className="flex-1 py-0.5 rounded bg-[#334155] text-white text-[8px] font-bold"
                            title="Görsel Dekor Olarak Ekle"
                          >
                            +Dekor
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Scene Objects Chips with Lock/Visibility Indicators */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5">
                {nodeList.map((node) => {
                  const isSel = selectedNode?.id === node.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => onSelectNode(node.id)}
                      className={`shrink-0 px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition ${
                        isSel
                          ? 'bg-[#38BDF8]/25 border-[#38BDF8] text-white ring-2 ring-[#38BDF8]/50'
                          : node.visible === false
                          ? 'bg-[#0F172A]/40 border-[#334155] text-[#64748B] opacity-55'
                          : 'bg-[#0F172A]/80 border-[#334155] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      <img src={node.sprite} alt="" className="w-4 h-4 object-contain" />
                      <span className="max-w-[100px] truncate">{node.label}</span>
                      {node.locked && <span className="text-[9px]">🔒</span>}
                      {node.visible === false && <span className="text-[9px]">🚫</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedNode && (
              <div className="p-3 rounded-2xl bg-[#0F172A] border border-[#334155] space-y-3">
                {/* Object Header + Quick Layer Actions (Visibility, Lock, Duplicate, Change Image, Delete) */}
                <div className="flex items-center justify-between border-b border-[#1E293B] pb-2 gap-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setShowChangeSpritePicker((p) => !p)}
                      title="Objenin Görselini Değiştir"
                      className="relative w-11 h-11 rounded-xl bg-[#1E293B] hover:bg-[#334155] border border-[#38BDF8] flex items-center justify-center p-1 shrink-0 group"
                    >
                      <img
                        src={selectedNode.sprite}
                        alt={selectedNode.label}
                        className="w-full h-full object-contain"
                      />
                      <span className="absolute -bottom-1 -right-1 px-1 rounded bg-[#38BDF8] text-[#0F172A] text-[8px] font-black">
                        🖼️
                      </span>
                    </button>
                    <div className="min-w-0">
                      <input
                        type="text"
                        value={selectedNode.label}
                        onChange={(e) =>
                          updateNode(selectedNode.id, { label: e.target.value })
                        }
                        className="text-xs font-black text-white bg-transparent border-b border-dashed border-[#475569] focus:border-[#38BDF8] focus:outline-none w-full"
                      />
                      <span className="text-[9px] text-[#38BDF8] font-mono block truncate">
                        ID: {selectedNode.id} • Katman(Z): {selectedNode.zIndex ?? 20}
                      </span>
                    </div>
                  </div>

                  {/* Quick Action Toolbar */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateNode(
                          selectedNode.id,
                          { visible: selectedNode.visible === false ? true : false },
                          true
                        )
                      }
                      title={selectedNode.visible === false ? 'Göster' : 'Gizle'}
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs ${
                        selectedNode.visible === false
                          ? 'bg-[#EF4444]/20 border-[#EF4444] text-[#FCA5A5]'
                          : 'bg-[#1E293B] border-[#475569] text-white'
                      }`}
                    >
                      {selectedNode.visible === false ? '🚫' : '👁️'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateNode(
                          selectedNode.id,
                          { locked: !selectedNode.locked },
                          true
                        )
                      }
                      title={selectedNode.locked ? 'Kilidi Aç' : 'Konumu Kilitle'}
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs ${
                        selectedNode.locked
                          ? 'bg-[#F59E0B]/25 border-[#F59E0B] text-[#FDE68A]'
                          : 'bg-[#1E293B] border-[#475569] text-white'
                      }`}
                    >
                      {selectedNode.locked ? '🔒' : '🔓'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const copyId = duplicateNode(selectedNode.id);
                        if (copyId) {
                          onSelectNode(copyId);
                          showToast('Obje Çoğaltıldı ✓');
                        }
                      }}
                      title="Bu Objeyi Çoğalt (Duplicate)"
                      className="w-7 h-7 rounded-lg bg-[#1E293B] hover:bg-[#334155] border border-[#475569] flex items-center justify-center text-xs"
                    >
                      📑
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sceneLayoutStore.removeNode(activeSceneId, selectedNode.id);
                        onSelectNode(null);
                        showToast('Obje Sahneden Kaldırıldı');
                      }}
                      title="Sahneden Sil"
                      className="w-7 h-7 rounded-lg bg-[#EF4444]/20 hover:bg-[#EF4444]/40 border border-[#EF4444] text-[#FCA5A5] flex items-center justify-center text-xs"
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                {/* Change Sprite Drawer for Selected Object */}
                {showChangeSpritePicker && (
                  <div className="p-2 rounded-xl bg-[#1E293B] border border-[#38BDF8] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#38BDF8]">
                        Yeni Görsel Seç veya PC’den Yükle:
                      </span>
                      <input
                        ref={replaceSpriteInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleReplaceSelectedNodeSprite}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => replaceSpriteInputRef.current?.click()}
                        className="px-2 py-0.5 rounded bg-[#38BDF8] text-[#0F172A] text-[10px] font-black"
                      >
                        💻 Dosya Seç
                      </button>
                    </div>
                    <div className="grid grid-cols-6 gap-1 max-h-28 overflow-y-auto">
                      {STORYBOOK_ASSET_LIBRARY.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            updateNode(selectedNode.id, { sprite: a.sprite }, true);
                            setShowChangeSpritePicker(false);
                          }}
                          className="p-1 rounded bg-[#0F172A] hover:bg-[#334155] border border-[#475569] flex items-center justify-center"
                          title={a.label}
                        >
                          <img src={a.sprite} alt={a.label} className="w-6 h-6 object-contain" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 1-Click Quick Alignment Bar */}
                <div className="flex items-center justify-between gap-1 bg-[#1E293B]/60 p-1.5 rounded-xl border border-[#334155]">
                  <span className="text-[10px] font-bold text-[#94A3B8] px-1">Hizala:</span>
                  <button
                    type="button"
                    onClick={() => updateNode(selectedNode.id, { x: 18 }, true)}
                    className="px-2 py-0.5 rounded bg-[#0F172A] hover:bg-[#334155] text-[10px] font-bold"
                    title="Sola Hizala"
                  >
                    ⇤ Sol
                  </button>
                  <button
                    type="button"
                    onClick={() => updateNode(selectedNode.id, { x: 50 }, true)}
                    className="px-2 py-0.5 rounded bg-[#0F172A] hover:bg-[#334155] text-[10px] font-bold text-[#38BDF8]"
                    title="Yatay Ortala (X=50%)"
                  >
                    ↔ Orta X
                  </button>
                  <button
                    type="button"
                    onClick={() => updateNode(selectedNode.id, { x: 82 }, true)}
                    className="px-2 py-0.5 rounded bg-[#0F172A] hover:bg-[#334155] text-[10px] font-bold"
                    title="Sağa Hizala"
                  >
                    Sağ ⇥
                  </button>
                  <button
                    type="button"
                    onClick={() => updateNode(selectedNode.id, { y: 50 }, true)}
                    className="px-2 py-0.5 rounded bg-[#0F172A] hover:bg-[#334155] text-[10px] font-bold text-[#38BDF8]"
                    title="Dikey Ortala (Y=50%)"
                  >
                    ↕ Orta Y
                  </button>
                </div>

                {/* X & Y Coordinates (%) */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-[#CBD5E1]">X Konumu (%)</span>
                      <input
                        type="number"
                        step="0.5"
                        value={selectedNode.x}
                        onChange={(e) =>
                          updateNode(selectedNode.id, { x: parseFloat(e.target.value) || 0 })
                        }
                        className="w-13 px-1 py-0.5 rounded bg-[#1E293B] border border-[#475569] text-center text-[11px] font-mono text-[#38BDF8]"
                      />
                    </div>
                    <input
                      type="range"
                      min="2"
                      max="98"
                      step="0.5"
                      value={selectedNode.x}
                      onChange={(e) =>
                        updateNode(selectedNode.id, { x: parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-[#CBD5E1]">Y Konumu (%)</span>
                      <input
                        type="number"
                        step="0.5"
                        value={selectedNode.y}
                        onChange={(e) =>
                          updateNode(selectedNode.id, { y: parseFloat(e.target.value) || 0 })
                        }
                        className="w-13 px-1 py-0.5 rounded bg-[#1E293B] border border-[#475569] text-center text-[11px] font-mono text-[#38BDF8]"
                      />
                    </div>
                    <input
                      type="range"
                      min="4"
                      max="96"
                      step="0.5"
                      value={selectedNode.y}
                      onChange={(e) =>
                        updateNode(selectedNode.id, { y: parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </div>
                </div>

                {/* Size (px) & Rotation (°) */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-[#FDE047]">Boyut (px)</span>
                      <input
                        type="number"
                        step="1"
                        value={selectedNode.size}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            size: parseInt(e.target.value, 10) || 32,
                          })
                        }
                        className="w-13 px-1 py-0.5 rounded bg-[#1E293B] border border-[#FDE047]/60 text-center text-[11px] font-mono text-[#FDE047]"
                      />
                    </div>
                    <input
                      type="range"
                      min="14"
                      max="200"
                      step="1"
                      value={selectedNode.size}
                      onChange={(e) =>
                        updateNode(selectedNode.id, { size: parseInt(e.target.value, 10) })
                      }
                      className="w-full accent-[#FDE047]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-[#CBD5E1]">Açı ({selectedNode.rotation}°)</span>
                      <button
                        type="button"
                        onClick={() => updateNode(selectedNode.id, { rotation: 0 }, true)}
                        className="px-1.5 py-0.2 rounded bg-[#1E293B] text-[9px] text-[#94A3B8]"
                      >
                        0°
                      </button>
                    </div>
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      step="1"
                      value={selectedNode.rotation}
                      onChange={(e) =>
                        updateNode(selectedNode.id, { rotation: parseInt(e.target.value, 10) })
                      }
                      className="w-full accent-[#38BDF8]"
                    />
                  </div>
                </div>

                {/* Area Width% / Height% (if hitbox like Market Fridge Door) */}
                {selectedNode.widthPct !== undefined &&
                  selectedNode.heightPct !== undefined && (
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#1E293B]">
                      <div>
                        <label className="text-[10px] text-[#94A3B8] block mb-0.5">
                          Alan Genişliği ({selectedNode.widthPct}%)
                        </label>
                        <input
                          type="range"
                          min="10"
                          max="60"
                          step="1"
                          value={selectedNode.widthPct}
                          onChange={(e) =>
                            updateNode(selectedNode.id, {
                              widthPct: parseInt(e.target.value, 10),
                            })
                          }
                          className="w-full accent-[#38BDF8]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#94A3B8] block mb-0.5">
                          Alan Yüksekliği ({selectedNode.heightPct}%)
                        </label>
                        <input
                          type="range"
                          min="10"
                          max="70"
                          step="1"
                          value={selectedNode.heightPct}
                          onChange={(e) =>
                            updateNode(selectedNode.id, {
                              heightPct: parseInt(e.target.value, 10),
                            })
                          }
                          className="w-full accent-[#38BDF8]"
                        />
                      </div>
                    </div>
                  )}

                {/* Layer Z-Index, Flip X/Y, Opacity & Brightness */}
                <div className="pt-2 border-t border-[#1E293B] space-y-2">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-bold text-[#94A3B8]">Katman:</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateNode(
                            selectedNode.id,
                            { zIndex: Math.max(1, (selectedNode.zIndex ?? 20) - 1) },
                            true
                          )
                        }
                        className="px-2 py-0.5 rounded bg-[#1E293B] hover:bg-[#334155] text-[10px] font-bold"
                        title="Bir Katman Arkaya Gönder"
                      >
                        ⬇️ Arkaya
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateNode(
                            selectedNode.id,
                            { zIndex: Math.min(45, (selectedNode.zIndex ?? 20) + 1) },
                            true
                          )
                        }
                        className="px-2 py-0.5 rounded bg-[#1E293B] hover:bg-[#334155] text-[10px] font-bold"
                        title="Bir Katman Öne Getir"
                      >
                        ⬆️ Öne
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateNode(
                            selectedNode.id,
                            { flipX: !selectedNode.flipX },
                            true
                          )
                        }
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          selectedNode.flipX
                            ? 'bg-[#38BDF8]/25 border-[#38BDF8] text-[#38BDF8]'
                            : 'bg-[#1E293B] border-[#334155] text-[#CBD5E1]'
                        }`}
                        title="Yatay Aynala (Flip X)"
                      >
                        ↔ Yatay
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateNode(
                            selectedNode.id,
                            { flipY: !selectedNode.flipY },
                            true
                          )
                        }
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          selectedNode.flipY
                            ? 'bg-[#38BDF8]/25 border-[#38BDF8] text-[#38BDF8]'
                            : 'bg-[#1E293B] border-[#334155] text-[#CBD5E1]'
                        }`}
                        title="Dikey Aynala (Flip Y)"
                      >
                        ↕ Dikey
                      </button>
                    </div>
                  </div>

                  {/* Opacity & Brightness Sliders */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[10px] text-[#94A3B8] flex justify-between">
                        <span>Opaklık</span>
                        <span>{selectedNode.opacity ?? 100}%</span>
                      </label>
                      <input
                        type="range"
                        min="15"
                        max="100"
                        step="5"
                        value={selectedNode.opacity ?? 100}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            opacity: parseInt(e.target.value, 10),
                          })
                        }
                        className="w-full accent-[#38BDF8]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[#94A3B8] flex justify-between">
                        <span>Parlaklık</span>
                        <span>{selectedNode.brightness ?? 100}%</span>
                      </label>
                      <input
                        type="range"
                        min="50"
                        max="150"
                        step="5"
                        value={selectedNode.brightness ?? 100}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            brightness: parseInt(e.target.value, 10),
                          })
                        }
                        className="w-full accent-[#FDE047]"
                      />
                    </div>
                  </div>

                  {/* Idle Animation & Shadow/Glow Presets */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-[#94A3B8] block mb-0.5">
                        Boşta Animasyon:
                      </label>
                      <select
                        value={selectedNode.idleAnimation || 'none'}
                        onChange={(e) =>
                          updateNode(
                            selectedNode.id,
                            { idleAnimation: e.target.value as NodeIdleAnimation },
                            true
                          )
                        }
                        className="w-full px-2 py-1 rounded bg-[#1E293B] border border-[#475569] text-[11px] text-white"
                      >
                        <option value="none">Sabit (Yok)</option>
                        <option value="float">Yumuşak Süzülme (Float)</option>
                        <option value="bounce">Zıplama (Bounce)</option>
                        <option value="pulse">Kalp Atışı (Pulse)</option>
                        <option value="wiggle">Sallanma (Wiggle)</option>
                        <option value="spin-slow">Yavaş Dönme (Spin)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#94A3B8] block mb-0.5">
                        Gölge & Işıltı:
                      </label>
                      <select
                        value={selectedNode.shadowStyle || 'soft'}
                        onChange={(e) =>
                          updateNode(
                            selectedNode.id,
                            { shadowStyle: e.target.value as NodeShadowStyle },
                            true
                          )
                        }
                        className="w-full px-2 py-1 rounded bg-[#1E293B] border border-[#475569] text-[11px] text-white"
                      >
                        <option value="soft">Doğal Kitap Gölgesi</option>
                        <option value="strong">Derin 3D Gölge</option>
                        <option value="gold-glow">✨ Altın Yıldız Işıltısı</option>
                        <option value="cyan-glow">💠 Mavi Kristal Işıltı</option>
                        <option value="none">Gölgesiz</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Gameplay Interaction, Stage, Sound Effect & Zumi Voice Line */}
                <div className="pt-2 border-t border-[#1E293B] space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    <div>
                      <label className="text-[9px] font-bold text-[#94A3B8] block mb-0.5">
                        Aşama:
                      </label>
                      <select
                        value={selectedNode.stage || 1}
                        onChange={(e) =>
                          updateNode(
                            selectedNode.id,
                            { stage: parseInt(e.target.value, 10) as 1 | 2 | 3 },
                            true
                          )
                        }
                        className="w-full px-1.5 py-1 rounded bg-[#1E293B] border border-[#475569] text-[10px] text-white"
                      >
                        <option value={1}>1. Aşama</option>
                        <option value={2}>2. Aşama</option>
                        <option value={3}>3. Aşama</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-[#94A3B8] block mb-0.5">
                        Ses Efekti:
                      </label>
                      <select
                        value={selectedNode.soundEffect || 'sparkle'}
                        onChange={(e) => {
                          const sfx = e.target.value as NodeSoundEffect;
                          updateNode(selectedNode.id, { soundEffect: sfx }, true);
                          playNodeSoundEffect(sfx);
                        }}
                        className="w-full px-1.5 py-1 rounded bg-[#1E293B] border border-[#475569] text-[10px] text-white"
                      >
                        <option value="sparkle">✨ Parıltı</option>
                        <option value="pickup">🎵 Dokunuş</option>
                        <option value="drop">⭐ Başarı</option>
                        <option value="meow">🐱 Miyav</option>
                        <option value="bell">🔔 Zil</option>
                        <option value="bounce">🏀 Sekme</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-[#94A3B8] block mb-0.5">
                        Alt Rozet Yazısı:
                      </label>
                      <input
                        type="text"
                        value={selectedNode.badgeText || ''}
                        onChange={(e) =>
                          updateNode(selectedNode.id, { badgeText: e.target.value })
                        }
                        placeholder="Örn: Dokun!"
                        className="w-full px-2 py-1 rounded bg-[#1E293B] border border-[#475569] text-[10px] text-white"
                      />
                    </div>
                  </div>

                  {/* Zumi Voice Hint for this specific object */}
                  <div>
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="text-[10px] font-bold text-[#CBD5E1]">
                        Bu Objeye Dokunulunca Zumi’nin Söyleyeceği Söz:
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          playNodeSoundEffect(selectedNode.soundEffect);
                          soundEngine.speakTurkish(
                            selectedNode.voiceHint || `${selectedNode.label}!`
                          );
                        }}
                        className="px-2 py-0.5 rounded bg-[#38BDF8]/20 border border-[#38BDF8] text-[#38BDF8] text-[9px] font-bold"
                      >
                        🔊 Sesi Test Et
                      </button>
                    </div>
                    <input
                      type="text"
                      value={selectedNode.voiceHint || ''}
                      onChange={(e) =>
                        updateNode(selectedNode.id, { voiceHint: e.target.value })
                      }
                      placeholder="Örn: Harika! Bu eşyayı doğru yere koyduk!"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E293B] border border-[#475569] text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ============================================================
            TAB 2: SCENE BACKGROUND CAMERA, FILTERS & ATMOSPHERE LIGHTING
           ============================================================ */}
        {studioTab === 'atmosphere' && (
          <div className="p-3 rounded-2xl bg-[#0F172A] border border-[#334155] space-y-3">
            <h3 className="text-xs font-black text-[#38BDF8] uppercase">
              🖼️ Arka Plan Kamerası, Filtreler & Atmosfer Işığı
            </h3>

            {/* Background Preview & Upload */}
            <div>
              <div className="relative h-24 w-full rounded-xl overflow-hidden border-2 border-[#334155] mb-2">
                <img
                  src={sceneDef.backgroundUrl}
                  alt={sceneDef.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <input
                ref={bgFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadSceneBackground}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => bgFileInputRef.current?.click()}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#38BDF8] to-[#0284C7] text-[#0F172A] font-black text-xs shadow hover:brightness-110 transition mb-2"
              >
                💻 Bilgisayardan Arka Plan Görseli Yükle
              </button>

              <div className="flex gap-1.5 mb-2">
                <input
                  type="text"
                  value={bgUrlInput}
                  onChange={(e) => setBgUrlInput(e.target.value)}
                  placeholder="Görsel URL'si yapıştırın (https://...)"
                  className="flex-1 px-2.5 py-1 rounded-lg bg-[#1E293B] border border-[#475569] text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!bgUrlInput.trim()) return;
                    updateSceneDef({ backgroundUrl: bgUrlInput.trim() });
                    setBgUrlInput('');
                    showToast('Arka Plan URL Uygulandı ✓');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#334155] text-xs font-bold"
                >
                  Uygula
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {BUILTIN_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => updateSceneDef({ backgroundUrl: bg.url })}
                    className={`p-1 rounded-xl border text-center transition ${
                      sceneDef.backgroundUrl === bg.url
                        ? 'border-[#38BDF8] bg-[#38BDF8]/20'
                        : 'border-[#334155] bg-[#1E293B]'
                    }`}
                  >
                    <img
                      src={bg.url}
                      alt={bg.label}
                      className="w-full h-10 object-cover rounded mb-0.5"
                    />
                    <span className="text-[9px] font-bold block truncate">{bg.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Background Camera Framing: Zoom, Offset X, Offset Y, Fit */}
            <div className="pt-2 border-t border-[#1E293B] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#FDE047]">
                  Arka Plan Kadraj & Zoom
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateAtmosphere({
                      bgScale: 100,
                      bgOffsetX: 0,
                      bgOffsetY: 0,
                      bgBrightness: 100,
                      bgContrast: 100,
                      bgBlur: 0,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-[#1E293B] text-[9px] text-[#94A3B8]"
                >
                  Kadrajı Sıfırla
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[9px] text-[#94A3B8] flex justify-between">
                    <span>Zoom</span>
                    <span>{atm.bgScale}%</span>
                  </label>
                  <input
                    type="range"
                    min="80"
                    max="160"
                    step="2"
                    value={atm.bgScale}
                    onChange={(e) =>
                      updateAtmosphere({ bgScale: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-[#38BDF8]"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-[#94A3B8] flex justify-between">
                    <span>Yatay Kaydır</span>
                    <span>{atm.bgOffsetX}%</span>
                  </label>
                  <input
                    type="range"
                    min="-35"
                    max="35"
                    step="1"
                    value={atm.bgOffsetX}
                    onChange={(e) =>
                      updateAtmosphere({ bgOffsetX: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-[#38BDF8]"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-[#94A3B8] flex justify-between">
                    <span>Dikey Kaydır</span>
                    <span>{atm.bgOffsetY}%</span>
                  </label>
                  <input
                    type="range"
                    min="-35"
                    max="35"
                    step="1"
                    value={atm.bgOffsetY}
                    onChange={(e) =>
                      updateAtmosphere({ bgOffsetY: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-[#38BDF8]"
                  />
                </div>
              </div>

              {/* Background Brightness, Contrast & Blur */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[9px] text-[#94A3B8] flex justify-between">
                    <span>Parlaklık</span>
                    <span>{atm.bgBrightness}%</span>
                  </label>
                  <input
                    type="range"
                    min="50"
                    max="140"
                    step="5"
                    value={atm.bgBrightness}
                    onChange={(e) =>
                      updateAtmosphere({ bgBrightness: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-[#FDE047]"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-[#94A3B8] flex justify-between">
                    <span>Kontrast</span>
                    <span>{atm.bgContrast}%</span>
                  </label>
                  <input
                    type="range"
                    min="70"
                    max="140"
                    step="5"
                    value={atm.bgContrast}
                    onChange={(e) =>
                      updateAtmosphere({ bgContrast: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-[#FDE047]"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-[#94A3B8] flex justify-between">
                    <span>Derinlik(Blur)</span>
                    <span>{atm.bgBlur}px</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    step="0.5"
                    value={atm.bgBlur}
                    onChange={(e) =>
                      updateAtmosphere({ bgBlur: parseFloat(e.target.value) })
                    }
                    className="w-full accent-[#38BDF8]"
                  />
                </div>
              </div>
            </div>

            {/* Scene Ambient Lighting Filter */}
            <div className="pt-2 border-t border-[#1E293B] space-y-2">
              <span className="text-[11px] font-bold text-[#CBD5E1] block">
                Sahne Atmosfer Işığı:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={atm.lightingPreset}
                  onChange={(e) =>
                    updateAtmosphere({
                      lightingPreset: e.target.value as SceneAtmosphereConfig['lightingPreset'],
                      ambientOpacity:
                        e.target.value === 'daylight'
                          ? 0
                          : Math.max(18, atm.ambientOpacity),
                    })
                  }
                  className="px-2 py-1.5 rounded-lg bg-[#1E293B] border border-[#475569] text-xs text-white"
                >
                  <option value="daylight">☀️ Doğal Gün Işığı</option>
                  <option value="warm-sunset">🌅 Sıcak İkindi / Altın</option>
                  <option value="cozy-night">🌙 Gece Lambası / Lacivert</option>
                  <option value="cool-morning">❄️ Serin Sabah Mavisi</option>
                  <option value="magic-purple">✨ Büyülü Masal Moru</option>
                </select>
                <div>
                  <label className="text-[9px] text-[#94A3B8] flex justify-between">
                    <span>Işık Yoğunluğu</span>
                    <span>{atm.ambientOpacity}%</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    step="2"
                    value={atm.ambientOpacity}
                    onChange={(e) =>
                      updateAtmosphere({ ambientOpacity: parseInt(e.target.value, 10) })
                    }
                    className="w-full accent-[#F59E0B]"
                  />
                </div>
              </div>
            </div>

            {/* Portal Ring Colors on Space Base */}
            {activeSceneId !== 'space-base' && (
              <div className="pt-2 border-t border-[#1E293B] space-y-1.5">
                <span className="text-[10px] font-bold text-[#94A3B8] block">
                  Uzay Üssündeki Gezegen Portalı Renkleri:
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <label className="flex items-center gap-1.5 bg-[#1E293B] p-1.5 rounded-lg text-[10px]">
                    <input
                      type="color"
                      value={sceneDef.portalTheme.primary}
                      onChange={(e) =>
                        updateSceneDef({
                          portalTheme: { ...sceneDef.portalTheme, primary: e.target.value },
                        })
                      }
                      className="w-5 h-5 rounded cursor-pointer"
                    />
                    <span>Ana Halka</span>
                  </label>
                  <label className="flex items-center gap-1.5 bg-[#1E293B] p-1.5 rounded-lg text-[10px]">
                    <input
                      type="color"
                      value={sceneDef.portalTheme.ringColor}
                      onChange={(e) =>
                        updateSceneDef({
                          portalTheme: { ...sceneDef.portalTheme, ringColor: e.target.value },
                        })
                      }
                      className="w-5 h-5 rounded cursor-pointer"
                    />
                    <span>Ön Halka</span>
                  </label>
                  <label className="flex items-center gap-1.5 bg-[#1E293B] p-1.5 rounded-lg text-[10px]">
                    <input
                      type="color"
                      value={sceneDef.portalTheme.secondary}
                      onChange={(e) =>
                        updateSceneDef({
                          portalTheme: { ...sceneDef.portalTheme, secondary: e.target.value },
                        })
                      }
                      className="w-5 h-5 rounded cursor-pointer"
                    />
                    <span>Yıldız İzi</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 3: SCENE RULES, UI TOGGLES, STAGE NAMES & ZUMI VOICE DIALOGUES
           ============================================================ */}
        {studioTab === 'rules' && (
          <div className="p-3 rounded-2xl bg-[#0F172A] border border-[#334155] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-[#38BDF8] uppercase">
                ⚙️ Sahne Kuralları, UI & Zumi Seslendirmesi
              </h3>
              {!sceneDef.isBuiltIn && (
                <button
                  type="button"
                  onClick={() => {
                    sceneLayoutStore.deleteCustomScene(activeSceneId);
                    onSelectScene('space-base');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#EF4444]/20 border border-[#EF4444] text-[#FCA5A5] text-[10px] font-bold"
                >
                  🗑️ Sahneyi Sil
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-[10px] font-bold text-[#94A3B8] block mb-1">
                  Sahne Başlığı:
                </label>
                <input
                  type="text"
                  value={sceneDef.title}
                  onChange={(e) => updateSceneDef({ title: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E293B] border border-[#475569] text-xs font-bold text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[#94A3B8] block mb-1">
                  Yakıt Ödülü:
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="5"
                  value={sceneDef.fuelReward}
                  onChange={(e) =>
                    updateSceneDef({ fuelReward: parseInt(e.target.value, 10) || 0 })
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-[#1E293B] border border-[#475569] text-xs font-bold text-[#FDE047] text-center"
                />
              </div>
            </div>

            {/* UI Visibility Toggles inside this Scene */}
            <div className="p-2.5 rounded-xl bg-[#1E293B]/60 border border-[#334155] space-y-1.5">
              <span className="text-[10px] font-bold text-[#94A3B8] block">
                Sahne İçi Panellerin Görünürlüğü:
              </span>
              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span>Üst Zumi Rehber & İpucu Balonunu Göster</span>
                <input
                  type="checkbox"
                  checked={atm.showZumiGuide !== false}
                  onChange={(e) => updateAtmosphere({ showZumiGuide: e.target.checked })}
                  className="accent-[#38BDF8] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span>3 Aşamalı İlerleme Çubuğunu Göster</span>
                <input
                  type="checkbox"
                  checked={atm.showStageBar !== false}
                  onChange={(e) => updateAtmosphere({ showStageBar: e.target.checked })}
                  className="accent-[#38BDF8] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span>Alt Kutu / Sepet / Tepsi Panelini Göster</span>
                <input
                  type="checkbox"
                  checked={atm.showBottomBar !== false}
                  onChange={(e) => updateAtmosphere({ showBottomBar: e.target.checked })}
                  className="accent-[#38BDF8] w-4 h-4"
                />
              </label>
            </div>

            {/* Zumi Intro & Victory Voice Lines */}
            <div className="space-y-2">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-bold text-[#CBD5E1]">
                    Sahne Açılışında Zumi’nin Karşılama Konuşması:
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      soundEngine.speakTurkish(
                        sceneDef.introVoice || `${sceneDef.title} bölümüne hoş geldin!`
                      )
                    }
                    className="px-2 py-0.5 rounded bg-[#38BDF8]/20 text-[#38BDF8] text-[9px] font-bold"
                  >
                    🔊 Dinle
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={sceneDef.introVoice || ''}
                  onChange={(e) => updateSceneDef({ introVoice: e.target.value })}
                  className="w-full p-2 rounded-lg bg-[#1E293B] border border-[#475569] text-xs text-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-bold text-[#CBD5E1]">
                    Görev Tamamlandığında Zumi’nin Kutlama Konuşması:
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      soundEngine.speakTurkish(
                        sceneDef.victoryVoice || 'Harika iş çıkardın!'
                      )
                    }
                    className="px-2 py-0.5 rounded bg-[#34D399]/20 text-[#34D399] text-[9px] font-bold"
                  >
                    🔊 Dinle
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={sceneDef.victoryVoice || ''}
                  onChange={(e) => updateSceneDef({ victoryVoice: e.target.value })}
                  className="w-full p-2 rounded-lg bg-[#1E293B] border border-[#475569] text-xs text-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 4: ROOM FAIRY-TALE BOOKLET AUTHORING STUDIO
           ============================================================ */}
        {studioTab === 'storybook' && (
          <div className="p-3 rounded-2xl bg-[#0F172A] border border-[#F59E0B]/60 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-black text-[#FDE68A] uppercase">
                  📖 Odanın Masal Kitapçığı Stüdyosu
                </h3>
                <p className="text-[10px] text-[#94A3B8]">
                  Sayfa Sırası, Sesli Test ve Özel Sayfa Çizimi Yükleme
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBookletOpen(true)}
                className="px-2.5 py-1.5 rounded-xl bg-[#F59E0B] text-[#0F172A] font-black text-[11px] shadow hover:brightness-110"
              >
                📖 Kitapçığı Aç
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-[#94A3B8] block mb-1">
                  Masal Kitabı Başlığı:
                </label>
                <input
                  type="text"
                  value={sceneDef.storyBook.title}
                  onChange={(e) =>
                    updateStoryBook({ ...sceneDef.storyBook, title: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E293B] border border-[#475569] text-xs font-bold text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[#94A3B8] block mb-1">
                  Alt Başlık:
                </label>
                <input
                  type="text"
                  value={sceneDef.storyBook.subtitle}
                  onChange={(e) =>
                    updateStoryBook({ ...sceneDef.storyBook, subtitle: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E293B] border border-[#475569] text-xs text-white"
                />
              </div>
            </div>

            <input
              ref={pageImageInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadStoryPageImage}
              className="hidden"
            />

            {/* Pages Editor */}
            <div className="space-y-2.5">
              {sceneDef.storyBook.pages.map((page, idx) => (
                <div
                  key={page.id || idx}
                  className="p-2.5 rounded-xl bg-[#1E293B] border border-[#334155] space-y-2"
                >
                  <div className="flex items-center justify-between gap-1">
                    <input
                      type="text"
                      value={page.title}
                      onChange={(e) => handleUpdateStoryPage(idx, { title: e.target.value })}
                      className="flex-1 px-2 py-1 rounded bg-[#0F172A] border border-[#475569] text-xs font-bold text-[#FDE68A]"
                    />
                    <button
                      type="button"
                      onClick={() => soundEngine.speakTurkish(page.text)}
                      title="Bu Sayfayı Sesli Dinle"
                      className="px-2 py-1 rounded bg-[#38BDF8]/20 text-[#38BDF8] text-[10px] font-bold"
                    >
                      🔊
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveStoryPage(idx, -1)}
                      disabled={idx === 0}
                      title="Sayfayı Yukarı Taşı"
                      className="px-1.5 py-1 rounded bg-[#0F172A] text-[10px] disabled:opacity-30"
                    >
                      ⬆️
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveStoryPage(idx, 1)}
                      disabled={idx === sceneDef.storyBook.pages.length - 1}
                      title="Sayfayı Aşağı Taşı"
                      className="px-1.5 py-1 rounded bg-[#0F172A] text-[10px] disabled:opacity-30"
                    >
                      ⬇️
                    </button>
                    {sceneDef.storyBook.pages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveStoryPage(idx)}
                        className="px-2 py-1 rounded bg-[#EF4444]/20 text-[#FCA5A5] text-[10px] font-bold"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <textarea
                    rows={2}
                    value={page.text}
                    onChange={(e) => handleUpdateStoryPage(idx, { text: e.target.value })}
                    placeholder="Bu sayfada Zumi'nin sesli okuyacağı masal metni..."
                    className="w-full p-2 rounded bg-[#0F172A] border border-[#475569] text-xs text-white"
                  />

                  {/* Page Illustration Selector + Upload */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => {
                        setPageUploadIdx(idx);
                        pageImageInputRef.current?.click();
                      }}
                      className="shrink-0 px-2 py-1 rounded-lg bg-[#38BDF8] text-[#0F172A] text-[9px] font-black"
                    >
                      💻 Görsel Yükle
                    </button>
                    {STORYBOOK_ASSET_LIBRARY.map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() =>
                          handleUpdateStoryPage(idx, { illustration: asset.sprite })
                        }
                        className={`shrink-0 w-7 h-7 rounded-lg border p-0.5 flex items-center justify-center ${
                          page.illustration === asset.sprite
                            ? 'border-[#F59E0B] bg-[#F59E0B]/25 scale-110'
                            : 'border-[#334155] bg-[#0F172A]'
                        }`}
                        title={asset.label}
                      >
                        <img
                          src={asset.sprite}
                          alt={asset.label}
                          className="w-full h-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddStoryPage}
                className="w-full py-2 rounded-xl bg-[#1E293B] hover:bg-[#334155] border border-dashed border-[#F59E0B] text-[#FDE68A] text-xs font-black"
              >
                ➕ Masal Kitapçığına Yeni Sayfa Ekle
              </button>
            </div>
          </div>
        )}

        {/* Global Export / Import / Reset Footer */}
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={handleCopyJSON}
            className="py-2 px-2.5 rounded-xl bg-[#1E293B] hover:bg-[#334155] border border-[#475569] text-xs font-bold text-[#E2E8F0] flex items-center justify-center gap-1.5 transition"
          >
            📋 JSON Kopyala
          </button>
          <button
            type="button"
            onClick={handleDownloadJSON}
            className="py-2 px-2.5 rounded-xl bg-[#1E293B] hover:bg-[#334155] border border-[#475569] text-xs font-bold text-[#E2E8F0] flex items-center justify-center gap-1.5 transition"
          >
            💾 JSON İndir
          </button>
          <button
            type="button"
            onClick={() => setShowImportModal((prev) => !prev)}
            className="py-2 px-2.5 rounded-xl bg-[#1E293B] hover:bg-[#334155] border border-[#475569] text-xs font-bold text-[#E2E8F0] flex items-center justify-center gap-1.5 transition"
          >
            📂 JSON Yükle
          </button>
          <button
            type="button"
            onClick={() => {
              sceneLayoutStore.resetScene(activeSceneId);
              showToast('Bu Sahne Varsayılana Sıfırlandı');
            }}
            className="py-2 px-2.5 rounded-xl bg-[#7F1D1D]/40 hover:bg-[#7F1D1D]/70 border border-[#F87171]/50 text-xs font-bold text-[#FECACA] flex items-center justify-center gap-1.5 transition"
          >
            🔄 Sahneyi Sıfırla
          </button>
        </div>

        {showImportModal && (
          <div className="p-2.5 rounded-xl bg-[#0F172A] border border-[#38BDF8] space-y-2">
            <textarea
              rows={4}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Daha önce kopyaladığınız JSON verisini buraya yapıştırın..."
              className="w-full p-2 rounded-lg bg-[#1E293B] border border-[#475569] text-[11px] font-mono text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="px-3 py-1 rounded-lg bg-[#334155] text-xs font-bold"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={() => {
                  const ok = sceneLayoutStore.importJSON(importText);
                  if (ok) {
                    setShowImportModal(false);
                    setImportText('');
                    showToast('JSON Başarıyla Yüklendi ✓');
                  }
                }}
                className="px-3 py-1 rounded-lg bg-[#38BDF8] text-[#0F172A] text-xs font-black"
              >
                Uygula
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Preview Modal for the Room's Fairy-Tale Booklet */}
      {previewBookletOpen && (
        <RoomStoryBookletModal
          sceneId={activeSceneId}
          onClose={() => setPreviewBookletOpen(false)}
        />
      )}
    </aside>
  );
};
