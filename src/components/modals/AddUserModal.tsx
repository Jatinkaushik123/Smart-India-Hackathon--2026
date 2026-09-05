import React, { useState } from 'react';
import { UserAccount } from '../../types';
import { X, UserPlus, Info } from 'lucide-react';

interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddUser: (user: UserAccount) => void;
}

export const AddUserModal: React.FC<AddUserModalProps> = ({
  isOpen,
  onClose,
  onAddUser,
}) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Default User (View Only)');
  const [organization, setOrganization] = useState('Public Stakeholder Forum');
  const [email, setEmail] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;

    const newUser: UserAccount = {
      id: `USR-${Date.now().toString().slice(-3)}`,
      name,
      role,
      organization,
      email,
      status: 'Active',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
    };

    onAddUser(newUser);
    setName('');
    setEmail('');
    setRole('Default User (View Only)');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border-2 border-blue-500 max-w-md w-full overflow-hidden">
        <div className="px-6 py-4 bg-white text-slate-900 border-b-2 border-blue-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center">
              <UserPlus className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Add New Stakeholder / Official</h3>
              <p className="text-[10px] text-blue-600 font-semibold">Default role is set to View-Only User</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 hover:bg-blue-50 p-1.5 rounded-lg transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs bg-white">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Official Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Dr. Rajesh Meena"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-white border-2 border-blue-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none text-slate-900"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Official Role <span className="text-[10px] font-normal text-blue-600 font-bold">(Default: View Only)</span>
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 bg-white border-2 border-blue-300 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none text-slate-900"
            >
              <option value="Default User (View Only)">Default User (View Only) — Pure Read-Only</option>
              <option value="District Authority (DA / DM)">District Authority (DA / DM) — Reviewer</option>
              <option value="Central Nodal Agency (CNA)">Central Nodal Agency (CNA) — Full Admin Access</option>
              <option value="User (Implementing Agency)">User (Implementing Agency) — Execution</option>
              <option value="Member of Parliament (MP)">Member of Parliament (MP)</option>
              <option value="State Nodal Authority">State Nodal Authority (SNA)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Department / Organization</label>
            <input
              type="text"
              required
              placeholder="e.g. Public Transparency Cell or District Planning Unit"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="w-full px-3 py-2 bg-white border-2 border-blue-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none text-slate-900"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Official Gov Email Address</label>
            <input
              type="email"
              required
              placeholder="e.g. officer@gov.in or officer@nic.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 bg-white border-2 border-blue-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none text-slate-900"
            />
          </div>

          <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-200 text-[11px] text-slate-600 flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Default users can <strong>view everything across the platform and edit nothing</strong>. CNA administrators can upgrade roles at any time.</span>
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t-2 border-blue-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:text-slate-800 bg-white border border-blue-200 hover:bg-blue-50 rounded-lg text-xs font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
            >
              Register Stakeholder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
