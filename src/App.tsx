import { useEffect, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { LandingPage } from './components/LandingPage';
import { CalendarView } from './components/studio/CalendarView';
import { ColorStudioView } from './components/studio/ColorStudioView';
import { DashboardView } from './components/studio/DashboardView';
import { ExportStudioView } from './components/studio/ExportStudioView';
import { LookbookView } from './components/studio/LookbookView';
import { MoodboardView } from './components/studio/MoodboardView';
import { OutfitComposerView } from './components/studio/OutfitComposerView';
import { ProfilesView } from './components/studio/ProfilesView';
import { ProjectsView } from './components/studio/ProjectsView';
import { SeasonalView } from './components/studio/SeasonalView';
import { SettingsView } from './components/studio/SettingsView';
import { StudioShell } from './components/studio/StudioShell';
import { TemplatesView } from './components/studio/TemplatesView';
import { WardrobeView } from './components/studio/WardrobeView';
import { apiRequest, setAuthToken, uid } from './lib/api';
import { triggerDownload } from './lib/exporter';
import type { OutfitRecord, StudioModule, StudioState, User, WardrobeItem } from './types';

const EMPTY_STUDIO: StudioState = {
  wardrobe: [],
  outfits: [],
  moodboards: [],
  lookbooks: [],
  palettes: [],
  calendar: [],
  profiles: [],
  projects: [],
  settings: {
    userId: '',
    autosave: true,
    showGrid: true,
    defaultSeason: 'Autumn',
    defaultCanvasBg: '#FAF8F4',
    exportFormat: 'png',
    updatedAt: '',
  },
};

export default function App() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [studio, setStudio] = useState<StudioState>(EMPTY_STUDIO);
  const [authScreen, setAuthScreen] = useState<'none' | 'login' | 'register'>('none');
  const [activeModule, setActiveModule] = useState<StudioModule>('dashboard');
  const [activeOutfitId, setActiveOutfitId] = useState<string | null>(null);
  const [starterLoading, setStarterLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const loadStudioData = async () => {
    const data = await apiRequest<StudioState>('/api/studio');
    setStudio(data);
    if (data.outfits.length > 0 && !activeOutfitId) {
      setActiveOutfitId(data.outfits[0].id);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const res = await apiRequest<{ user: User }>('/api/auth/me');
        if (!cancelled) {
          setUser(res.user);
          await loadStudioData();
        }
      } catch {
        // Signed out visitor sees the editorial landing page
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, []);
