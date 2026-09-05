import React, { useState, useEffect } from 'react';
import { ScreenView, AIAlert, PortalPov } from '../types';
import { 
  KPI_METRICS, 
  RECENT_AI_ALERTS, 
  ALL_ALERTS 
} from '../data/mockData';
import { IndiaRiskMap, DistrictPoint } from '../components/common/IndiaRiskMap';
import { InvestigateModal } from '../components/modals/InvestigateModal';
import { api, BackendOverview } from '../services/api';
import { 
  TrendingUp, 
  AlertOctagon, 
  AlertTriangle, 
  Info, 
  ArrowUpRight, 
  ShieldAlert, 
  CheckCircle2, 
  Layers,
  FileCheck2,
  Eye,
  Database
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface DashboardViewProps {
  onNavigate: (view: ScreenView) => void;
  onSelectProject?: (projectId: string) => void;
  currentPov?: PortalPov;
}

// Vibrant status breakdown with semantic colors
const PROJECT_STATUS_BREAKDOWN = [
  { name: 'In Progress', value: 34, color: '#F59E0B' },
  { name: 'Recommended', value: 22, color: '#3B82F6' },
  { name: 'Completed', value: 22, color: '#10B981' },
  { name: 'Sanctioned', value: 18, color: '#8B5CF6' },
  { name: 'Delayed', value: 4, color: '#EF4444' },
];

// Approximate SVG anchors (viewBox "-114 -50.4 611.9 695.7") used to place
// live district hotspots from the backend dataset on the map.
const STATE_SVG_COORDS: Record<string, { x: number; y: number }> = {
  'Jammu & Kashmir': { x: 55, y: 10 },
  'Jammu and Kashmir': { x: 55, y: 10 },
  'Ladakh': { x: 75, y: -5 },
  'Himachal Pradesh': { x: 50, y: 60 },
  'Punjab': { x: 20, y: 85 },
  'Chandigarh': { x: 30, y: 90 },
  'Uttarakhand': { x: 85, y: 85 },
  'Haryana': { x: 15, y: 115 },
  'Delhi': { x: 28, y: 120 },
  'Rajasthan': { x: 45, y: 180 },
  'Uttar Pradesh': { x: 215, y: 195 },
  'Bihar': { x: 255, y: 205 },
  'Sikkim': { x: 320, y: 180 },
  'Arunachal Pradesh': { x: 430, y: 190 },
  'Nagaland': { x: 442, y: 225 },
  'Manipur': { x: 446, y: 255 },
  'Mizoram': { x: 420, y: 290 },
  'Tripura': { x: 395, y: 275 },
  'Assam': { x: 385, y: 220 },
  'Meghalaya': { x: 360, y: 250 },
  'West Bengal': { x: 305, y: 235 },
  'Jharkhand': { x: 275, y: 265 },
  'Odisha': { x: 255, y: 310 },
  'Chhattisgarh': { x: 200, y: 310 },
  'Telangana': { x: 110, y: 390 },
  'Andhra Pradesh': { x: 120, y: 455 },
  'Tamil Nadu': { x: 125, y: 555 },
  'Puducherry': { x: 140, y: 545 },
  'Kerala': { x: 95, y: 560 },
  'Goa': { x: 35, y: 450 },
  'Karnataka': { x: 75, y: 490 },
  'Maharashtra': { x: 75, y: 360 },
  'Gujarat': { x: 0, y: 300 },
  'Madhya Pradesh': { x: 140, y: 280 },
  'Lakshadweep': { x: -40, y: 560 },
  'Andaman & Nicobar': { x: 390, y: 480 },
  'Andaman and Nicobar': { x: 390, y: 480 },
  'Dadra & Nagar Haveli': { x: 10, y: 350 },
  'Daman & Diu': { x: 0, y: 340 },
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onSelectProject,
  currentPov = 'admin'
}) => {
  const [selectedAlert, setSelectedAlert] = useState<AIAlert | null>(null);
  const [overview, setOverview] = useState<BackendOverview | null>(null);
  const [liveAlerts, setLiveAlerts] = useState<AIAlert[]>([]);

  const isViewer = currentPov === 'viewer';

  // Live status breakdown from the DB (falls back to the demo distribution)
  const statusBreakdown = React.useMemo(() => {
    if (!overview?.status_breakdown || Object.keys(overview.status_breakdown).length === 0) {
      return PROJECT_STATUS_BREAKDOWN;
    }
    const palette = ['#F59E0B', '#3B82F6', '#10B981', '#8B5CF6', '#EF4444', '#06B6D4', '#F97316'];
    return Object.entries(overview.status_breakdown)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count], idx) => {
        const total = Object.values(overview.status_breakdown!).reduce((s, c) => s + c, 0) || 1;
        return {
          name: name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          value: Math.round((count / total) * 1000) / 10,
          color: palette[idx % palette.length],
        };
      });
  }, [overview]);

  const totalWorksForDonut = overview?.total_works ?? null;

  // Live district risk hotspots straight from the dataset (top 10 by avg engine score)
  const mapPoints: DistrictPoint[] | undefined = React.useMemo(() => {
    if (!overview?.by_district?.length) return undefined;
    return overview.by_district.slice(0, 10).map((d, idx) => {
      const anchor = STATE_SVG_COORDS[d.state] || { x: 230, y: 300 };
      const h = (d.district || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
      const riskScore = Math.round(d.avg_risk);
      const riskLevel = riskScore >= 70 ? 'High' as const : riskScore >= 40 ? 'Medium' as const : 'Low' as const;
      return {
        id: `live-${idx}`,
        name: d.district,
        state: d.state,
        x: anchor.x + ((h % 30) - 15),
        y: anchor.y + (((h >> 2) % 24) - 12),
        riskScore,
        riskLevel,
        activeProjects: d.count,
        flaggedIssue: `Avg engine risk ${d.avg_risk} across ${d.count.toLocaleString('en-IN')} scored works`,
      };
    });
  }, [overview]);

  const formatLastRun = (iso: string | null) => {
    if (!iso) return 'Last model execution pending — run detection to populate';
    const then = new Date(iso).getTime();
    if (Number.isNaN(then)) return `Last model execution: ${iso}`;
    const mins = Math.round((Date.now() - then) / 60000);
    if (mins < 1) return 'Last model execution completed just now';
    if (mins < 60) return `Last model execution completed ${mins} min${mins === 1 ? '' : 's'} ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `Last model execution completed ${hrs} hour${hrs === 1 ? '' : 's'} ago`;
    return `Last model execution: ${iso.split('T')[0]}`;
  };

  useEffect(() => {
    let active = true;
    api.getOverview().then((data) => {
      if (active && data) {
        setOverview(data);
      }
    });
    api.getAlerts().then((res) => {
      if (active && res.items.length > 0) {
        setLiveAlerts(res.items.slice(0, 5));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenAlert = (alertMeta: typeof RECENT_AI_ALERTS[0] | AIAlert) => {
    if ('projectName' in alertMeta) {
      setSelectedAlert(alertMeta as AIAlert);
      return;
    }
    const fullAlert = ALL_ALERTS.find(a => a.workId.includes(alertMeta.workId) || alertMeta.workId.includes(a.workId)) || {
      id: alertMeta.id,
      workId: alertMeta.workId,
      projectName: alertMeta.title,
      district: alertMeta.location.split(',')[0],
      state: alertMeta.location.split(',')[1]?.trim() || 'India',
      riskScore: alertMeta.severity === 'High' ? 78 : alertMeta.severity === 'Medium' ? 64 : 42,
      issue: alertMeta.title,
      status: 'Open' as const,
      date: 'Today',
      severity: alertMeta.severity,
      details: alertMeta.meta,
    };
    setSelectedAlert(fullAlert);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-sans bg-white">
      {/* Welcome Banner with Blue Line */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b-2 border-blue-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {currentPov === 'admin' 
              ? 'Welcome, Rakesh Sharma' 
              : currentPov === 'user'
                ? 'Welcome, Suresh Patel'
                : 'Welcome, Priya Sharma'}
          </h1>
          <p className="text-xs text-blue-700 font-medium mt-0.5">
            {currentPov === 'admin'
              ? 'Central Nodal Agency Dashboard • Ministry of Statistics & Programme Implementation'
              : currentPov === 'user'
                ? 'District Authority Portal • Jaipur District Collectorate'
                : 'Public Transparency Portal • Default User (View-Only Mode)'}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border-2 border-blue-300 text-blue-700 font-bold rounded-lg shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Real-time eSAKSHI Stream
          </span>
        </div>
      </div>

      {/* Top 4 KPI Metric Cards in White with Blue Borders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Recommendations / Works */}
        <div className="bg-white p-4 rounded-xl border-2 border-blue-200 shadow-xs hover:border-blue-500 transition">
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
            <span>Total Works Logged</span>
            <Layers className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {overview ? overview.total_works.toLocaleString('en-IN') : KPI_METRICS.totalRecommendations.count}
          </div>
          <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 mt-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{overview ? 'Synced from SQLite DB (44k+)' : KPI_METRICS.totalRecommendations.change}</span>
          </div>
        </div>

        {/* Total Sanctions */}
        <div className="bg-white p-4 rounded-xl border-2 border-blue-200 shadow-xs hover:border-blue-500 transition">
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
            <span>Total Sanctions</span>
            <FileCheck2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {overview ? `₹${(overview.total_sanctioned / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 1 })} Cr` : KPI_METRICS.totalSanctions.count}
          </div>
          <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 mt-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{overview ? 'Across all parliamentary works' : KPI_METRICS.totalSanctions.change}</span>
          </div>
        </div>

        {/* Payments Released */}
        <div className="bg-white p-4 rounded-xl border-2 border-blue-200 shadow-xs hover:border-blue-500 transition">
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
            <span>Payments Released</span>
            <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">Recorded Spend</span>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {overview && overview.total_expenditure != null
              ? `₹${(overview.total_expenditure / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 1 })} Cr`
              : KPI_METRICS.totalPaymentsReleased.count}
          </div>
          <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 mt-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{overview && overview.total_expenditure != null ? 'Sum of all expenditure records in DB' : KPI_METRICS.totalPaymentsReleased.change}</span>
          </div>
        </div>

        {/* Completed Works */}
        <div className="bg-white p-4 rounded-xl border-2 border-blue-200 shadow-xs hover:border-blue-500 transition">
          <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
            <span>Completed Works</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {overview && overview.completed_works != null
              ? overview.completed_works.toLocaleString('en-IN')
              : KPI_METRICS.completedWorks.count}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-medium">
            {overview && overview.completed_works != null ? 'Works with "completed" status in DB' : KPI_METRICS.completedWorks.change}
          </div>
        </div>
      </div>

      {/* Row 2: AI Risk Overview Banner & Works Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Risk Overview Banner */}
        <div className="lg:col-span-7 bg-white p-5 rounded-xl border-2 border-blue-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-blue-100 pb-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-blue-600" />
                <h2 className="font-bold text-sm text-slate-900">
                  Real-time Neural Risk Analysis
                </h2>
              </div>
              <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                Continuous ML Screening
              </span>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              AI scanning across cost variance benchmarks, GPS geofence drift, duplicate image hashes, and vendor concentration patterns.
            </p>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-white border-2 border-red-200 shadow-2xs">
                <div className="text-red-700 font-bold text-lg leading-tight">
                  {overview ? overview.by_tier.high : 842}
                </div>
                <div className="text-[11px] font-semibold text-slate-700 mt-0.5">High Risk Flags</div>
                <div className="text-[10px] text-red-600 font-medium mt-1">Audit Required</div>
              </div>

              <div className="p-3 rounded-lg bg-white border-2 border-amber-200 shadow-2xs">
                <div className="text-amber-700 font-bold text-lg leading-tight">
                  {overview ? overview.by_tier.medium : 1126}
                </div>
                <div className="text-[11px] font-semibold text-slate-700 mt-0.5">Medium Risk</div>
                <div className="text-[10px] text-amber-600 font-medium mt-1">Under Scrutiny</div>
              </div>

              <div className="p-3 rounded-lg bg-white border-2 border-blue-200 shadow-2xs">
                <div className="text-blue-700 font-bold text-lg leading-tight">
                  {overview ? overview.open_alerts : 438}
                </div>
                <div className="text-[11px] font-semibold text-slate-700 mt-0.5">Open Alerts</div>
                <div className="text-[10px] text-blue-600 font-medium mt-1">Awaiting Review</div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-blue-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 text-[11px]">{formatLastRun(overview?.last_run ?? null)}</span>
            <button
              onClick={() => onNavigate('alerts')}
              className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 text-xs"
            >
              <span>{isViewer ? 'Explore All Flags' : 'Investigate Flags'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Works Status Distribution Donut Chart */}
        <div className="lg:col-span-5 bg-white p-5 rounded-xl border-2 border-blue-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-blue-100 pb-2 mb-2">
            <h2 className="font-bold text-sm text-slate-900">
              Works Status Breakdown
            </h2>
            <span className="text-[10px] font-mono text-slate-500 font-semibold">
              {totalWorksForDonut ? `${totalWorksForDonut.toLocaleString('en-IN')} Total` : '1,24,532 Total'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center flex-1">
            <div className="sm:col-span-6 h-40 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: any) => [`${value}%`, 'Percentage']} 
                    contentStyle={{ fontSize: '11px', borderRadius: '8px', border: '2px solid #93C5FD' }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Counter */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-sm font-extrabold text-slate-900 leading-none">
                  {totalWorksForDonut ? totalWorksForDonut.toLocaleString('en-IN') : '1,24,532'}
                </span>
                <span className="text-[10px] text-slate-500 font-semibold mt-0.5">Total Works</span>
              </div>
            </div>

            {/* Legend breakdown */}
            <div className="sm:col-span-6 space-y-1.5 text-xs border-l border-blue-100 pl-3">
              {statusBreakdown.map((item) => (
                <div key={item.name} className="flex items-center justify-between py-0.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }}></span>
                    <span className="text-slate-700 font-medium">{item.name}</span>
                  </div>
                  <span className="font-bold text-slate-900">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: India Project Risk Map & Recent AI Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* India - Project Risk Map Box */}
        <div className="lg:col-span-6 bg-white p-5 rounded-xl border-2 border-blue-200 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-2 border-b border-blue-100 pb-2">
            <div>
              <h2 className="font-bold text-sm text-slate-900">
                India — Project Risk Map
              </h2>
              <p className="text-[11px] text-blue-600 font-medium">
                {overview
                  ? `${overview.by_district.length} districts scored • Top hotspots by avg engine risk`
                  : 'Official Survey of India boundaries across 700+ districts'}
              </p>
            </div>
            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-300 px-2 py-0.5 rounded">
              Hover pins for details
            </span>
          </div>

          <div className="flex-1 min-h-[300px] flex items-center justify-center">
            <IndiaRiskMap
              points={mapPoints}
              onSelectDistrict={(dp) => {
                if (dp.name === 'Jaipur') {
                  onNavigate('project-detail');
                } else {
                  onNavigate('alerts');
                }
              }}
            />
          </div>
        </div>

        {/* Recent AI Alerts Box */}
        <div className="lg:col-span-6 bg-white p-5 rounded-xl border-2 border-blue-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3 border-b border-blue-100 pb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-blue-600" />
              <h2 className="font-bold text-sm text-slate-800">
                Recent AI Alerts
              </h2>
            </div>
            <button
              onClick={() => onNavigate('alerts')}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* List of alerts in White cards with Blue borders */}
          <div className="space-y-2.5 overflow-y-auto max-h-[300px] pr-1">
            {(liveAlerts.length > 0
              ? liveAlerts.map(a => ({
                  id: a.id,
                  title: a.projectName,
                  location: `${a.district}, ${a.state}`,
                  meta: a.workId,
                  severity: a.severity,
                  workId: a.workId,
                  fullAlert: a,
                }))
              : RECENT_AI_ALERTS
            ).map((alert) => (
              <div
                key={alert.id}
                onClick={() => handleOpenAlert('fullAlert' in alert ? (alert as any).fullAlert : alert)}
                className="p-3 rounded-xl border-2 border-blue-100 hover:border-blue-400 bg-white hover:bg-blue-50/30 cursor-pointer transition flex items-start gap-3 text-xs group shadow-2xs"
              >
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 mt-0.5 border ${
                  alert.severity === 'High'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : alert.severity === 'Medium'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}>
                  {alert.severity}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="font-bold text-slate-900 truncate group-hover:text-blue-600 transition">
                    {alert.title}
                  </div>
                  <div className="text-slate-500 text-[11px] mt-0.5 flex items-center gap-2">
                    <span className="text-blue-700 font-medium">{alert.location}</span>
                    <span className="text-blue-300">•</span>
                    <span className="font-mono text-slate-700 font-semibold">{alert.meta}</span>
                  </div>
                </div>

                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenAlert('fullAlert' in alert ? (alert as any).fullAlert : alert);
                  }}
                  className="px-2.5 py-1 bg-white hover:bg-blue-600 hover:text-white rounded-lg text-[11px] font-bold text-blue-700 border border-blue-300 transition shrink-0"
                >
                  {isViewer ? 'View' : 'Review'}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-blue-100 flex items-center justify-between text-xs text-slate-500">
            <span className="text-blue-700 font-medium">eSAKSHI Real-time AI pipeline active</span>
            <button 
              onClick={() => onNavigate('verification')}
              className="text-blue-600 hover:underline font-bold flex items-center gap-1"
            >
              <span>Audit Document & Geo Verification</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Deep-dive modal if opened */}
      <InvestigateModal
        alert={selectedAlert}
        onClose={() => setSelectedAlert(null)}
        onViewProject={(a) => {
          setSelectedAlert(null);
          onSelectProject?.(`bw-${a.backendWorkId}`);
        }}
        currentPov={currentPov}
      />
    </div>
  );
};
