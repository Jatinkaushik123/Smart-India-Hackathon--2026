import React, { useState, useEffect } from 'react';
import { ScreenView, UserAccount, PortalPov } from '../types';
import { USERS_LIST } from '../data/mockData';
import { api } from '../services/api';
import { StatusBadge } from '../components/common/StatusBadge';
import { AddUserModal } from '../components/modals/AddUserModal';
import { EditUserModal } from '../components/modals/EditUserModal';
import { ViewOfficialModal } from '../components/modals/ViewOfficialModal';
import { 
  UserPlus, 
  Search, 
  CheckCircle2,
  ShieldCheck,
  Lock,
  FileCheck,
  Eye,
  Info,
  UserCheck
} from 'lucide-react';

interface AdminSettingsViewProps {
  onNavigate: (view: ScreenView) => void;
  portalPov?: PortalPov;
  onTogglePov?: (pov: PortalPov) => void;
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  portalPov: externalPov = 'admin',
  onTogglePov
}) => {
  const [activeTab, setActiveTab] = useState<'Users' | 'Roles & Permissions' | 'Audit Logs' | 'Detection Rules'>('Users');
  const [portalPov, setPortalPov] = useState<PortalPov>(externalPov);
  const [users, setUsers] = useState<UserAccount[]>(USERS_LIST);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [selectedOfficial, setSelectedOfficial] = useState<UserAccount | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [ruleCatalogue, setRuleCatalogue] = useState<{
    disclaimer: string;
    rules: { code: string; name?: string; title?: string; severity: string; description?: string; reason?: string; kind?: string }[];
  } | null>(null);
  const [modelInfo, setModelInfo] = useState<any | null>(null);

  useEffect(() => {
    api.getRules().then((r) => { if (r) setRuleCatalogue(r); });
    api.getInfo().then((i) => { if (i) setModelInfo(i); });
  }, []);

  useEffect(() => {
    setPortalPov(externalPov);
  }, [externalPov]);

  const handleSwitchPov = (newPov: PortalPov) => {
    setPortalPov(newPov);
    onTogglePov?.(newPov);
  };

  const handleAddUser = (newUser: UserAccount) => {
    setUsers([newUser, ...users]);
    setToastMessage(`Official account for ${newUser.name} registered with role: ${newUser.role}.`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSaveUser = (updatedUser: UserAccount) => {
    setUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u));
    
    if (updatedUser.role.includes('CNA')) {
      setToastMessage(`Assigned CNA Full Admin Access to ${updatedUser.name}.`);
    } else if (updatedUser.role.includes('District Authority')) {
      setToastMessage(`Assigned District Authority (Reviewer) role to ${updatedUser.name}.`);
    } else if (updatedUser.role.includes('View Only')) {
      setToastMessage(`Assigned Default User (View Only) role to ${updatedUser.name}.`);
    } else {
      setToastMessage(`Assigned ${updatedUser.role} to ${updatedUser.name}.`);
    }

    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSwitchToUser = (user: UserAccount) => {
    if (user.role.includes('CNA')) {
      handleSwitchPov('admin');
      setToastMessage(`Switched session to ${user.name} (CNA - Full Admin Access).`);
    } else if (user.role.includes('District Authority')) {
      handleSwitchPov('user');
      setToastMessage(`Switched session to ${user.name} (District Authority - Reviewer, User POV).`);
    } else if (user.role.includes('View Only')) {
      handleSwitchPov('viewer');
      setToastMessage(`Switched session to ${user.name} (Default User - View Only Mode).`);
    } else {
      handleSwitchPov('user');
      setToastMessage(`Switched session to ${user.name} (${user.role} - User POV).`);
    }
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.organization.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-sans bg-white">
      {/* Header with Blue Line */}
      <div className="border-b-2 border-blue-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
              portalPov === 'admin'
                ? 'bg-purple-50 text-purple-700 border-purple-300'
                : portalPov === 'viewer'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-blue-50 text-blue-700 border-blue-300'
            }`}>
              {portalPov === 'admin' 
                ? 'Central Nodal Agency • Full Admin Access' 
                : portalPov === 'viewer'
                  ? 'Public Transparency Portal • Default User (View-Only)'
                  : 'District Authority / Stakeholder Portal • Reviewer View'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            {portalPov === 'admin' 
              ? 'Admin / Settings' 
              : portalPov === 'viewer'
                ? 'Stakeholder Directory & Public Records'
                : 'User Settings & Stakeholder Directory'}
          </h1>
          <p className="text-xs text-blue-700 font-medium mt-0.5">
            {portalPov === 'admin'
              ? 'Manage authorized nodal officials, configure multi-stakeholder roles, and inspect system audit logs.'
              : portalPov === 'viewer'
                ? 'Explore authorized directory officials, transparent role allocations, and public audit records across the nation.'
                : 'View authorized directory officials, review your assigned role permissions, and track district activity logs.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* POV Selector: Admin Panel vs DA Reviewer vs Default User (View Only) */}
          <div className="flex items-center bg-blue-50/70 p-1 rounded-xl border border-blue-200 text-xs font-bold shadow-2xs">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider px-2 font-semibold">Portal POV:</span>
            <button
              onClick={() => handleSwitchPov('admin')}
              className={`px-3 py-1 rounded-lg transition ${
                portalPov === 'admin'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              Admin Panel
            </button>
            <button
              onClick={() => handleSwitchPov('user')}
              className={`px-3 py-1 rounded-lg transition ${
                portalPov === 'user'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              DA Reviewer
            </button>
            <button
              onClick={() => handleSwitchPov('viewer')}
              className={`px-3 py-1 rounded-lg transition ${
                portalPov === 'viewer'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-emerald-700'
              }`}
            >
              Default User (View Only)
            </button>
          </div>

          {/* Add User Button: Visible ONLY in Admin Panel POV (Strictly removed for User & Viewer POV) */}
          {portalPov === 'admin' && (
            <button
              onClick={() => setIsAddUserOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold border border-blue-700 shadow-sm transition"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Add User</span>
            </button>
          )}
        </div>
      </div>

      {/* Default User (View Only) Notice Banner */}
      {portalPov === 'viewer' && (
        <div className="p-4 bg-emerald-50/60 border-2 border-emerald-300 rounded-xl flex items-start gap-3 text-xs animate-in fade-in">
          <Eye className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold text-emerald-950 flex items-center gap-2">
              <span>Default User Profile (Signed in as Priya Sharma - Public Stakeholder / Citizen)</span>
              <span className="text-[10px] px-2 py-0.5 bg-white border border-emerald-400 text-emerald-800 rounded-full font-bold">
                Pure View-Only Access
              </span>
            </div>
            <p className="text-slate-700 leading-relaxed text-[11px]">
              You are viewing the platform with the <strong>Default User profile</strong>. In this mode, you are authorized to <strong>view everything and nothing else</strong> — explore all sanctioned works, expenditure trends, verification photographs, and the stakeholder directory. Modifying records, adding users, or issuing approvals is strictly restricted.
            </p>
          </div>
        </div>
      )}

      {/* Standard User (DA/DM) Notice Banner */}
      {portalPov === 'user' && (
        <div className="p-3.5 bg-blue-50/50 border-2 border-blue-200 rounded-xl flex items-start gap-3 text-xs animate-in fade-in">
          <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold text-blue-950 flex items-center gap-2">
              <span>District Authority Access (Signed in as Suresh Patel - DA / DM, Jaipur)</span>
              <span className="text-[10px] px-2 py-0.5 bg-white border border-blue-300 text-blue-700 rounded-full font-bold">
                Reviewer Scope
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              You are operating under District Authority privileges with read-only stakeholder directory access. You have operational powers to review and approve project milestones in the field.
            </p>
          </div>
        </div>
      )}

      {/* Admin Quick Metrics Bar - Rendered ONLY in Admin POV */}
      {portalPov === 'admin' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-white border-2 border-blue-200 shadow-2xs flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Stakeholder Accounts</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">{users.length} Registered Officials</div>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 bg-blue-50 text-blue-700 rounded border border-blue-200">
              {users.filter(u => u.status === 'Active').length} Active
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white border-2 border-blue-200 shadow-2xs flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Administrative Clearance</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">CNA Master Level 5</div>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 bg-purple-50 text-purple-700 rounded border border-purple-200">
              Full Access
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white border-2 border-blue-200 shadow-2xs flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Default Role Policy</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">Default User (View Only)</div>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-200">
              Auto-Assigned
            </span>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="p-3 bg-white border-2 border-blue-400 rounded-xl text-xs text-blue-900 flex items-center justify-between animate-in fade-in shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
            <span className="font-semibold">{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Sub Navigation Tabs with Blue Line */}
      <div className="flex items-center gap-1 border-b-2 border-blue-200 overflow-x-auto text-xs font-semibold">
        {(['Users', 'Roles & Permissions', 'Audit Logs', 'Detection Rules'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 border-b-2 transition whitespace-nowrap ${
              activeTab === tab
                ? 'border-blue-600 text-blue-600 font-bold bg-blue-50/40'
                : 'border-transparent text-slate-500 hover:text-blue-700'
            }`}
          >
            {tab === 'Users' ? (portalPov === 'admin' ? 'Authorized Users & Roles' : 'Stakeholder Directory') : tab}
          </button>
        ))}
      </div>

      {/* Detection Rules Tab Content — exact catalogue from the backend engine */}
      {activeTab === 'Detection Rules' && (
        <div className="space-y-4">
          {!ruleCatalogue ? (
            <div className="p-5 bg-white rounded-xl border-2 border-amber-200 text-xs text-amber-800 font-semibold">
              Detection engine unreachable — start the FastAPI backend (port 8000) and refresh to load the exact rule catalogue.
            </div>
          ) : (
            <>
              <div className="p-4 bg-blue-50/50 border-2 border-blue-200 rounded-xl text-xs text-blue-950 space-y-2">
                <div className="font-bold text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  Detection Rule Catalogue — {ruleCatalogue.rules.length} checks per engine run
                </div>
                <p className="text-blue-900">{ruleCatalogue.disclaimer}</p>
                {modelInfo && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="px-2 py-0.5 rounded bg-white border border-blue-200 font-mono font-bold text-blue-700">Model: {modelInfo.model_version}</span>
                    {Object.entries(modelInfo.tiers || {}).map(([k, v]) => (
                      <span key={k} className="px-2 py-0.5 rounded bg-white border border-blue-200 text-[10px] font-bold uppercase text-slate-700">{k}: {String(v)}</span>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl border-2 border-blue-200 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-blue-50 text-blue-950 font-bold uppercase tracking-wider text-[10px] border-b-2 border-blue-200">
                      <tr>
                        <th className="p-3.5 border-r border-blue-100">Rule Code</th>
                        <th className="p-3.5 border-r border-blue-100">Check Performed</th>
                        <th className="p-3.5 border-r border-blue-100 text-center">Severity</th>
                        <th className="p-3.5 border-r border-blue-100 text-center">Kind</th>
                        <th className="p-3.5">What It Detects</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-100 text-slate-700">
                      {ruleCatalogue.rules.map((rule) => (
                        <tr key={rule.code} className="hover:bg-blue-50/40 transition">
                          <td className="p-3.5 font-mono font-bold text-slate-900 border-r border-blue-100">{rule.code}</td>
                          <td className="p-3.5 font-semibold text-slate-900 border-r border-blue-100">{rule.name || rule.title || rule.code}</td>
                          <td className="p-3.5 text-center border-r border-blue-100">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              rule.severity === 'high' ? 'bg-red-50 text-red-700 border border-red-200'
                              : rule.severity === 'medium' ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {rule.severity}
                            </span>
                          </td>
                          <td className="p-3.5 text-center border-r border-blue-100">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">{rule.kind || 'check'}</span>
                          </td>
                          <td className="p-3.5 text-slate-600">{rule.description || rule.reason || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Users Tab Content */}
      {activeTab === 'Users' && (
        <div className="space-y-4">
          {/* Search bar in Blue border box */}
          <div className="bg-white p-3 rounded-xl border-2 border-blue-200 shadow-2xs flex items-center justify-between max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-blue-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search official by name, role, organization..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1 text-xs border border-transparent focus:border-blue-500 rounded-lg outline-none"
              />
            </div>
          </div>

          {/* Users Table with Blue Lines */}
          <div className="bg-white rounded-xl border-2 border-blue-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-blue-50 text-blue-950 font-bold uppercase tracking-wider text-[10px] border-b-2 border-blue-200">
                  <tr>
                    <th className="p-3.5 border-r border-blue-100">Official Name</th>
                    <th className="p-3.5 border-r border-blue-100">Assigned Role</th>
                    <th className="p-3.5 border-r border-blue-100">Organization / Department</th>
                    <th className="p-3.5 text-center border-r border-blue-100">Status</th>
                    <th className="p-3.5 text-center">
                      {portalPov === 'admin' ? 'Role & Actions' : 'Directory Details'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-100 text-slate-700">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-blue-50/40 transition">
                      <td className="p-3.5 border-r border-blue-100">
                        <div className="flex items-center gap-3">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-8 h-8 rounded-full object-cover border border-blue-300"
                          />
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{user.name}</span>
                              {portalPov === 'viewer' && user.name.includes('Priya') && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                                  You (View Only)
                                </span>
                              )}
                              {portalPov === 'user' && user.name === 'Suresh Patel' && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] bg-blue-100 text-blue-800 font-bold border border-blue-300">
                                  You
                                </span>
                              )}
                              {user.role.includes('CNA') && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] bg-purple-50 text-purple-700 font-bold border border-purple-200">
                                  Full Admin
                                </span>
                              )}
                              {user.role.includes('View Only') && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                                  View Only
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-blue-600 font-mono">{user.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="p-3.5 font-bold text-slate-800 border-r border-blue-100">
                        <div className="flex items-center gap-1.5">
                          {user.role.includes('CNA') ? (
                            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                          ) : user.role.includes('District Authority') ? (
                            <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                          ) : user.role.includes('View Only') ? (
                            <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <FileCheck className="w-3.5 h-3.5 text-amber-600" />
                          )}
                          <span>{user.role}</span>
                        </div>
                      </td>

                      <td className="p-3.5 text-slate-600 border-r border-blue-100">
                        {user.organization}
                      </td>

                      <td className="p-3.5 text-center border-r border-blue-100">
                        <StatusBadge status={user.status} type="user" />
                      </td>

                      <td className="p-3.5 text-center">
                        {portalPov === 'admin' ? (
                          /* Admin Action: Assign Role & Edit modal */
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setEditingUser(user)}
                              className="px-3 py-1.5 bg-white hover:bg-blue-50 text-blue-700 font-bold rounded-lg text-xs transition border-2 border-blue-300 shadow-2xs"
                              title="Assign role, update permissions, or toggle status"
                            >
                              Assign Role / Edit
                            </button>
                          </div>
                        ) : (
                          /* User & Viewer Action: View Details modal (read-only) */
                          (portalPov === 'viewer' && user.name.includes('Priya')) ? (
                            <span className="px-3 py-1 bg-emerald-50 text-emerald-800 font-bold rounded-lg text-xs border border-emerald-300">
                              Your Profile (View Only)
                            </span>
                          ) : (portalPov === 'user' && user.name === 'Suresh Patel') ? (
                            <span className="px-3 py-1 bg-blue-50 text-blue-700 font-bold rounded-lg text-xs border border-blue-200">
                              My Profile
                            </span>
                          ) : (
                            <button
                              onClick={() => setSelectedOfficial(user)}
                              className="px-3 py-1.5 bg-white hover:bg-blue-50 text-blue-700 font-bold rounded-lg text-xs transition border-2 border-blue-300 shadow-2xs flex items-center gap-1 mx-auto"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Details</span>
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3.5 bg-white border-t-2 border-blue-200 text-xs text-slate-600 flex flex-col sm:flex-row justify-between items-center gap-2">
              <span className="font-semibold text-blue-950">
                Showing {filteredUsers.length} authorized stakeholders • Default User Role: View-Only Mode
              </span>
              <span className="text-[11px] font-mono text-blue-700 font-bold px-2 py-0.5 rounded bg-blue-50 border border-blue-300">
                {portalPov === 'admin'
                  ? 'CNA Role Provisioning Active • Full Access'
                  : portalPov === 'viewer'
                    ? 'Default User Mode • Read-Only Directory (No Edit Privileges)'
                    : 'District Scope (Read-Only Directory)'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Roles & Permissions Tab */}
      {activeTab === 'Roles & Permissions' && (
        <div className="space-y-4">
          {/* Default User (View Only) Dedicated Mandate */}
          {portalPov === 'viewer' && (
            <div className="p-4 bg-emerald-50/60 border-2 border-emerald-300 rounded-xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200 pb-2">
                <div className="flex items-center gap-2">
                  <Eye className="w-5 h-5 text-emerald-700" />
                  <span className="text-sm font-bold text-emerald-950">
                    Your Active Role: Default User (View-Only Access)
                  </span>
                </div>
                <span className="text-[11px] font-bold px-3 py-0.5 bg-emerald-600 text-white rounded-full self-start">
                  Active On Your Account
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Assigned to <strong>Priya Sharma</strong>. Under this default profile, you are authorized to <strong>view everything across the platform and nothing else</strong>. All data points, scans, and analytics are fully visible for transparency.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {/* What View-Only Can View */}
                <div className="p-3.5 bg-white border-2 border-emerald-200 rounded-lg space-y-2">
                  <div className="font-bold text-emerald-900 text-xs flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>What You Can View Across the Platform (Full Read Access)</span>
                  </div>
                  <ul className="space-y-1.5 text-slate-700 text-[11px]">
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>View all 1,24,532+ recommended, sanctioned & completed works PAN-India</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>View live fund utilization trends, allocated amounts & released tranches</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>Inspect AI anomaly detection alerts, cost deviations & risk indicators</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>View stage-wise geotagged photographs, maps, & completion records</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>Inspect the authorized national stakeholder official directory</span>
                    </li>
                  </ul>
                </div>

                {/* Restricted Actions */}
                <div className="p-3.5 bg-white border-2 border-red-200 rounded-lg space-y-2">
                  <div className="font-bold text-red-900 text-xs flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-red-600" />
                    <span>Actions Restricted (Read-Only Enforcement)</span>
                  </div>
                  <ul className="space-y-1.5 text-slate-600 text-[11px]">
                    <li className="flex items-start gap-1.5">
                      <span className="text-red-600 font-bold">🔒</span>
                      <span>Cannot add new users, edit profiles, or reassign stakeholder roles</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-red-600 font-bold">🔒</span>
                      <span>Cannot issue formal Administrative Sanctions (AS) or approve tenders</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-red-600 font-bold">🔒</span>
                      <span>Cannot reconfigure AI anomaly sensitivity thresholds or master rules</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-red-600 font-bold">🔒</span>
                      <span>Cannot upload contractor invoices or certify milestone handovers</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* User POV (DA/DM): Dedicated Role Mandate Highlight */}
          {portalPov === 'user' && (
            <div className="p-4 bg-blue-50/60 border-2 border-blue-300 rounded-xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-200 pb-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-blue-600" />
                  <span className="text-sm font-bold text-blue-950">
                    Your Assigned Role: District Authority (DA / DM) — Reviewer
                  </span>
                </div>
                <span className="text-[11px] font-bold px-3 py-0.5 bg-blue-600 text-white rounded-full self-start">
                  Active On Your Account
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Assigned to <strong>Suresh Patel</strong> (Jaipur District Collectorate). You operate under <strong>User POV</strong> for administrative settings (read-only directory), but have full operational powers to review and sanction project works.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {/* Authorized Permissions */}
                <div className="p-3.5 bg-white border-2 border-blue-200 rounded-lg space-y-2">
                  <div className="font-bold text-blue-900 text-xs flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-emerald-600" />
                    <span>What You Can Review & Approve (DA / DM Reviewer Privileges)</span>
                  </div>
                  <ul className="space-y-1.5 text-slate-700 text-[11px]">
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>Review developmental recommendations submitted by Hon'ble MPs</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>Review feasibility & issue formal Administrative Sanctions (AS)</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>Allocate & designate registered Implementing Agencies</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>Review and certify Stage 1, Stage 2, and Stage 3 milestone records</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>Inspect and resolve AI risk anomaly alerts flagged for Jaipur district</span>
                    </li>
                  </ul>
                </div>

                {/* Restricted Permissions */}
                <div className="p-3.5 bg-white border-2 border-blue-200 rounded-lg space-y-2">
                  <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-amber-600" />
                    <span>Restricted Privileges (Admin CNA Authorization Required)</span>
                  </div>
                  <ul className="space-y-1.5 text-slate-600 text-[11px]">
                    <li className="flex items-start gap-1.5">
                      <span className="text-amber-600 font-bold">🔒</span>
                      <span>Register new official accounts or assign stakeholder roles</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-amber-600 font-bold">🔒</span>
                      <span>Disburse annual national tranches to State/District pools</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-amber-600 font-bold">🔒</span>
                      <span>Reconfigure system-wide AI anomaly risk sensitivity thresholds</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-amber-600 font-bold">🔒</span>
                      <span>Access master system ledger records outside Jaipur district</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Standard 4 Role Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            {/* Card 1: Central Nodal Agency (CNA) */}
            <div className={`p-5 bg-white border-2 rounded-xl shadow-xs space-y-3 ${
              portalPov === 'admin' ? 'border-purple-400 ring-2 ring-purple-100' : 'border-blue-200'
            }`}>
              <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                <span className="font-bold text-slate-900 text-sm">Central Nodal Agency</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-purple-50 text-purple-700 font-bold border border-purple-200">
                  Full Access
                </span>
              </div>
              <p className="text-slate-600 text-xs">
                National level policy setting, AI risk tolerance configurations, PAN-India audit reports.
              </p>
              <div className="pt-2 border-t border-blue-100 space-y-1 text-slate-700 text-[11px]">
                <div>✓ Release annual funds to pools</div>
                <div>✓ Freeze installments on alerts</div>
                <div>✓ Manage stakeholder accounts & roles</div>
              </div>
            </div>

            {/* Card 2: District Authority (DA / DM) */}
            <div className={`p-5 bg-white border-2 rounded-xl shadow-xs space-y-3 ${
              portalPov === 'user' ? 'border-blue-500 ring-2 ring-blue-100' : 'border-blue-200'
            }`}>
              <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                <span className="font-bold text-slate-900 text-sm">District Authority</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-blue-50 text-blue-700 font-bold border border-blue-200">
                  Reviewer
                </span>
              </div>
              <p className="text-slate-600 text-xs">
                District Collector / Magistrate approving sanction orders and vetting feasibility reports.
              </p>
              <div className="pt-2 border-t border-blue-100 space-y-1 text-slate-700 text-[11px]">
                <div>✓ Review MP recommendations</div>
                <div>✓ Issue formal Sanctions (AS)</div>
                <div>✓ Certify inspection milestones</div>
              </div>
            </div>

            {/* Card 3: Implementing Agency (IA) */}
            <div className="p-5 bg-white border-2 border-blue-200 rounded-xl shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                <span className="font-bold text-slate-900 text-sm">Implementing Agency</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-amber-50 text-amber-700 font-bold border border-amber-200">
                  Execution
                </span>
              </div>
              <p className="text-slate-600 text-xs">
                Executing engineering bodies, Municipalities, or Panchayati Raj agencies.
              </p>
              <div className="pt-2 border-t border-blue-100 space-y-1 text-slate-700 text-[11px]">
                <div>✓ Upload foundation & photos</div>
                <div>✓ Submit contractor invoices</div>
                <div>✓ Mark completion certificates</div>
              </div>
            </div>

            {/* Card 4: Default User (View Only) */}
            <div className={`p-5 bg-white border-2 rounded-xl shadow-xs space-y-3 ${
              portalPov === 'viewer' ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-blue-200'
            }`}>
              <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                <span className="font-bold text-slate-900 text-sm">Default User</span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 font-bold border border-emerald-300">
                  View Only
                </span>
              </div>
              <p className="text-slate-600 text-xs">
                Default user profile: authorized to view everything and nothing else.
              </p>
              <div className="pt-2 border-t border-blue-100 space-y-1 text-slate-700 text-[11px]">
                <div>✓ View all works & analytics</div>
                <div>✓ View inspections & AI alerts</div>
                <div>🔒 No edit / write privileges</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Audit Logs Tab */}
      {activeTab === 'Audit Logs' && (
        <div className="bg-white rounded-xl border-2 border-blue-200 shadow-xs p-5 space-y-3 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-100 pb-2">
            <div>
              <div className="font-bold text-slate-900 text-sm">
                {portalPov === 'admin' 
                  ? 'Pan-India Master System Ledger (CNA Central Archive)' 
                  : portalPov === 'viewer'
                    ? 'National Public Transparency Ledger (Open Record)'
                    : 'District Activity & Operational Logs (Jaipur, RJ)'}
              </div>
              <p className="text-[11px] text-blue-700 mt-0.5 font-medium">
                {portalPov === 'admin'
                  ? 'Complete immutable system trail recording all national sanctions, AI anomaly triggers, and admin events.'
                  : portalPov === 'viewer'
                    ? 'Publicly disclosable record of sanction milestones, fund releases, and verified project completions.'
                    : 'Showing transactions and event records scoped to your user session and district authority jurisdiction.'}
              </p>
            </div>
            <span className="text-[11px] font-mono text-blue-700 font-bold px-2 py-1 bg-blue-50 rounded border border-blue-300 self-start">
              {portalPov === 'admin' ? 'Scope: National (Full)' : portalPov === 'viewer' ? 'Scope: Public View' : 'Scope: Jaipur District'}
            </span>
          </div>

          <div className="space-y-2 pt-1">
            {(portalPov === 'admin' ? [
              { time: '10:42 AM Today', user: 'Rakesh Sharma (CNA)', action: 'Assigned District Authority (DA) role to Suresh Patel' },
              { time: '09:15 AM Today', user: 'AI Anomaly Detector', action: 'Flagged duplicate image hash match on UP-2024-891' },
              { time: 'Yesterday, 04:30 PM', user: 'Anita Verma (SNA)', action: 'Approved quarterly fund distribution for 33 districts' },
              { time: 'Yesterday, 02:11 PM', user: 'Suresh Patel (DA)', action: 'Reviewed and certified completion record for project #MPLADS-RJ-881' },
              { time: 'Yesterday, 11:20 AM', user: 'System Registration', action: 'New official registered with Default User (View Only) role' },
              { time: '02 Sep 2024', user: 'CNA Master Admin', action: 'Adjusted AI risk threshold parameter for urban infrastructure projects' }
            ] : portalPov === 'viewer' ? [
              { time: 'Yesterday, 02:11 PM', user: 'Public Record', action: 'Project #MPLADS-RJ-881 certified complete and opened for public inspection' },
              { time: '02 Sep 2024, 11:30 AM', user: 'Public Gazette', action: 'Administrative Sanction AS-2024-1187 published for Community Hall (Jaipur)' },
              { time: '30 Aug 2024, 04:15 PM', user: 'Parliament Record', action: 'Hon\'ble MP developmental fund allocation published for Jaipur constituency' },
              { time: '25 Aug 2024, 03:00 PM', user: 'Ministry Disclosure', action: 'Quarterly tranche of ₹12.5 Cr disbursed to Jaipur District public pool' },
              { time: '20 Aug 2024, 10:00 AM', user: 'Transparency Portal', action: 'Public inspection plaque and geo-coordinates uploaded for Community Hall' }
            ] : [
              { time: 'Yesterday, 02:11 PM', user: 'Suresh Patel (DA)', action: 'Reviewed and uploaded certified completion record for project #MPLADS-RJ-881' },
              { time: '02 Sep 2024, 11:30 AM', user: 'District Collectorate (Jaipur)', action: 'Reviewed & Approved Administrative Sanction AS-2024-1187 for Community Hall' },
              { time: '30 Aug 2024, 04:15 PM', user: 'Hon\'ble MP Recommendation', action: 'Earmarked ₹48 Lakhs for Community Hall infrastructure' },
              { time: '28 Aug 2024, 09:40 AM', user: 'District Planning Cell', action: 'Assigned XYZ Construction Ltd as certified Implementing Agency' },
              { time: '25 Aug 2024, 03:00 PM', user: 'CNA Allocation Notice', action: 'Q3 installment of ₹12.5 Cr credited to Jaipur District MPLADS treasury' }
            ]).map((log, i) => (
              <div key={i} className="p-3 rounded-lg bg-white border border-blue-200 flex items-center justify-between shadow-2xs hover:bg-blue-50/30 transition">
                <div>
                  <span className="font-bold text-blue-900">{log.user}</span>
                  <span className="text-blue-300 mx-2">—</span>
                  <span className="text-slate-700 font-medium">{log.action}</span>
                </div>
                <span className="text-blue-600 font-mono text-[11px] shrink-0 ml-4">{log.time}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 text-[11px] text-slate-500 border-t border-blue-100 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>
              {portalPov === 'admin'
                ? 'Master ledger is cryptographically hashed with NIC/Jan Parichay audit trail.'
                : portalPov === 'viewer'
                  ? 'Transparency ledger entries are synchronized under the Right to Information (RTI) active disclosure guidelines.'
                  : 'District activity logs are synchronized with the Jaipur Collectorate e-Office repository.'}
            </span>
          </div>
        </div>
      )}

      {/* Add User Modal (Admin Only) */}
      <AddUserModal
        isOpen={isAddUserOpen}
        onClose={() => setIsAddUserOpen(false)}
        onAddUser={handleAddUser}
      />

      {/* Edit User & Role Assignment Modal (Admin Only) */}
      <EditUserModal
        user={editingUser}
        isOpen={!!editingUser}
        onClose={() => setEditingUser(null)}
        onSave={handleSaveUser}
        onSwitchToUser={handleSwitchToUser}
      />

      {/* View Official Modal (User & Viewer Directory Details) */}
      <ViewOfficialModal
        user={selectedOfficial}
        isOpen={!!selectedOfficial}
        onClose={() => setSelectedOfficial(null)}
      />
    </div>
  );
};
