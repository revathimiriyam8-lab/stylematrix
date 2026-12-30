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
