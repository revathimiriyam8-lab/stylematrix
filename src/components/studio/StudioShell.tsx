import React, { useState } from 'react';
import {
  House,
  Stack,
  Dress,
  Swatches,
  Palette,
  BookOpen,
  UserCircle,
  SunHorizon,
  CalendarBlank,
  SquaresFour,
  DownloadSimple,
  FolderSimple,
  Gear,
  SignOut,
  List,
  X,
} from '@phosphor-icons/react';
import type { StudioModule, User } from '../../types';

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{ id: StudioModule; label: string; icon: React.ComponentType<{ size?: number; weight?: 'regular' | 'fill' }> }>;
}> = [
  {
    label: 'Create',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: House },
      { id: 'composer', label: 'Outfit Composer', icon: Stack },
      { id: 'wardrobe', label: 'Digital Wardrobe', icon: Dress },
      { id: 'moodboards', label: 'Style Board', icon: Swatches },
      { id: 'colors', label: 'Color Studio', icon: Palette },
    ],
  },
  {
    label: 'Curate',
    items: [
      { id: 'lookbooks', label: 'Lookbooks', icon: BookOpen },
      { id: 'seasons', label: 'Seasons', icon: SunHorizon },
      { id: 'calendar', label: 'Calendar', icon: CalendarBlank },
      { id: 'templates', label: 'Templates', icon: SquaresFour },
      { id: 'profiles', label: 'Style Profiles', icon: UserCircle },
    ],
  },
  {
    label: 'Manage',
    items: [
      { id: 'projects', label: 'Projects', icon: FolderSimple },
      { id: 'exports', label: 'Export Studio', icon: DownloadSimple },
      { id: 'settings', label: 'Settings', icon: Gear },
    ],
  },
];

export const StudioShell: React.FC<{
  user: User;
  activeModule: StudioModule;
  onSelectModule: (m: StudioModule) => void;
  onLogout: () => Promise<void>;
  toastMessage: string | null;
  children: React.ReactNode;
}> = ({ user, activeModule, onSelectModule, onLogout, toastMessage, children }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full p-5">
      <div className="mb-6">
        <button
          type="button"
          onClick={() => {
            onSelectModule('dashboard');
            setDrawerOpen(false);
          }}
          className="heading-6 text-[#302923] whitespace-nowrap"
        >
          StyleMatrix
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto pr-1" aria-label="Studio navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="caption-5 text-[#6C6055] px-2.5 mb-2">{group.label}</p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      onSelectModule(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg title-4 whitespace-nowrap transition-colors duration-300 ${
                      active
                        ? 'bg-[#302923] text-[#F3EFE7]'
                        : 'text-[#5A4F46] hover:bg-[#EAE4D8] hover:text-[#302923]'
                    }`}
                  >
                    <Icon size={17} weight={active ? 'fill' : 'regular'} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="pt-4">
        <div className="h-px bg-[#D6CEBE] mb-4" />
        <div className="px-2 mb-3">
          <p className="title-4 text-[#302923] truncate">{user.name}</p>
          <p className="caption-5 text-[#6C6055] truncate">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void onLogout()}
          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg caption-1 text-[#5A4F46] hover:bg-[#EAE4D8] hover:text-[#302923] transition-colors"
        >
          <SignOut size={16} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3EFE7] text-[#302923] flex">
      <a href="#studio-main" className="skip-link">
        Skip to workspace
      </a>

      {/* Desktop persistent rail */}
      <aside className="hidden lg:block w-60 shrink-0 bg-[#FAF8F4] border-r border-[#D6CEBE] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile top bar */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#D6CEBE] flex items-center justify-between">
          <span className="heading-6 text-[#302923]">StyleMatrix</span>
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label={drawerOpen ? 'Close navigation' : 'Open navigation'}
            className="w-10 h-10 rounded-lg border border-[#D6CEBE] bg-[#F3EFE7] flex items-center justify-center"
          >
            {drawerOpen ? <X size={18} /> : <List size={18} />}
          </button>
        </header>

        {/* Mobile full height drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#302923]/40 backdrop-blur-sm"
              onClick={() => setDrawerOpen(false)}
            />
            <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[#FAF8F4] border-r border-[#D6CEBE]">
              {renderSidebarContent()}
            </aside>
          </div>
        )}

        <main id="studio-main" className="flex-1 p-5 sm:p-8 lg:p-10 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Calm toast notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[#302923] text-[#F3EFE7] border border-[#4D433A] title-4"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};
