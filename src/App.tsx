import React, { useState, useEffect } from 'react';
import { ScreenView, PortalPov } from './types';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { ScreenSwitcher } from './components/layout/ScreenSwitcher';
import { api } from './services/api';

// 9 Dedicated Screen Views
import { LandingView } from './views/LandingView';
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { WorkflowView } from './views/WorkflowView';
import { ProjectDetailView } from './views/ProjectDetailView';
import { VerificationView } from './views/VerificationView';
import { AlertsView } from './views/AlertsView';
import { AnalyticsView } from './views/AnalyticsView';
import { AdminSettingsView } from './views/AdminSettingsView';

export function App() {
  const [currentView, setCurrentView] = useState<ScreenView>('landing');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('proj-1');
  const [currentPov, setCurrentPov] = useState<PortalPov>('admin');
  const [headerSearch, setHeaderSearch] = useState<string>('');

  // Point the default Project Detail screen at the dataset's riskiest real
  // work once the backend responds, so screen 5 shows live data not demo data.
  useEffect(() => {
    let active = true;
    api.getOverview().then((data) => {
      if (active && data?.top_risky?.length) {
        setSelectedProjectId((prev) =>
          prev === 'proj-1' ? `bw-${data.top_risky![0].id}` : prev
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Block viewer from accessing admin view
  useEffect(() => {
    if (currentPov === 'viewer' && currentView === 'admin') {
      setCurrentView('dashboard');
    }
  }, [currentPov, currentView]);

  // Keyboard shortcut listener: Press 1-9 to jump to any screen instantly
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      const screenMap: Record<string, ScreenView> = {
        '1': 'landing',
        '2': 'login',
        '3': 'dashboard',
        '4': 'workflow',
        '5': 'project-detail',
        '6': 'verification',
        '7': 'alerts',
        '8': 'analytics',
        '9': 'admin',
      };

      if (screenMap[e.key]) {
        if (currentPov === 'viewer' && screenMap[e.key] === 'admin') {
          return;
        }
        setCurrentView(screenMap[e.key]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPov]);

  const handleSelectProject = (id: string) => {
    setSelectedProjectId(id);
    setCurrentView('project-detail');
  };

  const isStandalonePage = currentView === 'landing' || currentView === 'login';

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-white text-slate-900 font-sans selection:bg-blue-600 selection:text-white">
      {/* Fixed top switcher bar across the top of the website */}
      <ScreenSwitcher
        currentView={currentView}
        onSelectView={(view) => setCurrentView(view)}
        currentPov={currentPov}
      />

      {isStandalonePage ? (
        // Full view scrollable container for Landing Page & Login Page
        <div className="flex-1 overflow-y-auto w-full bg-white">
          {currentView === 'landing' && (
            <LandingView onNavigate={(view) => setCurrentView(view)} />
          )}
          {currentView === 'login' && (
            <LoginView
              onNavigate={(view) => setCurrentView(view)}
              onLoginSuccess={() => setCurrentView('dashboard')}
            />
          )}
        </div>
      ) : (
        // Enterprise Command Center Layout with Sidebar & Header
        <div className="flex-1 flex overflow-hidden min-h-0 w-full bg-white">
          {/* White Sidebar with Blue Border */}
          <Sidebar
            currentView={currentView}
            onNavigate={(view) => setCurrentView(view)}
            currentPov={currentPov}
          />

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-white">
            <Header
              onNavigate={(view) => setCurrentView(view)}
              currentPov={currentPov}
              onTogglePov={(pov) => setCurrentPov(pov)}
              onSearch={(query) => {
                setHeaderSearch(query);
                if (query.trim()) {
                  setCurrentView('alerts');
                }
              }}
            />

            <main className="flex-1 pb-16 pt-2">
              {currentView === 'dashboard' && (
                <DashboardView
                  onNavigate={(view) => setCurrentView(view)}
                  onSelectProject={handleSelectProject}
                  currentPov={currentPov}
                />
              )}

              {currentView === 'workflow' && (
                <WorkflowView onNavigate={(view) => setCurrentView(view)} />
              )}

              {currentView === 'project-detail' && (
                <ProjectDetailView
                  projectId={selectedProjectId}
                  onNavigate={(view) => setCurrentView(view)}
                />
              )}

              {currentView === 'verification' && (
                <VerificationView
                  onNavigate={(view) => setCurrentView(view)}
                  currentPov={currentPov}
                />
              )}

              {currentView === 'alerts' && (
                <AlertsView
                  onNavigate={(view) => setCurrentView(view)}
                  onSelectProject={handleSelectProject}
                  currentPov={currentPov}
                  initialSearch={headerSearch}
                />
              )}

              {currentView === 'analytics' && (
                <AnalyticsView
                  onNavigate={(view) => setCurrentView(view)}
                  onSelectProject={handleSelectProject}
                />
              )}

              {currentView === 'admin' && (
                <AdminSettingsView
                  onNavigate={(view) => setCurrentView(view)}
                  portalPov={currentPov}
                  onTogglePov={(pov) => setCurrentPov(pov)}
                />
              )}
            </main>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
