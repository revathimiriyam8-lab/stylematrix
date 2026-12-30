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
