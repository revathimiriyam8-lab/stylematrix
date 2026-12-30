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
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visible.map((tpl) => (
          <article
            key={tpl.id}
            className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-4 flex flex-col"
          >
            <div
              style={{ backgroundColor: tpl.canvasBg }}
              className="relative aspect-[6/5] rounded-xl border border-[#E2DACB] overflow-hidden mb-4"
            >
              {tpl.layers.map((layer, idx) => (
                <div
                  key={`${tpl.id}-${idx}`}
                  style={{
                    position: 'absolute',
                    left: `${(layer.x / 640) * 100}%`,
                    top: `${(layer.y / 520) * 100}%`,
                    width: `${(layer.width / 640) * 100}%`,
                    height: `${(layer.height / 520) * 100}%`,
                    transform: `rotate(${layer.rotation || 0}deg)`,
                    zIndex: layer.zIndex,
                    opacity: layer.opacity,
                  }}
                >
                  <GarmentArtwork
                    svgKey={layer.svgKey}
                    colorHex={layer.colorHex}
                    alt={layer.name}
                  />
                </div>
              ))}
            </div>

            <div className="flex items-start justify-between gap-2 mb-1">
              <h2 className="title-2 text-[#302923]">{tpl.name}</h2>
              <div className="flex gap-1 pt-1 shrink-0">
                {tpl.palette.map((hex) => (
                  <span
                    key={hex}
                    style={{ backgroundColor: hex }}
                    className="w-3.5 h-3.5 rounded-sm border border-[#C9BFAE]"
                  />
                ))}
              </div>
            </div>
            <p className="caption-5 text-[#6C6055] mb-2">
              {tpl.style} · {tpl.season} · {tpl.occasion}
            </p>
            <p className="body-6 text-[#5A4F46] mb-5">{tpl.description}</p>

            <button
              type="button"
              disabled={busyId === tpl.id}
              onClick={() => void handleUseTemplate(tpl)}
              className="mt-auto inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] disabled:opacity-60 button-sm btn-press"
            >
              <span>{busyId === tpl.id ? 'Creating look' : 'Open in composer'}</span>
              <ArrowRight size={15} />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
};
