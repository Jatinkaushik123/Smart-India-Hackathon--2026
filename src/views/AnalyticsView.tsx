import React, { useState, useEffect, useMemo } from 'react';
import { ScreenView } from '../types';
import { api, BackendAnalytics, BackendOverview } from '../services/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import {
  Download,
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Search,
  ShieldAlert,
  AlertOctagon,
  FileSpreadsheet,
  Layers,
  Flag
} from 'lucide-react';

interface AnalyticsViewProps {
  onNavigate: (view: ScreenView) => void;
  onSelectProject?: (projectId: string) => void;
}

const TABS = [
  'Fund Utilisation',
  'Timeliness',
  'State/District Comparison',
  'MP-wise',
  'Vendor Analysis',
  'Model Risk Analytics'
];

const CR = 10000000; // ₹1 Cr = 1,00,00,000

// Human-readable labels for the engine's rule codes
const FLAG_LABELS: Record<string, string> = {
  benford_deviation: "Benford's Law deviation",
  duplicate_work: 'Duplicate work pattern',
  ml_anomaly: 'ML isolation-forest anomaly',
  split_tender: 'Tender-splitting pattern',
  inflated_sanction: 'Inflated sanction vs peers',
  allocation_utilization: 'Allocation vs utilisation gap',
  zscore_outlier: 'Cost z-score outlier',
  ghost_work: 'Ghost work (zero expenditure)',
  missing_uc: 'Missing utilisation certificate',
  fy_end_sanction: 'FY-end sanction rush',
  vendor_concentration: 'Vendor concentration',
};

const FLAG_COLORS: Record<string, string> = {
  benford_deviation: '#DC2626',
  duplicate_work: '#EA580C',
  ml_anomaly: '#D97706',
  split_tender: '#CA8A04',
  inflated_sanction: '#65A30D',
  allocation_utilization: '#16A34A',
  zscore_outlier: '#0D9488',
  ghost_work: '#2563EB',
  missing_uc: '#7C3AED',
  fy_end_sanction: '#C026D3',
  vendor_concentration: '#DB2777',
};

const STATUS_ORDER = ['recommended', 'sanctioned', 'executed', 'completed', 'uc_submitted'];
const STATUS_LABELS: Record<string, string> = {
  recommended: 'Recommended (by MP)',
  sanctioned: 'Administratively Sanctioned',
  executed: 'Executed (awaiting UC)',
  completed: 'Completed',
  uc_submitted: 'UC Submitted',
};

