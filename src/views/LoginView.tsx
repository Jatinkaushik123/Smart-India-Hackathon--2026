import React, { useState } from 'react';
import { ScreenView } from '../types';
import { Eye, EyeOff, Lock, User, ArrowLeft } from 'lucide-react';

interface LoginViewProps {
  onNavigate: (view: ScreenView) => void;
  onLoginSuccess?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onNavigate, onLoginSuccess }) => {
  const [selectedRole, setSelectedRole] = useState<'Default User (View Only)' | 'District Authority' | 'CNA (Admin)'>('Default User (View Only)');
  const [username, setUsername] = useState('priya.sharma@mplads-public.in');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const handleRoleChange = (role: 'Default User (View Only)' | 'District Authority' | 'CNA (Admin)') => {
    setSelectedRole(role);
    if (role === 'Default User (View Only)') {
      setUsername('priya.sharma@mplads-public.in');
    } else if (role === 'District Authority') {
      setUsername('suresh.patel@jaipur.nic.in');
    } else {
      setUsername('rakesh.sharma@gov.in');
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (onLoginSuccess) {
      onLoginSuccess();
    } else {
      onNavigate('dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4 sm:p-6 font-sans relative selection:bg-blue-600 selection:text-white">
      {/* Back button */}
      <button
        onClick={() => onNavigate('landing')}
        className="absolute top-6 left-6 flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-900 font-semibold transition px-3 py-1.5 rounded-lg bg-white border-2 border-blue-200 hover:border-blue-400 shadow-2xs"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Portal</span>
      </button>

      {/* Main Split Container with Blue Border */}
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 rounded-2xl overflow-hidden shadow-xl border-2 border-blue-300 bg-white">
        {/* Left Visual Column */}
        <div className="p-8 sm:p-10 flex flex-col justify-between bg-blue-50/50 border-r-2 border-blue-200">
          {/* Top Emblem and Header */}
          <div className="space-y-4">
            <img
              src="/mplads-logo.png"
              alt="MPLADS Logo"
              className="w-16 h-16 object-contain rounded-2xl bg-white border-2 border-blue-300 p-1.5 shadow-sm"
            />

            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
                MPLADS <span className="text-blue-600">Watch</span>
              </h2>
              <p className="text-xs text-blue-700 font-semibold mt-0.5 tracking-wide">
                Secure. Transparent. Accountable.
              </p>
            </div>
          </div>

          {/* Center Quote */}
          <div className="my-10 space-y-2 border-l-4 border-blue-500 pl-4 py-1">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              Single platform. <br />
              <span className="text-blue-600">Multiple stakeholders.</span> <br />
              Greater impact.
            </h3>
            <p className="text-xs text-slate-600 mt-2">
              Integrated real-time surveillance across all stages of project sanction, contractor payout, and geo-inspections.
            </p>
          </div>

          {/* Left Footer */}
          <div className="text-[11px] text-slate-500 border-t border-blue-200 pt-3">
            Government of India • Ministry of Statistics & Programme Implementation
          </div>
        </div>

        {/* Right Form Column */}
        <div className="p-8 sm:p-10 bg-white flex flex-col justify-center text-slate-800">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Welcome</h2>
            <p className="text-xs text-slate-500 mt-1">Sign in to access MPLADS Watch platform</p>
          </div>

          {/* Role selector tabs in Blue Boxes */}
          <div className="flex bg-blue-50 p-1 rounded-xl mb-6 text-xs font-semibold text-slate-600 border border-blue-200">
            {(['Default User (View Only)', 'District Authority', 'CNA (Admin)'] as const).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleChange(role)}
                className={`flex-1 py-1.5 px-2 rounded-lg transition text-center truncate ${
                  selectedRole === role
                    ? 'bg-white text-blue-700 font-bold border border-blue-300 shadow-xs'
                    : 'hover:text-blue-900'
                }`}
              >
                {role === 'Default User (View Only)' ? 'Default User' : role === 'District Authority' ? 'DA / DM' : 'CNA Admin'}
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Username / Email ID
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-blue-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="Enter your credentials"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border-2 border-blue-200 rounded-lg focus:border-blue-500 outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-blue-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2 text-xs border-2 border-blue-200 rounded-lg focus:border-blue-500 outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4 text-blue-600" /> : <Eye className="w-4 h-4 text-blue-600" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-blue-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Remember me</span>
              </label>
              <button type="button" className="text-blue-600 hover:underline font-bold">
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 border border-blue-700 shadow-md transition-all duration-200 mt-2"
            >
              Sign In
            </button>
          </form>

          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-blue-200"></div>
            </div>
            <span className="relative px-3 bg-white text-slate-400 text-xs uppercase font-medium">
              or
            </span>
          </div>

          <button
            onClick={() => onNavigate('dashboard')}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-blue-800 border-2 border-blue-300 hover:bg-blue-50 flex items-center justify-center gap-2 transition"
          >
            <img src="/mplads-logo.png" alt="SSO" className="w-5 h-5 object-contain" />
            <span>Sign in with Government SSO</span>
          </button>

          <p className="text-center text-[11px] text-slate-400 mt-6 border-t border-slate-100 pt-3">
            For authorized users only. Unauthorized access is prohibited.
          </p>
        </div>
      </div>
    </div>
  );
};
