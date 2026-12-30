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
