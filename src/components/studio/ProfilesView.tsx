import React, { useState } from 'react';
import { Check, Plus, Trash } from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api';
import { CURATED_COLORS } from '../../lib/colorMath';
import { Modal } from '../Modal';
import type { Season, StyleProfileRecord } from '../../types';

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter', 'All Season'];

export const ProfilesView: React.FC<{
  profiles: StyleProfileRecord[];
  onProfilesChange: (next: StyleProfileRecord[]) => void;
  onToast: (msg: string) => void;
}> = ({ profiles, onProfilesChange, onToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [aesthetic, setAesthetic] = useState('');
  const [description, setDescription] = useState('');
  const [keywordsText, setKeywordsText] = useState('minimal, tonal, tailored');
  const [seasons, setSeasons] = useState<Season[]>(['Autumn', 'Spring']);
  const [colors, setColors] = useState<string[]>(['#F3EFE7', '#302923', '#B87983']);
  const [formError, setFormError] = useState('');

  const toggleSeason = (s: Season) => {
    setSeasons((prev) =>
      prev.includes(s) ? prev.filter((item) => item !== s) : [...prev, s],
    );
  };

  const toggleColor = (hex: string) => {
    setColors((prev) =>
      prev.includes(hex)
        ? prev.filter((item) => item !== hex)
        : prev.length >= 6
          ? prev
          : [...prev, hex],
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Enter a name for this style profile.');
      return;
    }
    try {
      const created = await apiRequest<StyleProfileRecord>('/api/profiles', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          aesthetic: aesthetic.trim(),
          description: description.trim(),
          keywords: keywordsText.split(',').map((k) => k.trim()).filter(Boolean),
          seasons: seasons.length ? seasons : ['All Season'],
          preferredColors: colors.length ? colors : ['#F3EFE7', '#302923'],
          isActive: profiles.length === 0,
        }),
      });
      onProfilesChange([created, ...profiles]);
      setModalOpen(false);
      setName('');
      setAesthetic('');
      setDescription('');
      onToast(`Created profile ${created.name}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  };

  const handleActivate = async (profile: StyleProfileRecord) => {
    try {
      const updated = await apiRequest<StyleProfileRecord>(`/api/profiles/${profile.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: true }),
      });
      onProfilesChange(
        profiles.map((p) => ({
          ...p,
          isActive: p.id === updated.id,
        })),
      );
      onToast(`Active style set to ${updated.name}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to switch profile.');
    }
  };

  const handleDelete = async (profile: StyleProfileRecord) => {
    try {
      await apiRequest(`/api/profiles/${profile.id}`, { method: 'DELETE' });
      onProfilesChange(profiles.filter((p) => p.id !== profile.id));
      onToast(`Removed ${profile.name}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to remove profile.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="heading-3 text-[#302923]">Style profiles</h1>
          <p className="body-6 text-[#5A4F46] mt-1">
            Define personal aesthetics, key themes, preferred colors, and target seasons.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm btn-press shrink-0"
        >
          <Plus size={16} />
          <span>New profile</span>
        </button>
      </div>

      {profiles.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4]">
          <h2 className="heading-5 text-[#302923] mb-2">No style profiles saved yet</h2>
          <p className="body-6 text-[#5A4F46] mb-4 max-w-[460px]">
            Create a direction card for work tailoring, travel capsules, or evening edits to guide outfits across your studio.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] button-sm btn-press"
          >
            Create first profile
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {profiles.map((prof) => (
            <article
              key={prof.id}
              className={`rounded-2xl border p-6 flex flex-col gap-4 ${
                prof.isActive
                  ? 'border-[#8F545E] bg-[#FAF8F4]'
                  : 'border-[#D6CEBE] bg-[#FAF8F4]'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="caption-4 text-[#6C6055] mb-1">
                    {prof.isActive ? 'Active direction' : 'Saved direction'} · {prof.seasons.join(', ')}
                  </p>
                  <h2 className="heading-5 text-[#302923]">{prof.name}</h2>
                  {prof.aesthetic && (
                    <p className="title-4 text-[#5A4F46] mt-1">{prof.aesthetic}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(prof)}
                  aria-label={`Delete ${prof.name}`}
                  className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] text-[#9B3B3B] hover:bg-[#F4E6E6] flex items-center justify-center shrink-0"
                >
                  <Trash size={15} />
                </button>
              </div>

              {prof.description && (
                <p className="body-6 text-[#5A4F46]">{prof.description}</p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {prof.preferredColors.map((hex, i) => (
                  <span
                    key={`${prof.id}-${i}`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                    className="w-8 h-8 rounded-lg border border-[#C9BFAE]"
                  />
                ))}
              </div>

              {prof.keywords.length > 0 && (
                <p className="caption-5 text-[#6C6055]">
                  {prof.keywords.join(' · ')}
                </p>
              )}

              <div className="pt-2 mt-auto">
                <button
                  type="button"
                  disabled={prof.isActive}
                  onClick={() => void handleActivate(prof)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg button-sm btn-press ${
                    prof.isActive
                      ? 'bg-[#EAE4D8] text-[#5A4F46] cursor-default'
                      : 'border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8]'
                  }`}
                >
                  {prof.isActive && <Check size={15} />}
                  <span>{prof.isActive ? 'Currently active' : 'Set as active'}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create style profile">
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg border border-[#9B3B3B] bg-[#F4E6E6] text-[#7D2B2B] body-6">
              {formError}
            </div>
          )}
          <label className="block">
            <span className="title-4 text-[#302923] block mb-1.5">Profile name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Warm Architectural Minimal"
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
            />
          </label>
          <label className="block">
            <span className="title-4 text-[#302923] block mb-1.5">Core aesthetic</span>
            <input
              type="text"
              value={aesthetic}
              onChange={(e) => setAesthetic(e.target.value)}
              placeholder="Structured outerwear paired with fluid linen"
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
            />
          </label>
          <label className="block">
            <span className="title-4 text-[#302923] block mb-1.5">Notes</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
            />
          </label>
          <div>
            <span className="title-4 text-[#302923] block mb-2">Target seasons</span>
            <div className="flex flex-wrap gap-2">
              {SEASONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSeason(s)}
                  className={`px-3 py-1.5 rounded-lg caption-4 ${
                    seasons.includes(s) ? 'bg-[#302923] text-[#F3EFE7]' : 'bg-[#EAE4D8] text-[#5A4F46]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="title-4 text-[#302923] block mb-2">Preferred palette (up to 6)</span>
            <div className="flex flex-wrap gap-2">
              {CURATED_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => toggleColor(c.hex)}
                  style={{ backgroundColor: c.hex }}
                  className={`w-8 h-8 rounded-lg border ${
                    colors.includes(c.hex)
                      ? 'border-[#8F545E] ring-2 ring-[#8F545E]/40'
                      : 'border-[#C9BFAE]'
                  }`}
                />
              ))}
            </div>
          </div>
          <label className="block">
            <span className="title-4 text-[#302923] block mb-1.5">Keywords (comma separated)</span>
            <input
              type="text"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
            />
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] button-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] button-sm btn-press"
            >
              Save profile
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
