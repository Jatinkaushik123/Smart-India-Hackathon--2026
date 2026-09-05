import React, { useState, useEffect } from 'react';
import { UserAccount } from '../../types';
import { X, ShieldAlert, ShieldCheck, UserCheck, Check, LogIn, Eye } from 'lucide-react';

interface EditUserModalProps {
  user: UserAccount | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedUser: UserAccount) => void;
  onSwitchToUser?: (user: UserAccount) => void;
}

export const EditUserModal: React.FC<EditUserModalProps> = ({
  user,
  isOpen,
  onClose,
  onSave,
  onSwitchToUser
}) => {
  const [role, setRole] = useState('Default User (View Only)');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [organization, setOrganization] = useState('');

  useEffect(() => {
    if (user) {
      setRole(user.role);
      setStatus(user.status === 'Active' ? 'Active' : 'Inactive');
      setOrganization(user.organization);
    }
  }, [user]);

  if (!isOpen || !user) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...user,
      role,
      status,
      organization,
    });
    onClose();
  };

  const handleSwitchSession = () => {
    const updated = { ...user, role, status, organization };
    onSave(updated);
    onSwitchToUser?.(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border-2 border-blue-500 max-w-lg w-full overflow-hidden">
        {/* Modal Header with Blue Line */}
        <div className="px-6 py-4 bg-white text-slate-900 border-b-2 border-blue-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-300 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Assign Role & Stakeholder Permissions</h3>
              <p className="text-[10px] text-blue-600 font-semibold">CNA Central Privilege Management</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 hover:bg-blue-50 p-1.5 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs bg-white text-slate-800">
          {/* Member Summary Header */}
          <div className="flex items-center gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-200">
            <img
              src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
              alt={user.name}
              className="w-10 h-10 rounded-full object-cover border border-blue-300 shadow-2xs"
            />
            <div className="flex-1 min-w-0">
              <div className="font-bold text-slate-900 text-sm truncate">{user.name}</div>
              <div className="text-[11px] text-blue-700 font-mono truncate">{user.email}</div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white text-slate-600 border border-blue-200 shrink-0">
              ID: {user.id}
            </span>
          </div>

          {/* Role Selection (Assign Different Roles) */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700 text-xs">
              Assign Official Role <span className="text-blue-600">*</span>
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 bg-white border-2 border-blue-300 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 outline-none text-slate-900 transition"
            >
              <option value="Default User (View Only)">Default User (View Only) — Pure View-Only Access</option>
              <option value="District Authority (DA / DM)">District Authority (DA / DM) — Reviewer</option>
              <option value="Central Nodal Agency (CNA)">Central Nodal Agency (CNA) — Full Admin Access</option>
              <option value="User (Implementing Agency)">User (Implementing Agency) — Execution</option>
              <option value="Member of Parliament (MP)">Member of Parliament (MP) — Recommender</option>
              <option value="State Nodal Authority">State Nodal Authority (SNA) — State Coordinator</option>
            </select>
          </div>

          {/* Dynamic Role Impact Notice */}
          <div className={`p-3 rounded-xl border-2 text-xs transition ${
            role.includes('CNA') 
              ? 'bg-purple-50/70 border-purple-300 text-purple-950'
              : role.includes('District Authority')
                ? 'bg-blue-50/70 border-blue-300 text-blue-950'
                : role.includes('View Only')
                  ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                  : 'bg-amber-50/70 border-amber-300 text-amber-950'
          }`}>
            <div className="flex items-start gap-2">
              {role.includes('CNA') ? (
                <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
              ) : role.includes('District Authority') ? (
                <UserCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              ) : role.includes('View Only') ? (
                <Eye className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <Check className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5 text-[11px] leading-relaxed">
                <div className="font-bold text-xs">
                  {role.includes('CNA') && 'Full Administrative Access (Admin POV)'}
                  {role.includes('District Authority') && 'District Reviewer Privileges (User POV for Settings)'}
                  {role.includes('View Only') && 'Default User Profile (Pure View-Only Access)'}
                  {role.includes('Implementing Agency') && 'Implementing Agency Privileges (Execution)'}
                </div>
                <div>
                  {role.includes('CNA') && (
                    'Confers complete administrative privileges: user provisioning (+ Add User button), role assignment, master pan-India audit ledger inspection, and national policy settings.'
                  )}
                  {role.includes('District Authority') && (
                    'Settings is set to User POV (read-only directory without + Add User button). Has operational review powers: approving sanction orders (AS), vetting feasibility, and certifying inspections.'
                  )}
                  {role.includes('View Only') && (
                    'Default user profile where the official is ONLY able to view everything across the platform and nothing else. All write, edit, upload, and approval privileges are strictly disabled.'
                  )}
                  {role.includes('Implementing Agency') && (
                    'Standard field execution scope: uploading milestone geotagged photos, submitting invoices, and marking physical completion.'
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Status & Department Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 text-xs mb-1">Account Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}
                className="w-full px-3 py-2 bg-white border-2 border-blue-200 rounded-lg text-xs font-semibold focus:border-blue-500 outline-none text-slate-900"
              >
                <option value="Active">Active (Permitted)</option>
                <option value="Inactive">Inactive (Suspended)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 text-xs mb-1">Department / Organization</label>
              <input
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Department name"
                className="w-full px-3 py-2 bg-white border-2 border-blue-200 rounded-lg text-xs font-semibold focus:border-blue-500 outline-none text-slate-900"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t-2 border-blue-200 flex flex-col sm:flex-row items-center justify-between gap-2">
            {/* Quick Simulate Session Button */}
            <button
              type="button"
              onClick={handleSwitchSession}
              className="w-full sm:w-auto px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-300 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-2xs"
              title="Save and instantly switch current portal session to this member"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Switch Session to this User</span>
            </button>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold border border-slate-300 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
              >
                Save & Assign Role
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
