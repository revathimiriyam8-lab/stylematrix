import React, { useRef, useState } from 'react';
import {
  MagnifyingGlass,
  Plus,
  Trash,
  UploadSimple,
  Scissors,
  ArrowRight,
  PencilSimple,
} from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api';
import { CURATED_COLORS } from '../../lib/colorMath';
import { removeSolidBackgroundLocally } from '../../lib/exporter';
import { GARMENT_LIBRARY, GarmentArtwork } from '../../lib/garments';
import { Modal } from '../Modal';
import type { GarmentCategory, Occasion, Season, WardrobeItem } from '../../types';

const CATEGORIES: GarmentCategory[] = [
  'Outerwear',
  'Tops',
  'Bottoms',
  'Dresses',
  'Shoes',
  'Accessories',
];
const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter', 'All Season'];
const OCCASIONS: Occasion[] = ['Casual', 'Work', 'Formal', 'Evening', 'Travel', 'Editorial'];

export const WardrobeView: React.FC<{
  wardrobe: WardrobeItem[];
  onWardrobeChange: (next: WardrobeItem[]) => void;
  onSendToComposer: (item: WardrobeItem) => void;
  onToast: (msg: string) => void;
}> = ({ wardrobe, onWardrobeChange, onSendToComposer, onToast }) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | GarmentCategory>('All');
  const [seasonFilter, setSeasonFilter] = useState<'All' | Season>('All');
  const [occasionFilter, setOccasionFilter] = useState<'All' | Occasion>('All');
  const [colorFilter, setColorFilter] = useState<string>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WardrobeItem | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<GarmentCategory>('Tops');
  const [colorName, setColorName] = useState('Warm Ivory');
  const [colorHex, setColorHex] = useState('#F3EFE7');
  const [brand, setBrand] = useState('');
  const [season, setSeason] = useState<Season>('Autumn');
  const [occasion, setOccasion] = useState<Occasion>('Casual');
  const [tagsText, setTagsText] = useState('');
  const [notes, setNotes] = useState('');
  const [svgKey, setSvgKey] = useState('shirt');

  const [rawUploadDataUrl, setRawUploadDataUrl] = useState<string | null>(null);
  const [processedDataUrl, setProcessedDataUrl] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | undefined>(undefined);
  const [bgTolerance, setBgTolerance] = useState(36);
  const [bgBusy, setBgBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategory('Tops');
    setColorName('Warm Ivory');
    setColorHex('#F3EFE7');
    setBrand('');
    setSeason('Autumn');
    setOccasion('Casual');
    setTagsText('');
    setNotes('');
    setSvgKey('shirt');
    setRawUploadDataUrl(null);
    setProcessedDataUrl(null);
    setUploadedUrl(undefined);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item: WardrobeItem) => {
    setEditing(item);
    setName(item.name);
    setCategory(item.category);
    setColorName(item.color);
    setColorHex(item.colorHex);
    setBrand(item.brand);
    setSeason(item.season);
    setOccasion(item.occasion);
    setTagsText(item.tags.join(', '));
    setNotes(item.notes || '');
    setSvgKey(item.svgKey || 'shirt');
    setRawUploadDataUrl(null);
    setProcessedDataUrl(null);
    setUploadedUrl(item.imageUrl);
    setFormError('');
    setModalOpen(true);
  };

  const handleFilePick = (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setFormError('Choose a PNG, JPEG, WebP, or GIF image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormError('Upload failed. Image must be smaller than 10 MB.');
      return;
    }
    setFormError('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setRawUploadDataUrl(result);
      setProcessedDataUrl(result);
      setUploadedUrl(undefined);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveBg = async () => {
    if (!rawUploadDataUrl) return;
    setBgBusy(true);
    setFormError('');
    try {
      const cleaned = await removeSolidBackgroundLocally(rawUploadDataUrl, bgTolerance);
      setProcessedDataUrl(cleaned);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Background cleanup failed.');
    } finally {
      setBgBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Enter a name for this garment.');
      return;
    }
    setSaving(true);
    try {
      let finalImageUrl = uploadedUrl;
      if (processedDataUrl) {
        const up = await apiRequest<{ url: string }>('/api/uploads', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: processedDataUrl }),
        });
        finalImageUrl = up.url;
      }

      const payload = {
        name: name.trim(),
        category,
        color: colorName.trim() || 'Neutral',
        colorHex,
        brand: brand.trim() || 'Personal Archive',
        season,
        occasion,
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        notes,
        imageUrl: finalImageUrl,
        svgKey: finalImageUrl ? undefined : svgKey,
      };

      if (editing) {
        const updated = await apiRequest<WardrobeItem>(`/api/wardrobe/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        onWardrobeChange(wardrobe.map((w) => (w.id === updated.id ? updated : w)));
        onToast(`Updated ${updated.name}`);
      } else {
        const created = await apiRequest<WardrobeItem>('/api/wardrobe', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onWardrobeChange([created, ...wardrobe]);
        onToast(`Added ${created.name} to wardrobe`);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save garment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: WardrobeItem) => {
    try {
      await apiRequest(`/api/wardrobe/${item.id}`, { method: 'DELETE' });
      onWardrobeChange(wardrobe.filter((w) => w.id !== item.id));
      onToast(`Removed ${item.name}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete item.');
    }
  };

  const distinctColors = Array.from(new Set(wardrobe.map((w) => w.color))).filter(Boolean);

  const filtered = wardrobe.filter((item) => {
    if (catFilter !== 'All' && item.category !== catFilter) return false;
    if (seasonFilter !== 'All' && item.season !== seasonFilter) return false;
    if (occasionFilter !== 'All' && item.occasion !== occasionFilter) return false;
    if (colorFilter !== 'All' && item.color !== colorFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${item.name} ${item.brand} ${item.color} ${item.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="heading-3 text-[#302923]">Digital wardrobe</h1>
          <p className="body-6 text-[#5A4F46] mt-1 tabular">
            {wardrobe.length} archived pieces ready to layer inside Outfit Composer.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm whitespace-nowrap btn-press shrink-0"
        >
          <Plus size={16} />
          <span>Add garment</span>
        </button>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4 relative">
          <MagnifyingGlass
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6C6055]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, brand, or tag"
            aria-label="Search wardrobe"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
          />
        </div>
        <select
          aria-label="Filter by category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'All' | GarmentCategory)}
          className="md:col-span-2 px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-2 text-[#302923]"
        >
          <option value="All">All types</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Filter by color"
          value={colorFilter}
          onChange={(e) => setColorFilter(e.target.value)}
          className="md:col-span-2 px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-2 text-[#302923]"
        >
          <option value="All">All colors</option>
          {distinctColors.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Filter by season"
          value={seasonFilter}
          onChange={(e) => setSeasonFilter(e.target.value as 'All' | Season)}
          className="md:col-span-2 px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-2 text-[#302923]"
        >
          <option value="All">All seasons</option>
          {SEASONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Filter by occasion"
          value={occasionFilter}
          onChange={(e) => setOccasionFilter(e.target.value as 'All' | Occasion)}
          className="md:col-span-2 px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] caption-2 text-[#302923]"
        >
          <option value="All">All occasions</option>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] text-left">
          <h2 className="heading-5 text-[#302923] mb-2">
            {wardrobe.length === 0 ? 'Your wardrobe is empty' : 'No garments match these filters'}
          </h2>
          <p className="body-6 text-[#5A4F46] mb-5 max-w-[460px]">
            {wardrobe.length === 0
              ? 'Upload clothing photos with optional local background cleanup or pick structured studio garment plates.'
              : 'Clear a filter or adjust your search phrase to see archived items.'}
          </p>
          {wardrobe.length === 0 ? (
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] button-sm btn-press"
            >
              Upload first garment
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCatFilter('All');
                setSeasonFilter('All');
                setOccasionFilter('All');
                setColorFilter('All');
              }}
              className="px-4 py-2 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] button-sm btn-press"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-3 flex flex-col"
            >
              <div className="aspect-[4/3] rounded-xl bg-[#F3EFE7] border border-[#E2DACB] p-3 flex items-center justify-center mb-3">
                <GarmentArtwork
                  svgKey={item.svgKey}
                  imageUrl={item.imageUrl}
                  colorHex={item.colorHex}
                  alt={item.name}
                />
              </div>
              <div className="px-1 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="title-3 text-[#302923] truncate">{item.name}</h3>
                  <span
                    style={{ backgroundColor: item.colorHex }}
                    title={item.color}
                    className="w-4 h-4 rounded-sm border border-[#B8AE9B] shrink-0 mt-0.5"
                  />
                </div>
                <p className="caption-5 text-[#6C6055] mb-3">
                  {item.category} · {item.season} · {item.occasion}
                </p>
                <p className="caption-5 text-[#5A4F46] mb-4 truncate">
                  {item.brand}
                  {item.tags.length > 0 ? ` · ${item.tags.slice(0, 2).join(', ')}` : ''}
                </p>

                <div className="mt-auto flex items-center gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => onSendToComposer(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-xsm btn-press"
                  >
                    <span>Style</span>
                    <ArrowRight size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={`Edit ${item.name}`}
                    className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] flex items-center justify-center btn-press"
                  >
                    <PencilSimple size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item)}
                    aria-label={`Delete ${item.name}`}
                    className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] text-[#9B3B3B] hover:bg-[#F4E6E6] flex items-center justify-center btn-press"
                  >
                    <Trash size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Garment Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit garment' : 'Add wardrobe garment'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          {formError && (
            <div className="p-3 rounded-lg border border-[#9B3B3B] bg-[#F4E6E6] text-[#7D2B2B] body-6">
              {formError}
            </div>
          )}

          {/* Upload or vector preview */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-5 aspect-square rounded-xl border border-[#D6CEBE] checker-surface p-4 flex items-center justify-center overflow-hidden">
              {processedDataUrl || uploadedUrl ? (
                <img
                  src={processedDataUrl || uploadedUrl}
                  alt="Garment upload preview"
                  className="w-full h-full object-contain"
                />
              ) : (
                <GarmentArtwork svgKey={svgKey} colorHex={colorHex} alt={name || 'Garment preview'} />
              )}
            </div>
            <div className="sm:col-span-7 space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] button-sm btn-press"
                >
                  <UploadSimple size={16} />
                  <span>Upload photo</span>
                </button>
                {(processedDataUrl || uploadedUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setRawUploadDataUrl(null);
                      setProcessedDataUrl(null);
                      setUploadedUrl(undefined);
                    }}
                    className="px-3 py-2 rounded-lg border border-[#D6CEBE] bg-[#FAF8F4] caption-4 text-[#5A4F46]"
                  >
                    Use studio plate
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFilePick(file);
                }}
                className="sr-only"
              />

              {rawUploadDataUrl && (
                <div className="p-3 rounded-xl border border-[#E2DACB] bg-[#F3EFE7] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="caption-4 text-[#302923]">Local background cleanup</span>
                    <span className="caption-5 text-[#6C6055] tabular">Tol {bgTolerance}</span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={90}
                    value={bgTolerance}
                    onChange={(e) => setBgTolerance(Number(e.target.value))}
                    className="w-full accent-[#302923]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={bgBusy}
                      onClick={() => void handleRemoveBg()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#302923] text-[#F3EFE7] caption-4 btn-press"
                    >
                      <Scissors size={14} />
                      <span>{bgBusy ? 'Processing' : 'Remove plain backdrop'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProcessedDataUrl(rawUploadDataUrl)}
                      className="caption-4 text-[#5A4F46] hover:text-[#302923]"
                    >
                      Restore original
                    </button>
                  </div>
                </div>
              )}

              {!rawUploadDataUrl && !uploadedUrl && (
                <div>
                  <p className="caption-4 text-[#5A4F46] mb-2">Choose studio garment silhouette</p>
                  <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {GARMENT_LIBRARY.map((g) => (
                      <button
                        key={g.svgKey}
                        type="button"
                        onClick={() => {
                          setSvgKey(g.svgKey);
                          setCategory(g.category);
                          if (!name) setName(g.label);
                        }}
                        title={g.label}
                        className={`p-1.5 rounded-lg border h-14 ${
                          svgKey === g.svgKey
                            ? 'border-[#8F545E] bg-[#EFE3E5]'
                            : 'border-[#E2DACB] bg-[#F3EFE7]'
                        }`}
                      >
                        <GarmentArtwork svgKey={g.svgKey} colorHex={colorHex} alt={g.label} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="title-4 text-[#302923] block mb-1.5">Garment name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Structured Wool Blazer"
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              />
            </label>
            <label className="block">
              <span className="title-4 text-[#302923] block mb-1.5">Brand or label</span>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Atelier Nord"
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              />
            </label>
            <label className="block">
              <span className="title-4 text-[#302923] block mb-1.5">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GarmentCategory)}
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="title-4 text-[#302923] block mb-1.5">Color name</span>
              <input
                type="text"
                value={colorName}
                onChange={(e) => setColorName(e.target.value)}
                placeholder="Dusty Rose"
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              />
            </label>
            <label className="block">
              <span className="title-4 text-[#302923] block mb-1.5">Season</span>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as Season)}
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              >
                {SEASONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="title-4 text-[#302923] block mb-1.5">Occasion</span>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value as Occasion)}
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              >
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <span className="title-4 text-[#302923] block mb-2">Primary color swatch</span>
            <div className="flex flex-wrap items-center gap-2">
              {CURATED_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => {
                    setColorHex(c.hex);
                    setColorName(c.name);
                  }}
                  style={{ backgroundColor: c.hex }}
                  className={`w-8 h-8 rounded-lg border ${
                    colorHex.toUpperCase() === c.hex.toUpperCase()
                      ? 'border-[#8F545E] ring-2 ring-[#8F545E]/40'
                      : 'border-[#C9BFAE]'
                  }`}
                />
              ))}
              <input
                type="color"
                aria-label="Custom garment color"
                value={colorHex}
                onChange={(e) => setColorHex(e.target.value)}
                className="w-9 h-8 rounded border border-[#C9BFAE] cursor-pointer"
              />
            </div>
          </div>

          <label className="block">
            <span className="title-4 text-[#302923] block mb-1.5">Tags (comma separated)</span>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="tailoring, linen, layering"
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
            />
          </label>

          <label className="block">
            <span className="title-4 text-[#302923] block mb-1.5">Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Fabric weight, care detail, or styling note"
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
            />
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] button-sm btn-press"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] disabled:opacity-60 button-sm btn-press"
            >
              {saving ? 'Saving' : editing ? 'Save changes' : 'Add garment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
