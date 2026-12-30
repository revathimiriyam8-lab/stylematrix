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
