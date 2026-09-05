import React, { useState } from 'react';
import { FileText, Download, Printer, CheckCircle2, Award, ClipboardCheck } from 'lucide-react';

interface ProgressDocViewerProps {
  workId?: string;
  projectName?: string;
  className?: string;
}

export const ProgressDocViewer: React.FC<ProgressDocViewerProps> = ({
  workId = 'MPLADS-RJ-2024-1187',
  projectName = 'Community Hall Construction',
  className = '',
}) => {
  const [activeDoc, setActiveDoc] = useState<'mb' | 'bill' | 'lab'>('mb');

  return (
    <div className={`bg-white border-2 border-blue-200 rounded-xl shadow-xs overflow-hidden flex flex-col ${className}`}>
      {/* Document Sub-selector */}
      <div className="bg-blue-50/50 px-3 py-2 border-b border-blue-200 flex items-center gap-1.5 overflow-x-auto text-xs">
        <button
          onClick={() => setActiveDoc('mb')}
          className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap border ${
            activeDoc === 'mb'
              ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
              : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
          }`}
        >
          MB_Record_Stage2.pdf
        </button>
        <button
          onClick={() => setActiveDoc('bill')}
          className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap border ${
            activeDoc === 'bill'
              ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
              : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
          }`}
        >
          RA_Bill_02_Interim.pdf
        </button>
        <button
          onClick={() => setActiveDoc('lab')}
          className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap border ${
            activeDoc === 'lab'
              ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
              : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-50'
          }`}
        >
          Quality_Lab_Report.pdf
        </button>
      </div>

      {/* Document Toolbar */}
      <div className="bg-white px-4 py-2 border-b-2 border-blue-200 flex items-center justify-between text-xs text-slate-700">
        <div className="flex items-center gap-2 font-medium">
          <FileText className="w-4 h-4 text-blue-600" />
          <span className="font-bold text-slate-900">
            {activeDoc === 'mb' && 'MB_Record_Stage2_Lintel.pdf'}
            {activeDoc === 'bill' && 'RA_Bill_02_Interim_Invoice.pdf'}
            {activeDoc === 'lab' && 'Concrete_Strength_Test_Report.pdf'}
          </span>
          <span className="text-blue-300">|</span>
          <span>{activeDoc === 'mb' ? '2.4 MB' : activeDoc === 'bill' ? '1.1 MB' : '850 KB'}</span>
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-300 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> AE Signed & Verified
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

      {/* Simulated A4 Government Progress Sheet */}
      <div className="p-6 bg-white overflow-y-auto max-h-[500px] text-slate-800 font-serif text-xs leading-relaxed space-y-4 shadow-inner">
        {/* Header */}
        <div className="text-center border-b pb-4 border-slate-300">
          <div className="w-12 h-12 mx-auto mb-1 flex items-center justify-center">
            <img src="/mplads-logo.png" alt="MPLADS Emblem" className="w-12 h-12 object-contain" />
          </div>
          <div className="font-bold text-sm tracking-wide uppercase text-slate-900">
            Government of Rajasthan
          </div>
          <div className="font-semibold text-xs text-slate-700">
            Office of the Assistant Engineer, Panchayati Raj / PWD, Jaipur Rural
          </div>
          <div className="text-[11px] text-slate-500 italic">
            (Field Inspection & Measurement Wing - MPLADS Division)
          </div>
        </div>

        {/* Dispatch details */}
        <div className="flex justify-between text-[11px] text-slate-600 font-sans">
          <div>Ref: PR/ENG/JPR-R/MB-2024/774</div>
          <div>Inspection Date: 12 July 2024</div>
        </div>

        {/* Title based on selected document */}
        {activeDoc === 'mb' && (
          <>
            <div className="text-center font-bold text-xs uppercase tracking-wider text-slate-900 border-y py-1.5 border-slate-200 font-sans">
              Stage 2 Measurement Book Record & Milestone Progress Certificate
            </div>

            <p className="text-justify font-sans text-xs text-slate-700">
              This is to certify that the physical progress of the developmental work titled <strong>"{projectName}"</strong> (Work ID: <span className="font-mono font-bold text-blue-700">{workId}</span>) was inspected on site at Ward No. 14, Sanganer by the undersigned technical inspection team.
            </p>

            <table className="w-full border-collapse border-2 border-blue-200 font-sans text-[11px] my-2">
              <thead>
                <tr className="bg-blue-50/70 border-b border-blue-200 text-blue-950 font-bold">
                  <th className="p-2 border-r border-blue-200 text-left">Component Item</th>
                  <th className="p-2 border-r border-blue-200 text-center">Sanction Qty</th>
                  <th className="p-2 border-r border-blue-200 text-center">Executed Qty</th>
                  <th className="p-2 border-r border-blue-200 text-center">% Done</th>
                  <th className="p-2 text-right">Valuation (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                <tr>
                  <td className="p-2 border-r border-blue-200 font-medium">1. Earthwork excavation & foundation bed</td>
                  <td className="p-2 border-r border-blue-200 text-center">180 cum</td>
                  <td className="p-2 border-r border-blue-200 text-center">180 cum</td>
                  <td className="p-2 border-r border-blue-200 text-center font-bold text-emerald-600">100%</td>
                  <td className="p-2 text-right font-bold">₹4,20,000</td>
                </tr>
                <tr>
                  <td className="p-2 border-r border-blue-200 font-medium">2. RCC M25 Columns & Plinth Beams</td>
                  <td className="p-2 border-r border-blue-200 text-center">65 cum</td>
                  <td className="p-2 border-r border-blue-200 text-center">65 cum</td>
                  <td className="p-2 border-r border-blue-200 text-center font-bold text-emerald-600">100%</td>
                  <td className="p-2 text-right font-bold">₹8,80,000</td>
                </tr>
                <tr>
                  <td className="p-2 border-r border-blue-200 font-medium">3. Fly-Ash Brick Masonry Superstructure</td>
                  <td className="p-2 border-r border-blue-200 text-center">120 cum</td>
                  <td className="p-2 border-r border-blue-200 text-center">96 cum</td>
                  <td className="p-2 border-r border-blue-200 text-center font-bold text-blue-600">80%</td>
                  <td className="p-2 text-right font-bold">₹5,40,000</td>
                </tr>
                <tr className="bg-blue-50/40 font-bold border-t border-blue-300">
                  <td colSpan={3} className="p-2 border-r border-blue-200 text-blue-900">Total Physical Progress Measured</td>
                  <td className="p-2 border-r border-blue-200 text-center text-blue-700">58.0%</td>
                  <td className="p-2 text-right text-blue-700">₹18,40,000</td>
                </tr>
              </tbody>
            </table>

            <div className="pt-2 font-sans text-[11px] text-slate-700 space-y-1">
              <div>• <strong>Field Engineer Observation:</strong> Curing period of columns properly adhered to. Quality of brick mortar meets IS 2212 standards.</div>
              <div>• <strong>Next Inspection Scheduled:</strong> Roof Slab casting stage (Target: 15 August 2024).</div>
            </div>
          </>
        )}

        {activeDoc === 'bill' && (
          <>
            <div className="text-center font-bold text-xs uppercase tracking-wider text-slate-900 border-y py-1.5 border-slate-200 font-sans">
              Running Account Bill #02 (Interim Disbursement Claim)
            </div>

            <p className="text-justify font-sans text-xs text-slate-700">
              Claim submitted by Implementing Agency <strong>XYZ Construction Ltd.</strong> for work executed up to Superstructure Lintel Level under Work Order No. WO/MPLADS/2024/091.
            </p>

            <table className="w-full border-collapse border-2 border-blue-200 font-sans text-[11px] my-2">
              <tbody>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900 w-1/2">Total Sanctioned Contract Value</td>
                  <td className="p-2 text-slate-900 font-bold">₹48,00,000</td>
                </tr>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Previous Bill (RA Bill 01) Cleared</td>
                  <td className="p-2 text-slate-900">₹9,60,000 (Mobilisation & Foundation)</td>
                </tr>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Value of Work Executed this Bill</td>
                  <td className="p-2 text-emerald-700 font-bold">₹18,40,000</td>
                </tr>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Less: 5% Security Retention Deposit</td>
                  <td className="p-2 text-slate-700">- ₹92,000</td>
                </tr>
                <tr className="border-b border-blue-200">
                  <td className="p-2 font-bold border-r border-blue-200 text-blue-900">Less: TDS (Income Tax & GST 2%)</td>
                  <td className="p-2 text-slate-700">- ₹36,800</td>
                </tr>
                <tr className="bg-emerald-50/50 font-bold">
                  <td className="p-2 border-r border-blue-200 text-emerald-900">Net Payable Amount for Release</td>
                  <td className="p-2 text-emerald-700 font-extrabold text-xs">₹17,11,200</td>
                </tr>
              </tbody>
            </table>

            <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-[11px] font-sans text-emerald-800 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Bill audited against District Schedule of Rates (SoR 2024). Recommended for release from SNA account.</span>
            </div>
          </>
        )}

        {activeDoc === 'lab' && (
          <>
            <div className="text-center font-bold text-xs uppercase tracking-wider text-slate-900 border-y py-1.5 border-slate-200 font-sans">
              Material Quality & Compressive Strength Lab Report
            </div>

            <p className="text-justify font-sans text-xs text-slate-700">
              Testing conducted by <strong>State Materials Testing Laboratory, Malviya Nagar, Jaipur</strong> on concrete cubes and TMT reinforcement bars sampled from site on 14 June 2024.
            </p>

            <table className="w-full border-collapse border-2 border-blue-200 font-sans text-[11px] my-2">
              <thead>
                <tr className="bg-blue-50/70 border-b border-blue-200 text-blue-950 font-bold">
                  <th className="p-2 border-r border-blue-200 text-left">Test Description</th>
                  <th className="p-2 border-r border-blue-200 text-center">IS Code</th>
                  <th className="p-2 border-r border-blue-200 text-center">Required</th>
                  <th className="p-2 border-r border-blue-200 text-center">Observed</th>
                  <th className="p-2 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                <tr>
                  <td className="p-2 border-r border-blue-200 font-medium">7-Day Concrete Compressive Strength</td>
                  <td className="p-2 border-r border-blue-200 text-center">IS 516</td>
                  <td className="p-2 border-r border-blue-200 text-center">&gt;16.5 N/mm²</td>
                  <td className="p-2 border-r border-blue-200 text-center font-bold">18.4 N/mm²</td>
                  <td className="p-2 text-right font-bold text-emerald-600">PASSED</td>
                </tr>
                <tr>
                  <td className="p-2 border-r border-blue-200 font-medium">28-Day Concrete Compressive Strength</td>
                  <td className="p-2 border-r border-blue-200 text-center">IS 516</td>
                  <td className="p-2 border-r border-blue-200 text-center">&gt;25.0 N/mm²</td>
                  <td className="p-2 border-r border-blue-200 text-center font-bold">26.2 N/mm²</td>
                  <td className="p-2 text-right font-bold text-emerald-600">PASSED</td>
                </tr>
                <tr>
                  <td className="p-2 border-r border-blue-200 font-medium">TMT Steel Fe500D Tensile Yield</td>
                  <td className="p-2 border-r border-blue-200 text-center">IS 1786</td>
                  <td className="p-2 border-r border-blue-200 text-center">&gt;500 N/mm²</td>
                  <td className="p-2 border-r border-blue-200 text-center font-bold">534 N/mm²</td>
                  <td className="p-2 text-right font-bold text-emerald-600">PASSED</td>
                </tr>
              </tbody>
            </table>

            <div className="p-2 rounded bg-blue-50 border border-blue-200 text-[11px] font-sans text-blue-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-blue-600 shrink-0" />
              <span>All tested samples comply with structural safety and seismic zone requirements.</span>
            </div>
          </>
        )}

        {/* Signatures & Seal */}
        <div className="pt-6 border-t border-slate-300 flex justify-between items-end font-sans text-[11px]">
          <div className="text-center">
            <div className="font-mono text-[9px] text-blue-600 border border-blue-200 bg-blue-50 px-2 py-0.5 rounded inline-block mb-1">
              HASH: 8F2A-44B9-PR-2024
            </div>
            <div className="font-bold text-slate-900">Er. Rajesh Meena</div>
            <div className="text-slate-500 text-[10px]">Junior Engineer (Technical)</div>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 border-2 border-blue-300 rounded-full flex items-center justify-center text-[9px] text-blue-700 font-bold uppercase mx-auto mb-1 rotate-12 bg-blue-50/50">
              OFFICIAL STAMP
            </div>
            <div className="font-bold text-slate-900">Er. Anil Sharma</div>
            <div className="text-slate-500 text-[10px]">Assistant Engineer, Jaipur Rural</div>
          </div>
        </div>
      </div>
    </div>
  );
};
