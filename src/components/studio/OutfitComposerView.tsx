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
