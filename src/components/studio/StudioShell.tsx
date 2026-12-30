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
