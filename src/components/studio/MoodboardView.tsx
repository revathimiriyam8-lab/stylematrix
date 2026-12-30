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

  const garmentChoices: Array<{
    id: string;
    label: string;
    svgKey?: string;
    imageUrl?: string;
    colorHex: string;
  }> =
    wardrobe.length > 0
      ? wardrobe.slice(0, 8).map((w) => ({
          id: w.id,
          label: w.name,
          svgKey: w.svgKey,
          imageUrl: w.imageUrl,
          colorHex: w.colorHex,
        }))
      : GARMENT_LIBRARY.slice(0, 8).map((g) => ({
          id: g.svgKey,
          label: g.label,
          svgKey: g.svgKey,
          imageUrl: undefined,
          colorHex: g.defaultHex,
        }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="heading-3 text-[#302923]">Style board</h1>
          <p className="body-6 text-[#5A4F46] mt-1">
            Arrange swatches, reference garments, and written direction notes on one visual table.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select style board"
            value={activeId || ''}
            onChange={(e) => setActiveId(e.target.value || null)}
            className="px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FAF8F4] caption-1 text-[#302923]"
          >
            <option value="">New style board</option>
            {moodboards.map((b) => (
              <option key={b.id} value={b.id}>{b.title}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] hover:bg-[#EAE4D8] button-sm btn-press"
          >
            <DownloadSimple size={16} />
            <span>Export PNG</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm btn-press"
          >
            <FloppyDisk size={16} />
            <span>Save board</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <aside className="xl:col-span-4 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-5 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <label className="block col-span-2">
              <span className="caption-4 text-[#5A4F46] block mb-1">Board title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              />
            </label>
            <label className="block">
              <span className="caption-4 text-[#5A4F46] block mb-1">Theme</span>
              <input
                type="text"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="Quiet tailoring"
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-2 text-[#302923]"
              />
            </label>
            <label className="block">
              <span className="caption-4 text-[#5A4F46] block mb-1">Season</span>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as Season)}
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-2 text-[#302923]"
              >
                {SEASONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="h-px bg-[#E2DACB]" />

          {/* Add swatch */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 title-4 text-[#302923]">
              <Palette size={16} />
              <span>Pin color swatch</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CURATED_COLORS.slice(0, 8).map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => {
                    setSwatchHex(c.hex);
                    setSwatchLabel(c.name);
                  }}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                  className={`w-7 h-7 rounded-md border ${
                    swatchHex === c.hex ? 'border-[#8F545E] ring-1 ring-[#8F545E]' : 'border-[#C9BFAE]'
                  }`}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={swatchLabel}
                onChange={(e) => setSwatchLabel(e.target.value)}
                aria-label="Swatch label"
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-2 text-[#302923]"
              />
              <button
                type="button"
                onClick={addSwatch}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#302923] text-[#F3EFE7] caption-4 btn-press"
              >
                <Plus size={14} />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Add note */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 title-4 text-[#302923]">
              <NotePencil size={16} />
              <span>Pin direction note</span>
            </div>
            <textarea
              rows={2}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-2 text-[#302923]"
            />
            <button
              type="button"
              onClick={addNote}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] caption-4 btn-press"
            >
              <Plus size={14} />
              <span>Add note card</span>
            </button>
          </div>

          {/* Add garment */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 title-4 text-[#302923]">
              <Dress size={16} />
              <span>Add garment reference</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {garmentChoices.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => addGarment(g)}
                  title={g.label}
                  className="p-1.5 h-16 rounded-lg border border-[#E2DACB] bg-[#F3EFE7] hover:border-[#8F545E]"
                >
                  <GarmentArtwork
                    svgKey={g.svgKey}
                    imageUrl={g.imageUrl}
                    colorHex={g.colorHex}
                    alt={g.label}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="caption-5 text-[#6C6055] mb-2">Board backdrop</p>
            <div className="flex gap-2">
              {STUDIO_CANVAS_BACKGROUNDS.map((bg) => (
                <button
                  key={bg.hex}
                  type="button"
                  title={bg.label}
                  onClick={() => setCanvasBg(bg.hex)}
                  style={{ backgroundColor: bg.hex }}
                  className={`w-7 h-7 rounded-md border ${
                    canvasBg === bg.hex ? 'border-[#8F545E] ring-1 ring-[#8F545E]' : 'border-[#C9BFAE]'
                  }`}
                />
              ))}
            </div>
          </div>

          {current && (
            <button
              type="button"
              onClick={() => void handleDeleteBoard()}
              className="inline-flex items-center gap-1.5 caption-4 text-[#9B3B3B] hover:underline"
            >
              <Trash size={14} />
              <span>Delete this board</span>
            </button>
          )}
        </aside>

        {/* Board canvas */}
        <section className="xl:col-span-8 flex flex-col items-center">
          <div className="w-full overflow-x-auto pb-2 flex justify-center">
            <div
              onClick={() => setSelectedId(null)}
              style={{ width: `${BOARD_W}px`, height: `${BOARD_H}px`, backgroundColor: canvasBg }}
              className="relative rounded-2xl border border-[#D6CEBE] overflow-hidden shrink-0 select-none"
            >
              {elements.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center pointer-events-none">
                  <p className="heading-6 text-[#302923] mb-1">Pin inspiration onto this board</p>
                  <p className="body-6 text-[#6C6055] max-w-[320px]">
                    Add fabric swatches, garment silhouettes, and written notes, then drag items to compose your seasonal direction.
                  </p>
                </div>
              )}

              {elements.map((el) => {
                const isSelected = el.id === selectedId;
                return (
                  <div
                    key={el.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(el.id);
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedId(el.id);
                      dragRef.current = {
                        id: el.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: el.x,
                        origY: el.y,
                      };
                    }}
                    style={{
                      position: 'absolute',
                      left: `${el.x}px`,
                      top: `${el.y}px`,
                      width: `${el.width}px`,
                      height: `${el.height}px`,
                      transform: `rotate(${el.rotation || 0}deg)`,
                      zIndex: el.zIndex,
                      touchAction: 'none',
                    }}
                    className={`cursor-move ${
                      isSelected ? 'ring-2 ring-[#8F545E] rounded-lg' : ''
                    }`}
                  >
                    {el.kind === 'swatch' && (
                      <div className="w-full h-full rounded-lg overflow-hidden border border-[#C9BFAE] bg-[#FFFFFF] flex flex-col">
                        <div style={{ backgroundColor: el.colorHex }} className="flex-1" />
                        <div className="px-2 py-1.5 caption-5 text-[#302923] truncate">
                          {el.label}
                        </div>
                      </div>
                    )}

                    {el.kind === 'note' && (
                      <div className="w-full h-full rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] p-3 overflow-hidden">
                        <p className="caption-3 text-[#302923] mb-1">{el.label}</p>
                        <p className="caption-5 text-[#5A4F46]">{el.value}</p>
                      </div>
                    )}

                    {el.kind === 'garment' && (
                      <GarmentArtwork
                        svgKey={el.svgKey}
                        imageUrl={el.imageUrl}
                        colorHex={el.colorHex || '#302923'}
                        alt={el.label}
                      />
                    )}

                    {isSelected && (
                      <button
                        type="button"
                        aria-label={`Remove ${el.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeElement(el.id);
                        }}
                        className="absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-[#302923] text-[#F3EFE7] flex items-center justify-center"
                      >
                        <Trash size={12} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <p className="caption-5 text-[#6C6055] mt-2">
            Select any pinned card to reveal its remove button. Export as a flat PNG sheet anytime.
          </p>
        </section>
      </div>
    </div>
  );
};
