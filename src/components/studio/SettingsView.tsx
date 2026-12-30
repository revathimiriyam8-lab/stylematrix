import React, { useState } from 'react';
import { Database, SignOut } from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api';
import { STUDIO_CANVAS_BACKGROUNDS } from '../../lib/colorMath';
import type { Season, User, UserSettings } from '../../types';

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter', 'All Season'];

export const SettingsView: React.FC<{
  user: User;
  settings: UserSettings;
  onUserChange: (u: User) => void;
  onSettingsChange: (s: UserSettings) => void;
  onDownloadBackup: () => Promise<void>;
  onLogout: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({
  user,
  settings,
  onUserChange,
  onSettingsChange,
  onDownloadBackup,
  onLogout,
  onToast,
}) => {
  const [name, setName] = useState(user.name);
  const [studioTitle, setStudioTitle] = useState(user.studioTitle);
  const [bio, setBio] = useState(user.bio);

  const [autosave, setAutosave] = useState(settings.autosave);
  const [showGrid, setShowGrid] = useState(settings.showGrid);
  const [defaultSeason, setDefaultSeason] = useState<Season>(settings.defaultSeason);
  const [defaultCanvasBg, setDefaultCanvasBg] = useState(settings.defaultCanvasBg);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, studioTitle, bio }),
      });
      onUserChange(res.user);
      onToast('Saved profile settings');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  };

  const saveStudioPrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await apiRequest<UserSettings>('/api/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          autosave,
          showGrid,
          defaultSeason,
          defaultCanvasBg,
        }),
      });
      onSettingsChange(updated);
      onToast('Saved studio preferences');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save preferences.');
    }
  };

  return (
    <div className="space-y-8 max-w-[860px]">
      <div>
        <h1 className="heading-3 text-[#302923]">Profile and settings</h1>
        <p className="body-6 text-[#5A4F46] mt-1">
          Manage your studio details, canvas defaults, and local JSON archive backup.
        </p>
      </div>

      <form
        onSubmit={saveProfile}
        className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-6 space-y-4"
      >
        <h2 className="heading-6 text-[#302923]">Account profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="title-4 text-[#302923] block mb-1.5">Full name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
            />
          </label>
          <label className="block">
            <span className="title-4 text-[#302923] block mb-1.5">Studio name</span>
            <input
              type="text"
              value={studioTitle}
              onChange={(e) => setStudioTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
            />
          </label>
        </div>
        <label className="block">
          <span className="title-4 text-[#302923] block mb-1.5">Email address</span>
          <input
            type="email"
            value={user.email}
            disabled
            className="w-full px-3 py-2 rounded-lg border border-[#E2DACB] bg-[#EAE4D8] body-6 text-[#5A4F46]"
          />
        </label>
        <label className="block">
          <span className="title-4 text-[#302923] block mb-1.5">Short bio</span>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
          />
        </label>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm btn-press"
        >
          Save profile
        </button>
      </form>

      <form
        onSubmit={saveStudioPrefs}
        className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-6 space-y-5"
      >
        <h2 className="heading-6 text-[#302923]">Composer defaults</h2>
        <div className="flex flex-col gap-3">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="title-4 text-[#302923]">Autosave changes</p>
              <p className="caption-5 text-[#6C6055]">Persist outfit edits shortly after each change.</p>
            </div>
            <input
              type="checkbox"
              checked={autosave}
              onChange={(e) => setAutosave(e.target.checked)}
              className="w-5 h-5 accent-[#302923]"
            />
          </label>
          <div className="h-px bg-[#E2DACB]" />
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="title-4 text-[#302923]">Show canvas alignment grid</p>
              <p className="caption-5 text-[#6C6055]">Display faint guide lines inside Outfit Composer.</p>
            </div>
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(e) => setShowGrid(e.target.checked)}
              className="w-5 h-5 accent-[#302923]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="title-4 text-[#302923] block mb-1.5">Default season</span>
            <select
              value={defaultSeason}
              onChange={(e) => setDefaultSeason(e.target.value as Season)}
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
            >
              {SEASONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <div>
            <span className="title-4 text-[#302923] block mb-2">Default canvas surface</span>
            <div className="flex gap-2">
              {STUDIO_CANVAS_BACKGROUNDS.map((bg) => (
                <button
                  key={bg.hex}
                  type="button"
                  title={bg.label}
                  onClick={() => setDefaultCanvasBg(bg.hex)}
                  style={{ backgroundColor: bg.hex }}
                  className={`w-8 h-8 rounded-lg border ${
                    defaultCanvasBg === bg.hex
                      ? 'border-[#8F545E] ring-2 ring-[#8F545E]/40'
                      : 'border-[#C9BFAE]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm btn-press"
        >
          Save preferences
        </button>
      </form>

      <section className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="title-2 text-[#302923]">Archive and session</h2>
          <p className="caption-5 text-[#6C6055] mt-1">
            Download a JSON backup of your studio or sign out from this browser session.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void onDownloadBackup()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] button-sm btn-press"
          >
            <Database size={16} />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#9B3B3B] bg-[#F4E6E6] text-[#7D2B2B] button-sm btn-press"
          >
            <SignOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </section>
    </div>
  );
};
