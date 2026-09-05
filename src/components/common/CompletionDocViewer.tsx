import React, { useState } from 'react';
import { FileText, Download, Printer, CheckCircle2, ShieldCheck, CheckCheck } from 'lucide-react';

interface CompletionDocViewerProps {
  workId?: string;
  projectName?: string;
  className?: string;
}

export const CompletionDocViewer: React.FC<CompletionDocViewerProps> = ({
  workId = 'MPLADS-RJ-2024-1187',
  projectName = 'Community Hall Construction',
  className = '',
}) => {
  const [activeDoc, setActiveDoc] = useState<'cc' | 'plaque' | 'uc'>('cc');

  return (
    <div className={`bg-white border-2 border-blue-200 rounded-xl shadow-xs overflow-hidden flex flex-col ${className}`}>
      {/* Document Sub-selector */}
      <div className="bg-blue-50/50 px-3 py-2 border-b border-blue-200 flex items-center gap-1.5 overflow-x-auto text-xs">
        <button
          onClick={() => setActiveDoc('cc')}
          className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap border ${
            activeDoc === 'cc'
              ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
              : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
          }`}
        >
          Form_CC_Completion.pdf
        </button>
        <button
          onClick={() => setActiveDoc('plaque')}
          className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap border ${
            activeDoc === 'plaque'
              ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
              : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
          }`}
        >
          Plaque_OCR_Report.pdf
        </button>
        <button
          onClick={() => setActiveDoc('uc')}
          className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap border ${
            activeDoc === 'uc'
              ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
              : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
          }`}
        >
          Final_UC_GFR12A.pdf
        </button>
      </div>

      {/* Document Toolbar */}
      <div className="bg-white px-4 py-2 border-b-2 border-blue-200 flex items-center justify-between text-xs text-slate-700">
        <div className="flex items-center gap-2 font-medium">
          <FileText className="w-4 h-4 text-blue-600" />
          <span className="font-bold text-slate-900">
            {activeDoc === 'cc' && 'Final_Completion_Certificate_CC.pdf'}
            {activeDoc === 'plaque' && 'Asset_Plaque_Verification_OCR.pdf'}
            {activeDoc === 'uc' && 'Audited_Utilization_Certificate_GFR12A.pdf'}
          </span>
          <span className="text-blue-300">|</span>
          <span>{activeDoc === 'cc' ? '3.2 MB' : activeDoc === 'plaque' ? '1.4 MB' : '1.9 MB'}</span>
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-300 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1">
            <CheckCheck className="w-3.5 h-3.5 text-emerald-600" /> DA & EE Certified
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-1.5 hover:bg-blue-50 border border-blue-200 rounded text-blue-700 transition" title="Print Document">
            <Printer className="w-4 h-4" />
          </button>
          <button className="p-1.5 hover:bg-blue-50 border border-blue-200 rounded text-blue-700 transition" title="Download PDF">
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Simulated A4 Government Completion Sheet */}
      <div className="p-6 bg-white overflow-y-auto max-h-[500px] text-slate-800 font-serif text-xs leading-relaxed space-y-4 shadow-inner">
        {/* National Emblem & Header */}
        <div className="text-center border-b pb-4 border-slate-300">
          <div className="w-12 h-12 mx-auto mb-1 flex items-center justify-center">
            <img src="/mplads-logo.png" alt="MPLADS Emblem" className="w-12 h-12 object-contain" />
          </div>
          <div className="font-bold text-sm tracking-wide uppercase text-slate-900">
            Government of Rajasthan
          </div>
          <div className="font-semibold text-xs text-slate-700">
            Office of the District Collector & District Magistrate, Jaipur
          </div>
          <div className="text-[11px] text-slate-500 italic">
            (District Planning & Development Cell - Final Handover Directorate)
          </div>
        </div>

        {/* Dispatch details */}
        <div className="flex justify-between text-[11px] text-slate-600 font-sans">
          <div>Dispatch No: DC/JPR/MPLADS-CC/2024/902</div>
          <div>Issue Date: 15 August 2024</div>
        </div>

        {/* Title based on selected document */}
        {activeDoc === 'cc' && (
          <>
            <div className="text-center font-bold text-xs uppercase tracking-wider text-slate-900 border-y py-1.5 border-slate-200 font-sans">
              FORM MPLADS - CC: Final Completion & Asset Handover Certificate
            </div>

            <p className="text-justify font-sans text-xs text-slate-700">
              In terms of Clause 3.14 of the revised MPLADS Guidelines 2023, it is hereby certified that the developmental work sanctioned vide order no. <strong>F.4(12)MPLADS/JPR/2024/1187</strong> has been successfully executed in all respects and handed over for public utility.
            </p>

            <table className="w-full border-collapse border-2 border-blue-200 font-sans text-[11px] my-2">
              <tbody>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900 w-1/3">Work Identification No.</td>
                  <td className="p-2 font-mono font-bold text-slate-900">{workId}</td>
                </tr>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Name of Development Work</td>
                  <td className="p-2 font-bold text-slate-900">{projectName}</td>
                </tr>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Recommending MP</td>
                  <td className="p-2 text-slate-900">Hon'ble MP Shri Arun Mehta (Lok Sabha - Jaipur)</td>
                </tr>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Original Sanction Amount</td>
                  <td className="p-2 text-slate-900 font-bold">₹48,00,000</td>
                </tr>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Final Audited Cost Incurred</td>
                  <td className="p-2 text-emerald-700 font-extrabold">₹47,82,450</td>
                </tr>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Unspent Balance Credited to SNA</td>
                  <td className="p-2 text-blue-700 font-bold">₹17,550 (Returned on 14-Aug-2024)</td>
                </tr>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Handed Over To</td>
                  <td className="p-2 text-slate-900 font-semibold">Nagar Palika Sanganer / Gram Sabha Ward 14</td>
                </tr>
                <tr>
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Date of Handover for Public Use</td>
                  <td className="p-2 text-emerald-700 font-bold">15 August 2024 (Ahead of 01-Apr-2025 SLA)</td>
                </tr>
              </tbody>
            </table>

            <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-[11px] font-sans text-emerald-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Joint site inspection conducted by Executive Engineer (PWD) and District Planning Officer. Structural stability verified.</span>
            </div>
          </>
        )}

        {activeDoc === 'plaque' && (
          <>
            <div className="text-center font-bold text-xs uppercase tracking-wider text-slate-900 border-y py-1.5 border-slate-200 font-sans">
              Public Asset Inscription Plaque Verification & OCR Report
            </div>

            <p className="text-justify font-sans text-xs text-slate-700">
              Mandatory physical inspection of the on-site permanent marble plaque installed at the entrance of the Community Hall, as mandated under MPLADS Guidelines Clause 3.12.
            </p>

            <div className="p-3 bg-slate-50 border-2 border-slate-300 rounded-lg text-center font-sans space-y-1">
              <div className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Marble Plaque Inscription (OCR Scanned)</div>
              <div className="text-xs font-bold text-slate-900 tracking-wide">
                "COMMUNITY HALL CONSTRUCTION - WARD NO. 14, SANGANER"
              </div>
              <div className="text-[11px] text-slate-700">
                RECOMMENDED BY: <strong>SHRI ARUN MEHTA, MEMBER OF PARLIAMENT (LOK SABHA)</strong>
              </div>
              <div className="text-[11px] text-slate-600">
                UNDER MEMBER OF PARLIAMENT LOCAL AREA DEVELOPMENT SCHEME (MPLADS)
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                SANCTION AMOUNT: ₹48,00,000 • EXECUTED BY: XYZ CONSTRUCTION LTD. • YEAR: 2024
              </div>
            </div>

            <table className="w-full border-collapse border-2 border-blue-200 font-sans text-[11px] my-2">
              <thead>
                <tr className="bg-blue-50/70 border-b border-blue-200 text-blue-950 font-bold">
                  <th className="p-2 border-r border-blue-200 text-left">Compliance Check</th>
                  <th className="p-2 border-r border-blue-200 text-center">Standard</th>
                  <th className="p-2 border-r border-blue-200 text-center">Observed</th>
                  <th className="p-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                <tr>
                  <td className="p-2 border-r border-blue-200 font-medium">MP Name Inscription</td>
                  <td className="p-2 border-r border-blue-200 text-center">Mandatory</td>
                  <td className="p-2 border-r border-blue-200 text-center">Matched (100%)</td>
                  <td className="p-2 text-right font-bold text-emerald-600">PASSED</td>
                </tr>
                <tr>
                  <td className="p-2 border-r border-blue-200 font-medium">Scheme Name (MPLADS)</td>
                  <td className="p-2 border-r border-blue-200 text-center">Mandatory</td>
                  <td className="p-2 border-r border-blue-200 text-center">Matched (100%)</td>
                  <td className="p-2 text-right font-bold text-emerald-600">PASSED</td>
                </tr>
                <tr>
                  <td className="p-2 border-r border-blue-200 font-medium">GPS Geotag on Plaque Photo</td>
                  <td className="p-2 border-r border-blue-200 text-center">±10m radius</td>
                  <td className="p-2 border-r border-blue-200 text-center">0.8m offset</td>
                  <td className="p-2 text-right font-bold text-emerald-600">PASSED</td>
                </tr>
              </tbody>
            </table>
          </>
        )}

        {activeDoc === 'uc' && (
          <>
            <div className="text-center font-bold text-xs uppercase tracking-wider text-slate-900 border-y py-1.5 border-slate-200 font-sans">
              Form GFR 12 - A: Final Audited Utilization Certificate
            </div>

            <p className="text-justify font-sans text-xs text-slate-700">
              Certified that out of <strong>₹48,00,000 (Rupees Forty-Eight Lakh only)</strong> of grants sanctioned during the financial year 2023-24 in favour of District Authority Jaipur under MPLADS Scheme:
            </p>

            <table className="w-full border-collapse border-2 border-blue-200 font-sans text-[11px] my-2">
              <thead>
                <tr className="bg-blue-50/70 border-b border-blue-200 text-blue-950 font-bold">
                  <th className="p-2 border-r border-blue-200 text-left">Letter No. & Date</th>
                  <th className="p-2 border-r border-blue-200 text-center">Sanctioned</th>
                  <th className="p-2 border-r border-blue-200 text-center">Utilized</th>
                  <th className="p-2 text-right">Balance Unspent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                <tr>
                  <td className="p-2 border-r border-blue-200 font-medium">F.4(12)MPLADS/JPR/2024/1187 dt. 02-04-2024</td>
                  <td className="p-2 border-r border-blue-200 text-center font-bold">₹48,00,000</td>
                  <td className="p-2 border-r border-blue-200 text-center font-bold text-emerald-700">₹47,82,450</td>
                  <td className="p-2 text-right font-bold text-blue-700">₹17,550</td>
                </tr>
              </tbody>
            </table>

            <p className="text-justify font-sans text-xs text-slate-700">
              Certified that I have satisfied myself that the conditions on which the grant-in-aid was sanctioned have been duly fulfilled and that I have exercised all necessary checks to ensure that the money was actually utilized for the purpose for which it was sanctioned.
            </p>
          </>
        )}

        {/* Signatures & Seal */}
        <div className="pt-6 border-t border-slate-300 flex justify-between items-end font-sans text-[11px]">
          <div className="text-center">
            <div className="font-mono text-[9px] text-blue-600 border border-blue-200 bg-blue-50 px-2 py-0.5 rounded inline-block mb-1">
              DIGITAL TOKEN: #9901-CC-FINAL
            </div>
            <div className="font-bold text-slate-900">Er. Suresh Sharma</div>
            <div className="text-slate-500 text-[10px]">Executive Engineer (PWD), Jaipur</div>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 border-2 border-blue-300 rounded-full flex items-center justify-center text-[9px] text-blue-700 font-bold uppercase mx-auto mb-1 rotate-12 bg-blue-50/50">
              COLLECTOR SEAL
            </div>
            <div className="font-bold text-slate-900">Dr. Jitendra Kumar Soni, IAS</div>
            <div className="text-slate-500 text-[10px]">District Collector & DM, Jaipur</div>
          </div>
        </div>
      </div>
    </div>
  );
};
