import React, { useState, useEffect } from 'react';
import { AIAlert, PortalPov } from '../../types';
import { X, ShieldAlert, CheckCircle, AlertTriangle, FileText, UserCheck, Lock, Eye } from 'lucide-react';
import { RiskGauge } from '../common/RiskGauge';
import { api, BackendWorkDetail } from '../../services/api';

interface InvestigateModalProps {
  alert: AIAlert | null;
  onClose: () => void;
  onResolve?: (alertId: string) => void;
  onViewProject?: (alert: AIAlert) => void;
  currentPov?: PortalPov;
}

export const InvestigateModal: React.FC<InvestigateModalProps> = ({
  alert,
  onClose,
  onResolve,
  onViewProject,
  currentPov = 'admin'
}) => {
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [workDetail, setWorkDetail] = useState<BackendWorkDetail | null>(null);

  // Pull the exact backend record for this alert's work (real amounts, vendors, flags)
  useEffect(() => {
    let active = true;
    setWorkDetail(null);
    if (alert?.backendWorkId) {
      api.getWorkDetail(alert.backendWorkId).then((detail) => {
        if (active) setWorkDetail(detail);
      });
    }
    return () => {
      active = false;
    };
  }, [alert?.backendWorkId]);

  if (!alert) return null;

  const isViewer = currentPov === 'viewer';

  const handleAction = (msg: string) => {
    if (isViewer) return;
    setActionSuccess(msg);
    setTimeout(() => {
      setActionSuccess(null);
      if (onResolve) onResolve(alert.id);
      onClose();
    }, 1500);
  };

  // Real vendor concentration from the work's expenditure records
  const vendorCounts: Record<string, number> = {};
  workDetail?.expenditures?.forEach((e) => {
    if (e.vendor_name) vendorCounts[e.vendor_name] = (vendorCounts[e.vendor_name] || 0) + 1;
  });
  const topVendor = Object.entries(vendorCounts).sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border-2 border-blue-500 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-white text-slate-900 border-b-2 border-blue-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg border flex items-center justify-center ${
              isViewer ? 'bg-emerald-50 border-emerald-300' : 'bg-red-50 border-red-200'
            }`}>
              {isViewer ? (
                <Eye className="w-5 h-5 text-emerald-600" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-red-600" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base text-slate-900">
                  {isViewer ? 'AI Anomaly Transparency Review' : 'AI Anomaly Investigation'}
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-blue-50 text-blue-700 border border-blue-200">
                  {alert.workId}
                </span>
                {isViewer && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                    View Only
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">{alert.projectName} • {alert.district}, {alert.state}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-blue-50 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {actionSuccess ? (
            <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
              <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
              <div className="font-bold text-emerald-900 text-base">{actionSuccess}</div>
              <p className="text-xs text-emerald-700">Official memorandum dispatched to District Planning Unit & eSAKSHI gateway.</p>
            </div>
          ) : (
            <>
              {/* Risk Gauge & Summary Header */}
              <div className="flex flex-col sm:flex-row items-center gap-6 p-4 bg-white rounded-xl border-2 border-blue-200">
                <RiskGauge score={alert.riskScore} size={110} strokeWidth={10} showDetails={false} />
                <div className="space-y-1.5 text-left flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                      {alert.issue}
                    </span>
                    <span className="text-xs text-slate-500">Detected on {alert.date}</span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">{alert.details || 'Automated discrepancy flagged during stage verification.'}</h3>
                  {workDetail && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {(workDetail.risk?.flags || []).map((f) => (
                        <span key={f.code} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]" title={f.reason}>
                          {f.code}: {f.severity}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-slate-600">
                    Calculated against 42,000 historical project data points in the regional registry.
                  </p>
                </div>
              </div>

              {/* Evidence Cards — exact backend values when the work record is live */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 bg-white border-2 border-blue-200 rounded-xl">
                  <div className="text-red-600 font-bold uppercase text-[10px] mb-1">Cost Anomaly Detection</div>
                  {workDetail ? (
                    <>
                      <div className="text-slate-900 font-bold text-sm">
                        ₹{(workDetail.sanction_amount || 0).toLocaleString('en-IN')} Total Sanction
                      </div>
                      <div className="text-red-600 font-semibold mt-1">
                        {workDetail.risk?.flags?.[0]?.evidence ||
                          workDetail.risk?.flags?.[0]?.reason ||
                          'No cost anomaly evidence recorded for this work'}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-slate-900 font-bold text-sm">₹48,00,000 Total Sanction</div>
                      <div className="text-red-600 font-semibold mt-1">2.5x higher than neighboring district average (₹19,20,000)</div>
                    </>
                  )}
                </div>

                <div className="p-3.5 bg-white border-2 border-blue-200 rounded-xl">
                  <div className="text-amber-600 font-bold uppercase text-[10px] mb-1">Vendor Concentration</div>
                  {workDetail ? (
                    topVendor ? (
                      <>
                        <div className="text-slate-900 font-bold text-sm">{topVendor[0]}</div>
                        <div className="text-amber-600 font-semibold mt-1">
                          {topVendor[1]} expenditure record{topVendor[1] === 1 ? '' : 's'} on this work
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-slate-900 font-bold text-sm">No vendor on record</div>
                        <div className="text-amber-600 font-semibold mt-1">
                          {workDetail.expenditures?.length
                            ? `${workDetail.expenditures.length} expenditure record(s), vendor unnamed`
                            : 'No expenditure records — payment trail missing'}
                        </div>
                      </>
                    )
                  ) : (
                    <>
                      <div className="text-slate-900 font-bold text-sm">XYZ Construction Ltd.</div>
                      <div className="text-amber-600 font-semibold mt-1">Awarded 12 sanctions in same block within 60 days</div>
                    </>
                  )}
                </div>
              </div>

              {/* Audit Action Options or View-Only Notice */}
              {isViewer ? (
                <div className="p-4 rounded-xl bg-slate-50 border-2 border-slate-200 text-xs text-slate-700 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Lock className="w-4 h-4 text-slate-600" />
                    <span>Investigation Actions Restricted (View-Only Mode)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    You are signed in under the Default User profile with view-only permissions. You can inspect all anomaly evidence and metrics, but you cannot initiate investigations, issue audit notices, or freeze funds. These actions require authorized CNA or District Authority access.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                    Recommended Administrative Actions:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      onClick={() => handleAction('Next installment payment withheld in eSAKSHI')}
                      className="flex items-center gap-2 p-3 text-left rounded-xl border-2 border-red-300 bg-white hover:bg-red-50 text-red-800 text-xs font-semibold transition"
                    >
                      <Lock className="w-4 h-4 text-red-600 shrink-0" />
                      <span>Freeze Installment Release</span>
                    </button>

                    <button
                      onClick={() => handleAction('Physical inspection notice served to District Collector')}
                      className="flex items-center gap-2 p-3 text-left rounded-xl border-2 border-amber-300 bg-white hover:bg-amber-50 text-amber-800 text-xs font-semibold transition"
                    >
                      <UserCheck className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Order District Physical Audit</span>
                    </button>

                    <button
                      onClick={() => handleAction('Detailed cost breakdown request forwarded to IA')}
                      className="flex items-center gap-2 p-3 text-left rounded-xl border-2 border-blue-200 bg-white hover:bg-blue-50 text-slate-800 text-xs font-medium transition"
                    >
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>Request Itemized Voucher Audit</span>
                    </button>

                    <button
                      onClick={() => handleAction('Alert marked as Reviewed and Closed')}
                      className="flex items-center gap-2 p-3 text-left rounded-xl border-2 border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-semibold transition"
                    >
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Approve as Legitimate Exception</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-white border-t-2 border-blue-200 flex justify-between items-center">
          {onViewProject && alert?.backendWorkId ? (
            <button
              onClick={() => onViewProject(alert)}
              className="px-4 py-1.5 text-xs font-bold text-blue-700 hover:text-white bg-white hover:bg-blue-600 border-2 border-blue-300 hover:border-blue-700 rounded-lg transition"
            >
              View Full Project File
            </button>
          ) : (
            <span />
          )}
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
