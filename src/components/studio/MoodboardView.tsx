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
      width: 120,
      height: 112,
      rotation: 0,
      zIndex: elements.length + 1,
    };
    setElements([...elements, next]);
    setSelectedId(next.id);
  };

  const addNote = () => {
    if (!noteInput.trim()) return;
    const next: MoodboardElement = {
      id: uid('mbe'),
      kind: 'note',
      label: 'Direction',
      value: noteInput.trim(),
      x: 420,
      y: 60 + (elements.length % 3) * 28,
      width: 220,
      height: 160,
      rotation: 1,
      zIndex: elements.length + 2,
    };
    setElements([...elements, next]);
    setSelectedId(next.id);
  };

  const addGarment = (g: { label: string; svgKey?: string; imageUrl?: string; colorHex: string }) => {
    const next: MoodboardElement = {
      id: uid('mbe'),
      kind: 'garment',
      label: g.label,
      svgKey: g.svgKey,
      imageUrl: g.imageUrl,
      colorHex: g.colorHex,
      x: 110 + (elements.length % 4) * 32,
      y: 150 + (elements.length % 3) * 18,
      width: 168,
      height: 210,
      rotation: elements.length % 2 === 0 ? -2 : 2,
      zIndex: elements.length + 2,
    };
    setElements([...elements, next]);
    setSelectedId(next.id);
  };

  const handleSave = async () => {
    try {
      const payload = {
        title: title.trim() || 'Untitled Style Board',
        theme,
        season,
        canvasBg,
        elements,
      };
      if (current) {
        const updated = await apiRequest<MoodboardRecord>(`/api/moodboards/${current.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        onMoodboardsChange(moodboards.map((m) => (m.id === updated.id ? updated : m)));
      } else {
        const created = await apiRequest<MoodboardRecord>('/api/moodboards', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onMoodboardsChange([created, ...moodboards]);
        setActiveId(created.id);
      }
      onToast(`Saved ${payload.title}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save board.');
    }
  };

  const handleDeleteBoard = async () => {
    if (!current) return;
    try {
      await apiRequest(`/api/moodboards/${current.id}`, { method: 'DELETE' });
      const rest = moodboards.filter((m) => m.id !== current.id);
      onMoodboardsChange(rest);
      setActiveId(rest[0]?.id || null);
      onToast(`Removed ${current.title}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to remove board.');
    }
  };

  const removeElement = (id: string) => {
    setElements((prev) => prev.filter((e) => e.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleExport = () => {
    void exportMoodboardPng({
      id: current?.id || 'draft',
      userId: '',
      title: title || 'Style Board',
      theme,
      season,
      description: '',
      canvasBg,
      elements,
      createdAt: '',
      updatedAt: '',
    });
  };

