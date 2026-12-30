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
