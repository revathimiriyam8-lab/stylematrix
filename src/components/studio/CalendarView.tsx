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
      <div>
        <h1 className="heading-3 text-[#302923]">Outfit calendar</h1>
        <p className="body-6 text-[#5A4F46] mt-1">
          Assign finished outfits to dates, travel weeks, and occasions.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Monthly grid */}
        <section className="xl:col-span-8 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="heading-6 text-[#302923]">{monthLabel}</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] text-[#302923] flex items-center justify-center"
              >
                <CaretLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                className="w-9 h-9 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] text-[#302923] flex items-center justify-center"
              >
                <CaretRight size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 mb-2 text-center caption-4 text-[#6C6055]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {days.map((iso, idx) => {
              if (!iso) return <div key={`empty-${idx}`} className="h-20 sm:h-24 rounded-lg bg-transparent" />;
              const dayItems = entries.filter((e) => e.date === iso);
              const isSelected = iso === date;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setDate(iso)}
                  className={`h-20 sm:h-24 p-2 rounded-xl border text-left flex flex-col justify-between transition-colors overflow-hidden ${
                    isSelected
                      ? 'border-[#8F545E] bg-[#EFE3E5]'
                      : 'border-[#E2DACB] bg-[#F3EFE7] hover:border-[#B8AE9B]'
                  }`}
                >
                  <span className="caption-4 text-[#302923] tabular">{Number(iso.slice(8))}</span>
                  <div className="space-y-0.5 w-full">
                    {dayItems.slice(0, 2).map((entry) => {
                      const out = outfits.find((o) => o.id === entry.outfitId);
                      return (
                        <p
                          key={entry.id}
                          className={`caption-5 truncate px-1 rounded ${
                            entry.status === 'worn'
                              ? 'bg-[#E4ECE5] text-[#3B523F]'
                              : 'bg-[#302923] text-[#F3EFE7]'
                          }`}
                        >
                          {out?.title || 'Look'}
                        </p>
                      );
                    })}
                    {dayItems.length > 2 && (
                      <p className="caption-5 text-[#6C6055]">+{dayItems.length - 2} more</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Assign form & schedule list */}
        <aside className="xl:col-span-4 space-y-6">
          <form
            onSubmit={handleSchedule}
            className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-5 space-y-4"
          >
            <h2 className="title-2 text-[#302923]">Schedule an outfit</h2>
            {formError && (
              <div className="p-3 rounded-lg border border-[#9B3B3B] bg-[#F4E6E6] text-[#7D2B2B] caption-2">
                {formError}
              </div>
            )}
            <label className="block">
              <span className="caption-4 text-[#5A4F46] block mb-1">Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              />
            </label>
            <label className="block">
              <span className="caption-4 text-[#5A4F46] block mb-1">Outfit</span>
              <select
                value={outfitId}
                onChange={(e) => setOutfitId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              >
                {outfits.length === 0 ? (
                  <option value="">No outfits saved yet</option>
                ) : (
                  outfits.map((o) => (
                    <option key={o.id} value={o.id}>{o.title}</option>
                  ))
                )}
              </select>
            </label>
            <label className="block">
              <span className="caption-4 text-[#5A4F46] block mb-1">Occasion</span>
              <input
                type="text"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder="Showroom review"
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              />
            </label>
            <label className="block">
              <span className="caption-4 text-[#5A4F46] block mb-1">Location</span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Optional venue"
                className="w-full px-3 py-2 rounded-lg border border-[#C9BFAE] bg-[#FFFFFF] body-6 text-[#302923]"
              />
            </label>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm btn-press"
            >
              <Plus size={16} />
              <span>Assign look</span>
            </button>
          </form>

          <section className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-5 space-y-3">
            <h2 className="title-2 text-[#302923]">Planned dates</h2>
            {sortedEntries.length === 0 ? (
              <p className="body-6 text-[#6C6055]">No looks assigned yet.</p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {sortedEntries.map((entry, idx) => {
                  const out = outfits.find((o) => o.id === entry.outfitId);
                  return (
                    <div key={entry.id}>
                      {idx > 0 && <div className="h-px bg-[#E2DACB] mb-3" />}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="caption-4 text-[#8F545E] tabular">{entry.date} · {entry.status}</p>
                          <p className="title-4 text-[#302923] truncate">{out?.title || 'Deleted look'}</p>
                          <p className="caption-5 text-[#6C6055] truncate">{entry.occasion}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => void toggleStatus(entry)}
                            aria-label={entry.status === 'worn' ? 'Mark as planned' : 'Mark as worn'}
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                              entry.status === 'worn'
                                ? 'border-[#46614A] bg-[#E4ECE5] text-[#46614A]'
                                : 'border-[#D6CEBE] bg-[#F3EFE7] text-[#5A4F46]'
                            }`}
                          >
                            <Check size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void removeEntry(entry.id)}
                            aria-label="Delete calendar entry"
                            className="w-8 h-8 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] text-[#9B3B3B] flex items-center justify-center"
                          >
                            <Trash size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};
