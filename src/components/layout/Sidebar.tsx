import React, { useEffect, useState } from 'react';
import { ScreenView, PortalPov } from '../../types';
import { api } from '../../services/api';
import { 
  LayoutDashboard, 
  AlertTriangle, 
  FileSpreadsheet, 
  Stamp, 
  FolderLock, 
  BarChart3, 
  Settings
} from 'lucide-react';

interface SidebarProps {
  currentView: ScreenView;
  onNavigate: (view: ScreenView) => void;
  currentPov?: PortalPov;
}

interface NavItem {
  id: string;
  targetView: ScreenView;
  label: string;
  icon: React.ElementType;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', targetView: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'alerts', targetView: 'alerts', label: 'AI Alerts', icon: AlertTriangle },
  { id: 'recommendations', targetView: 'workflow', label: 'Recommendations', icon: FileSpreadsheet },
  { id: 'sanctions', targetView: 'project-detail', label: 'Sanctions', icon: Stamp },
  { id: 'documents', targetView: 'verification', label: 'Documents', icon: FolderLock },
  { id: 'analytics', targetView: 'analytics', label: 'Analytics / Reports', icon: BarChart3 },
  { id: 'settings', targetView: 'admin', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, currentPov = 'admin' }) => {
  // Live open-alert count for the AI Alerts badge (hidden if backend is down)
  const [openAlerts, setOpenAlerts] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    api.getAlertTabCounts().then((counts) => {
      if (active && counts) setOpenAlerts(counts.all);
    });
    return () => {
      active = false;
    };
  }, []);

  // If Default User (viewer), remove Settings completely
  const visibleItems = currentPov === 'viewer' 
    ? NAV_ITEMS.filter(item => item.id !== 'settings') 
    : NAV_ITEMS;

  return (
    <aside className="w-64 bg-white border-r-2 border-blue-200 flex flex-col h-full shrink-0 select-none text-slate-700">
      {/* Brand Header with Blue Separator */}
      <div className="p-4 flex items-center gap-3 border-b border-blue-200 bg-white">
        <img
          src="/mplads-logo.png"
          alt="MPLADS Logo"
          className="w-10 h-10 object-contain rounded-xl border border-blue-200 p-1 shadow-xs bg-white"
        />
        <div>
          <div className="flex items-center gap-1 font-bold text-slate-900 tracking-wide text-base leading-none">
            MPLADS <span className="text-blue-600 font-extrabold">Watch</span>
          </div>
          <div className="text-[10px] text-blue-600 font-semibold tracking-wider uppercase mt-1">
            {currentPov === 'viewer' ? 'Public Transparency' : 'eSAKSHI Oversight'}
          </div>
        </div>
      </div>

      {/* Navigation List in White & Blue Boxes */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1 bg-white">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.targetView && (
            (item.id === 'dashboard' && currentView === 'dashboard') ||
            (item.id === 'alerts' && currentView === 'alerts') ||
            (item.id === 'recommendations' && currentView === 'workflow') ||
            (item.id === 'sanctions' && currentView === 'project-detail') ||
            (item.id === 'documents' && currentView === 'verification') ||
            (item.id === 'analytics' && currentView === 'analytics') ||
            (item.id === 'settings' && currentView === 'admin')
          );

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.targetView)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors border ${
                isActive
                  ? 'bg-blue-600 text-white border-blue-700 font-bold shadow-xs'
                  : 'bg-white text-slate-600 border-transparent hover:border-blue-200 hover:bg-blue-50/50 hover:text-blue-800'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.id === 'alerts' && openAlerts !== null && openAlerts > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  isActive 
                    ? 'bg-white text-blue-800 border-white' 
                    : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}>
                  {openAlerts.toLocaleString('en-IN')}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer / System Status with Blue Border Line */}
      <div className="p-3 border-t-2 border-blue-200 bg-white text-xs">
        <div className={`p-2.5 rounded-lg border flex items-center justify-between shadow-2xs ${
          currentPov === 'viewer'
            ? 'bg-emerald-50/70 border-emerald-300'
            : 'bg-blue-50/70 border-blue-200'
        }`}>
          <div>
            <div className="font-bold text-slate-900 text-[11px]">
              {currentPov === 'viewer' ? 'Default User Mode' : 'National System Status'}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {currentPov === 'viewer' ? 'View Only • All Data Open' : '100% Operational'}
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse ring-2 ring-emerald-200"></span>
        </div>
      </div>
    </aside>
  );
};
