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

  const handleAuthSuccess = async (authenticatedUser: User) => {
    setUser(authenticatedUser);
    setAuthScreen('none');
    setActiveModule('dashboard');
    try {
      const data = await apiRequest<StudioState>('/api/studio');
      setStudio(data);
      setActiveOutfitId(data.outfits[0]?.id || null);
      showToast(`Signed in as ${authenticatedUser.name.split(' ')[0]}`);
    } catch {
      showToast('Signed in, but studio records could not load.');
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setUser(null);
    setStudio(EMPTY_STUDIO);
    setActiveOutfitId(null);
    setAuthScreen('none');
    showToast('Signed out of StyleMatrix');
  };

  const handleLoadStarter = async () => {
    setStarterLoading(true);
    try {
      await apiRequest('/api/starter/load', { method: 'POST' });
      const data = await apiRequest<StudioState>('/api/studio');
      setStudio(data);
      setActiveOutfitId(data.outfits[0]?.id || null);
      showToast('Loaded editorial starter capsule');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load starter capsule.');
    } finally {
      setStarterLoading(false);
    }
  };

  const handleSendGarmentToComposer = async (item: WardrobeItem) => {
    const newLayer = {
      id: uid('lyr'),
      wardrobeId: item.id,
      name: item.name,
      category: item.category,
      colorHex: item.colorHex,
      svgKey: item.svgKey,
      imageUrl: item.imageUrl,
      x: 210,
      y: 130,
      width: 210,
      height: 250,
      rotation: 0,
      zIndex: 1,
      opacity: 1,
    };

    try {
      const created = await apiRequest<OutfitRecord>('/api/outfits', {
        method: 'POST',
        body: JSON.stringify({
          title: `${item.name} Look`,
          season: item.season,
          occasion: item.occasion,
          canvasBg: studio.settings.defaultCanvasBg || '#FAF8F4',
          notes: `Built around ${item.name}.`,
          items: [newLayer],
          paletteColors: [item.colorHex],
          tags: item.tags,
        }),
      });
      setStudio((prev) => ({ ...prev, outfits: [created, ...prev.outfits] }));
      setActiveOutfitId(created.id);
      setActiveModule('composer');
      showToast(`Started look with ${item.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not open composer.');
    }
  };

  const handleDownloadBackup = async () => {
    const data = await apiRequest<Record<string, unknown>>('/api/export/backup');
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
