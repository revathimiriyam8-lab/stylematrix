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
                {recentOutfits.map((outfit) => (
                  <button
                    key={outfit.id}
                    type="button"
                    onClick={() => onEditOutfit(outfit)}
                    className="group p-3 rounded-2xl bg-[#FAF8F4] border border-[#D6CEBE] hover:border-[#8F545E] text-left transition-colors duration-300 flex flex-col"
                  >
                    <div
                      style={{ backgroundColor: outfit.canvasBg || '#F3EFE7' }}
                      className="relative w-full aspect-[6/5] rounded-xl overflow-hidden border border-[#E2DACB] mb-3"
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
                    <div className="px-1 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="title-3 text-[#302923] truncate group-hover:text-[#8F545E] transition-colors">
                          {outfit.title}
                        </p>
                        <p className="caption-5 text-[#6C6055] mt-0.5">
                          {outfit.season} · {outfit.occasion} · {outfit.items.length} pieces
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 pt-1">
                        {outfit.paletteColors.slice(0, 3).map((hex, idx) => (
                          <span
                            key={`${outfit.id}-${idx}`}
                            style={{ backgroundColor: hex }}
                            className="w-3.5 h-3.5 rounded-sm border border-[#C9BFAE]"
                          />
                        ))}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Right column: Calendar & Projects */}
          <aside className="lg:col-span-4 space-y-6">
            <section className="p-6 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="title-2 text-[#302923]">Upcoming schedule</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('calendar')}
                  className="caption-4 text-[#5A4F46] hover:text-[#302923]"
                >
                  Calendar
                </button>
              </div>
              {upcoming.length === 0 ? (
                <p className="body-6 text-[#6C6055]">
                  No looks scheduled yet. Assign an outfit to a date inside Outfit Calendar.
                </p>
              ) : (
                <div className="space-y-4">
                  {upcoming.map((entry, idx) => {
                    const outfit = studio.outfits.find((o) => o.id === entry.outfitId);
                    return (
                      <div key={entry.id}>
                        {idx > 0 && <div className="h-px bg-[#E2DACB] mb-4" />}
                        <p className="caption-4 text-[#8F545E] tabular">{entry.date}</p>
                        <p className="title-4 text-[#302923] mt-0.5">
                          {outfit?.title || 'Removed outfit'}
                        </p>
                        <p className="caption-5 text-[#6C6055]">
                          {entry.occasion}
                          {entry.location ? ` · ${entry.location}` : ''}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="p-6 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="title-2 text-[#302923]">Creative projects</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="caption-4 text-[#5A4F46] hover:text-[#302923]"
                >
                  Library
                </button>
              </div>
              {studio.projects.length === 0 ? (
                <p className="body-6 text-[#6C6055]">
                  Group seasonal outfits, boards, and lookbooks into named projects.
                </p>
              ) : (
                <div className="space-y-3">
                  {studio.projects.slice(0, 3).map((proj, idx) => (
                    <div key={proj.id}>
                      {idx > 0 && <div className="h-px bg-[#E2DACB] mb-3" />}
                      <p className="title-4 text-[#302923]">{proj.title}</p>
                      <p className="caption-5 text-[#6C6055]">
                        {proj.season} · {proj.status} · {proj.outfitIds.length} looks
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      )}

      {/* Quick Workspace Links */}
      <section className="space-y-4">
        <div className="h-px bg-[#D6CEBE]" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { id: 'composer' as StudioModule, label: 'Outfit Composer', icon: Stack },
            { id: 'wardrobe' as StudioModule, label: 'Wardrobe', icon: Dress },
            { id: 'moodboards' as StudioModule, label: 'Style Boards', icon: Swatches },
            { id: 'lookbooks' as StudioModule, label: 'Lookbooks', icon: BookOpen },
            { id: 'calendar' as StudioModule, label: 'Calendar', icon: CalendarBlank },
            { id: 'exports' as StudioModule, label: 'Export Studio', icon: DownloadSimple },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="p-4 rounded-xl bg-[#EAE4D8] hover:bg-[#E2DACB] text-[#302923] flex flex-col gap-2 text-left transition-colors duration-300"
              >
                <Icon size={18} weight="regular" />
                <span className="title-4 whitespace-nowrap truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
        {studio.wardrobe.length > 0 && (
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="inline-flex items-center gap-2 caption-4 text-[#5A4F46] hover:text-[#302923]"
          >
            <FolderSimple size={15} />
            <span>Organize everything inside Project Library</span>
          </button>
        )}
      </section>
    </div>
  );
};
