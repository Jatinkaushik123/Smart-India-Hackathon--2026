import React, { useState, useEffect } from 'react';
import { Search, Bell, ChevronDown, ShieldCheck, UserCheck, Eye, Database } from 'lucide-react';
import { ScreenView, PortalPov } from '../../types';
import { api } from '../../services/api';

interface HeaderProps {
  onSearch?: (query: string) => void;
  onNavigate?: (view: ScreenView) => void;
  title?: string;
  subtitle?: string;
  currentPov?: PortalPov;
  onTogglePov?: (pov: PortalPov) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onSearch,
  onNavigate,
  currentPov = 'admin',
  onTogglePov
}) => {
  const [selectedFY, setSelectedFY] = useState('FY 2024 - 25');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [backendStatus, setBackendStatus] = useState<{ live: boolean; checking: boolean }>({
    live: false,
    checking: true,
  });

  useEffect(() => {
    let mounted = true;
    api.checkHealth().then((res) => {
      if (mounted) {
        setBackendStatus({ live: res.live, checking: false });
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Profile data according to active POV
  const profileInfo = currentPov === 'admin'
    ? {
        name: 'Rakesh Sharma',
        role: 'MoSPI (CNA Admin)',
        email: 'rakesh.sharma@gov.in',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
        badge: 'Central Nodal Agency (Full Access)',
        icon: ShieldCheck,
      }
    : currentPov === 'user'
    ? {
        name: 'Suresh Patel',
        role: 'District Authority (Reviewer)',
        email: 'suresh.patel@jaipur.nic.in',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
        badge: 'District Authority (Reviewer)',
        icon: UserCheck,
      }
    : {
        name: 'Priya Sharma',
        role: 'Default User (View Only)',
        email: 'priya.sharma@mplads-public.in',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
        badge: 'Default User (Pure View Access)',
        icon: Eye,
      };

  const IconComponent = profileInfo.icon;

  return (
    <header className="bg-white border-b-2 border-blue-200 sticky top-0 z-20 px-6 py-2.5 flex items-center justify-between">
      {/* Search Bar with Blue Border */}
      <div className="flex items-center gap-4 flex-1 max-w-xl">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-blue-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by project, MP, district, work ID..."
            onChange={(e) => onSearch?.(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-blue-200 focus:border-blue-500 hover:border-blue-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 transition shadow-2xs"
          />
        </div>

        {/* Live Backend Indicator Badge */}
        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border transition shrink-0 whitespace-nowrap shadow-2xs">
          {backendStatus.live ? (
            <span className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <Database className="w-3 h-3 text-emerald-600" />
              <span>FastAPI Connected • 44.4k Works</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              <span>Demo Mode (Local Data)</span>
            </span>
          )}
        </div>
      </div>

      {/* Right Controls with Blue Lines */}
      <div className="flex items-center gap-3">
        {/* Global POV Switcher Chip */}
        <div className="flex items-center bg-blue-50/80 p-0.5 rounded-lg border border-blue-200 text-[11px] font-bold shadow-2xs">
          <button
            onClick={() => onTogglePov?.('admin')}
            className={`px-2 py-1 rounded-md transition ${
              currentPov === 'admin'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-blue-700'
            }`}
            title="Switch portal view to Admin (CNA Full Access)"
          >
            Admin POV
          </button>
          <button
            onClick={() => onTogglePov?.('user')}
            className={`px-2 py-1 rounded-md transition ${
              currentPov === 'user'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-blue-700'
            }`}
            title="Switch portal view to District Authority (Reviewer)"
          >
            DA Reviewer
          </button>
          <button
            onClick={() => onTogglePov?.('viewer')}
            className={`px-2 py-1 rounded-md transition ${
              currentPov === 'viewer'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-blue-700'
            }`}
            title="Switch portal view to Default User (View Only - No Edit)"
          >
            Default User (View Only)
          </button>
        </div>

        {/* Financial Year Selector with Blue Border */}
        <div className="relative hidden md:block">
          <select
            value={selectedFY}
            onChange={(e) => setSelectedFY(e.target.value)}
            className="appearance-none bg-white border border-blue-200 text-slate-700 text-xs font-semibold py-1.5 pl-3 pr-8 rounded-lg cursor-pointer hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 shadow-2xs"
          >
            <option>FY 2024 - 25</option>
            <option>FY 2023 - 24</option>
            <option>FY 2022 - 23</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-blue-500 absolute right-2.5 top-1/2 transform -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Notifications Bell with Blue Border */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-slate-600 hover:text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 rounded-lg relative transition shadow-2xs"
            title="Notifications"
          >
            <Bell className="w-4 h-4 text-blue-600" />
            <span className="w-2 h-2 rounded-full bg-blue-600 absolute top-1.5 right-1.5 ring-2 ring-white"></span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white border-2 border-blue-300 rounded-xl shadow-xl z-40 p-3 text-xs animate-in fade-in">
              <div className="flex items-center justify-between pb-2 border-b border-blue-200 font-semibold text-slate-800">
                <span className="text-blue-900 font-bold">Recent Notifications</span>
                <span className="text-[10px] text-blue-600 cursor-pointer hover:underline font-bold">Mark all read</span>
              </div>
              <div className="py-2 space-y-2 text-slate-600">
                <div className="p-2 rounded-lg bg-blue-50/60 border border-blue-200">
                  <div className="font-bold text-blue-900 text-[11px]">High Risk Anomaly Flagged</div>
                  <div className="text-[11px] text-slate-700">Community Hall (Jaipur) cost estimate is 2.5x regional benchmark.</div>
                </div>
                <div className="p-2 rounded-lg bg-blue-50/60 border border-blue-200">
                  <div className="font-bold text-blue-900 text-[11px]">Audit Pending</div>
                  <div className="text-[11px] text-slate-700">12 works in Bhopal assigned to single agency.</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill with Blue Border */}
        <div className="relative">
          <div
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg bg-white hover:bg-blue-50 cursor-pointer transition border border-blue-200 hover:border-blue-400 shadow-2xs"
          >
            <img
              src={profileInfo.avatar}
              alt={profileInfo.name}
              className="w-7 h-7 rounded-full object-cover border border-blue-300"
            />
            <div className="text-left hidden sm:block leading-tight">
              <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                {profileInfo.name}
                <IconComponent className={`w-3.5 h-3.5 ${
                  currentPov === 'admin' ? 'text-purple-600' : currentPov === 'viewer' ? 'text-emerald-600' : 'text-blue-600'
                }`} />
              </div>
              <div className="text-[10px] font-semibold text-blue-600">
                {profileInfo.role}
              </div>
            </div>
            <ChevronDown className="w-3 h-3 text-blue-500" />
          </div>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-white border-2 border-blue-300 rounded-xl shadow-xl z-40 p-2 text-xs">
              <div className="px-3 py-2 border-b border-blue-100 text-slate-600">
                <p className="font-bold text-slate-800 flex items-center gap-1.5">
                  <span>{profileInfo.name}</span>
                  {currentPov === 'viewer' && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                      View Only
                    </span>
                  )}
                </p>
                <p className="text-[10px] text-blue-600 font-mono">{profileInfo.email}</p>
                <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-bold border ${
                  currentPov === 'admin' 
                    ? 'bg-purple-50 text-purple-700 border-purple-200' 
                    : currentPov === 'viewer'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}>
                  {profileInfo.badge}
                </span>
              </div>

              {/* In-menu quick POV toggle */}
              <div className="p-2 border-b border-blue-100">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Switch Portal Persona:
                </div>
                <div className="grid grid-cols-1 gap-1 font-bold text-[11px]">
                  <button
                    onClick={() => { onTogglePov?.('admin'); setShowProfileMenu(false); }}
                    className={`py-1 px-2 rounded-md border text-left transition flex items-center justify-between ${
                      currentPov === 'admin'
                        ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                        : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
                    }`}
                  >
                    <span>🛡️ Rakesh Sharma (CNA Admin)</span>
                    <span className="text-[9px] opacity-80">Full Access</span>
                  </button>
                  <button
                    onClick={() => { onTogglePov?.('user'); setShowProfileMenu(false); }}
                    className={`py-1 px-2 rounded-md border text-left transition flex items-center justify-between ${
                      currentPov === 'user'
                        ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                        : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
                    }`}
                  >
                    <span>📋 Suresh Patel (District Authority)</span>
                    <span className="text-[9px] opacity-80">Reviewer</span>
                  </button>
                  <button
                    onClick={() => { onTogglePov?.('viewer'); setShowProfileMenu(false); }}
                    className={`py-1 px-2 rounded-md border text-left transition flex items-center justify-between ${
                      currentPov === 'viewer'
                        ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                        : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
                    }`}
                  >
                    <span>👁️ Priya Sharma (Default User)</span>
                    <span className="text-[9px] opacity-80">View Only</span>
                  </button>
                </div>
              </div>

              <button
                onClick={() => { setShowProfileMenu(false); onNavigate?.('admin'); }}
                className="w-full text-left px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-blue-700 rounded-lg text-xs transition font-medium"
              >
                Role & Access Settings
              </button>
              <button
                onClick={() => { setShowProfileMenu(false); onNavigate?.('login'); }}
                className="w-full text-left px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg text-xs font-bold border-t border-blue-100 mt-1 transition"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
