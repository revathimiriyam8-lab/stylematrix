import React, { useMemo, useState } from 'react';
import { Plus, Trash, ArrowRight } from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api';
import {
  colorDistance,
  CURATED_COLORS,
  generateHarmonyPalette,
  getContrastText,
  HarmonyMode,
} from '../../lib/colorMath';
import { GarmentArtwork } from '../../lib/garments';
import type { ColorPaletteRecord, WardrobeItem } from '../../types';

const HARMONIES: HarmonyMode[] = [
  'Editorial Neutral',
  'Monochrome',
  'Analogous',
  'Complementary',
  'Triadic',
];

export const ColorStudioView: React.FC<{
  palettes: ColorPaletteRecord[];
  wardrobe: WardrobeItem[];
  onPalettesChange: (next: ColorPaletteRecord[]) => void;
  onSendToComposer: (item: WardrobeItem) => void;
  onToast: (msg: string) => void;
}> = ({ palettes, wardrobe, onPalettesChange, onSendToComposer, onToast }) => {
  const [baseHex, setBaseHex] = useState('#B87983');
  const [harmonyMode, setHarmonyMode] = useState<HarmonyMode>('Editorial Neutral');
  const [paletteName, setPaletteName] = useState('Dusty Rose Study');
  const [mood, setMood] = useState('Calm editorial');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const generated = useMemo(
    () => generateHarmonyPalette(baseHex, harmonyMode),
    [baseHex, harmonyMode],
  );

  // Find wardrobe pieces that harmonize closely with the generated palette
  const matchedPieces = useMemo(() => {
    if (wardrobe.length === 0) return [];
    return wardrobe
      .map((item) => {
        const bestDist = Math.min(
          ...generated.map((c) => colorDistance(item.colorHex, c.hex)),
        );
        return { item, bestDist };
      })
      .sort((a, b) => a.bestDist - b.bestDist)
      .slice(0, 6);
  }, [wardrobe, generated]);

  const handleSavePalette = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await apiRequest<ColorPaletteRecord>('/api/palettes', {
        method: 'POST',
        body: JSON.stringify({
          name: paletteName.trim() || 'Untitled Palette',
          mood: mood.trim(),
          harmonyType: harmonyMode,
          colors: generated,
          notes: notes.trim(),
        }),
      });
      onPalettesChange([created, ...palettes]);
      setNotes('');
      onToast(`Saved palette ${created.name}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save palette.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await apiRequest(`/api/palettes/${id}`, { method: 'DELETE' });
      onPalettesChange(palettes.filter((p) => p.id !== id));
      onToast(`Removed ${name}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to remove palette.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="heading-3 text-[#302923]">Color matching studio</h1>
        <p className="body-6 text-[#5A4F46] mt-1">
          Build balanced palettes from any anchor shade and surface garments that align inside your wardrobe.
        </p>
      </div>

      {/* Live Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSavePalette}
          className="lg:col-span-5 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-6 space-y-5"
        >
          <div className="space-y-2">
            <label className="title-4 text-[#302923] block">Anchor color</label>
            <div className="flex flex-wrap items-center gap-2">
              {CURATED_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => setBaseHex(c.hex)}
                  style={{ backgroundColor: c.hex }}
                  className={`w-8 h-8 rounded-lg border ${
                    baseHex.toUpperCase() === c.hex.toUpperCase()
                      ? 'border-[#8F545E] ring-2 ring-[#8F545E]/40'
                      : 'border-[#C9BFAE]'
                  }`}
                />
              ))}
              <input
                type="color"
                aria-label="Pick custom anchor color"
                value={baseHex}
                onChange={(e) => setBaseHex(e.target.value)}
                className="w-9 h-8 rounded border border-[#C9BFAE] cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="title-4 text-[#302923] block">Harmony system</span>
            <div className="flex flex-wrap gap-1.5">
              {HARMONIES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setHarmonyMode(mode)}
                  className={`px-3 py-1.5 rounded-lg caption-4 transition-colors ${
                    harmonyMode === mode
                      ? 'bg-[#302923] text-[#F3EFE7]'
                      : 'bg-[#EAE4D8] text-[#5A4F46] hover:text-[#302923]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="caption-4 text-[#5A4F46] block mb-1">Palette name</span>
              <input
                type="text"
                value={paletteName}
                onChange={(e) => setPaletteName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              />
            </label>
            <label className="block">
              <span className="caption-4 text-[#5A4F46] block mb-1">Mood</span>
              <input
                type="text"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                placeholder="Soft tailoring"
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              />
            </label>
          </div>

          <label className="block">
            <span className="caption-4 text-[#5A4F46] block mb-1">Pairing note</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Suggest fabrics or silhouettes that carry this palette well"
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] disabled:opacity-60 button-sm btn-press"
          >
            <Plus size={16} />
            <span>{saving ? 'Saving' : 'Save color palette'}</span>
          </button>
        </form>

        {/* Live Swatch Preview & Matching Wardrobe Pieces */}
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {generated.map((swatch, idx) => {
              const fg = getContrastText(swatch.hex);
              return (
                <div
                  key={`${swatch.hex}-${idx}`}
                  style={{ backgroundColor: swatch.hex, color: fg }}
                  className="h-44 rounded-2xl border border-[#D6CEBE] p-4 flex flex-col justify-between"
                >
                  <span className="caption-4 opacity-85">{swatch.role}</span>
                  <div>
                    <p className="title-4">{swatch.name}</p>
                    <p className="caption-5 tabular opacity-80">{swatch.hex}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="title-2 text-[#302923]">Matching wardrobe pieces</h2>
              <span className="caption-5 text-[#6C6055]">Closest tonal matches</span>
            </div>

            {matchedPieces.length === 0 ? (
              <p className="body-6 text-[#6C6055]">
                Add pieces to your Digital Wardrobe to preview automatic color pairings here.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {matchedPieces.map(({ item }) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSendToComposer(item)}
                    className="p-2.5 rounded-xl border border-[#E2DACB] bg-[#F3EFE7] hover:border-[#8F545E] text-left transition-colors"
                  >
                    <div className="h-20 mb-2 flex items-center justify-center">
                      <GarmentArtwork
                        svgKey={item.svgKey}
                        imageUrl={item.imageUrl}
                        colorHex={item.colorHex}
                        alt={item.name}
                      />
                    </div>
                    <p className="caption-4 text-[#302923] truncate">{item.name}</p>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <span className="caption-5 text-[#6C6055] truncate">{item.color}</span>
                      <ArrowRight size={12} className="text-[#5A4F46] shrink-0" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Saved Palettes */}
      <section className="space-y-4">
        <h2 className="heading-5 text-[#302923]">Saved palettes</h2>
        {palettes.length === 0 ? (
          <div className="p-8 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4]">
            <p className="body-6 text-[#5A4F46]">
              No saved palettes yet. Use the color harmony builder above to store reusable seasonal palettes.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {palettes.map((pal) => (
              <article
                key={pal.id}
                className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-4 flex flex-col"
              >
                <div className="grid grid-cols-4 gap-1.5 mb-3">
                  {pal.colors.slice(0, 4).map((c, idx) => (
                    <div
                      key={`${pal.id}-${idx}`}
                      style={{ backgroundColor: c.hex }}
                      title={`${c.name} ${c.hex}`}
                      className="h-16 rounded-lg border border-[#D6CEBE]"
                    />
                  ))}
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="title-3 text-[#302923]">{pal.name}</h3>
                    <p className="caption-5 text-[#6C6055]">
                      {pal.harmonyType}
                      {pal.mood ? ` · ${pal.mood}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${pal.name}`}
                    onClick={() => void handleDelete(pal.id, pal.name)}
                    className="w-8 h-8 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] text-[#9B3B3B] hover:bg-[#F4E6E6] flex items-center justify-center"
                  >
                    <Trash size={14} />
                  </button>
                </div>
                {pal.notes && (
                  <p className="caption-5 text-[#5A4F46] mt-2">{pal.notes}</p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
