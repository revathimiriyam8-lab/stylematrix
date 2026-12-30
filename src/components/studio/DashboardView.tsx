import React from 'react';
import {
  ArrowRight,
  Plus,
  Dress,
  Stack,
  Swatches,
  BookOpen,
  CalendarBlank,
  FolderSimple,
  DownloadSimple,
} from '@phosphor-icons/react';
import { GarmentArtwork } from '../../lib/garments';
import type { OutfitRecord, StudioModule, StudioState, User } from '../../types';

export const DashboardView: React.FC<{
  user: User;
  studio: StudioState;
  onNavigate: (mod: StudioModule) => void;
  onEditOutfit: (outfit: OutfitRecord) => void;
  onCreateOutfit: () => void;
  onLoadStarter: () => Promise<void>;
  starterLoading: boolean;
}> = ({
  user,
  studio,
  onNavigate,
  onEditOutfit,
  onCreateOutfit,
  onLoadStarter,
  starterLoading,
}) => {
  const isEmpty =
    studio.wardrobe.length === 0 &&
    studio.outfits.length === 0 &&
    studio.moodboards.length === 0;

  const activeProfile = studio.profiles.find((p) => p.isActive) || studio.profiles[0];
  const recentOutfits = studio.outfits.slice(0, 4);
  const upcoming = [...studio.calendar]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  const metrics = [
    { label: 'Wardrobe pieces', value: studio.wardrobe.length, target: 'wardrobe' as StudioModule },
    { label: 'Saved outfits', value: studio.outfits.length, target: 'composer' as StudioModule },
    { label: 'Style boards', value: studio.moodboards.length, target: 'moodboards' as StudioModule },
    { label: 'Lookbooks', value: studio.lookbooks.length, target: 'lookbooks' as StudioModule },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="max-w-[680px]">
          <p className="caption-4 text-[#6C6055] mb-1">
            {user.studioTitle || 'Personal studio'}
          </p>
          <h1 className="heading-3 text-[#302923]">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
          <p className="body-6 text-[#5A4F46] mt-2">
            {activeProfile
              ? `Active direction: ${activeProfile.name}. ${activeProfile.aesthetic}`
              : 'Organize garments, compose layered outfits, and prepare seasonal lookbooks.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('wardrobe')}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#B8AE9B] bg-[#FAF8F4] text-[#302923] hover:bg-[#EAE4D8] button-sm whitespace-nowrap btn-press"
          >
            <Dress size={16} />
            <span>Add garment</span>
          </button>
          <button
            type="button"
            onClick={onCreateOutfit}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm whitespace-nowrap btn-press"
          >
            <Plus size={16} />
            <span>Compose outfit</span>
          </button>
        </div>
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <button
            key={m.label}
            type="button"
            onClick={() => onNavigate(m.target)}
            className="p-5 rounded-xl bg-[#FAF8F4] border border-[#D6CEBE] hover:border-[#8F545E] text-left transition-colors duration-300"
          >
            <p className="heading-3 text-[#302923] tabular mb-1">{m.value}</p>
            <p className="caption-2 text-[#5A4F46]">{m.label}</p>
          </button>
        ))}
      </div>

      {isEmpty ? (
        <section className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="heading-4 text-[#302923]">Your studio table is clear</h2>
            <p className="body-3 text-[#5A4F46] max-w-[540px]">
              Upload your own garment photographs inside Digital Wardrobe, start from one of six styling templates, or load our editable neutral starter capsule to explore every module immediately.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onLoadStarter}
                disabled={starterLoading}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] disabled:opacity-60 button-sm btn-press"
              >
                <span>{starterLoading ? 'Loading capsule' : 'Load starter capsule'}</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('templates')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] button-sm btn-press"
              >
                <span>Browse templates</span>
              </button>
            </div>
          </div>
          <div className="lg:col-span-5 rounded-xl overflow-hidden border border-[#D6CEBE] aspect-[4/3]">
            <img
              src="/src/assets/images/hero_atelier_flatlay_1798433171592.jpg"
              alt="Flatlay editorial styling composition"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Recent Outfits */}
          <section className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="heading-6 text-[#302923]">Recent outfits</h2>
              <button
                type="button"
                onClick={() => onNavigate('composer')}
                className="inline-flex items-center gap-1.5 caption-1 text-[#5A4F46] hover:text-[#302923]"
              >
                <span>Open composer</span>
                <ArrowRight size={14} />
              </button>
            </div>

            {recentOutfits.length === 0 ? (
              <div className="p-8 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] text-left">
                <p className="title-3 text-[#302923] mb-1">No outfits saved yet</p>
                <p className="body-6 text-[#5A4F46] mb-4">
                  Arrange pieces from your wardrobe on the layered Outfit Composer canvas.
                </p>
                <button
                  type="button"
                  onClick={onCreateOutfit}
                  className="px-3 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] button-sm btn-press"
                >
                  Create first outfit
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
