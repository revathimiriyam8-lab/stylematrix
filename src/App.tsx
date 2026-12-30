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
    triggerDownload(url, 'stylematrix-backup.json');
    URL.revokeObjectURL(url);
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#F3EFE7] flex items-center justify-center p-6">
        <div className="w-full max-w-[360px] space-y-3">
          <div className="h-5 w-32 rounded bg-[#E2DACB]" />
          <div className="h-3 w-full rounded bg-[#EAE4D8]" />
          <div className="h-3 w-4/5 rounded bg-[#EAE4D8]" />
        </div>
      </div>
    );
  }

  if (!user) {
    if (authScreen !== 'none') {
      return (
        <AuthScreen
          initialMode={authScreen}
          onSuccess={handleAuthSuccess}
          onBack={() => setAuthScreen('none')}
        />
      );
    }
    return <LandingPage onOpenAuth={(mode) => setAuthScreen(mode)} />;
  }

  return (
    <StudioShell
      user={user}
      activeModule={activeModule}
      onSelectModule={setActiveModule}
      onLogout={handleLogout}
      toastMessage={toastMessage}
    >
      {activeModule === 'dashboard' && (
        <DashboardView
          user={user}
          studio={studio}
          onNavigate={setActiveModule}
          onEditOutfit={(outfit) => {
            setActiveOutfitId(outfit.id);
            setActiveModule('composer');
          }}
          onCreateOutfit={() => {
            setActiveOutfitId(null);
            setActiveModule('composer');
          }}
          onLoadStarter={handleLoadStarter}
          starterLoading={starterLoading}
        />
      )}

      {activeModule === 'composer' && (
        <OutfitComposerView
          wardrobe={studio.wardrobe}
          outfits={studio.outfits}
          activeOutfitId={activeOutfitId}
          settings={studio.settings}
          onSelectOutfit={setActiveOutfitId}
          onOutfitsChange={(outfits) => setStudio((prev) => ({ ...prev, outfits }))}
          onToast={showToast}
        />
      )}

      {activeModule === 'wardrobe' && (
        <WardrobeView
          wardrobe={studio.wardrobe}
          onWardrobeChange={(wardrobe) => setStudio((prev) => ({ ...prev, wardrobe }))}
          onSendToComposer={handleSendGarmentToComposer}
          onToast={showToast}
        />
      )}

      {activeModule === 'moodboards' && (
        <MoodboardView
          moodboards={studio.moodboards}
          wardrobe={studio.wardrobe}
          onMoodboardsChange={(moodboards) => setStudio((prev) => ({ ...prev, moodboards }))}
          onToast={showToast}
        />
      )}

      {activeModule === 'colors' && (
        <ColorStudioView
          palettes={studio.palettes}
          wardrobe={studio.wardrobe}
          onPalettesChange={(palettes) => setStudio((prev) => ({ ...prev, palettes }))}
          onSendToComposer={handleSendGarmentToComposer}
          onToast={showToast}
        />
      )}

      {activeModule === 'lookbooks' && (
        <LookbookView
          lookbooks={studio.lookbooks}
          outfits={studio.outfits}
          onLookbooksChange={(lookbooks) => setStudio((prev) => ({ ...prev, lookbooks }))}
          onToast={showToast}
        />
      )}

      {activeModule === 'profiles' && (
        <ProfilesView
          profiles={studio.profiles}
          onProfilesChange={(profiles) => setStudio((prev) => ({ ...prev, profiles }))}
          onToast={showToast}
        />
      )}

      {activeModule === 'seasons' && (
        <SeasonalView
          outfits={studio.outfits}
          wardrobe={studio.wardrobe}
          onEditOutfit={(outfit) => {
            setActiveOutfitId(outfit.id);
            setActiveModule('composer');
          }}
        />
      )}

      {activeModule === 'calendar' && (
        <CalendarView
          entries={studio.calendar}
          outfits={studio.outfits}
          onEntriesChange={(calendar) => setStudio((prev) => ({ ...prev, calendar }))}
          onToast={showToast}
        />
      )}

      {activeModule === 'templates' && (
        <TemplatesView
          outfits={studio.outfits}
          onCreated={(created) => {
            setStudio((prev) => ({ ...prev, outfits: [created, ...prev.outfits] }));
            setActiveOutfitId(created.id);
            setActiveModule('composer');
          }}
          onToast={showToast}
        />
      )}

      {activeModule === 'exports' && (
        <ExportStudioView
          outfits={studio.outfits}
          moodboards={studio.moodboards}
          lookbooks={studio.lookbooks}
          onDownloadBackup={handleDownloadBackup}
          onToast={showToast}
        />
      )}

      {activeModule === 'projects' && (
        <ProjectsView
          projects={studio.projects}
          outfits={studio.outfits}
          moodboards={studio.moodboards}
          lookbooks={studio.lookbooks}
          onProjectsChange={(projects) => setStudio((prev) => ({ ...prev, projects }))}
          onToast={showToast}
        />
      )}

      {activeModule === 'settings' && (
        <SettingsView
          user={user}
          settings={studio.settings}
          onUserChange={setUser}
          onSettingsChange={(settings) => setStudio((prev) => ({ ...prev, settings }))}
          onDownloadBackup={handleDownloadBackup}
          onLogout={handleLogout}
          onToast={showToast}
        />
      )}
    </StudioShell>
  );
}