const fmtCr = (v: number) => `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`;
const fmtINR = (v: number) => `₹${Math.round(v).toLocaleString('en-IN')}`;

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ onNavigate, onSelectProject }) => {
  const [activeSubTab, setActiveSubTab] = useState<string>('Fund Utilisation');

  // MP-wise search
  const [mpSearch, setMpSearch] = useState('');

  // Vendor filter
  const [vendorRiskFilter, setVendorRiskFilter] = useState('All');

  // Live aggregates from the backend detection engine + DB
  const [overview, setOverview] = useState<BackendOverview | null>(null);
  const [analytics, setAnalytics] = useState<BackendAnalytics | null>(null);
  useEffect(() => {
    let active = true;
    api.getOverview().then((data) => {
      if (active && data) setOverview(data);
    });
    api.getAnalytics().then((data) => {
      if (active && data) setAnalytics(data);
    });
    return () => {
      active = false;
    };
  }, []);

  // Quarterly progression derived from the real monthly series (calendar quarters)
  const quarters = useMemo(() => {
    if (!analytics) return [];
    const qMap = new Map<string, { sanctions: number; expenditure: number }>();
    analytics.monthly.forEach((m) => {
      const [y, mm] = m.month.split('-');
      const q = `Q${Math.floor((parseInt(mm, 10) - 1) / 3) + 1} ${y}`;
      const row = qMap.get(q) ?? { sanctions: 0, expenditure: 0 };
      row.sanctions += m.sanctions_cr;
      row.expenditure += m.expenditure_cr;
      qMap.set(q, row);
    });
    return [...qMap.entries()]
      .map(([quarter, v]) => ({
        quarter,
        sanctions: Math.round(v.sanctions * 100) / 100,
        expenditure: Math.round(v.expenditure * 100) / 100,
        utilisation: v.sanctions > 0 ? Math.round((v.expenditure / v.sanctions) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.quarter.localeCompare(a.quarter));
  }, [analytics]);

  // Detection flag distribution, largest first
  const flagRows = useMemo(() => {
    if (!analytics) return [];
    const total = Object.values(analytics.flag_counts).reduce((s, c) => s + c, 0) || 1;
    return Object.entries(analytics.flag_counts)
      .sort((a, b) => b[1] - a[1])
      .map(([code, count]) => ({
        code,
        label: FLAG_LABELS[code] ?? code,
        color: FLAG_COLORS[code] ?? '#64748B',
        count,
        share: Math.round((count / total) * 1000) / 10,
      }));
  }, [analytics]);

  // MPs filtered by the search box, top 50 by sanctioned value
  const filteredMps = useMemo(() => {
    if (!analytics) return [];
    const q = mpSearch.trim().toLowerCase();
    return analytics.by_mp
      .filter((mp) => !q || mp.mp.toLowerCase().includes(q) || mp.state.toLowerCase().includes(q))
      .slice(0, 50);
  }, [analytics, mpSearch]);

  // Vendors: share of total recorded spend; risk tier derived from concentration
  const vendorRows = useMemo(() => {
    if (!analytics) return [];
    const total = analytics.total_expenditure_cr || 1;
    return analytics.by_vendor
      .map((v) => ({ ...v, share: Math.round((v.value_cr / total) * 1000) / 10 }))
      .filter((v) => {
        if (vendorRiskFilter === 'All') return true;
        const tier = v.share >= 5 ? 'High' : v.share >= 2 ? 'Medium' : 'Low';
        return tier === vendorRiskFilter;
      })
      .slice(0, 15);
  }, [analytics, vendorRiskFilter]);

  const nationalUtilisation =
    analytics && analytics.total_sanctioned_cr > 0
      ? Math.round((analytics.total_expenditure_cr / analytics.total_sanctioned_cr) * 1000) / 10
      : null;

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-sans bg-white">
      {/* Header with Blue Line */}
      <div className="border-b-2 border-blue-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-300">
              National Intelligence Dashboard
            </span>
            <span className="text-xs text-slate-500 font-medium">FY 2024-25 Live Stream</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Analytics & Reports
          </h1>
          <p className="text-xs text-blue-700 font-medium mt-0.5">
            Macro-expenditure metrics, fiscal drawdown efficiency, timeliness SLAs, MP allocation tracking, and cartel detection.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => alert(`Exporting comprehensive ${activeSubTab} Report as PDF...`)}
            className="flex items-center gap-1.5 px-4 py-2 bg-white border-2 border-blue-300 hover:bg-blue-50 text-blue-700 rounded-xl text-xs font-bold shadow-2xs transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report (PDF)</span>
          </button>
        </div>
      </div>

      {/* Sub Navigation Tabs with Blue Line */}
      <div className="flex items-center gap-1 border-b-2 border-blue-200 overflow-x-auto text-xs font-semibold">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveSubTab(tab)}
            className={`px-4 py-2.5 border-b-2 transition whitespace-nowrap ${
              activeSubTab === tab
                ? 'border-blue-600 text-blue-600 font-bold bg-blue-50/50'
                : 'border-transparent text-slate-500 hover:text-blue-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* =========================================================================
          TAB 1: FUND UTILISATION
         ========================================================================= */}
      {activeSubTab === 'Fund Utilisation' && (
        <div className="space-y-6">
          {!analytics ? (
            <div className="p-5 rounded-2xl bg-white border-2 border-amber-200 text-xs text-amber-800 font-semibold">
              Backend aggregates unreachable — start the FastAPI backend (port 8000) and refresh to see exact dataset figures here.
            </div>
          ) : (
            <>
              {/* Top 4 KPI Metric Cards — live dataset values */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Total Sanctioned (All Works)</span>
                    <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-2">{fmtCr(analytics.total_sanctioned_cr)}</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Sum of sanctioned amounts across {analytics.total_works.toLocaleString('en-IN')} works in the DB
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Expenditure Recorded</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-600 mt-2">{fmtCr(analytics.total_expenditure_cr)}</div>
                  <div className="text-[11px] text-emerald-600 font-bold mt-1">
                    {nationalUtilisation != null ? `${nationalUtilisation}% of sanctioned amount recorded as spent` : '—'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Works With Recorded Spend</span>
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-extrabold text-blue-700 mt-2">{analytics.works_with_spend.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    of {analytics.total_works.toLocaleString('en-IN')} works have at least one expenditure record
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border-2 border-amber-200 shadow-2xs hover:border-amber-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Zero-Spend Completed / Executed</span>
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="text-2xl font-extrabold text-amber-600 mt-2">{analytics.zero_spend_completed_or_executed.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-amber-600 font-bold mt-1">Marked done with no expenditure on record</div>
                </div>
              </div>

              {/* Monthly Chart and Fiscal Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-white p-5 rounded-2xl border-2 border-blue-200 shadow-xs flex flex-col justify-between">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 border-b border-blue-100 pb-3 gap-2">
                    <div>
                      <h2 className="font-bold text-sm text-slate-900">Monthly Money Flow (Full Dataset)</h2>
                      <p className="text-[11px] text-blue-600 font-medium">
                        Sanctions by sanctioned date vs expenditure records (₹ Cr)
                        {analytics.dated_sanctions_cr < analytics.total_sanctioned_cr
                          ? ` • dated sanctions: ${fmtCr(analytics.dated_sanctions_cr)} of ${fmtCr(analytics.total_sanctioned_cr)} (rest lack a sanctioned date)`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 border border-blue-700"></span>
                        <span className="text-slate-700 font-semibold">Sanctioned</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 border border-emerald-600"></span>
                        <span className="text-slate-700 font-semibold">Spent</span>
                      </div>
                    </div>
                  </div>

                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analytics.monthly}
                        margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFF6FF" />
                        <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#1E3A8A' }} stroke="#BFDBFE" interval="preserveStartEnd" />
                        <YAxis tick={{ fontSize: 11, fill: '#1E3A8A' }} stroke="#BFDBFE" />
                        <Tooltip
                          formatter={(val: any) => [`₹${val} Cr`, '']}
                          contentStyle={{ fontSize: '11px', borderRadius: '8px', border: '2px solid #93C5FD' }}
                        />
                        <Bar dataKey="sanctions_cr" name="Sanctioned (₹ Cr)" fill="#2563EB" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="expenditure_cr" name="Spent (₹ Cr)" fill="#10B981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="pt-3 border-t border-blue-100 flex flex-wrap items-center justify-between text-xs text-slate-600 mt-2 gap-2">
                    <span>
                      Peak sanctions month:{' '}
                      <strong className="text-slate-900">
                        {analytics.monthly.length
                          ? (() => {
                              const peak = [...analytics.monthly].sort((a, b) => b.sanctions_cr - a.sanctions_cr)[0];
                              return `${peak.month} (${fmtCr(peak.sanctions_cr)})`;
                            })()
                          : '—'}
                      </strong>
                    </span>
                    <span>
                      Months covered: <strong className="text-blue-700">{analytics.monthly.length}</strong>
                    </span>
                    <span className="text-emerald-600 font-bold">
                      Avg spend {fmtCr(analytics.total_expenditure_cr / Math.max(analytics.monthly.length, 1))} / active month
                    </span>
                  </div>
                </div>

                {/* Quarterly Breakdown Card */}
                <div className="lg:col-span-4 bg-white p-5 rounded-2xl border-2 border-blue-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="border-b border-blue-100 pb-3 mb-3">
                      <h3 className="font-bold text-sm text-slate-900">Quarterly Progression</h3>
                      <p className="text-[11px] text-blue-600 font-medium">Aggregated from the live monthly series</p>
                    </div>

                    <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                      {quarters.slice(0, 8).map((q) => (
                        <div key={q.quarter} className="p-3 rounded-xl border border-blue-100 bg-blue-50/30 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-slate-900">{q.quarter}</span>
                            <span className="text-blue-700 px-2 py-0.5 rounded-full bg-blue-100 border border-blue-200 text-[10px]">
                              {q.utilisation}% utilised
                            </span>
                          </div>
                          <div className="grid grid-cols-2 text-[11px] text-slate-600 pt-1">
                            <div>
                              <span className="text-slate-400 block text-[9px] uppercase">Sanctioned</span>
                              <span className="font-bold text-slate-800">{fmtCr(q.sanctions)}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[9px] uppercase">Spent</span>
                              <span className="font-bold text-emerald-700">{fmtCr(q.expenditure)}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-blue-100 mt-4 text-xs space-y-2">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>National utilisation</span>
                      <span className="font-bold text-slate-900">{nationalUtilisation != null ? `${nationalUtilisation}%` : '—'}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Avg sanction per work</span>
                      <span className="font-bold text-amber-600">
                        {fmtINR((analytics.total_sanctioned_cr * CR) / Math.max(analytics.total_works, 1))}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: TIMELINESS (status pipeline & engine findings)
         ========================================================================= */}
      {activeSubTab === 'Timeliness' && (
        <div className="space-y-6">
          {!analytics || !overview ? (
            <div className="p-5 rounded-2xl bg-white border-2 border-amber-200 text-xs text-amber-800 font-semibold">
              Backend aggregates unreachable — start the FastAPI backend (port 8000) and refresh to see exact dataset figures here.
            </div>
          ) : (
            <>
              {/* Top 4 KPI Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Completed Works</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-600 mt-2">
                    {(overview.completed_works ?? 0).toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-emerald-600 font-bold mt-1">
                    {analytics.total_works
                      ? `${(((overview.completed_works ?? 0) / analytics.total_works) * 100).toFixed(1)}% of all works in the DB`
                      : '—'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Executed (Awaiting UC)</span>
                    <Clock className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-extrabold text-blue-700 mt-2">
                    {(overview.status_breakdown?.executed ?? 0).toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Marked executed, utilisation certificate pending</div>
                </div>

                <div className="p-4 rounded-xl bg-white border-2 border-amber-200 shadow-2xs hover:border-amber-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Zero-Spend Completed / Executed</span>
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="text-2xl font-extrabold text-amber-600 mt-2">
                    {analytics.zero_spend_completed_or_executed.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-amber-600 font-bold mt-1">No expenditure record against the sanction</div>
                </div>

                <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Works With Recorded Spend</span>
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-2">
                    {analytics.works_with_spend.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-emerald-600 font-bold mt-1">Ground-level outflow visible in the DB</div>
                </div>
              </div>

              {/* Status pipeline + flag distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Status pipeline */}
                <div className="lg:col-span-7 bg-white p-5 rounded-2xl border-2 border-blue-200 shadow-xs space-y-4">
                  <div className="border-b border-blue-100 pb-3">
                    <h2 className="font-bold text-sm text-slate-900">Works Status Pipeline</h2>
                    <p className="text-[11px] text-blue-600 font-medium">Exact DB status counts across every stage of the workflow</p>
                  </div>

                  <div className="space-y-3.5">
                    {STATUS_ORDER.map((status) => {
                      const count = overview.status_breakdown?.[status] ?? 0;
                      const pct = analytics.total_works ? (count / analytics.total_works) * 100 : 0;
                      return (
                        <div key={status} className="p-3.5 rounded-xl border border-blue-100 bg-blue-50/20 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900">{STATUS_LABELS[status] ?? status}</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-blue-50 text-blue-700 border-blue-200">
                              {count.toLocaleString('en-IN')} ({pct.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-2">
                            <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.max(pct, 0.5)}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Detection flag distribution */}
                <div className="lg:col-span-5 bg-white p-5 rounded-2xl border-2 border-blue-200 shadow-xs space-y-4 flex flex-col justify-between">
                  <div>
                    <div className="border-b border-blue-100 pb-3 mb-3">
                      <h3 className="font-bold text-sm text-slate-900">Detection Flag Distribution</h3>
                      <p className="text-[11px] text-blue-600 font-medium">Rule violations raised by the engine across all scored works</p>
                    </div>

                    <div className="space-y-3">
                      {flagRows.map((f) => (
                        <div key={f.code} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-700 font-medium truncate max-w-[220px]">{f.label}</span>
                            <span className="font-bold text-slate-900">
                              {f.count.toLocaleString('en-IN')} <span className="text-slate-400 font-normal">({f.share}%)</span>
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2">
                            <div
                              className="h-2 rounded-full transition-all duration-300"
                              style={{ width: `${Math.max(f.share, 1)}%`, backgroundColor: f.color }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Zero-spend works table */}
              <div className="bg-white p-5 rounded-2xl border-2 border-blue-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-blue-100 pb-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Largest Zero-Expenditure Works Marked Completed / Executed</h3>
                    <p className="text-[11px] text-blue-600 font-medium">Highest-value works with no spending on record — priority audit candidates</p>
                  </div>
                  <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-1 rounded-full">
                    High Attention Notice
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-blue-100 text-slate-500">
                        <th className="py-2.5 font-semibold">Work ID & Name</th>
                        <th className="py-2.5 font-semibold">District & State</th>
                        <th className="py-2.5 font-semibold">Recommending MP</th>
                        <th className="py-2.5 font-semibold">Sanctioned</th>
                        <th className="py-2.5 font-semibold">Status</th>
                        <th className="py-2.5 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-50">
                      {analytics.top_zero_spend.map((w) => (
                        <tr key={w.id} className="hover:bg-blue-50/30 transition">
                          <td className="py-3 pr-2">
                            <div className="font-bold text-slate-900">{w.work_name}</div>
                            <div className="text-[10px] font-mono text-blue-600">bw-{w.id}</div>
                          </td>
                          <td className="py-3 text-slate-700">
                            {w.district}, {w.state}
                          </td>
                          <td className="py-3 text-slate-700">{w.mp_name ?? '—'}</td>
                          <td className="py-3 font-bold text-slate-900">{fmtINR(w.sanction_amount)}</td>
                          <td className="py-3">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-red-100 text-red-700 border border-red-200 capitalize">
                              {w.status} • zero spend
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => onSelectProject?.(`bw-${w.id}`)}
                              className="px-2.5 py-1 bg-white border border-blue-300 hover:bg-blue-50 text-blue-700 rounded-lg text-[11px] font-bold transition"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 3: STATE / DISTRICT COMPARISON (live aggregates)
         ========================================================================= */}
      {activeSubTab === 'State/District Comparison' && analytics && overview && (
        <div className="space-y-6">
          {/* Top 4 KPI Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
              <div className="text-xs font-bold text-slate-700">Top State by Sanctions</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-2">
                {analytics.by_state[0] ? analytics.by_state[0].state : '—'}
              </div>
              <div className="text-[11px] text-blue-600 font-bold mt-1">
                {analytics.by_state[0]
                  ? `${fmtCr(analytics.by_state[0].sanctioned_cr)} across ${analytics.by_state[0].works.toLocaleString('en-IN')} works`
                  : '—'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
              <div className="text-xs font-bold text-slate-700">National Utilisation</div>
              <div className="text-2xl font-extrabold text-blue-700 mt-2">{nationalUtilisation != null ? `${nationalUtilisation}%` : '—'}</div>
              <div className="text-[11px] text-blue-600 font-bold mt-1">
                {fmtCr(analytics.total_expenditure_cr)} spent of {fmtCr(analytics.total_sanctioned_cr)}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border-2 border-red-200 shadow-2xs hover:border-red-500 transition">
              <div className="text-xs font-bold text-slate-700">Highest Avg Engine Risk</div>
              <div className="text-2xl font-extrabold text-red-600 mt-2">
                {overview.by_state[0] ? overview.by_state[0].state : '—'}
              </div>
              <div className="text-[11px] text-red-600 font-bold mt-1">
                {overview.by_state[0] ? `Avg risk ${overview.by_state[0].avg_risk} across ${overview.by_state[0].count} works` : '—'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border-2 border-amber-200 shadow-2xs hover:border-amber-500 transition">
              <div className="text-xs font-bold text-slate-700">States / UTs in Dataset</div>
              <div className="text-2xl font-extrabold text-amber-600 mt-2">{analytics.by_state.length}</div>
              <div className="text-[11px] text-amber-600 font-bold mt-1">
                {analytics.by_state.filter((s) => s.high_risk > 0).length} have high-risk works
              </div>
            </div>
          </div>

          {/* State Comparison Table — exact DB aggregates */}
          <div className="bg-white p-5 rounded-2xl border-2 border-blue-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-blue-100 pb-3 gap-2">
              <div>
                <h2 className="font-bold text-sm text-slate-900">Inter-State Money Flow League Table</h2>
                <p className="text-[11px] text-blue-600 font-medium">Sanctions, recorded spend and engine flags per state — exact DB aggregates</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-blue-100 text-slate-500">
                    <th className="py-2.5 font-semibold text-center w-12">Rank</th>
                    <th className="py-2.5 font-semibold">State</th>
                    <th className="py-2.5 font-semibold">Works</th>
                    <th className="py-2.5 font-semibold">Sanctioned (₹ Cr)</th>
                    <th className="py-2.5 font-semibold">Spent (₹ Cr)</th>
                    <th className="py-2.5 font-semibold">Utilisation</th>
                    <th className="py-2.5 font-semibold">High-Risk Works</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50">
                  {analytics.by_state.map((s, idx) => (
                    <tr key={s.state} className="hover:bg-blue-50/30 transition">
                      <td className="py-3 text-center font-bold text-slate-500">#{idx + 1}</td>
                      <td className="py-3 font-bold text-slate-900">{s.state}</td>
                      <td className="py-3 text-slate-700">{s.works.toLocaleString('en-IN')}</td>
                      <td className="py-3 text-slate-700 font-semibold">{s.sanctioned_cr.toLocaleString('en-IN')}</td>
                      <td className="py-3 font-bold text-slate-900">{s.expenditure_cr.toLocaleString('en-IN')}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-blue-700 w-14">{s.utilisation}%</span>
                          <div className="w-16 bg-slate-100 rounded-full h-1.5 hidden sm:block">
                            <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${Math.min(s.utilisation, 100)}%` }}></div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.high_risk > 100
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {s.high_risk} Flagged
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* District Level Spotlights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top risk districts */}
            <div className="p-5 rounded-2xl bg-white border-2 border-red-200 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-red-700 font-bold text-sm border-b border-red-100 pb-2">
                <AlertOctagon className="w-4 h-4" />
                <span>Top 10 District Risk Hotspots</span>
              </div>
              <div className="space-y-2.5">
                {overview.by_district.slice(0, 10).map((d) => (
                  <div key={`${d.state}-${d.district}`} className="p-3 rounded-xl bg-red-50/40 border border-red-100 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{d.district}, {d.state}</div>
                      <div className="text-[11px] text-slate-500">{d.count} works scored</div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-red-700 text-sm">{d.avg_risk}</div>
                      <div className="text-[10px] text-red-600 font-semibold">Avg Risk</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Largest workloads */}
            <div className="p-5 rounded-2xl bg-white border-2 border-blue-200 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-blue-700 font-bold text-sm border-b border-blue-100 pb-2">
                <Layers className="w-4 h-4" />
                <span>Largest District Workloads</span>
              </div>
              <div className="space-y-2.5">
                {[...overview.by_district].sort((a, b) => b.count - a.count).slice(0, 10).map((d) => (
                  <div key={`${d.state}-${d.district}`} className="p-3 rounded-xl bg-blue-50/40 border border-blue-100 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{d.district}, {d.state}</div>
                      <div className="text-[11px] text-slate-500">avg engine risk {d.avg_risk}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-blue-700 text-sm">{d.count.toLocaleString('en-IN')}</div>
                      <div className="text-[10px] text-blue-600 font-semibold">Works</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: MP-WISE (live aggregates)
         ========================================================================= */}
      {activeSubTab === 'MP-wise' && analytics && (
        <div className="space-y-6">
          {/* Top 4 KPI Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
              <div className="text-xs font-bold text-slate-700">MPs With Attributed Works</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-2">{analytics.by_mp.length.toLocaleString('en-IN')}</div>
              <div className="text-[11px] text-blue-600 font-bold mt-1">Recommending authorities in the DB</div>
            </div>

            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
              <div className="text-xs font-bold text-slate-700">Works Attributed</div>
              <div className="text-2xl font-extrabold text-blue-700 mt-2">
                {analytics.by_mp.reduce((s, m) => s + m.works, 0).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Linked to a recommending MP</div>
            </div>

            <div className="p-4 rounded-xl bg-white border-2 border-emerald-200 shadow-2xs hover:border-emerald-500 transition">
              <div className="text-xs font-bold text-slate-700">Avg Sanction per MP</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-2">
                {fmtCr(analytics.total_sanctioned_cr / Math.max(analytics.by_mp.length, 1))}
              </div>
              <div className="text-[11px] text-emerald-600 font-bold mt-1">Across all attributed works</div>
            </div>

            <div className="p-4 rounded-xl bg-white border-2 border-red-200 shadow-2xs hover:border-red-500 transition">
              <div className="text-xs font-bold text-slate-700">MPs With High-Risk Works</div>
              <div className="text-2xl font-extrabold text-red-600 mt-2">
                {analytics.by_mp.filter((m) => m.high_risk > 0).length.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-red-600 font-bold mt-1">At least one high-tier engine flag</div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="p-4 bg-white rounded-2xl border-2 border-blue-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search MP name or state..."
                value={mpSearch}
                onChange={(e) => setMpSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-blue-50/30 border border-blue-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>
            <span className="text-xs text-slate-500 font-semibold">
              Showing top {filteredMps.length} of {analytics.by_mp.length} MPs by sanctioned value
            </span>
          </div>

          {/* MP Performance Data Table */}
          <div className="bg-white p-5 rounded-2xl border-2 border-blue-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-blue-100 pb-3">
              <h2 className="font-bold text-sm text-slate-900">MP Developmental Scorecard</h2>
              <span className="text-xs text-blue-700 font-semibold">Exact DB aggregates per recommending MP</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-blue-100 text-slate-500">
                    <th className="py-2.5 font-semibold">Member of Parliament</th>
                    <th className="py-2.5 font-semibold">State</th>
                    <th className="py-2.5 font-semibold">Works</th>
                    <th className="py-2.5 font-semibold">Sanctioned</th>
                    <th className="py-2.5 font-semibold">Ground Spent</th>
                    <th className="py-2.5 font-semibold">Utilisation</th>
                    <th className="py-2.5 font-semibold text-right">High-Risk Works</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50">
                  {filteredMps.map((mp) => (
                    <tr key={mp.mp} className="hover:bg-blue-50/30 transition">
                      <td className="py-3 font-bold text-slate-900">{mp.mp}</td>
                      <td className="py-3 text-slate-600">{mp.state || '—'}</td>
                      <td className="py-3 text-slate-700 font-medium">{mp.works}</td>
                      <td className="py-3 text-slate-700 font-semibold">{fmtCr(mp.sanctioned_cr)}</td>
                      <td className="py-3 font-bold text-slate-900">{fmtCr(mp.expenditure_cr)}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-blue-700 w-12">{mp.utilisation}%</span>
                          <div className="w-14 bg-slate-100 rounded-full h-1.5 hidden sm:block">
                            <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${Math.min(mp.utilisation, 100)}%` }}></div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        {mp.high_risk === 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            0 Clean
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                            {mp.high_risk} Flagged
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: VENDOR ANALYSIS (live aggregates)
         ========================================================================= */}
      {activeSubTab === 'Vendor Analysis' && analytics && (
        <div className="space-y-6">
          {/* Top 4 KPI Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Vendors With Recorded Spend</span>
                <Building2 className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 mt-2">{analytics.by_vendor.length.toLocaleString('en-IN')}</div>
              <div className="text-[11px] text-slate-500 mt-1">Present in the DB expenditure records</div>
            </div>

            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Total Recorded Spend</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-2">{fmtCr(analytics.total_expenditure_cr)}</div>
              <div className="text-[11px] text-emerald-600 font-bold mt-1">Sum of all expenditure records</div>
            </div>

            <div className="p-4 rounded-xl bg-white border-2 border-amber-200 shadow-2xs hover:border-amber-500 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Top-5 Vendor Share</span>
                <ShieldAlert className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-extrabold text-amber-600 mt-2">
                {(() => {
                  const total = analytics.total_expenditure_cr || 1;
                  const top5 = analytics.by_vendor.slice(0, 5).reduce((s, v) => s + v.value_cr, 0);
                  return `${Math.round((top5 / total) * 1000) / 10}%`;
                })()}
              </div>
              <div className="text-[11px] text-amber-600 font-bold mt-1">Concentration of spend among 5 vendors</div>
            </div>

            <div className="p-4 rounded-xl bg-white border-2 border-red-200 shadow-2xs hover:border-red-500 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Single-Work Vendors</span>
                <Flag className="w-4 h-4 text-red-600" />
              </div>
              <div className="text-2xl font-extrabold text-red-600 mt-2">
                {analytics.by_vendor.filter((v) => v.works === 1).length.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-red-600 font-bold mt-1">Vendors appearing in exactly one work</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="p-4 bg-white rounded-2xl border-2 border-blue-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-semibold">Filter by spend concentration:</span>
              {['All', 'High', 'Medium', 'Low'].map((risk) => (
                <button
                  key={risk}
                  onClick={() => setVendorRiskFilter(risk)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                    vendorRiskFilter === risk
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
                  }`}
                >
                  {risk}
                </button>
              ))}
            </div>
            <span className="text-[10px] text-slate-400 font-semibold">High ≥5% of spend • Medium ≥2% • Low &lt;2%</span>
          </div>

          {/* Vendor Analysis Table */}
          <div className="bg-white p-5 rounded-2xl border-2 border-blue-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-blue-100 pb-3">
              <div>
                <h2 className="font-bold text-sm text-slate-900">Implementing Vendor Spend Concentration Audit</h2>
                <p className="text-[11px] text-blue-600 font-medium">
                  Top 15 vendors by value — exact DB expenditure aggregates
                </p>
              </div>
              <span className="text-xs font-bold text-blue-700">{vendorRows.length} Vendors Shown</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-blue-100 text-slate-500">
                    <th className="py-2.5 font-semibold">Vendor</th>
                    <th className="py-2.5 font-semibold">Works Served</th>
                    <th className="py-2.5 font-semibold">Total Value</th>
                    <th className="py-2.5 font-semibold">Share of Spend</th>
                    <th className="py-2.5 font-semibold">Districts Covered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50">
                  {vendorRows.map((vendor) => (
                    <tr key={vendor.vendor} className="hover:bg-blue-50/30 transition">
                      <td className="py-3 font-bold text-slate-900">{vendor.vendor}</td>
                      <td className="py-3 font-bold text-slate-900">{vendor.works}</td>
                      <td className="py-3 font-extrabold text-blue-700">{fmtCr(vendor.value_cr)}</td>
                      <td className="py-3">
                        <span className={`font-bold ${vendor.share >= 5 ? 'text-red-600' : 'text-slate-700'}`}>
                          {vendor.share}%
                        </span>
                        {vendor.share >= 5 && (
                          <span className="block text-[9px] text-red-500 font-bold">High concentration</span>
                        )}
                      </td>
                      <td className="py-3 text-slate-600">{vendor.districts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 6: MODEL RISK ANALYTICS (live from the backend detection engine)
         ========================================================================= */}
      {activeSubTab === 'Model Risk Analytics' && (
        <div className="space-y-6">
          {!overview ? (
            <div className="p-5 rounded-2xl bg-white border-2 border-amber-200 text-xs text-amber-800 font-semibold">
              Backend detection engine unreachable — start the FastAPI backend (port 8000) and refresh to see exact live model results here.
            </div>
          ) : (
            <>
              {/* Engine summary strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Works Scored</span>
                    <Layers className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-2">{overview.total_works.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-slate-500 mt-1">Avg risk score {overview.avg_risk}</div>
                </div>
                <div className="p-4 rounded-xl bg-white border-2 border-red-200 shadow-2xs hover:border-red-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">High / Medium / Low</span>
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-2">
                    {overview.by_tier.high.toLocaleString('en-IN')} / {overview.by_tier.medium.toLocaleString('en-IN')} / {overview.by_tier.low.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Investigation-priority tiers</div>
                </div>
                <div className="p-4 rounded-xl bg-white border-2 border-amber-200 shadow-2xs hover:border-amber-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Benford's Law Test</span>
                    <TrendingUp className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-2">{overview.benford.statistic.toFixed(3)}</div>
                  <div className="text-[11px] mt-1 font-semibold">
                    {overview.benford.significant
                      ? <span className="text-red-600">Significant deviation detected</span>
                      : <span className="text-emerald-600">No significant deviation</span>}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-white border-2 border-emerald-200 shadow-2xs hover:border-emerald-500 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Avg Data Quality</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-2">
                    {overview.avg_quality != null ? overview.avg_quality : '—'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Reported separately from fraud score</div>
                </div>
              </div>

              {/* Last run banner */}
              <div className="p-3.5 rounded-xl bg-blue-50/50 border-2 border-blue-200 text-xs text-blue-900 flex items-center justify-between">
                <span className="font-semibold">
                  {overview.last_run
                    ? `Last model execution: ${new Date(overview.last_run).toLocaleString('en-IN')}`
                    : 'Model has not been executed yet'}
                </span>
                <span className="font-mono font-bold text-blue-700">Model: rules-stats-ml-v2</span>
              </div>

              {/* Top 10 Riskiest Works (exact engine scores) */}
              <div className="bg-white p-5 rounded-2xl border-2 border-blue-200 shadow-xs space-y-4">
                <div className="border-b border-blue-100 pb-3">
                  <h2 className="font-bold text-sm text-slate-900">Top 10 Riskiest Works — Exact Engine Scores</h2>
                  <p className="text-[11px] text-blue-600 font-medium">Straight from the detection engine's latest run (0-100 investigation-priority score)</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-blue-100 text-slate-500">
                        <th className="py-2.5 font-semibold text-center w-12">Rank</th>
                        <th className="py-2.5 font-semibold">Work</th>
                        <th className="py-2.5 font-semibold">District</th>
                        <th className="py-2.5 font-semibold text-center">Score</th>
                        <th className="py-2.5 font-semibold text-center">Tier</th>
                        <th className="py-2.5 font-semibold">Triggered Rules</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-50">
                      {overview.top_risky.map((w, idx) => (
                        <tr key={w.id} className="hover:bg-blue-50/30 transition">
                          <td className="py-3 text-center font-bold text-slate-500">#{idx + 1}</td>
                          <td className="py-3 font-bold text-slate-900 max-w-[320px] truncate" title={w.work_name}>{w.work_name}</td>
                          <td className="py-3 text-slate-700">{w.district || '—'}</td>
                          <td className="py-3 text-center">
                            <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold border-2 ${
                              (w.risk_score || 0) >= 70 ? 'bg-red-50 text-red-700 border-red-300'
                              : (w.risk_score || 0) >= 40 ? 'bg-amber-50 text-amber-700 border-amber-300'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            }`}>
                              {w.risk_score}
                            </span>
                          </td>
                          <td className="py-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              w.risk_tier === 'high' ? 'bg-red-50 text-red-700'
                              : w.risk_tier === 'medium' ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                            }`}>
                              {w.risk_tier || 'low'}
                            </span>
                          </td>
                          <td className="py-3">
                            <div className="flex flex-wrap gap-1">
                              {(w.flags || []).map((f) => (
                                <span key={f} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">{f}</span>
                              ))}
                              {(!w.flags || w.flags.length === 0) && <span className="text-slate-400">—</span>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* State risk league (exact by_state aggregates) */}
              <div className="bg-white p-5 rounded-2xl border-2 border-blue-200 shadow-xs space-y-4">
                <div className="border-b border-blue-100 pb-3">
                  <h2 className="font-bold text-sm text-slate-900">State Risk League — Live Aggregates</h2>
                  <p className="text-[11px] text-blue-600 font-medium">Ranked by average engine risk score per state</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-blue-100 text-slate-500">
                        <th className="py-2.5 font-semibold text-center w-12">Rank</th>
                        <th className="py-2.5 font-semibold">State</th>
                        <th className="py-2.5 font-semibold text-center">Works</th>
                        <th className="py-2.5 font-semibold text-center">Avg Risk</th>
                        <th className="py-2.5 font-semibold text-center">High</th>
                        <th className="py-2.5 font-semibold text-center">Medium</th>
                        <th className="py-2.5 font-semibold text-center">Low</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-50">
                      {overview.by_state.map((s, idx) => (
                        <tr key={s.state} className="hover:bg-blue-50/30 transition">
                          <td className="py-3 text-center font-bold text-slate-500">#{idx + 1}</td>
                          <td className="py-3 font-bold text-slate-900">{s.state}</td>
                          <td className="py-3 text-center text-slate-700">{s.count.toLocaleString('en-IN')}</td>
                          <td className="py-3 text-center font-extrabold text-blue-700">{s.avg_risk}</td>
                          <td className="py-3 text-center font-bold text-red-700">{s.high.toLocaleString('en-IN')}</td>
                          <td className="py-3 text-center font-bold text-amber-700">{s.medium.toLocaleString('en-IN')}</td>
                          <td className="py-3 text-center font-bold text-emerald-700">{s.low.toLocaleString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* District hotspots (exact by_district aggregates) */}
              <div className="bg-white p-5 rounded-2xl border-2 border-red-200 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-red-700 font-bold text-sm border-b border-red-100 pb-2">
                  <AlertOctagon className="w-4 h-4" />
                  <span>District Risk Hotspots — Top 10 by Avg Engine Score</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {overview.by_district.slice(0, 10).map((d) => (
                    <div key={`${d.state}-${d.district}`} className="p-3 rounded-xl bg-red-50/30 border border-red-100 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{d.district}, {d.state}</div>
                        <div className="text-[11px] text-slate-500">{d.count} works scored</div>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-red-700 text-sm">{d.avg_risk}</div>
                        <div className="text-[10px] text-red-600 font-semibold">Avg Risk</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
