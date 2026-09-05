import React, { useState, useEffect } from 'react';
import { ScreenView, ProjectWork } from '../types';
import { SAMPLE_PROJECTS } from '../data/mockData';
import { api, BackendWorkDetail, mapBackendWorkToProjectWork } from '../services/api';
import { RiskGauge } from '../components/common/RiskGauge';
import { StatusBadge } from '../components/common/StatusBadge';
import { SanctionDocViewer } from '../components/common/SanctionDocViewer';
import { 
  ArrowLeft, 
  Share2, 
  MapPin, 
  Building2, 
  FileText, 
  ShieldAlert,
  Database
} from 'lucide-react';

interface ProjectDetailViewProps {
  onNavigate: (view: ScreenView) => void;
  projectId?: string;
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({
  onNavigate,
  projectId = 'proj-1',
}) => {
  const [activeTab, setActiveTab] = useState<'Overview' | 'Timeline' | 'Documents' | 'Images & Geo' | 'Payments' | 'AI Analysis'>('Overview');
  const [copiedShare, setCopiedShare] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [backendDetail, setBackendDetail] = useState<BackendWorkDetail | null>(null);
  const [project, setProject] = useState<ProjectWork>(
    SAMPLE_PROJECTS.find(p => p.id === projectId) || SAMPLE_PROJECTS[0]
  );

  useEffect(() => {
    let active = true;
    const isBackendId = projectId.startsWith('bw-') || !isNaN(Number(projectId));
    if (isBackendId) {
      api.getWorkDetail(projectId).then((detail) => {
        if (active && detail) {
          setBackendDetail(detail);
          setProject(mapBackendWorkToProjectWork(detail));
        }
      });
    } else {
      const mock = SAMPLE_PROJECTS.find(p => p.id === projectId);
      if (mock) setProject(mock);
    }
    return () => {
      active = false;
    };
  }, [projectId]);

  const handleShare = () => {
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-sans bg-white">
      {/* Breadcrumbs & Share with Blue Line */}
      <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-blue-100">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => onNavigate('dashboard')} 
            className="text-blue-600 hover:text-blue-800 flex items-center gap-1 font-bold transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Projects</span>
          </button>
          <span className="text-blue-300">/</span>
          <span className="font-mono text-slate-800 font-bold">{project.workId}</span>
        </div>

        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-blue-200 hover:border-blue-400 bg-white hover:bg-blue-50 text-blue-700 text-xs font-bold transition shadow-2xs"
        >
          <Share2 className="w-3.5 h-3.5 text-blue-600" />
          <span>{copiedShare ? 'Link Copied!' : 'Share'}</span>
        </button>
      </div>

      {/* Project Title & Risk Badge Card */}
      <div className="bg-white p-6 rounded-2xl border-2 border-blue-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-blue-100 pb-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                {project.name}
              </h1>
              <span className={`px-3 py-1 rounded-full text-xs font-bold border-2 flex items-center gap-1.5 ${
                project.riskLevel === 'High'
                  ? 'bg-red-50 text-red-700 border-red-300'
                  : project.riskLevel === 'Medium'
                  ? 'bg-amber-50 text-amber-700 border-amber-300'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-300'
              }`}>
                <span className={`w-2 h-2 rounded-full animate-pulse ${
                  project.riskLevel === 'High'
                    ? 'bg-red-500'
                    : project.riskLevel === 'Medium'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}></span>
                {project.riskLevel} Risk Flag
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              <span className="text-blue-700 font-semibold">{project.district}, {project.state}</span>
              <span className="mx-2 text-blue-300">•</span>
              Recommended by: <strong className="text-slate-800 font-bold">{project.recommendedBy}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('verification')}
              className="px-3.5 py-2 rounded-lg border-2 border-blue-300 bg-white hover:bg-blue-50 text-blue-700 text-xs font-bold flex items-center gap-1.5 transition shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              <span>Verify Docs & Geo</span>
            </button>
          </div>
        </div>

        {/* Sub Navigation Tabs with Blue Line */}
        <div className="flex items-center gap-1 border-b-2 border-blue-200 overflow-x-auto text-xs font-semibold">
          {(['Overview', 'Timeline', 'Documents', 'Images & Geo', 'Payments', 'AI Analysis'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 border-b-2 transition whitespace-nowrap ${
                activeTab === tab
                  ? 'border-blue-600 text-blue-600 font-bold bg-blue-50/50'
                  : 'border-transparent text-slate-500 hover:text-blue-700 hover:bg-blue-50/20'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab Content: Overview in Blue Line Boxes */}
        {activeTab === 'Overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            {/* Gallery on Left */}
            <div className="lg:col-span-4 space-y-3">
              <div className="rounded-xl overflow-hidden border-2 border-blue-200 bg-white aspect-video relative group shadow-2xs">
                <img
                  src={project.images[activeImageIdx] || project.thumbnail}
                  alt={project.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute bottom-2 left-2 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-md text-[10px] text-blue-900 border border-blue-300 font-bold flex items-center gap-1 shadow-xs">
                  <MapPin className="w-3 h-3 text-blue-600" />
                  <span>26.9124° N, 75.7876° E</span>
                </div>
              </div>

              {/* Thumbnails row */}
              <div className="flex items-center gap-2">
                {project.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-14 h-12 rounded-lg overflow-hidden border-2 transition ${
                      activeImageIdx === idx ? 'border-blue-600 ring-2 ring-blue-100' : 'border-blue-200 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="thumb" className="w-full h-full object-cover" />
                  </button>
                ))}
                <button
                  onClick={() => setActiveTab('Images & Geo')}
                  className="w-12 h-12 rounded-lg border-2 border-blue-200 bg-white flex items-center justify-center text-xs font-bold text-blue-700 hover:bg-blue-50 transition"
                >
                  +3
                </button>
              </div>
            </div>

            {/* Project Metadata Grid in Center */}
            <div className="lg:col-span-5 border-2 border-blue-200 rounded-xl p-4 bg-white space-y-3 text-xs shadow-2xs">
              <div className="grid grid-cols-2 gap-y-3 gap-x-4">
                <div className="border-b border-blue-100 pb-2">
                  <div className="text-blue-700 text-[11px] font-bold">Project ID</div>
                  <div className="font-mono font-bold text-slate-900 text-[11px] mt-0.5">{project.workId}</div>
                </div>

                <div className="border-b border-blue-100 pb-2">
                  <div className="text-blue-700 text-[11px] font-bold">Sector</div>
                  <div className="font-bold text-slate-800 mt-0.5">{project.sector}</div>
                </div>

                <div className="border-b border-blue-100 pb-2">
                  <div className="text-blue-700 text-[11px] font-bold">Estimated Cost</div>
                  <div className="font-extrabold text-slate-900 mt-0.5">₹{project.estimatedCost.toLocaleString('en-IN')}</div>
                </div>

                <div className="border-b border-blue-100 pb-2">
                  <div className="text-blue-700 text-[11px] font-bold">Sanctioned Amount</div>
                  <div className="font-extrabold text-blue-700 mt-0.5">₹{project.sanctionedAmount.toLocaleString('en-IN')}</div>
                </div>

                <div className="border-b border-blue-100 pb-2">
                  <div className="text-blue-700 text-[11px] font-bold">Recommended Date</div>
                  <div className="font-medium text-slate-700 mt-0.5">{project.recommendedDate}</div>
                </div>

                <div className="border-b border-blue-100 pb-2">
                  <div className="text-blue-700 text-[11px] font-bold">Sanction Date</div>
                  <div className="font-medium text-slate-700 mt-0.5">{project.sanctionDate}</div>
                </div>

                <div className="col-span-2 border-b border-blue-100 pb-2">
                  <div className="text-blue-700 text-[11px] font-bold">Implementing Agency</div>
                  <div className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>{project.executingAgency}</span>
                  </div>
                </div>

                <div>
                  <div className="text-blue-700 text-[11px] font-bold">Current Status</div>
                  <div className="mt-1">
                    <StatusBadge status={project.currentStatus} type="project" />
                  </div>
                </div>

                <div>
                  <div className="text-blue-700 text-[11px] font-bold">Expected Completion</div>
                  <div className="font-bold text-slate-800 mt-0.5">{project.expectedCompletion}</div>
                </div>
              </div>
            </div>

            {/* AI Risk Score on Right in White card with Blue border */}
            <div className="lg:col-span-3 border-2 border-blue-300 bg-white rounded-xl p-4 flex flex-col justify-between shadow-2xs">
              <div>
                <div className="flex items-center justify-between mb-2 border-b border-blue-100 pb-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-600" />
                    AI Risk Score
                  </span>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-red-50 text-red-700 font-bold border border-red-200">
                    Anomaly
                  </span>
                </div>

                <div className="my-2 flex justify-center">
                  <RiskGauge score={project.riskScore} size={115} strokeWidth={11} showDetails={false} />
                </div>

                <div className="space-y-1.5 mt-3 pt-3 border-t border-blue-200 text-xs">
                  <div className="text-[11px] font-bold text-slate-900">Why flagged?</div>
                  <ul className="space-y-1.5 text-[11px] text-slate-700">
                    {project.flaggedReasons.map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0 mt-1"></span>
                        <span className="leading-tight">{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button
                onClick={() => setActiveTab('AI Analysis')}
                className="w-full mt-4 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs border border-blue-700 transition"
              >
                View Full AI Analysis
              </button>
            </div>
          </div>
        )}

        {/* Tab Content: Timeline */}
        {activeTab === 'Timeline' && (
          <div className="py-4 space-y-4 text-xs">
            <div className="border-l-2 border-blue-400 pl-4 ml-2 space-y-6">
              <div className="relative">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 absolute -left-[23px] top-1 ring-4 ring-emerald-100"></span>
                <div className="font-bold text-slate-900">Stage 1: Recommendation by MP</div>
                <div className="text-slate-500 text-[11px]">12 Mar 2024 • Submitted on eSAKSHI Portal</div>
              </div>
              <div className="relative">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 absolute -left-[23px] top-1 ring-4 ring-emerald-100"></span>
                <div className="font-bold text-slate-900">Stage 2: Sanction by District Collector</div>
                <div className="text-slate-500 text-[11px]">02 Apr 2024 • Sanction Order F.4(12)MPLADS/2024/1187 Issued</div>
              </div>
              <div className="relative">
                <span className="w-3.5 h-3.5 rounded-full bg-amber-500 absolute -left-[23px] top-1 ring-4 ring-amber-100 animate-pulse"></span>
                <div className="font-bold text-amber-900">Stage 3: Foundation & Plinth Work (Under Investigation)</div>
                <div className="text-slate-500 text-[11px]">12 Apr 2024 - 01 Aug 2024 • 4 asset images verified with geotags</div>
                <div className="mt-1 text-amber-700 text-[11px] font-bold">⚠️ Cost escalation anomaly flagged by ML system</div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content: Documents */}
        {activeTab === 'Documents' && (
          <div className="py-2">
            <SanctionDocViewer />
          </div>
        )}

        {/* Tab Content: Images & Geo */}
        {activeTab === 'Images & Geo' && (
          <div className="py-2 space-y-4">
            <div className="flex items-center justify-between text-xs border-b border-blue-100 pb-2">
              <span className="font-bold text-slate-800">Verified On-Site Construction Photos</span>
              <button 
                onClick={() => onNavigate('verification')}
                className="text-blue-600 hover:underline font-bold"
              >
                Open Full Verification Console →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {project.images.map((img, i) => (
                <div key={i} className="border-2 border-blue-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                  <img src={img} alt="site photo" className="w-full h-36 object-cover" />
                  <div className="p-2.5 text-[11px] space-y-1">
                    <div className="font-bold text-slate-900">Inspection Milestone {i + 1}</div>
                    <div className="text-slate-500 flex items-center justify-between">
                      <span className="font-mono text-[10px] text-blue-600">26.9124° N, 75.7876° E</span>
                      <span className="text-emerald-600 font-bold">✓ Valid</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab Content: Payments */}
        {activeTab === 'Payments' && (
          <div className="py-2 space-y-4 text-xs">
            {backendDetail?.expenditures && backendDetail.expenditures.length > 0 ? (
              <div className="border-2 border-blue-200 rounded-xl overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-blue-50 text-blue-900 font-bold border-b-2 border-blue-200">
                    <tr>
                      <th className="p-3">Invoice / Record</th>
                      <th className="p-3">Executing Vendor / Beneficiary</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Disbursed Date</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-100 text-slate-700">
                    {backendDetail.expenditures.map((exp, idx) => (
                      <tr key={idx} className={idx % 2 === 1 ? 'bg-blue-50/20' : ''}>
                        <td className="p-3 font-semibold font-mono text-slate-900">{exp.invoice_no || `INV-MPLAD-${idx + 1}`}</td>
                        <td className="p-3">{exp.vendor_name || 'Designated Implementing Agency'}</td>
                        <td className="p-3 font-mono font-bold text-slate-900">₹{exp.amount.toLocaleString('en-IN')}</td>
                        <td className="p-3">{exp.expenditure_date ? exp.expenditure_date.split('T')[0] : '2024-03-15'}</td>
                        <td className="p-3"><StatusBadge status="Completed" type="project" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="border-2 border-amber-200 rounded-xl p-4 text-amber-800 font-semibold">
                No expenditure records in the database for this work — the payment trail is missing. The detection engine reports this as a data-quality gap, not a finding of fraud.
              </div>
            )}

            {/* Sanction installments — exact backend records */}
            {backendDetail?.sanctions && backendDetail.sanctions.length > 0 && (
              <div className="border-2 border-blue-200 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-blue-50 border-b-2 border-blue-200 font-bold text-blue-900">Sanction Orders (from DB)</div>
                <table className="w-full text-left">
                  <thead className="text-blue-900 font-bold border-b border-blue-100">
                    <tr>
                      <th className="p-3">Order No</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Sanctioned Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-100 text-slate-700">
                    {backendDetail.sanctions.map((s, idx) => (
                      <tr key={idx}>
                        <td className="p-3 font-mono font-semibold text-slate-900">{s.order_no || '—'}</td>
                        <td className="p-3 font-mono font-bold text-slate-900">₹{s.amount.toLocaleString('en-IN')}</td>
                        <td className="p-3">{s.sanctioned_date || 'Not recorded'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Utilization certificates — exact backend records */}
            {backendDetail?.ucs && backendDetail.ucs.length > 0 && (
              <div className="border-2 border-emerald-200 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-emerald-50 border-b-2 border-emerald-200 font-bold text-emerald-900">Utilization Certificates (from DB)</div>
                <table className="w-full text-left">
                  <thead className="text-emerald-900 font-bold border-b border-emerald-100">
                    <tr>
                      <th className="p-3">UC No</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">UC Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-50 text-slate-700">
                    {backendDetail.ucs.map((u, idx) => (
                      <tr key={idx}>
                        <td className="p-3 font-mono font-semibold text-slate-900">{u.uc_no || '—'}</td>
                        <td className="p-3 font-mono font-bold text-slate-900">₹{u.amount.toLocaleString('en-IN')}</td>
                        <td className="p-3">{u.uc_date || 'Not recorded'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Data quality — reported separately by the engine */}
            {backendDetail?.data_quality && (
              <div className="p-3.5 rounded-xl bg-white border-2 border-blue-200 text-slate-700 space-y-1">
                <div className="font-bold text-slate-900">Data Quality Score: {backendDetail.data_quality.score ?? '—'}/100</div>
                {backendDetail.data_quality.issues.length > 0 ? (
                  <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                    {backendDetail.data_quality.issues.map((iss, idx) => (
                      <li key={idx}><span className="font-semibold">{iss.type}</span> on <span className="font-mono">{iss.field}</span>: {iss.detail}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-emerald-700 font-semibold">No data-quality issues recorded for this work.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab Content: AI Analysis */}
        {activeTab === 'AI Analysis' && (
          <div className="py-2 space-y-4 text-xs">
            <div className="p-4 bg-white border-2 border-blue-300 rounded-xl space-y-3 text-slate-800">
              <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                <h3 className="font-bold text-sm text-blue-950 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-blue-600" />
                  Neural Anomaly Breakdown
                </h3>
                <span className="text-xs text-blue-600 font-mono font-bold">Model: rules-stats-ml-v2</span>
              </div>

              {backendDetail?.risk?.flags && backendDetail.risk.flags.length > 0 ? (
                <div className="space-y-3">
                  {backendDetail.risk.flags.map((flag, idx) => (
                    <div key={idx} className="p-3 rounded-lg border border-red-200 bg-red-50/30 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-red-800 font-mono text-[11px] uppercase">{flag.code.replace(/_/g, ' ')}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 uppercase">{flag.severity}</span>
                      </div>
                      <p className="text-slate-700 text-xs">{flag.reason}</p>
                      {flag.evidence && (
                        <p className="text-[11px] text-slate-500 font-mono bg-white p-1.5 rounded border border-red-100">{flag.evidence}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-600 text-xs leading-relaxed">
                  Project cost per built-up square foot is calculated at ₹3,800/sq.ft. The standard schedule of rates (SoR) approved by Rajasthan PWD for Community Centres is ₹1,550/sq.ft. This constitutes a +145% variance. Furthermore, vendor XYZ Construction Ltd. has secured 12 similar projects across 2 districts in 90 days.
                </p>
              )}

              <div className="pt-2 flex gap-3">
                <button 
                  onClick={() => onNavigate('alerts')}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg border border-blue-700 transition shadow-2xs"
                >
                  Proceed to Alert Management
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
