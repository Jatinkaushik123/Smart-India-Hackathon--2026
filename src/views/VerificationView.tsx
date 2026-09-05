import React, { useState } from 'react';
import { ScreenView, PortalPov } from '../types';
import { 
  ASSET_VERIFICATION_IMAGES,
  PROGRESS_VERIFICATION_IMAGES,
  COMPLETION_VERIFICATION_IMAGES
} from '../data/mockData';
import { SanctionDocViewer } from '../components/common/SanctionDocViewer';
import { ProgressDocViewer } from '../components/common/ProgressDocViewer';
import { CompletionDocViewer } from '../components/common/CompletionDocViewer';
import { 
  CheckCircle2, 
  MapPin, 
  Calendar, 
  UploadCloud, 
  ExternalLink,
  ChevronDown,
  ShieldCheck,
  CheckCheck,
  Lock
} from 'lucide-react';

interface VerificationViewProps {
  onNavigate: (view: ScreenView) => void;
  currentPov?: PortalPov;
}

export const VerificationView: React.FC<VerificationViewProps> = ({ currentPov = 'admin' }) => {
  const [docTab, setDocTab] = useState<'Sanction Order' | 'Progress Documents' | 'Completion Documents'>('Sanction Order');
  const [selectedStage, setSelectedStage] = useState('Stage: Foundation');
  
  const currentImages = 
    docTab === 'Sanction Order' ? ASSET_VERIFICATION_IMAGES :
    docTab === 'Progress Documents' ? PROGRESS_VERIFICATION_IMAGES :
    COMPLETION_VERIFICATION_IMAGES;

  const [activeImage, setActiveImage] = useState(currentImages[0]);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const handleTabChange = (tab: 'Sanction Order' | 'Progress Documents' | 'Completion Documents') => {
    setDocTab(tab);
    const newImages = 
      tab === 'Sanction Order' ? ASSET_VERIFICATION_IMAGES :
      tab === 'Progress Documents' ? PROGRESS_VERIFICATION_IMAGES :
      COMPLETION_VERIFICATION_IMAGES;
    setActiveImage(newImages[0]);
    if (tab === 'Sanction Order') setSelectedStage('Stage: Foundation');
    if (tab === 'Progress Documents') setSelectedStage('Stage: Superstructure');
    if (tab === 'Completion Documents') setSelectedStage('Stage: Final Handover');
  };

  const handleSimulateUpload = () => {
    setUploadSuccess(true);
    setTimeout(() => setUploadSuccess(false), 3000);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-sans bg-white">
      {/* Header with Blue Line */}
      <div className="border-b-2 border-blue-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-300">
              AI Multi-Modal Verification
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Document & Image Verification
          </h1>
          <p className="text-xs text-blue-700 font-medium mt-0.5">
            Validate project sanction orders, invoices, milestone certificates, and geotagged asset photos using computer vision.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {currentPov === 'viewer' ? (
            <span className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-50 text-slate-500 rounded-xl text-xs font-bold border border-slate-200">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Uploads Restricted (View-Only)</span>
            </span>
          ) : (
            <button
              onClick={handleSimulateUpload}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold border border-blue-700 shadow-sm transition"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload New Document/Image</span>
            </button>
          )}
        </div>
      </div>

      {uploadSuccess && (
        <div className="p-3 bg-white border-2 border-blue-400 rounded-xl text-xs text-blue-900 flex items-center justify-between animate-in fade-in shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
            <span className="font-semibold">Document processed successfully: OCR extracted 18 metadata keys, 0 malware detected.</span>
          </div>
          <span className="text-[10px] font-mono text-blue-700 font-bold px-2 py-0.5 bg-blue-50 rounded border border-blue-300">eSAKSHI-OK</span>
        </div>
      )}

      {/* Document Subtabs with Blue Line */}
      <div className="flex items-center gap-1 border-b-2 border-blue-200 text-xs font-semibold">
        {(['Sanction Order', 'Progress Documents', 'Completion Documents'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => handleTabChange(tab)}
            className={`px-4 py-2.5 border-b-2 transition ${
              docTab === tab
                ? 'border-blue-600 text-blue-600 font-bold bg-blue-50/40'
                : 'border-transparent text-slate-500 hover:text-blue-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* 3-Column Layout with Blue Border Boxes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Document Preview */}
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800 border-b border-blue-100 pb-1">
            <span>
              {docTab === 'Sanction Order' && 'Sanction_Order_1187.pdf'}
              {docTab === 'Progress Documents' && 'MB_Record_Stage2_Lintel.pdf'}
              {docTab === 'Completion Documents' && 'Final_Completion_Certificate_CC.pdf'}
            </span>
            <span className="text-blue-600 font-semibold">
              {docTab === 'Sanction Order' && 'Official Release Copy'}
              {docTab === 'Progress Documents' && 'Field Measurement & Inspection'}
              {docTab === 'Completion Documents' && 'Handover & Form CC Sign-off'}
            </span>
          </div>
          {docTab === 'Sanction Order' && <SanctionDocViewer />}
          {docTab === 'Progress Documents' && <ProgressDocViewer />}
          {docTab === 'Completion Documents' && <CompletionDocViewer />}
        </div>

        {/* Middle Column: Asset Images Gallery */}
        <div className="lg:col-span-4 bg-white p-4 rounded-xl border-2 border-blue-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-blue-100 pb-2">
            <h2 className="font-bold text-sm text-slate-900">
              {docTab === 'Sanction Order' && 'Sanction & Site Images'}
              {docTab === 'Progress Documents' && 'Stage Milestone Images'}
              {docTab === 'Completion Documents' && 'Final Completed Asset Images'}
            </h2>
            {/* Stage filter dropdown */}
            <div className="relative">
              <select
                value={selectedStage}
                onChange={(e) => setSelectedStage(e.target.value)}
                className="appearance-none bg-white border-2 border-blue-200 text-blue-900 text-xs font-bold py-1 pl-2.5 pr-7 rounded-lg cursor-pointer hover:border-blue-400"
              >
                {docTab === 'Sanction Order' && (
                  <>
                    <option>Stage: Foundation</option>
                    <option>Stage: Plinth</option>
                  </>
                )}
                {docTab === 'Progress Documents' && (
                  <>
                    <option>Stage: Superstructure</option>
                    <option>Stage: Lintel & Beams</option>
                    <option>Stage: Roof Casting</option>
                  </>
                )}
                {docTab === 'Completion Documents' && (
                  <>
                    <option>Stage: Final Handover</option>
                    <option>Stage: Plaque Inspection</option>
                    <option>Stage: Public Utility</option>
                  </>
                )}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-blue-600 absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 4 Photo Cards Grid */}
          <div className="grid grid-cols-2 gap-3">
            {currentImages.map((item) => (
              <div
                key={item.id}
                onClick={() => setActiveImage(item)}
                className={`group cursor-pointer rounded-xl overflow-hidden border-2 transition ${
                  activeImage.id === item.id
                    ? 'border-blue-600 ring-2 ring-blue-100'
                    : 'border-blue-200 hover:border-blue-400'
                }`}
              >
                <div className="aspect-4/3 relative bg-slate-50 overflow-hidden">
                  <img
                    src={item.url}
                    alt={item.stage}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-white/95 border border-blue-300 text-[10px] text-blue-900 font-bold">
                    {item.stage}
                  </span>
                </div>
                <div className="p-2 bg-white text-[10px] space-y-0.5 text-slate-600 border-t border-blue-100">
                  <div className="flex items-center gap-1 font-bold text-slate-900">
                    <Calendar className="w-3 h-3 text-blue-600" />
                    <span>{item.date}</span>
                  </div>
                  <div className="flex items-center gap-1 font-mono text-blue-700">
                    <MapPin className="w-3 h-3 text-blue-500" />
                    <span>{item.lat}, {item.lng}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-2.5 rounded-lg bg-white border border-blue-200 text-xs flex items-center justify-between text-slate-700">
            <span className="text-[11px]">Selected: <strong>{activeImage.stage}</strong> ({activeImage.date})</span>
            <span className="text-[10px] text-blue-700 font-bold px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200">Verified Geotag</span>
          </div>
        </div>

        {/* Right Column: Image Analysis (AI) & Project Location Map */}
        <div className="lg:col-span-3 space-y-4">
          {/* AI Image Checklist in White & Blue */}
          <div className="bg-white p-4 rounded-xl border-2 border-blue-200 shadow-xs space-y-3">
            <h2 className="font-bold text-sm text-slate-900 border-b border-blue-100 pb-2">
              Image Analysis (AI)
            </h2>

            {/* Checklist dynamically tailored to the document tab */}
            {docTab === 'Sanction Order' && (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">Valid image format</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Passed
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">GPS location matches site</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Passed
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">No duplicate found</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Passed
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">Image timestamp valid</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Passed
                  </span>
                </div>
              </div>
            )}

            {docTab === 'Progress Documents' && (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">Measurement Book certified</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                    AE Signed
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">Milestone physical match</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    58% (Ahead)
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">Lab Test M25 Compressive</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    26.2 N/mm²
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">Geotag boundary alignment</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Passed (±2.8m)
                  </span>
                </div>
              </div>
            )}

            {docTab === 'Completion Documents' && (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">Form CC Joint Sign-off</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    DM & EE
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">Marble Plaque OCR Match</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                    100% Match
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">Drone/GIS Overlay Check</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    0 Drift
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/40 border border-emerald-200">
                  <span className="text-slate-800 font-medium">Audited UC Form GFR-12A</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Clean Audit
                  </span>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-blue-100 text-[11px] text-slate-600 font-medium">
              {docTab === 'Sanction Order' && 'EXIF Camera: Nikon D3500 • Accuracy: ±3.2m'}
              {docTab === 'Progress Documents' && 'EXIF Camera: Nikon D3500 • Accuracy: ±2.8m'}
              {docTab === 'Completion Documents' && 'EXIF Camera: Canon EOS 200D • Accuracy: ±1.8m'}
            </div>
          </div>

          {/* Project Location Map Card */}
          <div className="bg-white p-4 rounded-xl border-2 border-blue-200 shadow-xs space-y-3">
            <h2 className="font-bold text-sm text-slate-900 border-b border-blue-100 pb-2">
              Project Location
            </h2>

            {/* Map Graphic with Blue Border */}
            <div className="relative rounded-lg overflow-hidden border-2 border-blue-300 h-36 bg-slate-50">
              <img
                src="https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=600&q=80"
                alt="Satellite map view"
                className="w-full h-full object-cover"
              />

              {/* Pin */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="relative">
                  <span className="w-6 h-6 rounded-full bg-red-500/30 animate-ping absolute -top-1.5 -left-1.5"></span>
                  <MapPin className="w-6 h-6 text-red-600 fill-red-500 relative z-10" />
                </div>
              </div>

              {/* Coordinates badge */}
              <div className="absolute bottom-2 left-2 right-2 bg-white/95 border border-blue-300 px-2.5 py-1 rounded text-[10px] text-blue-900 font-mono font-bold flex justify-between shadow-xs">
                <span>Lat: 26.9124</span>
                <span>Long: 75.7876</span>
              </div>
            </div>

            <div className="text-xs text-slate-700">
              <strong>Ward 14, Sanganer, Jaipur, Rajasthan</strong>
            </div>

            <button
              onClick={() => window.open(`https://maps.google.com/?q=26.9124,75.7876`, '_blank')}
              className="w-full py-2 px-3 bg-white hover:bg-blue-50 border-2 border-blue-300 rounded-lg text-xs font-bold text-blue-700 flex items-center justify-center gap-1.5 transition shadow-2xs"
            >
              <span>View on Map</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
