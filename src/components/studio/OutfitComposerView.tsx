import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowClockwise,
  Copy,
  DownloadSimple,
  Eye,
  EyeSlash,
  FlipHorizontal,
  GridFour,
  Minus,
  Plus,
  Trash,
  ArrowUp,
  ArrowDown,
  FloppyDisk,
  Heart,
} from '@phosphor-icons/react';
import { apiRequest, uid } from '../../lib/api';
import { CURATED_COLORS, STUDIO_CANVAS_BACKGROUNDS } from '../../lib/colorMath';
import { exportOutfitPdf, exportOutfitPng } from '../../lib/exporter';
import { GARMENT_LIBRARY, GarmentArtwork } from '../../lib/garments';
import { FASHION_TEMPLATES, instantiateTemplate } from '../../lib/templates';
import type {
  CanvasLayerItem,
  GarmentCategory,
  Occasion,
  OutfitRecord,
  Season,
  UserSettings,
  WardrobeItem,
} from '../../types';

const CANVAS_W = 640;
const CANVAS_H = 520;
const CATEGORIES: Array<'All' | GarmentCategory> = [
  'All',
  'Outerwear',
  'Tops',
  'Bottoms',
  'Dresses',
  'Shoes',
  'Accessories',
];
const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter', 'All Season'];
const OCCASIONS: Occasion[] = ['Casual', 'Work', 'Formal', 'Evening', 'Travel', 'Editorial'];

