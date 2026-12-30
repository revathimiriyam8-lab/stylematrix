import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Trash,
  DownloadSimple,
  FloppyDisk,
  NotePencil,
  Palette,
  Dress,
} from '@phosphor-icons/react';
import { apiRequest, uid } from '../../lib/api';
import { CURATED_COLORS, STUDIO_CANVAS_BACKGROUNDS } from '../../lib/colorMath';
import { exportMoodboardPng } from '../../lib/exporter';
import { GARMENT_LIBRARY, GarmentArtwork } from '../../lib/garments';
import type {
  MoodboardElement,
  MoodboardRecord,
  Season,
  WardrobeItem,
} from '../../types';

const BOARD_W = 720;
const BOARD_H = 500;
const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter', 'All Season'];

export const MoodboardView: React.FC<{
  moodboards: MoodboardRecord[];
  wardrobe: WardrobeItem[];
  onMoodboardsChange: (next: MoodboardRecord[]) => void;
  onToast: (msg: string) => void;
}> = ({ moodboards, wardrobe, onMoodboardsChange, onToast }) => {
  const [activeId, setActiveId] = useState<string | null>(moodboards[0]?.id || null);
  const current = moodboards.find((m) => m.id === activeId) || null;

  const [title, setTitle] = useState(current?.title || 'Autumn Moodboard');
  const [theme, setTheme] = useState(current?.theme || 'Soft tailoring and texture');
  const [season, setSeason] = useState<Season>(current?.season || 'Autumn');
  const [canvasBg, setCanvasBg] = useState(current?.canvasBg || '#FAF8F4');
  const [elements, setElements] = useState<MoodboardElement[]>(current?.elements || []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('Keep silhouettes architectural and anchor warm ivory with muted olive.');
  const [swatchHex, setSwatchHex] = useState('#B87983');
  const [swatchLabel, setSwatchLabel] = useState('Dusty Rose');

  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    const found = moodboards.find((m) => m.id === activeId);
    if (found) {
      setTitle(found.title);
      setTheme(found.theme);
      setSeason(found.season);
      setCanvasBg(found.canvasBg || '#FAF8F4');
      setElements(found.elements || []);
      setSelectedId(null);
    } else if (activeId === null) {
      setTitle('New Style Board');
      setTheme('');
      setSeason('Autumn');
      setCanvasBg('#FAF8F4');
      setElements([]);
      setSelectedId(null);
    }
  }, [activeId]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      setElements((prev) =>
        prev.map((el) =>
          el.id === d.id
            ? {
                ...el,
                x: Math.round(Math.max(0, Math.min(BOARD_W - 60, d.origX + dx))),
                y: Math.round(Math.max(0, Math.min(BOARD_H - 60, d.origY + dy))),
              }
            : el,
        ),
      );
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const addSwatch = () => {
    const next: MoodboardElement = {
      id: uid('mbe'),
      kind: 'swatch',
      label: swatchLabel || swatchHex,
      colorHex: swatchHex,
      x: 36 + (elements.length % 5) * 28,
      y: 36 + (elements.length % 3) * 24,
