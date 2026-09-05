import React from 'react';
import { FileText, Download, Printer, CheckCircle2, ShieldAlert } from 'lucide-react';

interface SanctionDocViewerProps {
  workId?: string;
  projectName?: string;
  amount?: string;
  className?: string;
}

export const SanctionDocViewer: React.FC<SanctionDocViewerProps> = ({
  workId = 'MPLADS-RJ-2024-1187',
  projectName = 'Community Hall Construction',
  amount = '₹48,00,000',
  className = '',
}) => {
  return (
    <div className={`bg-white border-2 border-blue-200 rounded-xl shadow-xs overflow-hidden flex flex-col ${className}`}>
      {/* Document Toolbar */}
      <div className="bg-white px-4 py-2.5 border-b-2 border-blue-200 flex items-center justify-between text-xs text-slate-700">
        <div className="flex items-center gap-2 font-medium">
          <FileText className="w-4 h-4 text-blue-600" />
          <span className="font-bold text-slate-900">Sanction_Order_1187.pdf</span>
          <span className="text-blue-300">|</span>
          <span>1.8 MB</span>
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-300 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Digitally Signed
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

      {/* Simulated A4 Government Order Sheet */}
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
            (District Planning & Development Cell - MPLADS Wing)
          </div>
        </div>

        {/* Dispatch details */}
        <div className="flex justify-between text-[11px] text-slate-600 font-sans">
          <div>No. F.4(12)MPLADS/JPR/2024/1187</div>
          <div>Date: 02 April 2024</div>
        </div>

        {/* Order Title */}
        <div className="text-center font-bold text-xs uppercase tracking-wider text-slate-900 border-y py-1.5 border-slate-200 font-sans">
          Sanction Order (Administrative & Financial)
        </div>

        {/* Body Paragraph */}
        <p className="text-justify font-sans text-xs text-slate-700">
          In pursuance of the recommendation received from <strong>Hon'ble Member of Parliament Shri Arun Mehta (Lok Sabha - Jaipur)</strong> vide letter ref no. MP/JPR/2024/84 dated 12-03-2024, Administrative and Financial Sanction is hereby accorded for executing the following developmental work under the revised MPLADS Guidelines 2023:
        </p>

        {/* Work Details Table with Blue Borders */}
        <table className="w-full border-collapse border-2 border-blue-200 font-sans text-[11px] my-2">
          <tbody>
            <tr className="border-b border-blue-200 bg-white">
              <td className="p-2 font-bold border-r border-blue-200 w-1/3 text-blue-900">Work Identification No.</td>
              <td className="p-2 text-slate-900 font-mono font-bold">{workId}</td>
            </tr>
            <tr className="border-b border-blue-200">
              <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Name of the Work</td>
              <td className="p-2 text-slate-900 font-bold">{projectName}</td>
            </tr>
            <tr className="border-b border-blue-200 bg-white">
              <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Location</td>
              <td className="p-2 text-slate-900">Ward No. 14, Sanganer, Jaipur (26.9124° N, 75.7876° E)</td>
            </tr>
            <tr className="border-b border-blue-200">
              <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Sanctioned Amount</td>
              <td className="p-2 text-blue-700 font-extrabold">{amount}</td>
            </tr>
            <tr className="border-b border-blue-200 bg-white">
              <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Implementing Agency (IA)</td>
              <td className="p-2 text-slate-900 font-semibold">XYZ Construction Ltd. (Registered Agency #8841)</td>
            </tr>
            <tr>
              <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Stipulated Period</td>
              <td className="p-2 text-slate-900">12 Months (Completion before 01 April 2025)</td>
            </tr>
          </tbody>
        </table>

        {/* AI Highlighted Anomaly Notice */}
        <div className="bg-red-50/70 border-2 border-red-200 p-2.5 rounded-lg font-sans text-xs flex items-start gap-2 shadow-2xs">
          <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-red-950">AI Clause Inspection Alert:</span>
            <p className="text-slate-700 text-[11px] mt-0.5">
              Clause 4 mentions auxiliary item allocation for <em>"furnishing and decorative interior fixtures"</em>. In accordance with Section 3.2 of MPLADS Operational Guidelines, moveable luxury items require prior special authorization from MoSPI.
            </p>
          </div>
        </div>

        {/* Signatures & Stamps */}
        <div className="pt-6 flex justify-between items-end font-sans">
          <div className="w-24 h-24 border border-dashed border-slate-400 rounded-full flex flex-col items-center justify-center text-center p-1 text-[9px] text-slate-500 transform -rotate-12 opacity-80">
            <span className="font-bold text-blue-900">COLLECTORATE JAIPUR</span>
            <span className="text-[8px]">02 APR 2024</span>
            <span className="text-emerald-700 font-bold text-[7px]">VERIFIED SEAL</span>
          </div>

          <div className="text-right text-[11px]">
            <div className="font-serif italic text-sm text-slate-700 mb-1">Suresh Patel, IAS</div>
            <div className="font-bold text-slate-900">District Collector & District Magistrate</div>
            <div className="text-slate-600">Jaipur District, Rajasthan</div>
          </div>
        </div>
      </div>
    </div>
  );
};