export const OutfitComposerView: React.FC<{
  wardrobe: WardrobeItem[];
  outfits: OutfitRecord[];
  activeOutfitId: string | null;
  settings: UserSettings;
  onSelectOutfit: (id: string | null) => void;
  onOutfitsChange: (next: OutfitRecord[]) => void;
  onToast: (msg: string) => void;
}> = ({
  wardrobe,
  outfits,
  activeOutfitId,
  settings,
  onSelectOutfit,
  onOutfitsChange,
  onToast,
}) => {
  const currentOutfit = outfits.find((o) => o.id === activeOutfitId) || null;

  const [title, setTitle] = useState(currentOutfit?.title || 'New Studio Look');
  const [season, setSeason] = useState<Season>(currentOutfit?.season || settings.defaultSeason || 'Autumn');
  const [occasion, setOccasion] = useState<Occasion>(currentOutfit?.occasion || 'Work');
  const [canvasBg, setCanvasBg] = useState(currentOutfit?.canvasBg || settings.defaultCanvasBg || '#FAF8F4');
  const [notes, setNotes] = useState(currentOutfit?.notes || '');
  const [isFavorite, setIsFavorite] = useState(Boolean(currentOutfit?.isFavorite));
  const [layers, setLayers] = useState<CanvasLayerItem[]>(currentOutfit?.items || []);

  const [history, setHistory] = useState<CanvasLayerItem[][]>([currentOutfit?.items || []]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [librarySource, setLibrarySource] = useState<'wardrobe' | 'templates' | 'library'>(
    wardrobe.length > 0 ? 'wardrobe' : 'library',
  );
  const [catFilter, setCatFilter] = useState<'All' | GarmentCategory>('All');
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(settings.showGrid);
  const [previewMode, setPreviewMode] = useState(false);
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [dirty, setDirty] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    mode: 'move' | 'resize';
    layerId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  // Sync when user selects another outfit
  useEffect(() => {
    const found = outfits.find((o) => o.id === activeOutfitId);
    if (found) {
      setTitle(found.title);
      setSeason(found.season);
      setOccasion(found.occasion);
      setCanvasBg(found.canvasBg || '#FAF8F4');
      setNotes(found.notes || '');
      setIsFavorite(Boolean(found.isFavorite));
      setLayers(found.items || []);
      setHistory([found.items || []]);
      setHistoryIndex(0);
      setSelectedId(null);
      setDirty(false);
      setSavingState('idle');
    } else if (activeOutfitId === null) {
      setTitle('New Studio Look');
      setSeason(settings.defaultSeason || 'Autumn');
      setOccasion('Casual');
      setCanvasBg(settings.defaultCanvasBg || '#FAF8F4');
      setNotes('');
      setIsFavorite(false);
      setLayers([]);
      setHistory([[]]);
      setHistoryIndex(0);
      setSelectedId(null);
      setDirty(false);
    }
  }, [activeOutfitId]);

  const commitLayers = (next: CanvasLayerItem[], recordHistory = true) => {
    setLayers(next);
    setDirty(true);
    if (recordHistory) {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        return [...sliced.slice(-24), next];
      });
      setHistoryIndex((prev) => Math.min(prev + 1, 24));
    }
  };

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const targetIdx = historyIndex - 1;
    setHistoryIndex(targetIdx);
    setLayers(history[targetIdx]);
    setDirty(true);
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const targetIdx = historyIndex + 1;
    setHistoryIndex(targetIdx);
    setLayers(history[targetIdx]);
    setDirty(true);
  };

  const extractPalette = (items: CanvasLayerItem[]) => {
    const uniq = Array.from(new Set(items.map((i) => i.colorHex.toUpperCase())));
    return uniq.slice(0, 6);
  };

  const saveOutfit = async (silent = false) => {
    setSavingState('saving');
    try {
      const payload = {
        title: title.trim() || 'Untitled Look',
        season,
        occasion,
        canvasBg,
        notes,
        isFavorite,
        items: layers,
        paletteColors: extractPalette(layers),
        tags: [season.toLowerCase(), occasion.toLowerCase()],
      };

      if (currentOutfit) {
        const updated = await apiRequest<OutfitRecord>(`/api/outfits/${currentOutfit.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        onOutfitsChange(outfits.map((o) => (o.id === updated.id ? updated : o)));
      } else {
        const created = await apiRequest<OutfitRecord>('/api/outfits', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onOutfitsChange([created, ...outfits]);
        onSelectOutfit(created.id);
      }
      setDirty(false);
      setSavingState('saved');
      if (!silent) onToast(`Saved ${payload.title}`);
    } catch (err) {
      setSavingState('idle');
      if (!silent) onToast(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  // Debounced autosave when editing an existing outfit
  useEffect(() => {
    if (!settings.autosave || !dirty || !currentOutfit) return;
    const timer = window.setTimeout(() => {
      void saveOutfit(true);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [dirty, title, season, occasion, canvasBg, notes, isFavorite, layers, settings.autosave]);

  // Global pointer drag handlers
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = (e.clientX - d.startX) / zoom;
      const dy = (e.clientY - d.startY) / zoom;

      setLayers((prev) =>
        prev.map((layer) => {
          if (layer.id !== d.layerId) return layer;
          if (d.mode === 'move') {
            return {
              ...layer,
              x: Math.round(Math.max(-40, Math.min(CANVAS_W - 40, d.origX + dx))),
              y: Math.round(Math.max(-40, Math.min(CANVAS_H - 40, d.origY + dy))),
            };
          }
          const nextW = Math.round(Math.max(56, Math.min(440, d.origW + dx)));
          const ratio = d.origH / Math.max(1, d.origW);
          const nextH = Math.round(Math.max(48, Math.min(460, nextW * ratio)));
          return { ...layer, width: nextW, height: nextH };
        }),
      );
      setDirty(true);
    };

    const onUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      setLayers((latest) => {
        setHistory((prev) => [...prev.slice(0, historyIndex + 1).slice(-24), latest]);
        setHistoryIndex((prev) => Math.min(prev + 1, 24));
        return latest;
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [zoom, historyIndex]);

  const addLayerFromPiece = (
    piece: {
      wardrobeId?: string;
      name: string;
      category: GarmentCategory;
      colorHex: string;
      svgKey?: string;
      imageUrl?: string;
      width?: number;
      height?: number;
    },
    dropX?: number,
    dropY?: number,
  ) => {
    const def = GARMENT_LIBRARY.find((g) => g.svgKey === piece.svgKey);
    const width = piece.width || def?.defaultWidth || 180;
    const height = piece.height || def?.defaultHeight || 220;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
    const x =
      dropX !== undefined
        ? Math.max(0, Math.min(CANVAS_W - width, Math.round(dropX - width / 2)))
        : Math.round((CANVAS_W - width) / 2 + (layers.length % 4) * 18 - 26);
    const y =
      dropY !== undefined
        ? Math.max(0, Math.min(CANVAS_H - height, Math.round(dropY - height / 2)))
        : Math.round((CANVAS_H - height) / 2 + (layers.length % 3) * 14 - 20);

    const layer: CanvasLayerItem = {
      id: uid('lyr'),
      wardrobeId: piece.wardrobeId,
      name: piece.name,
      category: piece.category,
      colorHex: piece.colorHex,
      svgKey: piece.svgKey,
      imageUrl: piece.imageUrl,
      x,
      y,
      width,
      height,
      rotation: 0,
      zIndex: maxZ + 1,
      opacity: 1,
    };
    commitLayers([...layers, layer]);
    setSelectedId(layer.id);
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/stylematrix-garment');
    if (!raw || !canvasRef.current) return;
    try {
      const piece = JSON.parse(raw);
      const rect = canvasRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left) / zoom;
      const y = (e.clientY - rect.top) / zoom;
      addLayerFromPiece(piece, x, y);
    } catch {
      // Ignore malformed drops
    }
  };

  const selectedLayer = layers.find((l) => l.id === selectedId) || null;

  const updateSelected = (patch: Partial<CanvasLayerItem>) => {
    if (!selectedId) return;
    commitLayers(layers.map((l) => (l.id === selectedId ? { ...l, ...patch } : l)));
  };

  const removeSelected = () => {
    if (!selectedId) return;
    commitLayers(layers.filter((l) => l.id !== selectedId));
    setSelectedId(null);
  };

  const shiftZ = (delta: number) => {
    if (!selectedLayer) return;
    const nextZ = Math.max(1, selectedLayer.zIndex + delta);
    updateSelected({ zIndex: nextZ });
  };

  const handleDuplicate = async () => {
    if (!currentOutfit) return;
    try {
      const copy = await apiRequest<OutfitRecord>(`/api/outfits/${currentOutfit.id}/duplicate`, {
        method: 'POST',
      });
      onOutfitsChange([copy, ...outfits]);
      onSelectOutfit(copy.id);
      onToast(`Duplicated ${currentOutfit.title}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to duplicate outfit.');
    }
  };

  const handleDeleteOutfit = async () => {
    if (!currentOutfit) return;
    try {
      await apiRequest(`/api/outfits/${currentOutfit.id}`, { method: 'DELETE' });
      const rest = outfits.filter((o) => o.id !== currentOutfit.id);
      onOutfitsChange(rest);
      onSelectOutfit(rest[0]?.id || null);
      onToast(`Removed ${currentOutfit.title}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete outfit.');
    }
  };

  const filteredWardrobe = wardrobe.filter(
    (w) => catFilter === 'All' || w.category === catFilter,
  );
  const filteredLibrary = GARMENT_LIBRARY.filter(
    (g) => catFilter === 'All' || g.category === catFilter,
  );

  const exportSnapshot = (): OutfitRecord => ({
    id: currentOutfit?.id || 'draft',
    userId: currentOutfit?.userId || '',
    title: title.trim() || 'Untitled Look',
    season,
    occasion,
    canvasBg,
    notes,
    items: layers,
    paletteColors: extractPalette(layers),
    tags: [],
    isFavorite,
    createdAt: currentOutfit?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  return (
    <div className="space-y-6">
      {/* Top toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select outfit"
            value={activeOutfitId || ''}
            onChange={(e) => onSelectOutfit(e.target.value || null)}
            className="px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FAF8F4] text-[#302923] title-4 min-w-[210px]"
          >
            <option value="">New unsaved look</option>
            {outfits.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
            aria-label="Outfit title"
            placeholder="Name this outfit"
            className="px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] text-[#302923] body-5 w-52 sm:w-64"
          />

          <button
            type="button"
            onClick={() => {
              setIsFavorite((p) => !p);
              setDirty(true);
            }}
            aria-label={isFavorite ? 'Remove from favorites' : 'Save as favorite'}
            className={`w-10 h-10 rounded-lg border flex items-center justify-center btn-press ${
              isFavorite
                ? 'border-[#8F545E] bg-[#EFE3E5] text-[#8F545E]'
                : 'border-[#D6CEBE] bg-[#FAF8F4] text-[#5A4F46] hover:text-[#302923]'
            }`}
          >
            <Heart size={18} weight={isFavorite ? 'fill' : 'regular'} />
          </button>

          {savingState !== 'idle' && (
            <span className="caption-5 text-[#6C6055]">
              {savingState === 'saving' ? 'Saving changes' : 'Saved locally'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            aria-label="Undo"
            className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] disabled:opacity-40 flex items-center justify-center btn-press"
          >
            <ArrowCounterClockwise size={16} />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            aria-label="Redo"
            className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] disabled:opacity-40 flex items-center justify-center btn-press"
          >
            <ArrowClockwise size={16} />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(1))))}
            aria-label="Zoom out"
            className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] flex items-center justify-center btn-press"
          >
            <Minus size={16} />
          </button>
          <span className="caption-4 text-[#5A4F46] tabular w-11 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(1))))}
            aria-label="Zoom in"
            className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] flex items-center justify-center btn-press"
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            aria-label="Toggle canvas grid"
            className={`w-9 h-9 rounded-lg border flex items-center justify-center btn-press ${
              showGrid
                ? 'border-[#302923] bg-[#EAE4D8] text-[#302923]'
                : 'border-[#D6CEBE] bg-[#FAF8F4] text-[#5A4F46]'
            }`}
          >
            <GridFour size={16} />
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] hover:bg-[#EAE4D8] button-sm whitespace-nowrap btn-press"
          >
            {previewMode ? <EyeSlash size={16} /> : <Eye size={16} />}
            <span>{previewMode ? 'Edit canvas' : 'Preview'}</span>
          </button>
          <button
            type="button"
            onClick={() => void exportOutfitPng(exportSnapshot())}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] hover:bg-[#EAE4D8] button-sm whitespace-nowrap btn-press"
          >
            <DownloadSimple size={16} />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => void exportOutfitPdf(exportSnapshot())}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] hover:bg-[#EAE4D8] button-sm whitespace-nowrap btn-press"
          >
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => void saveOutfit(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm whitespace-nowrap btn-press"
          >
            <FloppyDisk size={16} />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Main workspace grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Tray: Wardrobe / Templates / Shapes */}
        {!previewMode && (
          <aside className="xl:col-span-3 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-4 space-y-4">
            <div className="flex items-center gap-1 p-1 bg-[#EAE4D8] rounded-xl">
              {(
                [
                  { id: 'wardrobe', label: 'Wardrobe' },
                  { id: 'library', label: 'Pieces' },
                  { id: 'templates', label: 'Templates' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLibrarySource(tab.id)}
                  className={`flex-1 py-1.5 rounded-lg button-xsm whitespace-nowrap btn-press ${
                    librarySource === tab.id
                      ? 'bg-[#FAF8F4] text-[#302923]'
                      : 'text-[#5A4F46] hover:text-[#302923]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {librarySource !== 'templates' && (
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatFilter(cat)}
                    className={`px-2.5 py-1 rounded-md caption-4 whitespace-nowrap transition-colors ${
                      catFilter === cat
                        ? 'bg-[#302923] text-[#F3EFE7]'
                        : 'bg-[#EAE4D8] text-[#5A4F46] hover:text-[#302923]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            <div className="max-h-[460px] overflow-y-auto pr-1 space-y-2">
              {librarySource === 'wardrobe' && (
                <>
                  {filteredWardrobe.length === 0 ? (
                    <div className="p-4 rounded-xl bg-[#F3EFE7] text-left">
                      <p className="title-4 text-[#302923] mb-1">No matching items</p>
                      <p className="caption-5 text-[#6C6055]">
                        Switch to Pieces to drag studio garments onto the canvas or upload clothing inside Wardrobe.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {filteredWardrobe.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              'application/stylematrix-garment',
                              JSON.stringify({
                                wardrobeId: item.id,
                                name: item.name,
                                category: item.category,
                                colorHex: item.colorHex,
                                svgKey: item.svgKey,
                                imageUrl: item.imageUrl,
                              }),
                            );
                          }}
                          onClick={() =>
                            addLayerFromPiece({
                              wardrobeId: item.id,
                              name: item.name,
                              category: item.category,
                              colorHex: item.colorHex,
                              svgKey: item.svgKey,
                              imageUrl: item.imageUrl,
                            })
                          }
                          className="p-2 rounded-xl border border-[#E2DACB] bg-[#F3EFE7] hover:border-[#8F545E] text-left transition-colors cursor-grab active:cursor-grabbing"
                        >
                          <div className="h-20 mb-1.5 flex items-center justify-center">
                            <GarmentArtwork
                              svgKey={item.svgKey}
                              imageUrl={item.imageUrl}
                              colorHex={item.colorHex}
                              alt={item.name}
                            />
                          </div>
                          <p className="caption-4 text-[#302923] truncate">{item.name}</p>
                          <p className="caption-5 text-[#6C6055] truncate">{item.category}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {librarySource === 'library' && (
                <div className="grid grid-cols-2 gap-2">
                  {filteredLibrary.map((def) => (
                    <button
                      key={def.svgKey}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          'application/stylematrix-garment',
                          JSON.stringify({
                            name: def.label,
                            category: def.category,
                            colorHex: def.defaultHex,
                            svgKey: def.svgKey,
                            width: def.defaultWidth,
                            height: def.defaultHeight,
                          }),
                        );
                      }}
                      onClick={() =>
                        addLayerFromPiece({
                          name: def.label,
                          category: def.category,
                          colorHex: def.defaultHex,
                          svgKey: def.svgKey,
                          width: def.defaultWidth,
                          height: def.defaultHeight,
                        })
                      }
                      className="p-2 rounded-xl border border-[#E2DACB] bg-[#F3EFE7] hover:border-[#8F545E] text-left transition-colors cursor-grab active:cursor-grabbing"
                    >
                      <div className="h-20 mb-1.5 flex items-center justify-center">
                        <GarmentArtwork
                          svgKey={def.svgKey}
                          colorHex={def.defaultHex}
                          alt={def.label}
                        />
                      </div>
                      <p className="caption-4 text-[#302923] truncate">{def.label}</p>
                      <p className="caption-5 text-[#6C6055] truncate">{def.category}</p>
                    </button>
                  ))}
                </div>
              )}

              {librarySource === 'templates' && (
                <div className="space-y-2.5">
                  {FASHION_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setTitle(tpl.name);
                        setSeason(tpl.season);
                        setOccasion(tpl.occasion);
                        setCanvasBg(tpl.canvasBg);
                        commitLayers(instantiateTemplate(tpl));
                        onToast(`Applied ${tpl.name} template`);
                      }}
                      className="w-full p-3 rounded-xl border border-[#E2DACB] bg-[#F3EFE7] hover:border-[#8F545E] text-left transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="title-4 text-[#302923]">{tpl.name}</p>
                        <div className="flex gap-1">
                          {tpl.palette.slice(0, 3).map((hex) => (
                            <span
                              key={hex}
                              style={{ backgroundColor: hex }}
                              className="w-3 h-3 rounded-sm border border-[#C9BFAE]"
                            />
                          ))}
                        </div>
                      </div>
                      <p className="caption-5 text-[#6C6055] mb-1">{tpl.style} · {tpl.season}</p>
                      <p className="caption-5 text-[#5A4F46]">{tpl.description}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Center Canvas */}
        <section
          className={`${
            previewMode ? 'xl:col-span-12' : 'xl:col-span-6'
          } flex flex-col items-center`}
        >
          <div className="w-full overflow-x-auto pb-2 flex justify-center">
            <div
              ref={canvasRef}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleCanvasDrop}
              onClick={() => setSelectedId(null)}
              style={{
                width: `${CANVAS_W * zoom}px`,
                height: `${CANVAS_H * zoom}px`,
                backgroundColor: canvasBg,
              }}
              className="relative rounded-2xl border border-[#D6CEBE] overflow-hidden shrink-0 select-none"
            >
              {/* Optional subtle studio guide grid */}
              {showGrid && !previewMode && (
                <div
                  className="absolute inset-0 pointer-events-none opacity-45"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(48,41,35,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(48,41,35,0.08) 1px, transparent 1px)',
                    backgroundSize: `${40 * zoom}px ${40 * zoom}px`,
                  }}
                />
              )}

              {layers.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center pointer-events-none">
                  <p className="heading-6 text-[#302923] mb-2">Drag garments onto this board</p>
                  <p className="body-6 text-[#6C6055] max-w-[300px]">
                    Click or drag items from your wardrobe, resize corners, rotate layers, and save reusable looks.
                  </p>
                </div>
              )}

              {[...layers]
                .sort((a, b) => a.zIndex - b.zIndex)
                .map((layer) => {
                  const isSelected = !previewMode && layer.id === selectedId;
                  return (
                    <div
                      key={layer.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!previewMode) setSelectedId(layer.id);
                      }}
                      onPointerDown={(e) => {
                        if (previewMode) return;
                        e.stopPropagation();
                        setSelectedId(layer.id);
                        dragRef.current = {
                          mode: 'move',
                          layerId: layer.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: layer.x,
                          origY: layer.y,
                          origW: layer.width,
                          origH: layer.height,
                        };
                      }}
                      style={{
                        position: 'absolute',
                        left: `${layer.x * zoom}px`,
                        top: `${layer.y * zoom}px`,
                        width: `${layer.width * zoom}px`,
                        height: `${layer.height * zoom}px`,
                        transform: `rotate(${layer.rotation || 0}deg) scaleX(${layer.flipX ? -1 : 1})`,
                        zIndex: layer.zIndex,
                        opacity: layer.opacity ?? 1,
                        touchAction: 'none',
                      }}
                      className={`${
                        previewMode ? 'cursor-default' : 'cursor-move'
                      } ${isSelected ? 'ring-2 ring-[#8F545E] ring-offset-2 ring-offset-transparent rounded-md' : ''}`}
                    >
                      <GarmentArtwork
                        svgKey={layer.svgKey}
                        imageUrl={layer.imageUrl}
                        colorHex={layer.colorHex}
                        alt={layer.name}
                      />

                      {isSelected && (
                        <button
                          type="button"
                          aria-label={`Resize ${layer.name}`}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            dragRef.current = {
                              mode: 'resize',
                              layerId: layer.id,
                              startX: e.clientX,
                              startY: e.clientY,
                              origX: layer.x,
                              origY: layer.y,
                              origW: layer.width,
                              origH: layer.height,
                            };
                          }}
                          className="w-5 h-5 rounded-full bg-[#302923] border-2 border-[#FAF8F4] absolute -bottom-2.5 -right-2.5 cursor-nwse-resize"
                        />
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          <p className="caption-5 text-[#6C6055] mt-2 text-center">
            Transparent flatlay layer composition. Drag pieces to reposition or pull the bottom right corner handle to resize.
          </p>
        </section>

        {/* Right Inspector Panel */}
        {!previewMode && (
          <aside className="xl:col-span-3 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-4 space-y-5">
            {selectedLayer ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="caption-5 text-[#6C6055]">{selectedLayer.category}</p>
                    <p className="title-3 text-[#302923]">{selectedLayer.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={removeSelected}
                    aria-label="Remove layer"
                    className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] text-[#9B3B3B] hover:bg-[#F4E6E6] flex items-center justify-center btn-press"
                  >
                    <Trash size={16} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => shiftZ(1)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] caption-4 text-[#302923] hover:bg-[#EAE4D8]"
                  >
                    <ArrowUp size={14} />
                    <span>Forward</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftZ(-1)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] caption-4 text-[#302923] hover:bg-[#EAE4D8]"
                  >
                    <ArrowDown size={14} />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelected({ flipX: !selectedLayer.flipX })}
                    aria-label="Flip layer horizontally"
                    className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] flex items-center justify-center"
                  >
                    <FlipHorizontal size={16} />
                  </button>
                </div>

                <label className="block">
                  <span className="flex justify-between caption-4 text-[#5A4F46] mb-1">
                    <span>Scale width</span>
                    <span className="tabular">{selectedLayer.width} px</span>
                  </span>
                  <input
                    type="range"
                    min={64}
                    max={400}
                    value={selectedLayer.width}
                    onChange={(e) => {
                      const nextW = Number(e.target.value);
                      const ratio = selectedLayer.height / Math.max(1, selectedLayer.width);
                      updateSelected({ width: nextW, height: Math.round(nextW * ratio) });
                    }}
                    className="w-full accent-[#302923]"
                  />
                </label>

                <label className="block">
                  <span className="flex justify-between caption-4 text-[#5A4F46] mb-1">
                    <span>Rotation</span>
                    <span className="tabular">{selectedLayer.rotation}°</span>
                  </span>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={selectedLayer.rotation}
                    onChange={(e) => updateSelected({ rotation: Number(e.target.value) })}
                    className="w-full accent-[#302923]"
                  />
                </label>

                <label className="block">
                  <span className="flex justify-between caption-4 text-[#5A4F46] mb-1">
                    <span>Opacity</span>
                    <span className="tabular">{Math.round((selectedLayer.opacity ?? 1) * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={25}
                    max={100}
                    value={Math.round((selectedLayer.opacity ?? 1) * 100)}
                    onChange={(e) => updateSelected({ opacity: Number(e.target.value) / 100 })}
                    className="w-full accent-[#302923]"
                  />
                </label>

                {!selectedLayer.imageUrl && (
                  <div>
                    <p className="caption-4 text-[#5A4F46] mb-2">Garment tone</p>
                    <div className="grid grid-cols-6 gap-1.5">
                      {CURATED_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => updateSelected({ colorHex: c.hex })}
                          title={c.name}
                          aria-label={`Tint ${c.name}`}
                          style={{ backgroundColor: c.hex }}
                          className={`h-7 rounded-md border ${
                            selectedLayer.colorHex.toUpperCase() === c.hex.toUpperCase()
                              ? 'border-[#8F545E] ring-1 ring-[#8F545E]'
                              : 'border-[#C9BFAE]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="h-px bg-[#E2DACB]" />
              </div>
            ) : (
              <div className="space-y-4">
                <p className="title-4 text-[#302923]">Outfit details</p>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="caption-5 text-[#6C6055] block mb-1">Season</span>
                    <select
                      value={season}
                      onChange={(e) => {
                        setSeason(e.target.value as Season);
                        setDirty(true);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-4 text-[#302923]"
                    >
                      {SEASONS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="caption-5 text-[#6C6055] block mb-1">Occasion</span>
                    <select
                      value={occasion}
                      onChange={(e) => {
                        setOccasion(e.target.value as Occasion);
                        setDirty(true);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-4 text-[#302923]"
                    >
                      {OCCASIONS.map((o) => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div>
                  <p className="caption-5 text-[#6C6055] mb-2">Canvas backdrop</p>
                  <div className="grid grid-cols-6 gap-1.5">
                    {STUDIO_CANVAS_BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.hex}
                        type="button"
                        title={bg.label}
                        aria-label={bg.label}
                        onClick={() => {
                          setCanvasBg(bg.hex);
                          setDirty(true);
                        }}
                        style={{ backgroundColor: bg.hex }}
                        className={`h-7 rounded-md border ${
                          canvasBg === bg.hex
                            ? 'border-[#8F545E] ring-1 ring-[#8F545E]'
                            : 'border-[#C9BFAE]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <label className="block">
                  <span className="caption-5 text-[#6C6055] block mb-1">Styling notes</span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => {
                      setNotes(e.target.value);
                      setDirty(true);
                    }}
                    placeholder="Fabric texture, silhouette proportion, or event notes"
                    className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-2 text-[#302923]"
                  />
                </label>

                {currentOutfit && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleDuplicate()}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] caption-4 text-[#302923] hover:bg-[#EAE4D8]"
                    >
                      <Copy size={14} />
                      <span>Duplicate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteOutfit()}
                      className="py-2 px-3 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] caption-4 text-[#9B3B3B] hover:bg-[#F4E6E6]"
                    >
                      Delete
                    </button>
                  </div>
                )}

                <div className="h-px bg-[#E2DACB]" />
              </div>
            )}

            {/* Layer stack */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="title-4 text-[#302923]">Layers</p>
                <span className="caption-5 text-[#6C6055] tabular">{layers.length}</span>
              </div>
              {layers.length === 0 ? (
                <p className="caption-5 text-[#6C6055]">No garments placed yet.</p>
              ) : (
                <div className="space-y-1.5 max-h-[210px] overflow-y-auto">
                  {[...layers]
                    .sort((a, b) => b.zIndex - a.zIndex)
                    .map((layer) => (
                      <button
                        key={layer.id}
                        type="button"
                        onClick={() => setSelectedId(layer.id)}
                        className={`w-full px-2.5 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                          selectedId === layer.id
                            ? 'border-[#8F545E] bg-[#EFE3E5] text-[#302923]'
                            : 'border-[#E2DACB] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8]'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            style={{ backgroundColor: layer.colorHex }}
                            className="w-3 h-3 rounded-sm border border-[#B8AE9B] shrink-0"
                          />
                          <span className="caption-4 truncate">{layer.name}</span>
                        </span>
                        <span className="caption-5 text-[#6C6055] tabular shrink-0">
                          Z{layer.zIndex}
                        </span>
                      </button>
                    ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
