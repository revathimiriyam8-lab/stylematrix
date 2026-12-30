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
