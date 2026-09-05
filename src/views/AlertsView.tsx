import React, { useState, useEffect, useRef } from 'react';
import { ScreenView, AIAlert, PortalPov } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { InvestigateModal } from '../components/modals/InvestigateModal';
import { api } from '../services/api';
import { 
  Search, 
  ChevronDown, 
  ShieldAlert,
  Eye,
  Lock,
  Radio,
  Database
} from 'lucide-react';

interface AlertsViewProps {
  onNavigate: (view: ScreenView) => void;
  onSelectProject?: (projectId: string) => void;
  currentPov?: PortalPov;
  /** Query typed in the top header search bar; syncs into the alert filter */
  initialSearch?: string;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  onNavigate,
  onSelectProject,
  currentPov = 'admin',
  initialSearch
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'high' | 'medium' | 'low' | 'resolved'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState('All States');
  const [selectedSector, setSelectedSector] = useState('All Sectors');
  const [sortBy, setSortBy] = useState<'risk' | 'date'>('risk');
  const [selectedAlert, setSelectedAlert] = useState<AIAlert | null>(null);
  const [alerts, setAlerts] = useState<AIAlert[]>([]);
  const [totalAlertsCount, setTotalAlertsCount] = useState<number>(0);
  const [filteredTotal, setFilteredTotal] = useState<number | null>(null);
  const [tabCounts, setTabCounts] = useState<{ all: number; high: number; medium: number; low: number; resolved: number } | null>(null);
  const [datasetStates, setDatasetStates] = useState<string[]>([]);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);

  const isViewer = currentPov === 'viewer';

  // Map the active filter tab to backend query params
  const tabParams = (tab: typeof activeTab): { status?: string; tier?: string } => {
    if (tab === 'high') return { tier: 'high' };
    if (tab === 'medium') return { tier: 'medium' };
    if (tab === 'low') return { tier: 'low' };
    if (tab === 'resolved') return { status: 'cleared,verified_fp' };
    return {};
  };

  // Current filter values, readable from the WebSocket refresh handler
  const filtersRef = useRef({ activeTab, selectedState, searchQuery: '' });
  filtersRef.current.searchQuery = searchQuery;

  const fetchAlerts = React.useCallback(() => {
    const f = filtersRef.current;
    api.getAlerts({
      ...tabParams(f.activeTab),
      q: f.searchQuery.trim() || undefined,
      state: f.selectedState !== 'All States' ? f.selectedState : undefined,
      limit: 500,
    }).then((res) => {
      setAlerts(res.items);
      setFilteredTotal(res.total);
    });
  }, []);

  // Debounce the search box so typing doesn't fire a request per keystroke
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;

    // Exact counts for each filter tab straight from the backend
    api.getAlertTabCounts().then((counts) => {
      if (active && counts) {
        setTabCounts(counts);
        setTotalAlertsCount(counts.all);
      }
    });

    // State filter options from the real dataset (states present in the DB)
    api.getOverview().then((data) => {
      if (active && data?.by_state?.length) {
        setDatasetStates(data.by_state.map((s) => s.state));
      }
    });

    // Subscribe to live WebSocket notifications
    const cleanupWs = api.connectAlertsWs(
      (msg) => {
        if (msg.type === 'alert' && msg.data) {
          fetchAlerts();
          api.getAlertTabCounts().then((counts) => {
            if (active && counts) {
              setTabCounts(counts);
              setTotalAlertsCount(counts.all);
            }
          });
        }
      },
      (connected) => {
        if (active) setIsLiveConnected(connected);
      }
    );

    return () => {
      active = false;
      cleanupWs();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchAlerts]);

  // Apply the header search query to the live alert filter
  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearchQuery(initialSearch);
    }
  }, [initialSearch]);

  // Server-side filtered alert rows for the active tab/state/search combination
  useEffect(() => {
    filtersRef.current.activeTab = activeTab;
    filtersRef.current.selectedState = selectedState;
    filtersRef.current.searchQuery = debouncedSearch;
    fetchAlerts();
  }, [activeTab, selectedState, debouncedSearch, fetchAlerts]);

  const handleResolveAlert = async (alertId: string) => {
    // Optimistic UI update
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, status: 'Resolved' as const } : a))
    );
    // Sync with FastAPI backend
    await api.reviewAlert(alertId, 'cleared', 'Resolved via Investigation Modal');
  };

  // Rows come pre-filtered from the backend (tab, state, search); only the
  // chosen ordering is applied here.
  const filteredAlerts = [...alerts].sort((a, b) => {
    if (sortBy === 'risk') return b.riskScore - a.riskScore;
    return b.date.localeCompare(a.date);
  });

  const filterActive = activeTab !== 'all' || selectedState !== 'All States' || debouncedSearch.trim() !== '';

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-sans bg-white">
      {/* Header with Blue Line */}
      <div className="border-b-2 border-blue-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
              isViewer 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300' 
                : 'bg-blue-50 text-blue-700 border-blue-300'
            }`}>
              {isViewer ? 'Public Anomaly Inspection Queue • View Only' : 'Active Investigation Queue'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            {isViewer ? 'AI Alerts & Risk Insights' : 'AI Alerts & Investigations'}
          </h1>
          <p className="text-xs text-blue-700 font-medium mt-0.5">
            {isViewer
              ? 'Public transparency monitor: neural anomaly detection of expenditure spikes, vendor monopolies, and duplicate image scans.'
              : 'Real-time neural anomaly detection: expenditure spikes, single-vendor monopolies, duplicated photographic proof, and clause violations.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isLiveConnected && (
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border-2 border-emerald-300 flex items-center gap-1.5 shadow-2xs">
              <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
              <span>Live WS Alert Stream</span>
            </span>
          )}
          <span className="text-xs font-bold text-red-800 bg-red-50 px-3 py-1.5 rounded-xl border-2 border-red-300 flex items-center gap-1.5 shadow-2xs">
            <ShieldAlert className="w-4 h-4 text-red-600" />
            <span>{totalAlertsCount.toLocaleString('en-IN')} Total Flags</span>
          </span>
        </div>
      </div>

      {/* Notice Banner for Viewer */}
      {isViewer && (
        <div className="p-3.5 bg-emerald-50/60 border-2 border-emerald-200 rounded-xl flex items-center justify-between text-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="text-emerald-950 font-medium">
              <strong>Default User View:</strong> You can inspect all neural anomaly flags and evidence. Official investigations, audit summons, and payment freezes are restricted to CNA & DA authorities.
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-white text-emerald-800 border border-emerald-300 shrink-0 ml-2">
            Read Only
          </span>
        </div>
      )}

      {/* Filter Tabs in White with Blue Borders */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold">
        {[
          { id: 'all', label: `All Alerts (${(tabCounts?.all ?? totalAlertsCount).toLocaleString('en-IN')})` },
          { id: 'high', label: `High Risk (${(tabCounts?.high ?? 0).toLocaleString('en-IN')})` },
          { id: 'medium', label: `Medium Risk (${(tabCounts?.medium ?? 0).toLocaleString('en-IN')})` },
          { id: 'low', label: `Low Risk (${(tabCounts?.low ?? 0).toLocaleString('en-IN')})` },
          { id: 'resolved', label: `Resolved (${(tabCounts?.resolved ?? 0).toLocaleString('en-IN')})` }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl transition border-2 font-bold ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white border-blue-700 shadow-sm'
                : 'bg-white text-slate-700 border-blue-200 hover:border-blue-400 hover:bg-blue-50/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Bar with Blue Borders */}
      <div className="p-4 bg-white rounded-xl border-2 border-blue-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-blue-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by project name, ID, district, anomaly..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-blue-200 focus:border-blue-500 rounded-lg outline-none text-slate-800"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* State Filter — options come from the states actually in the dataset */}
          <div className="relative flex-1 sm:flex-none">
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full appearance-none bg-white border border-blue-200 py-1.5 pl-3 pr-8 rounded-lg text-slate-700 font-semibold cursor-pointer outline-none hover:border-blue-400"
            >
              <option>All States</option>
              {(datasetStates.length > 0 ? datasetStates : ['Rajasthan', 'Madhya Pradesh', 'Uttar Pradesh', 'Maharashtra', 'Bihar', 'Gujarat']).map((state) => (
                <option key={state}>{state}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-blue-500 absolute right-2.5 top-1/2 transform -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Sort By */}
          <div className="relative flex-1 sm:flex-none">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full appearance-none bg-white border border-blue-200 py-1.5 pl-3 pr-8 rounded-lg text-slate-700 font-semibold cursor-pointer outline-none hover:border-blue-400"
            >
              <option value="risk">Sort by Highest Risk</option>
              <option value="date">Sort by Recent</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-blue-500 absolute right-2.5 top-1/2 transform -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Alerts Table with Blue Lines */}
      <div className="bg-white rounded-xl border-2 border-blue-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-blue-50 text-blue-950 font-bold uppercase tracking-wider text-[10px] border-b-2 border-blue-200">
              <tr>
                <th className="p-3.5 border-r border-blue-100 text-center">#</th>
                <th className="p-3.5 border-r border-blue-100">Work ID</th>
                <th className="p-3.5 border-r border-blue-100">Project Name</th>
                <th className="p-3.5 border-r border-blue-100">District</th>
                <th className="p-3.5 border-r border-blue-100 text-center">Risk Score</th>
                <th className="p-3.5 border-r border-blue-100">Primary Anomaly Issue</th>
                <th className="p-3.5 border-r border-blue-100 text-center">Status</th>
                <th className="p-3.5 text-center">
                  {isViewer ? 'Inspection' : 'Action'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-100 text-slate-700">
              {filteredAlerts.map((alert, index) => (
                <tr
                  key={alert.id}
                  className="hover:bg-blue-50/40 transition cursor-pointer group"
                  onClick={() => setSelectedAlert(alert)}
                >
                  <td className="p-3.5 text-center font-bold text-blue-600 border-r border-blue-100">
                    {index + 1}
                  </td>

                  <td className="p-3.5 font-mono font-bold text-slate-900 border-r border-blue-100">
                    {alert.workId}
                  </td>

                  <td className="p-3.5 font-bold text-slate-900 group-hover:text-blue-600 transition border-r border-blue-100">
                    {alert.projectName}
                  </td>

                  <td className="p-3.5 text-slate-600 border-r border-blue-100">
                    {alert.district}
                  </td>

                  <td className="p-3.5 text-center border-r border-blue-100">
                    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-xs border-2 shadow-2xs ${
                      alert.riskScore >= 70
                        ? 'bg-red-50 text-red-700 border-red-300'
                        : alert.riskScore >= 40
                        ? 'bg-amber-50 text-amber-700 border-amber-300'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    }`}>
                      {alert.riskScore}
                    </span>
                  </td>

                  <td className="p-3.5 border-r border-blue-100">
                    <span className="font-semibold text-slate-800">
                      {alert.issue}
                    </span>
                  </td>

                  <td className="p-3.5 text-center border-r border-blue-100">
                    <StatusBadge status={alert.status} type="project" />
                  </td>

                  <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setSelectedAlert(alert)}
                      className={`px-3.5 py-1.5 font-bold rounded-lg border-2 shadow-2xs transition text-[11px] ${
                        isViewer
                          ? 'bg-white hover:bg-blue-50 text-blue-700 border-blue-300'
                          : alert.status === 'Open'
                            ? 'bg-red-50 hover:bg-red-600 hover:text-white text-red-700 border-red-300'
                            : 'bg-white hover:bg-blue-600 hover:text-white text-blue-700 border-blue-300'
                      }`}
                    >
                      {isViewer ? 'View Details' : alert.status === 'Open' ? 'Investigate' : 'View'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Footer with Blue Line */}
        <div className="p-3.5 bg-white border-t-2 border-blue-200 flex items-center justify-between text-xs text-slate-600">
          <span className="font-medium text-blue-900">
            Showing {filteredAlerts.length.toLocaleString('en-IN')} of{' '}
            {(filteredTotal ?? totalAlertsCount).toLocaleString('en-IN')} anomalies detected
            {filterActive ? ' (filtered)' : ''}
          </span>
          <div className="flex items-center gap-2">
            <button className="px-3 py-1 rounded-lg bg-white border border-blue-200 text-slate-700 disabled:opacity-50 font-bold" disabled>
              Previous
            </button>
            <button className="px-3 py-1 rounded-lg bg-blue-600 text-white font-bold border border-blue-700">
              1
            </button>
          </div>
        </div>
      </div>

      {/* Deep-dive modal if opened */}
      <InvestigateModal
        alert={selectedAlert}
        onClose={() => setSelectedAlert(null)}
        onResolve={handleResolveAlert}
        onViewProject={(a) => {
          setSelectedAlert(null);
          onSelectProject?.(`bw-${a.backendWorkId}`);
        }}
        currentPov={currentPov}
      />
    </div>
  );
};
