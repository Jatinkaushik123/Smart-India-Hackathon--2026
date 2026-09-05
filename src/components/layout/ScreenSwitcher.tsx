import React from 'react';
import { ScreenView, PortalPov } from '../../types';
import { 
  Home, 
  LogIn, 
  LayoutDashboard, 
  GitFork, 
  FileSearch, 
  FileCheck, 
  AlertTriangle, 
  BarChart3, 
  Settings
} from 'lucide-react';

interface ScreenSwitcherProps {
  currentView: ScreenView;
  onSelectView: (view: ScreenView) => void;
  currentPov?: PortalPov;
}

interface ScreenItem {
  id: ScreenView;
  number: number;
  label: string;
  icon: React.ElementType;
}

const SCREENS: ScreenItem[] = [
  { id: 'landing', number: 1, label: 'Landing Page', icon: Home },
  { id: 'login', number: 2, label: 'Login Page', icon: LogIn },
  { id: 'dashboard', number: 3, label: 'Dashboard', icon: LayoutDashboard },
  { id: 'workflow', number: 4, label: 'Work Lifecycle', icon: GitFork },
  { id: 'project-detail', number: 5, label: 'Project Detail', icon: FileSearch },
  { id: 'verification', number: 6, label: 'Doc & Geo Verify', icon: FileCheck },
  { id: 'alerts', number: 7, label: 'AI Alerts', icon: AlertTriangle },
  { id: 'analytics', number: 8, label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'admin', number: 9, label: 'Admin / Settings', icon: Settings },
];

export const ScreenSwitcher: React.FC<ScreenSwitcherProps> = ({
  currentView,
  onSelectView,
  currentPov = 'admin'
}) => {
  // If Default User (viewer), Screen 9 Admin / Settings is hidden
  const visibleScreens = currentPov === 'viewer'
    ? SCREENS.filter(s => s.id !== 'admin')
    : SCREENS;

  return (
    <div className="w-full bg-white border-b-2 border-blue-500 text-slate-700 z-50 shrink-0 sticky top-0 shadow-xs select-none">
      <div className="max-w-full px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto">
        {/* Left Brand Badge */}
        <div className="flex items-center gap-2.5 pr-4 border-r border-blue-300 shrink-0">
          <img src="/mplads-logo.png" alt="MPLADS Logo" className="w-7 h-7 object-contain rounded-full border border-blue-300 p-0.5" />
          <div>
            <div className="text-xs font-bold tracking-tight text-blue-900 leading-none">
              MPLADS <span className="text-blue-600">WATCH</span>
            </div>
            <div className="text-[9px] font-semibold text-blue-500 tracking-wider uppercase mt-0.5">
              Portal Switcher
            </div>
          </div>
        </div>

        {/* 1-9 Screen Navigation Buttons separated by blue line boxes */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-none flex-1">
          {visibleScreens.map((s) => {
            const Icon = s.icon;
            const isActive = currentView === s.id;
            return (
              <button
                key={s.id}
                onClick={() => onSelectView(s.id)}
                title={`Press ${s.number} or click to view ${s.label}`}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 shrink-0 border ${
                  isActive
                    ? 'bg-blue-600 text-white font-bold border-blue-700 shadow-sm'
                    : 'bg-white text-slate-700 border-blue-200 hover:border-blue-500 hover:bg-blue-50/70 hover:text-blue-800'
                }`}
              >
                <span className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold ${
                  isActive ? 'bg-white/25 text-white' : 'bg-blue-100 text-blue-800 border border-blue-300'
                }`}>
                  {s.number}
                </span>
                <Icon className="w-3.5 h-3.5" />
                <span className="text-xs">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Shortcuts Note */}
        <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-blue-300 shrink-0 text-[11px] text-blue-700 font-medium">
          <span className="px-2 py-0.5 rounded border border-blue-200 bg-blue-50">
            {currentPov === 'viewer' ? 'Keys 1 - 8 (View Only)' : 'Keys 1 - 9'}
          </span>
        </div>
      </div>
    </div>
  );
};
