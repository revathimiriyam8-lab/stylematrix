import React, { useEffect, useState } from 'react';
import {
  Copy,
  DownloadSimple,
  FloppyDisk,
  Plus,
  Trash,
} from '@phosphor-icons/react';
import { apiRequest, uid } from '../../lib/api';
import { STUDIO_CANVAS_BACKGROUNDS } from '../../lib/colorMath';
import { exportLookbookPdf } from '../../lib/exporter';
import { GarmentArtwork } from '../../lib/garments';
import type {
  LookbookPage,
  LookbookRecord,
  OutfitRecord,
  Season,
} from '../../types';

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter', 'All Season'];
const LAYOUTS: LookbookPage['layout'][] = ['cover', 'split', 'grid', 'single', 'notes'];

export const LookbookView: React.FC<{
  lookbooks: LookbookRecord[];
  outfits: OutfitRecord[];
  onLookbooksChange: (next: LookbookRecord[]) => void;
  onToast: (msg: string) => void;
}> = ({ lookbooks, outfits, onLookbooksChange, onToast }) => {
  const [activeId, setActiveId] = useState<string | null>(lookbooks[0]?.id || null);
  const current = lookbooks.find((l) => l.id === activeId) || null;

  const [title, setTitle] = useState(current?.title || 'Issue 01: New Edit');
  const [subtitle, setSubtitle] = useState(current?.subtitle || 'Seasonal styling capsule');
  const [season, setSeason] = useState<Season>(current?.season || 'Autumn');
  const [pages, setPages] = useState<LookbookPage[]>(
    current?.pages || [
      {
        id: uid('pg'),
        layout: 'cover',
        heading: 'Seasonal Study',
        body: 'Curated looks organized by tone and proportion.',
        outfitIds: outfits[0] ? [outfits[0].id] : [],
        swatchColors: ['#F3EFE7', '#302923', '#B87983', '#92927A'],
        backgroundHex: '#F3EFE7',
      },
    ],
  );
  const [pageIdx, setPageIdx] = useState(0);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const found = lookbooks.find((l) => l.id === activeId);
    if (found) {
      setTitle(found.title);
      setSubtitle(found.subtitle);
      setSeason(found.season);
      setPages(found.pages || []);
      setPageIdx(0);
    } else if (activeId === null) {
      setTitle('New Editorial Lookbook');
      setSubtitle('');
      setSeason('Autumn');
      setPages([
        {
          id: uid('pg'),
          layout: 'cover',
          heading: 'Untitled Issue',
          body: 'Write an opening editorial note for this collection.',
          outfitIds: outfits[0] ? [outfits[0].id] : [],
          swatchColors: ['#F3EFE7', '#302923', '#B87983'],
          backgroundHex: '#F3EFE7',
        },
      ]);
      setPageIdx(0);
    }
  }, [activeId]);

  const activePage = pages[pageIdx] || pages[0];

  const updateActivePage = (patch: Partial<LookbookPage>) => {
    setPages((prev) => prev.map((p, i) => (i === pageIdx ? { ...p, ...patch } : p)));
  };

  const addPage = () => {
    const next: LookbookPage = {
      id: uid('pg'),
      layout: 'split',
      heading: `Spread ${pages.length + 1}`,
      body: 'Pair looks and note silhouette tension or fabric contrast.',
      outfitIds: outfits[0] ? [outfits[0].id] : [],
      swatchColors: ['#F3EFE7', '#302923', '#92927A'],
      backgroundHex: '#FAF8F4',
    };
    setPages([...pages, next]);
    setPageIdx(pages.length);
  };

  const removeCurrentPage = () => {
    if (pages.length <= 1) return;
    const next = pages.filter((_, i) => i !== pageIdx);
    setPages(next);
    setPageIdx(Math.max(0, pageIdx - 1));
  };

  const toggleOutfitOnPage = (outfitId: string) => {
    if (!activePage) return;
    const exists = activePage.outfitIds.includes(outfitId);
    const nextIds = exists
      ? activePage.outfitIds.filter((id) => id !== outfitId)
      : [...activePage.outfitIds.slice(-1), outfitId];
    updateActivePage({ outfitIds: nextIds });
  };

  const handleSave = async () => {
    try {
      const payload = {
        title: title.trim() || 'Untitled Lookbook',
        subtitle,
        season,
        pages,
      };
      if (current) {
        const updated = await apiRequest<LookbookRecord>(`/api/lookbooks/${current.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        onLookbooksChange(lookbooks.map((l) => (l.id === updated.id ? updated : l)));
      } else {
        const created = await apiRequest<LookbookRecord>('/api/lookbooks', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onLookbooksChange([created, ...lookbooks]);
        setActiveId(created.id);
      }
      onToast(`Saved ${payload.title}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save lookbook.');
    }
  };

  const handleDuplicate = async () => {
    if (!current) return;
    try {
      const copy = await apiRequest<LookbookRecord>(`/api/lookbooks/${current.id}/duplicate`, {
        method: 'POST',
      });
      onLookbooksChange([copy, ...lookbooks]);
      setActiveId(copy.id);
      onToast(`Duplicated ${current.title}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to duplicate lookbook.');
    }
  };

  const handleDelete = async () => {
    if (!current) return;
    try {
      await apiRequest(`/api/lookbooks/${current.id}`, { method: 'DELETE' });
      const rest = lookbooks.filter((l) => l.id !== current.id);
      onLookbooksChange(rest);
      setActiveId(rest[0]?.id || null);
      onToast(`Deleted ${current.title}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete lookbook.');
    }
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      await exportLookbookPdf(
        {
          id: current?.id || 'draft',
          userId: '',
          title,
          subtitle,
          season,
          pages,
          createdAt: '',
          updatedAt: '',
        },
        outfits,
      );
      onToast('Exported lookbook PDF');
    } catch {
      onToast('PDF export failed. Try again.');
    } finally {
      setExporting(false);
    }
  };

  const pageOutfits = (activePage?.outfitIds || [])
    .map((id) => outfits.find((o) => o.id === id))
    .filter((o): o is OutfitRecord => Boolean(o));

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="heading-3 text-[#302923]">Lookbook creator</h1>
          <p className="body-6 text-[#5A4F46] mt-1">
            Compose multi page editorial spreads linked to saved outfits and export landscape PDF editions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select lookbook"
            value={activeId || ''}
            onChange={(e) => setActiveId(e.target.value || null)}
            className="px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FAF8F4] caption-1 text-[#302923]"
          >
            <option value="">New lookbook</option>
            {lookbooks.map((l) => (
              <option key={l.id} value={l.id}>{l.title}</option>
            ))}
          </select>
          {current && (
            <button
              type="button"
              onClick={() => void handleDuplicate()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] hover:bg-[#EAE4D8] button-sm btn-press"
            >
              <Copy size={16} />
              <span>Duplicate</span>
            </button>
          )}
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportPdf()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] hover:bg-[#EAE4D8] button-sm btn-press"
          >
            <DownloadSimple size={16} />
            <span>{exporting ? 'Exporting' : 'Export PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm btn-press"
          >
            <FloppyDisk size={16} />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Page strip */}
      <div className="flex flex-wrap items-center gap-2">
        {pages.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPageIdx(idx)}
            className={`px-3 py-2 rounded-lg border caption-4 whitespace-nowrap btn-press ${
              idx === pageIdx
                ? 'border-[#302923] bg-[#302923] text-[#F3EFE7]'
                : 'border-[#D6CEBE] bg-[#FAF8F4] text-[#302923] hover:bg-[#EAE4D8]'
            }`}
          >
            Page {idx + 1}: {p.layout}
          </button>
        ))}
        <button
          type="button"
          onClick={addPage}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#B8AE9B] bg-[#EAE4D8] text-[#302923] caption-4 btn-press"
        >
          <Plus size={14} />
          <span>Add page</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <aside className="xl:col-span-4 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block col-span-2">
              <span className="caption-4 text-[#5A4F46] block mb-1">Lookbook title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              />
            </label>
            <label className="block">
              <span className="caption-4 text-[#5A4F46] block mb-1">Subtitle</span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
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

          {activePage && (
            <>
              <div className="flex items-center justify-between">
                <p className="title-4 text-[#302923]">Page {pageIdx + 1} settings</p>
                {pages.length > 1 && (
                  <button
                    type="button"
                    onClick={removeCurrentPage}
                    className="caption-4 text-[#9B3B3B] hover:underline"
                  >
                    Remove page
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {LAYOUTS.map((lay) => (
                  <button
                    key={lay}
                    type="button"
                    onClick={() => updateActivePage({ layout: lay })}
                    className={`px-2.5 py-1 rounded-md caption-4 capitalize ${
                      activePage.layout === lay
                        ? 'bg-[#302923] text-[#F3EFE7]'
                        : 'bg-[#EAE4D8] text-[#5A4F46]'
                    }`}
                  >
                    {lay}
                  </button>
                ))}
              </div>

              <label className="block">
                <span className="caption-4 text-[#5A4F46] block mb-1">Spread heading</span>
                <input
                  type="text"
                  value={activePage.heading}
                  onChange={(e) => updateActivePage({ heading: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
                />
              </label>

              <label className="block">
                <span className="caption-4 text-[#5A4F46] block mb-1">Editorial note</span>
                <textarea
                  rows={3}
                  value={activePage.body}
                  onChange={(e) => updateActivePage({ body: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
                />
              </label>

              <div>
                <p className="caption-4 text-[#5A4F46] mb-2">Page surface</p>
                <div className="flex gap-2">
                  {STUDIO_CANVAS_BACKGROUNDS.slice(0, 5).map((bg) => (
                    <button
                      key={bg.hex}
                      type="button"
                      onClick={() => updateActivePage({ backgroundHex: bg.hex })}
                      style={{ backgroundColor: bg.hex }}
                      title={bg.label}
                      className={`w-7 h-7 rounded-md border ${
                        activePage.backgroundHex === bg.hex
                          ? 'border-[#8F545E] ring-1 ring-[#8F545E]'
                          : 'border-[#C9BFAE]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="caption-4 text-[#5A4F46] mb-2">Link outfits (up to 2)</p>
                {outfits.length === 0 ? (
                  <p className="caption-5 text-[#6C6055]">Save an outfit inside Composer first.</p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {outfits.map((o) => {
                      const active = activePage.outfitIds.includes(o.id);
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => toggleOutfitOnPage(o.id)}
                          className={`w-full px-3 py-2 rounded-lg border text-left caption-4 transition-colors ${
                            active
                              ? 'border-[#8F545E] bg-[#EFE3E5] text-[#302923]'
                              : 'border-[#E2DACB] bg-[#F3EFE7] text-[#5A4F46]'
                          }`}
                        >
                          {o.title}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {current && (
            <button
              type="button"
              onClick={() => void handleDelete()}
              className="inline-flex items-center gap-1.5 caption-4 text-[#9B3B3B] hover:underline pt-2"
            >
              <Trash size={14} />
              <span>Delete lookbook</span>
            </button>
          )}
        </aside>

        {/* Live Landscape Spread Preview */}
        <section className="xl:col-span-8">
          {activePage && (
            <div
              style={{ backgroundColor: activePage.backgroundHex || '#F3EFE7' }}
              className="w-full min-h-[460px] rounded-2xl border border-[#D6CEBE] p-8 sm:p-10 flex flex-col justify-between gap-8"
            >
              <div className="flex items-center justify-between caption-5 text-[#6C6055]">
                <span>{title} · {season}</span>
                <span className="tabular">Page {pageIdx + 1} / {pages.length}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center flex-1">
                <div className={`${activePage.layout === 'notes' ? 'md:col-span-12 max-w-[540px]' : 'md:col-span-5'} space-y-4`}>
                  <h2 className={activePage.layout === 'cover' ? 'heading-2 text-[#302923]' : 'heading-3 text-[#302923]'}>
                    {activePage.heading}
                  </h2>
                  <p className="body-3 text-[#5A4F46]">{activePage.body}</p>
                </div>

                {activePage.layout !== 'notes' && (
                  <div className={`md:col-span-7 grid gap-4 ${pageOutfits.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {pageOutfits.length === 0 ? (
                      <div className="aspect-[6/5] rounded-xl border border-[#D6CEBE] bg-[#FAF8F4] flex items-center justify-center p-6 text-center">
                        <p className="caption-2 text-[#6C6055]">
                          Select an outfit on the left panel to place it on this spread.
                        </p>
                      </div>
                    ) : (
                      pageOutfits.map((outfit) => (
                        <div
                          key={outfit.id}
                          style={{ backgroundColor: outfit.canvasBg || '#FAF8F4' }}
                          className="relative aspect-[6/5] rounded-xl border border-[#D6CEBE] overflow-hidden"
                        >
                          {outfit.items.slice(0, 6).map((layer) => (
                            <div
                              key={layer.id}
                              style={{
                                position: 'absolute',
                                left: `${(layer.x / 640) * 100}%`,
                                top: `${(layer.y / 520) * 100}%`,
                                width: `${(layer.width / 640) * 100}%`,
                                height: `${(layer.height / 520) * 100}%`,
                                transform: `rotate(${layer.rotation || 0}deg)`,
                                zIndex: layer.zIndex,
                              }}
                            >
                              <GarmentArtwork
                                svgKey={layer.svgKey}
                                imageUrl={layer.imageUrl}
                                colorHex={layer.colorHex}
                                alt={layer.name}
                              />
                            </div>
                          ))}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 pt-4">
                <div className="flex items-center gap-2">
                  {activePage.swatchColors.map((hex, i) => (
                    <span
                      key={`${hex}-${i}`}
                      style={{ backgroundColor: hex }}
                      className="w-6 h-6 rounded-md border border-[#C9BFAE]"
                    />
                  ))}
                </div>
                <span className="caption-5 text-[#6C6055]">{subtitle || 'StyleMatrix Edition'}</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
