import React, { useMemo, useState } from 'react';
import { CaretLeft, CaretRight, Check, Plus, Trash } from '@phosphor-icons/react';
import { apiRequest } from '../../lib/api';
import type { CalendarEntryRecord, OutfitRecord } from '../../types';

export const CalendarView: React.FC<{
  entries: CalendarEntryRecord[];
  outfits: OutfitRecord[];
  onEntriesChange: (next: CalendarEntryRecord[]) => void;
  onToast: (msg: string) => void;
}> = ({ entries, outfits, onEntriesChange, onToast }) => {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [outfitId, setOutfitId] = useState(outfits[0]?.id || '');
  const [occasion, setOccasion] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const days = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<string | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const m = String(month + 1).padStart(2, '0');
      const day = String(d).padStart(2, '0');
      cells.push(`${year}-${m}-${day}`);
    }
    return cells;
  }, [year, month]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!date) {
      setFormError('Select a date.');
      return;
    }
    if (!outfitId) {
      setFormError('Save an outfit in Outfit Composer before scheduling.');
      return;
    }
    try {
      const created = await apiRequest<CalendarEntryRecord>('/api/calendar', {
        method: 'POST',
        body: JSON.stringify({
          date,
          outfitId,
          occasion: occasion.trim() || 'Planned look',
          location: location.trim(),
          notes: notes.trim(),
        }),
      });
      onEntriesChange([created, ...entries]);
      setOccasion('');
      setLocation('');
      setNotes('');
      onToast(`Scheduled look for ${created.date}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save calendar entry.');
    }
  };

  const toggleStatus = async (entry: CalendarEntryRecord) => {
    const nextStatus = entry.status === 'worn' ? 'planned' : 'worn';
    try {
      const updated = await apiRequest<CalendarEntryRecord>(`/api/calendar/${entry.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      onEntriesChange(entries.map((e) => (e.id === updated.id ? updated : e)));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update entry.');
    }
  };

  const removeEntry = async (id: string) => {
    try {
      await apiRequest(`/api/calendar/${id}`, { method: 'DELETE' });
      onEntriesChange(entries.filter((e) => e.id !== id));
      onToast('Removed scheduled look');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to remove entry.');
    }
  };

  const sortedEntries = [...entries].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6">
