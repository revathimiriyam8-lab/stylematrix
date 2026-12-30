import React, { useState } from 'react';
import { DownloadSimple, FilePdf, FilePng, Database } from '@phosphor-icons/react';
import {
  exportLookbookPdf,
  exportMoodboardPng,
  exportOutfitPdf,
  exportOutfitPng,
} from '../../lib/exporter';
import type { LookbookRecord, MoodboardRecord, OutfitRecord } from '../../types';

export const ExportStudioView: React.FC<{
  outfits: OutfitRecord[];
  moodboards: MoodboardRecord[];
  lookbooks: LookbookRecord[];
  onDownloadBackup: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ outfits, moodboards, lookbooks, onDownloadBackup, onToast }) => {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const runExport = async (key: string, fn: () => Promise<void>, label: string) => {
    setBusyKey(key);
    try {
      await fn();
      onToast(`Exported ${label}`);
    } catch {
      onToast(`Export failed for ${label}`);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="heading-3 text-[#302923]">Export studio</h1>
          <p className="body-6 text-[#5A4F46] mt-1">
            Download outfit boards as PNG or PDF, multi page lookbooks as PDF, or a local JSON archive backup.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void runExport('backup', onDownloadBackup, 'JSON backup')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#302923] text-[#F3EFE7] hover:bg-[#423931] button-sm whitespace-nowrap btn-press shrink-0"
        >
          <Database size={16} />
          <span>{busyKey === 'backup' ? 'Preparing backup' : 'Download JSON backup'}</span>
        </button>
      </div>

      {/* Outfits export */}
      <section className="space-y-3">
        <h2 className="heading-5 text-[#302923]">Outfits</h2>
        {outfits.length === 0 ? (
          <div className="p-6 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] body-6 text-[#5A4F46]">
            No saved outfits available to export yet.
          </div>
        ) : (
          <div className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-4 space-y-3">
            {outfits.map((outfit, idx) => (
              <div key={outfit.id}>
                {idx > 0 && <div className="h-px bg-[#E2DACB] mb-3" />}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="title-3 text-[#302923]">{outfit.title}</p>
                    <p className="caption-5 text-[#6C6055]">
                      {outfit.season} · {outfit.occasion} · {outfit.items.length} pieces
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyKey === `opng-${outfit.id}`}
                      onClick={() =>
                        void runExport(`opng-${outfit.id}`, () => exportOutfitPng(outfit), `${outfit.title} PNG`)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] button-sm btn-press"
                    >
                      <FilePng size={16} />
                      <span>PNG</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `opdf-${outfit.id}`}
                      onClick={() =>
                        void runExport(`opdf-${outfit.id}`, () => exportOutfitPdf(outfit), `${outfit.title} PDF`)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] button-sm btn-press"
                    >
                      <FilePdf size={16} />
                      <span>PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Moodboards export */}
      <section className="space-y-3">
        <h2 className="heading-5 text-[#302923]">Style boards</h2>
        {moodboards.length === 0 ? (
          <div className="p-6 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] body-6 text-[#5A4F46]">
            No style boards created yet.
          </div>
        ) : (
          <div className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-4 space-y-3">
            {moodboards.map((board, idx) => (
              <div key={board.id}>
                {idx > 0 && <div className="h-px bg-[#E2DACB] mb-3" />}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="title-3 text-[#302923]">{board.title}</p>
                    <p className="caption-5 text-[#6C6055]">
                      {board.season} · {board.elements.length} pinned elements
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey === `mb-${board.id}`}
                    onClick={() =>
                      void runExport(`mb-${board.id}`, () => exportMoodboardPng(board), `${board.title} PNG`)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] button-sm btn-press"
                  >
                    <DownloadSimple size={16} />
                    <span>Export PNG</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Lookbooks export */}
      <section className="space-y-3">
        <h2 className="heading-5 text-[#302923]">Editorial lookbooks</h2>
        {lookbooks.length === 0 ? (
          <div className="p-6 rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] body-6 text-[#5A4F46]">
            No lookbooks created yet.
          </div>
        ) : (
          <div className="rounded-2xl border border-[#D6CEBE] bg-[#FAF8F4] p-4 space-y-3">
            {lookbooks.map((book, idx) => (
              <div key={book.id}>
                {idx > 0 && <div className="h-px bg-[#E2DACB] mb-3" />}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="title-3 text-[#302923]">{book.title}</p>
                    <p className="caption-5 text-[#6C6055]">
                      {book.season} · {book.pages.length} editorial pages
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey === `lb-${book.id}`}
                    onClick={() =>
                      void runExport(`lb-${book.id}`, () => exportLookbookPdf(book, outfits), `${book.title} PDF`)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#B8AE9B] bg-[#F3EFE7] text-[#302923] hover:bg-[#EAE4D8] button-sm btn-press"
                  >
                    <FilePdf size={16} />
                    <span>Export PDF</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
