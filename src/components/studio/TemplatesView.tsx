import React, { useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api';
import { GarmentArtwork } from '../../lib/garments';
import { FASHION_TEMPLATES, FashionTemplate, instantiateTemplate } from '../../lib/templates';
import type { OutfitRecord } from '../../types';

const STYLE_FILTERS = ['All', 'Minimal', 'Streetwear', 'Casual', 'Formal', 'Vintage', 'Experimental'] as const;

export const TemplatesView: React.FC<{
  outfits: OutfitRecord[];
  onCreated: (outfit: OutfitRecord) => void;
  onToast: (msg: string) => void;
}> = ({ outfits, onCreated, onToast }) => {
  const [filter, setFilter] = useState<string>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = FASHION_TEMPLATES.filter((t) => filter === 'All' || t.style === filter);

  const handleUseTemplate = async (tpl: FashionTemplate) => {
    setBusyId(tpl.id);
    try {
      const created = await apiRequest<OutfitRecord>('/api/outfits', {
        method: 'POST',
        body: JSON.stringify({
          title: `${tpl.name} ${outfits.length + 1}`,
          season: tpl.season,
          occasion: tpl.occasion,
          templateId: tpl.id,
          canvasBg: tpl.canvasBg,
          notes: tpl.description,
          items: instantiateTemplate(tpl),
          paletteColors: tpl.palette,
          tags: [tpl.style.toLowerCase(), tpl.season.toLowerCase()],
        }),
      });
      onCreated(created);
      onToast(`Opened ${tpl.name} in Outfit Composer`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to instantiate template.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-3 text-[#302923]">Fashion templates</h1>
        <p className="body-6 text-[#5A4F46] mt-1">
          Start with composed proportions for streetwear, casual, formal, minimal, vintage, and experimental edits.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 bg-[#EAE4D8] rounded-xl w-fit">
        {STYLE_FILTERS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3.5 py-2 rounded-lg button-sm whitespace-nowrap transition-colors ${
              filter === st ? 'bg-[#FAF8F4] text-[#302923]' : 'text-[#5A4F46] hover:text-[#302923]'
            }`}
          >
            {st}
          </button>
        ))}
