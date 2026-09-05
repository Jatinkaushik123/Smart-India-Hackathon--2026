import React from 'react';
import { UserAccount } from '../../types';
import { X, ShieldCheck, Mail, Building2, User, MapPin } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';

interface ViewOfficialModalProps {
  user: UserAccount | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ViewOfficialModal: React.FC<ViewOfficialModalProps> = ({
  user,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border-2 border-blue-400 max-w-md w-full overflow-hidden">
        {/* Modal Header with Blue Line */}
        <div className="px-6 py-4 bg-white text-slate-900 border-b-2 border-blue-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-300 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Stakeholder Official Profile</h3>
              <p className="text-[10px] text-blue-600 font-semibold">Authorized Government Directory Details</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 hover:bg-blue-50 p-1.5 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 text-xs bg-white text-slate-800">
          {/* User Profile Card */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-blue-50/50 border-2 border-blue-200">
            <img
              src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
              alt={user.name}
              className="w-14 h-14 rounded-full object-cover border-2 border-blue-300 shadow-xs"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-base text-slate-900">{user.name}</span>
                <StatusBadge status={user.status} type="user" />
              </div>
              <div className="text-xs font-semibold text-blue-700">{user.role}</div>
              <div className="text-[11px] text-slate-500">{user.organization}</div>
            </div>
          </div>

          {/* Details Grid */}
          <div className="space-y-2.5 pt-1">
            <div className="p-2.5 rounded-lg border border-blue-200 bg-white flex items-center gap-3 shadow-2xs">
              <Mail className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Official Email Address</div>
                <a href={`mailto:${user.email}`} className="text-xs font-mono text-blue-700 hover:underline font-semibold">
                  {user.email}
                </a>
              </div>
            </div>

            <div className="p-2.5 rounded-lg border border-blue-200 bg-white flex items-center gap-3 shadow-2xs">
              <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Department / Jurisdiction</div>
                <div className="text-xs font-semibold text-slate-800">{user.organization}</div>
              </div>
            </div>

            <div className="p-2.5 rounded-lg border border-blue-200 bg-white flex items-center gap-3 shadow-2xs">
              <User className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Designation / Role Classification</div>
                <div className="text-xs font-semibold text-slate-800">{user.role}</div>
              </div>
            </div>

            <div className="p-2.5 rounded-lg border border-blue-200 bg-white flex items-center gap-3 shadow-2xs">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Portal Access Level</div>
                <div className="text-xs font-semibold text-slate-800">
                  {user.role === 'CNA' ? 'National Administrator (Level 5)' : 'Stakeholder Operational Access (Level 2)'}
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 bg-blue-50/70 rounded-lg border border-blue-200 text-[11px] text-slate-600">
            <span className="font-bold text-blue-900">Directory Notice:</span> Contact details are synchronized with the National Single Sign-On (Jan Parichay) registry.
          </div>
        </div>

        {/* Modal Footer with Blue Line */}
        <div className="px-6 py-3 bg-white border-t-2 border-blue-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  );
};
