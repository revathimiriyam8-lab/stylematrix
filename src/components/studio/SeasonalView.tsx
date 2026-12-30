import React, { useState } from 'react';
import { GarmentArtwork } from '../../lib/garments';
import type { Occasion, OutfitRecord, Season, WardrobeItem } from '../../types';

const SEASONS: Array<'All' | Season> = ['All', 'Spring', 'Summer', 'Autumn', 'Winter', 'All Season'];
const OCCASIONS: Array<'All' | Occasion> = ['All', 'Casual', 'Work', 'Formal', 'Evening', 'Travel', 'Editorial'];

export const SeasonalView: React.FC<{
  outfits: OutfitRecord[];
  wardrobe: WardrobeItem[];
  onEditOutfit: (outfit: OutfitRecord) => void;
}> = ({ outfits, wardrobe, onEditOutfit }) => {
  const [season, setSeason] = useState<'All' | Season>('Autumn');
  const [occasion, setOccasion] = useState<'All' | Occasion>('All');

  const matchingOutfits = outfits.filter((o) => {
    if (season !== 'All' && o.season !== season) return false;
    if (occasion !== 'All' && o.occasion !== occasion) return false;
    return true;
  });

  const matchingWardrobe = wardrobe.filter((w) => {
    if (season !== 'All' && w.season !== season && w.season !== 'All Season') return false;
    if (occasion !== 'All' && w.occasion !== occasion) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="heading-3 text-[#302923]">Seasonal collections</h1>
        <p className="body-6 text-[#5A4F46] mt-1">
          Organize spring, summer, autumn, winter, and occasion focused looks across your archive.
        </p>
      </div>

      {/* Season selector tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5 p-1 bg-[#EAE4D8] rounded-xl">
          {SEASONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeason(s)}
              className={`px-3.5 py-2 rounded-lg button-sm whitespace-nowrap transition-colors ${
                season === s
                  ? 'bg-[#FAF8F4] text-[#302923]'
                  : 'text-[#5A4F46] hover:text-[#302923]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter collection by occasion"
          value={occasion}
          onChange={(e) => setOccasion(e.target.value as 'All' | Occasion)}
          className="px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FAF8F4] caption-1 text-[#302923]"
        >
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>
              {o === 'All' ? 'All occasions' : o}
            </option>
          ))}
        </select>
      </div>

      {/* Matching outfits */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="heading-5 text-[#302923]">Outfits</h2>
          <span className="caption-4 text-[#6C6055] tabular">{matchingOutfits.length} saved</span>
        </div>
        {matchingOutfits.length === 0 ? (
          <div className="p-8 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4]">
            <p className="body-6 text-[#5A4F46]">
              No outfits tagged for this season and occasion yet. Save a look inside Outfit Composer or switch filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {matchingOutfits.map((outfit) => (
              <button
                key={outfit.id}
                type="button"
                onClick={() => onEditOutfit(outfit)}
                className="p-3 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] hover:border-[#8F545E] text-left transition-colors"
              >
                <div
                  style={{ backgroundColor: outfit.canvasBg || '#F3EFE7' }}
                  className="relative aspect-[6/5] rounded-xl border border-[#E2DACB] overflow-hidden mb-3"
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
                <p className="title-3 text-[#302923] truncate">{outfit.title}</p>
                <p className="caption-5 text-[#6C6055] mt-0.5">
                  {outfit.season} · {outfit.occasion} · {outfit.items.length} pieces
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="h-px bg-[#D6CEBE]" />

      {/* Matching wardrobe pieces */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="heading-5 text-[#302923]">Supporting wardrobe pieces</h2>
          <span className="caption-4 text-[#6C6055] tabular">{matchingWardrobe.length} pieces</span>
        </div>
        {matchingWardrobe.length === 0 ? (
          <p className="body-6 text-[#6C6055]">No garments match this seasonal filter.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {matchingWardrobe.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl border border-[#D6CEBE] bg-[#FAF8F4]"
              >
                <div className="h-24 mb-2 flex items-center justify-center">
                  <GarmentArtwork
                    svgKey={item.svgKey}
                    imageUrl={item.imageUrl}
                    colorHex={item.colorHex}
                    alt={item.name}
                  />
                </div>
                <p className="caption-4 text-[#302923] truncate">{item.name}</p>
                <p className="caption-5 text-[#6C6055] truncate">{item.category}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
