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
