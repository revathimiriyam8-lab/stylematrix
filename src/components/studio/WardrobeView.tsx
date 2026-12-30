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
