import React, { useState } from 'react';
import { Copy, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api';
import { Modal } from '../Modal';
import type {
  LookbookRecord,
  MoodboardRecord,
  OutfitRecord,
  ProjectRecord,
  Season,
} from '../../types';

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter', 'All Season'];
const STATUSES: ProjectRecord['status'][] = ['Draft', 'In Progress', 'Ready', 'Archived'];

export const ProjectsView: React.FC<{
  projects: ProjectRecord[];
  outfits: OutfitRecord[];
  moodboards: MoodboardRecord[];
  lookbooks: LookbookRecord[];
  onProjectsChange: (next: ProjectRecord[]) => void;
  onToast: (msg: string) => void;
}> = ({ projects, outfits, moodboards, lookbooks, onProjectsChange, onToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectRecord | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [season, setSeason] = useState<Season>('Autumn');
  const [status, setStatus] = useState<ProjectRecord['status']>('Draft');
  const [outfitIds, setOutfitIds] = useState<string[]>([]);
  const [moodboardIds, setMoodboardIds] = useState<string[]>([]);
  const [lookbookIds, setLookbookIds] = useState<string[]>([]);
  const [formError, setFormError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setSeason('Autumn');
    setStatus('In Progress');
    setOutfitIds([]);
    setMoodboardIds([]);
    setLookbookIds([]);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (p: ProjectRecord) => {
    setEditing(p);
    setTitle(p.title);
    setDescription(p.description);
    setSeason(p.season);
    setStatus(p.status);
    setOutfitIds(p.outfitIds);
    setMoodboardIds(p.moodboardIds);
    setLookbookIds(p.lookbookIds);
    setFormError('');
    setModalOpen(true);
  };

  const toggle = (list: string[], id: string, setter: (n: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim()) {
      setFormError('Enter a project title.');
      return;
    }
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        season,
        status,
        outfitIds,
        moodboardIds,
        lookbookIds,
      };
      if (editing) {
        const updated = await apiRequest<ProjectRecord>(`/api/projects/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        onProjectsChange(projects.map((p) => (p.id === updated.id ? updated : p)));
        onToast(`Updated ${updated.title}`);
      } else {
        const created = await apiRequest<ProjectRecord>('/api/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onProjectsChange([created, ...projects]);
        onToast(`Created ${created.title}`);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save project.');
    }
  };

  const handleDuplicate = async (p: ProjectRecord) => {
    try {
      const copy = await apiRequest<ProjectRecord>(`/api/projects/${p.id}/duplicate`, {
        method: 'POST',
      });
      onProjectsChange([copy, ...projects]);
      onToast(`Duplicated ${p.title}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to duplicate project.');
    }
  };

  const handleDelete = async (p: ProjectRecord) => {
    try {
      await apiRequest(`/api/projects/${p.id}`, { method: 'DELETE' });
      onProjectsChange(projects.filter((item) => item.id !== p.id));
      onToast(`Removed ${p.title}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete project.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="heading-3 text-[#302923]">Project library</h1>
          <p className="body-6 text-[#5A4F46] mt-1">
            Save, rename, duplicate, and organize styling briefs across outfits, boards, and lookbooks.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm btn-press shrink-0"
        >
          <Plus size={16} />
          <span>New project</span>
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4]">
          <h2 className="heading-5 text-[#302923] mb-2">No styling projects yet</h2>
          <p className="body-6 text-[#5A4F46] mb-4 max-w-[460px]">
            Bundle seasonal outfits, inspiration boards, and press lookbooks into organized client or personal folders.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-[#302923] text-[#F3EFE7] button-sm btn-press"
          >
            Create first project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((p) => (
            <article
              key={p.id}
              className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-5 flex flex-col gap-3"
            >
              <div>
                <p className="caption-5 text-[#6C6055] mb-1">
                  {p.season} · {p.status}
                </p>
                <h2 className="heading-6 text-[#302923]">{p.title}</h2>
