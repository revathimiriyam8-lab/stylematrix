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

