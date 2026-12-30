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
