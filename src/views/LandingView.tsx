import React, { useState, useEffect } from 'react';
import { ScreenView } from '../types';
import { 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  ShieldCheck, 
  FileText, 
  Layers, 
  MapPin, 
  Activity, 
  Phone, 
  Mail, 
  Building2, 
  Clock, 
  Send, 
  Droplets, 
  GraduationCap, 
  HeartPulse, 
  SunMedium, 
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  ExternalLink,
  Users
} from 'lucide-react';

interface LandingViewProps {
  onNavigate: (view: ScreenView) => void;
}

export const LandingView: React.FC<LandingViewProps> = ({ onNavigate }) => {
  const [activeNav, setActiveNav] = useState<'home' | 'about' | 'how-it-works' | 'impact' | 'features' | 'contact'>('home');
  const [showStickyNav, setShowStickyNav] = useState(false);
  
  // Test contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactDistrict, setContactDistrict] = useState('Jaipur Rural (Rajasthan)');
  const [contactCategory, setContactCategory] = useState('Project Status Inquiry');
  const [contactMessage, setContactMessage] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 380) {
        setShowStickyNav(true);
      } else {
        setShowStickyNav(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (sectionId: 'home' | 'about' | 'how-it-works' | 'impact' | 'features' | 'contact') => {
    setActiveNav(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleFillTestData = () => {
    setContactName('Vikramaditya Rathore');
    setContactEmail('vikram.rathore@citizen-forum.org');
    setContactDistrict('Jaipur Rural (Rajasthan)');
    setContactCategory('Geotagged Verification Clarification');
    setContactMessage('Requesting technical audit logs and milestone photographs for Solar High-Mast Installation work order #WO-902 in Amber Panchayat under MPLADS FY 2024-25.');
  };

  const handleSubmitContact = (e: React.FormEvent) => {
    e.preventDefault();
    const generatedId = `TKT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    setSubmittedTicket(generatedId);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col selection:bg-blue-600 selection:text-white font-sans scroll-smooth">
      {/* Sticky Secondary Nav Bar that slides in when scrolled down past hero */}
      {showStickyNav && (
        <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b-2 border-blue-200 px-6 sm:px-8 py-3 flex items-center justify-between shadow-md transition-all duration-300">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleNavClick('home')}>
            <img
              src="/mplads-logo.png"
              alt="MPLADS Logo"
              className="w-9 h-9 object-contain rounded-xl border-2 border-blue-300 p-0.5 bg-white"
            />
            <div>
              <span className="font-extrabold text-base tracking-tight text-slate-900">
                MPLADS <span className="text-blue-600">Watch</span>
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-300 px-2 py-0.2 rounded-full">
                eSAKSHI Powered
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-5 sm:gap-7 text-xs font-bold text-slate-600">
            <button
              onClick={() => handleNavClick('home')}
              className={`transition py-1 border-b-2 ${
                activeNav === 'home' ? 'text-blue-600 border-blue-600' : 'border-transparent hover:text-blue-600'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => handleNavClick('about')}
              className={`transition py-1 border-b-2 ${
                activeNav === 'about' ? 'text-blue-600 border-blue-600' : 'border-transparent hover:text-blue-600'
              }`}
            >
              About
            </button>
            <button
              onClick={() => handleNavClick('how-it-works')}
              className={`transition py-1 border-b-2 ${
                activeNav === 'how-it-works' ? 'text-blue-600 border-blue-600' : 'border-transparent hover:text-blue-600'
              }`}
            >
              How It Works
            </button>
            <button
              onClick={() => handleNavClick('impact')}
              className={`transition py-1 border-b-2 ${
                activeNav === 'impact' ? 'text-blue-600 border-blue-600' : 'border-transparent hover:text-blue-600'
              }`}
            >
              Impact
            </button>
            <button
              onClick={() => handleNavClick('features')}
              className={`transition py-1 border-b-2 ${
                activeNav === 'features' ? 'text-blue-600 border-blue-600' : 'border-transparent hover:text-blue-600'
              }`}
            >
              Features
            </button>
            <button
              onClick={() => handleNavClick('contact')}
              className={`transition py-1 border-b-2 ${
                activeNav === 'contact' ? 'text-blue-600 border-blue-600' : 'border-transparent hover:text-blue-600'
              }`}
            >
              Contact
            </button>
          </nav>

          <button
            onClick={() => onNavigate('login')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white border border-blue-700 shadow-sm transition"
          >
            <span>Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </header>
      )}

      {/* ========================================================================= */}
      {/* SECTION 1: HOME (PRIMARY NAVBAR, HERO SECTION, STATS RIBBON & NAVY FOOTER) */}
      {/* ========================================================================= */}
      <section id="home" className="w-full bg-gradient-to-b from-[#EEF6FC] via-[#F8FBFE] to-[#EEF5FC] text-slate-900 relative select-none">
        
        {/* --- 1. PRIMARY NAVBAR (MATCHING REFERENCE MOCKUP) --- */}
        <header className="w-full bg-white/90 backdrop-blur-md border-b border-blue-100/80 px-4 sm:px-8 lg:px-12 py-3 flex items-center justify-between shadow-2xs relative z-30">
          {/* Left Brand: Emblem of India + Title + eSAKSHI Powered + MoSPI */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleNavClick('home')}>
            <img
              src="/emblem-india-transparent.png"
              alt="Emblem of India"
              className="h-10 sm:h-11 w-auto object-contain shrink-0"
            />
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight font-display">
                  MPLADS <span className="text-slate-900">Watch</span>
                </span>
                <span className="text-[10px] sm:text-[11px] font-bold text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full leading-none">
                  eSAKSHI Powered
                </span>
              </div>
              <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 leading-tight">
                Ministry of Statistics and Programme Implementation (MoSPI)
              </span>
            </div>
          </div>

          {/* Center Navigation Links with Active Underline */}
          <nav className="hidden lg:flex items-center gap-7 text-xs sm:text-sm font-semibold text-slate-700">
            <button
              onClick={() => handleNavClick('home')}
              className={`transition py-1 relative cursor-pointer ${
                activeNav === 'home'
                  ? 'text-blue-600 font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-blue-600 after:rounded-full'
                  : 'hover:text-blue-600'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => handleNavClick('about')}
              className={`transition py-1 relative cursor-pointer ${
                activeNav === 'about'
                  ? 'text-blue-600 font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-blue-600 after:rounded-full'
                  : 'hover:text-blue-600'
              }`}
            >
              About
            </button>
            <button
              onClick={() => handleNavClick('how-it-works')}
              className={`transition py-1 relative cursor-pointer ${
                activeNav === 'how-it-works'
                  ? 'text-blue-600 font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-blue-600 after:rounded-full'
                  : 'hover:text-blue-600'
              }`}
            >
              How It Works
            </button>
            <button
              onClick={() => handleNavClick('impact')}
              className={`transition py-1 relative cursor-pointer ${
                activeNav === 'impact'
                  ? 'text-blue-600 font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-blue-600 after:rounded-full'
                  : 'hover:text-blue-600'
              }`}
            >
              Impact
            </button>
            <button
              onClick={() => handleNavClick('features')}
              className={`transition py-1 relative cursor-pointer ${
                activeNav === 'features'
                  ? 'text-blue-600 font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-blue-600 after:rounded-full'
                  : 'hover:text-blue-600'
              }`}
            >
              Features
            </button>
            <button
              onClick={() => handleNavClick('contact')}
              className={`transition py-1 relative cursor-pointer ${
                activeNav === 'contact'
                  ? 'text-blue-600 font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-blue-600 after:rounded-full'
                  : 'hover:text-blue-600'
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Right Action: Pill Login Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate('login')}
              className="px-5 sm:px-6 py-2 rounded-full text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-md transition-all flex items-center gap-1.5 group cursor-pointer"
            >
              <span>Login</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </header>

        {/* --- 2. HERO CONTENT GRID (LEFT TEXT & RIGHT PARLIAMENT COMPOSITION) --- */}
        <div className="max-w-[1700px] mx-auto px-4 sm:px-8 lg:px-12 pt-8 sm:pt-12 pb-16 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-4 items-center relative z-10">
          
          {/* Left Column: Hero Copy & Actions */}
          <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center max-w-2xl">
            {/* Tagline / Eyebrow */}
            <div className="flex items-center gap-2 mb-4">
              <span className="w-6 h-0.5 bg-blue-600 rounded-full inline-block"></span>
              <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-blue-600">
                TRANSPARENT GOVERNANCE &bull; STRONGER INDIA
              </span>
            </div>

            {/* Display Headline */}
            <h1 className="text-4xl sm:text-5xl xl:text-6xl font-black text-slate-900 tracking-tight leading-[1.08] mb-5 font-display">
              From<br />
              Recommendations<br />
              to <span className="text-blue-600">Real Development</span>
            </h1>

            {/* Subtitle Description */}
            <p className="text-xs sm:text-sm md:text-base text-slate-600 leading-relaxed max-w-xl mb-7">
              AI-powered oversight for the MPLADS scheme using eSAKSHI workflow data to detect anomalies, fraud and inefficiencies. Enabling transparent, accountable and effective use of public funds for a better tomorrow.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 mb-7">
              <button
                onClick={() => onNavigate('dashboard')}
                className="px-6 sm:px-7 py-3 rounded-xl text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/25 hover:shadow-xl transition-all flex items-center gap-2 group cursor-pointer"
              >
                <span>Explore Platform</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              
              <button
                onClick={() => handleNavClick('how-it-works')}
                className="px-5 sm:px-6 py-3 rounded-xl text-xs sm:text-sm font-bold bg-white hover:bg-blue-50/70 text-blue-600 border border-blue-300 shadow-xs hover:border-blue-400 transition-all flex items-center gap-2.5 cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-[8px] pl-0.5">
                  ▶
                </span>
                <span>How It Works</span>
              </button>
            </div>

            {/* Trust Indicator */}
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0"></span>
              <span>Trusted by MPs, District Authorities, Implementing Agencies and Citizens</span>
            </div>
          </div>

          {/* Right Column: Parliament Panoramic Visual Composition */}
          <div className="lg:col-span-6 xl:col-span-7 relative flex items-center justify-center lg:justify-end overflow-visible">
            <div className="w-full max-w-[850px] relative">
              <img
                src="/parliament-hero-clean.png"
                alt="Parliament of India - MPLADS Watch Real Development"
                className="w-full h-auto object-contain max-h-[520px] select-none pointer-events-none drop-shadow-sm"
              />
            </div>
          </div>
        </div>

        {/* --- 3. FLOATING STATS RIBBON BAR (5 CORE METRICS) --- */}
        <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-10 mb-10">
          <div className="bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border border-blue-100/90 shadow-xl shadow-blue-900/5 p-4 sm:p-5 grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-0 md:divide-x md:divide-slate-100">
            
            {/* Metric 1: 700+ Districts Covered */}
            <div
              onClick={() => handleNavClick('impact')}
              className="flex items-center gap-3 px-3 sm:px-4 py-2 group cursor-pointer hover:bg-blue-50/60 rounded-xl transition"
              title="Click to view 700+ Districts in Impact Section"
            >
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100 group-hover:scale-105 transition-transform">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="text-lg sm:text-xl xl:text-2xl font-black text-blue-600 tracking-tight leading-none">
                  700+
                </div>
                <div className="text-[11px] sm:text-xs font-medium text-slate-500 mt-1">
                  Districts Covered
                </div>
                <div className="w-7 h-0.5 bg-blue-400 rounded-full mt-1.5 opacity-80"></div>
              </div>
            </div>

            {/* Metric 2: ₹5 Cr Per MP */}
            <div
              onClick={() => handleNavClick('about')}
              className="flex items-center gap-3 px-3 sm:px-4 py-2 group cursor-pointer hover:bg-amber-50/60 rounded-xl transition"
              title="Click to inspect ₹5 Cr Annual Outlay mandate"
            >
              <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center shrink-0 border border-amber-100 group-hover:scale-105 transition-transform">
                <span className="font-bold text-base leading-none">₹</span>
              </div>
              <div>
                <div className="text-lg sm:text-xl xl:text-2xl font-black text-blue-600 tracking-tight leading-none">
                  ₹5 Cr
                </div>
                <div className="text-[11px] sm:text-xs font-medium text-slate-500 mt-1">
                  Per MP (Annual)
                </div>
                <div className="w-7 h-0.5 bg-amber-400 rounded-full mt-1.5 opacity-80"></div>
              </div>
            </div>

            {/* Metric 3: Real-time Monitoring & Audits */}
            <div
              onClick={() => handleNavClick('how-it-works')}
              className="flex items-center gap-3 px-3 sm:px-4 py-2 group cursor-pointer hover:bg-cyan-50/60 rounded-xl transition"
              title="Click to learn how Real-time Audits work"
            >
              <div className="w-10 h-10 rounded-full bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0 border border-cyan-100 group-hover:scale-105 transition-transform">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-lg sm:text-xl xl:text-2xl font-black text-slate-900 tracking-tight leading-none">
                  Real-time
                </div>
                <div className="text-[11px] sm:text-xs font-medium text-slate-500 mt-1">
                  Monitoring & Audits
                </div>
                <div className="w-7 h-0.5 bg-teal-400 rounded-full mt-1.5 opacity-80"></div>
              </div>
            </div>

            {/* Metric 4: AI-Powered Anomaly Detection */}
            <div
              onClick={() => handleNavClick('features')}
              className="flex items-center gap-3 px-3 sm:px-4 py-2 group cursor-pointer hover:bg-purple-50/60 rounded-xl transition"
              title="Click to explore AI-Powered Anomaly Detection"
            >
              <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100 group-hover:scale-105 transition-transform">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-lg sm:text-xl xl:text-2xl font-black text-blue-600 tracking-tight leading-none">
                  AI-Powered
                </div>
                <div className="text-[11px] sm:text-xs font-medium text-slate-500 mt-1">
                  Anomaly Detection
                </div>
                <div className="w-7 h-0.5 bg-purple-400 rounded-full mt-1.5 opacity-80"></div>
              </div>
            </div>

            {/* Metric 5: Transparent Development Workflow */}
            <div
              onClick={() => handleNavClick('features')}
              className="flex items-center gap-3 px-3 sm:px-4 py-2 col-span-2 md:col-span-1 group cursor-pointer hover:bg-indigo-50/60 rounded-xl transition"
              title="Click to inspect Transparent Workflow"
            >
              <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100 group-hover:scale-105 transition-transform">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-lg sm:text-xl xl:text-2xl font-black text-slate-900 tracking-tight leading-none">
                  Transparent
                </div>
                <div className="text-[11px] sm:text-xs font-medium text-slate-500 mt-1">
                  Development Workflow
                </div>
                <div className="w-7 h-0.5 bg-indigo-400 rounded-full mt-1.5 opacity-80"></div>
              </div>
            </div>

          </div>
        </div>

        {/* --- 4. BOTTOM DARK NAVY CURVED RIBBON BANNER --- */}
        <div className="relative w-full bg-[#051d3f] text-white py-4 px-4 sm:px-8 lg:px-12 overflow-hidden select-none border-t border-blue-900/40">
          {/* Subtle geometric circle accent resembling the Ashoka Chakra watermark */}
          <div className="absolute right-1/3 -top-16 w-44 h-44 rounded-full border border-white/5 opacity-30 pointer-events-none"></div>

          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <img
                src="/emblem-footer-transparent.png"
                alt="Emblem of India"
                className="w-5 h-auto object-contain opacity-95 brightness-110 shrink-0"
              />
              <div className="text-[10px] sm:text-xs font-semibold text-slate-200 tracking-wider">
                <span>MINISTRY OF STATISTICS AND PROGRAMME IMPLEMENTATION (MoSPI)</span>
                <span className="mx-2 text-slate-400 font-normal">|</span>
                <span className="text-white font-bold">MPLADS Watch</span>
              </div>
            </div>

            <div className="text-[10px] sm:text-xs font-bold text-blue-200/90 tracking-widest uppercase">
              DATA &bull; INTEGRITY &bull; DEVELOPMENT
            </div>
          </div>
        </div>

      </section>

      {/* ========================================================================= */}
      {/* SECTION 2: ABOUT (WITH COMPREHENSIVE TEST DATA) */}
      {/* ========================================================================= */}
      <section id="about" className="border-t-2 border-blue-200 bg-blue-50/40 py-16 px-6">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-white text-blue-700 border-2 border-blue-300 shadow-2xs">
              Statutory eSAKSHI Framework • MoSPI Mandate
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              About <span className="text-blue-600">MPLADS Watch</span>
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Under the Member of Parliament Local Area Development Scheme, each Member of Parliament has the choice to suggest developmental works of durable community asset creation. MPLADS Watch is the official digital intelligence layer that connects Hon'ble MPs, District Collectors, and Citizens with real-time auditability.
            </p>
          </div>

          {/* 3 Core Statutory Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-white border-2 border-blue-200 shadow-xs hover:border-blue-500 transition space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 border border-blue-300">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Zero Ghost Works & Duplicate Protection</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Uses computer vision and GIS spatial boundaries to prevent overlapping claims from other central schemes like PMGSY, AMRUT, and Jal Jeevan Mission.
              </p>
              <div className="pt-2 text-[11px] font-bold text-blue-700 flex items-center gap-1">
                <span>Verified against 12.4 Lakh existing assets</span>
                <ChevronRight className="w-3 h-3" />
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border-2 border-blue-200 shadow-xs hover:border-blue-500 transition space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 border border-blue-300">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Automated 75-Day Sanction Enforcement</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Statutory tracking ensures District Authorities issue Administrative Sanctions (AS) within 45 days of technical clearance, preventing unspent fund lapses.
              </p>
              <div className="pt-2 text-[11px] font-bold text-blue-700 flex items-center gap-1">
                <span>94.2% on-time sanction compliance</span>
                <ChevronRight className="w-3 h-3" />
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border-2 border-blue-200 shadow-xs hover:border-blue-500 transition space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 border border-blue-300">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Direct Central Nodal Agency (CNA) Flow</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Direct integration with PFMS (Public Financial Management System) guarantees milestone-based tranche releases directly into vendor accounts with zero shadow balances.
              </p>
              <div className="pt-2 text-[11px] font-bold text-blue-700 flex items-center gap-1">
                <span>100% cashless, verified bank transfers</span>
                <ChevronRight className="w-3 h-3" />
              </div>
            </div>
          </div>

          {/* Test Data National Directory Bar */}
          <div className="p-5 rounded-2xl bg-white border-2 border-blue-300 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center md:text-left">
              <div className="text-xs font-bold text-blue-700 uppercase tracking-wider">Test Data Repository • Active Operational Baseline</div>
              <div className="text-sm font-bold text-slate-800">
                Monitoring 543 Lok Sabha Constituencies & 245 Rajya Sabha Members across 36 States & UTs
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => onNavigate('verification')}
                className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl text-xs border border-blue-300 transition"
              >
                Inspect Geotagged Proofs
              </button>
              <button
                onClick={() => onNavigate('analytics')}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs border border-blue-700 transition"
              >
                View National Stats
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 3: HOW IT WORKS */}
      {/* ========================================================================= */}
      <section id="how-it-works" className="py-16 px-6 bg-white border-t-2 border-blue-200">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-300">
              End-to-End Workflow Pipeline
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              How <span className="text-blue-600">It Works</span>
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every MPLADS rupee follows a transparent, tamper-proof 5-stage lifecycle from Hon'ble MP recommendation to final physical handover and public ledger disclosure.
            </p>
          </div>

          {/* 5-Step Process Pipeline with Live Test Cases */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {/* Step 1 */}
            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shadow-xs">
                  01
                </div>
                <h4 className="text-xs font-bold text-slate-900">MP Recommendation</h4>
                <p className="text-[11px] text-slate-600">
                  Hon'ble MP submits priority community works digitally on eSAKSHI with GPS coordinates and budget estimates.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-[10px] text-blue-900 font-mono">
                <span className="font-bold block">Sample Case:</span>
                Jaipur Rural • 50 Solar High-Masts (₹45.0 L)
              </div>
            </div>

            {/* Step 2 */}
            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shadow-xs">
                  02
                </div>
                <h4 className="text-xs font-bold text-slate-900">Feasibility & Sanction</h4>
                <p className="text-[11px] text-slate-600">
                  District Collector (DM) assigns engineering line department to verify technical viability and issues formal Administrative Sanction (AS).
                </p>
              </div>
              <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-[10px] text-blue-900 font-mono">
                <span className="font-bold block">Sanction Order:</span>
                AS-2024-884 • Approved in 28 Days
              </div>
            </div>

            {/* Step 3 */}
            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shadow-xs">
                  03
                </div>
                <h4 className="text-xs font-bold text-slate-900">E-Tender & Award</h4>
                <p className="text-[11px] text-slate-600">
                  Designated Implementing Agency (IA) executes competitive tendering and issues Work Order with binding milestone deadlines.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-[10px] text-blue-900 font-mono">
                <span className="font-bold block">Assigned Agency:</span>
                RRECL • Work Order #WO-902
              </div>
            </div>

            {/* Step 4 */}
            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shadow-xs">
                  04
                </div>
                <h4 className="text-xs font-bold text-slate-900">Geotagged Verification</h4>
                <p className="text-[11px] text-slate-600">
                  Field engineers upload GPS-stamped stage photographs (foundation, erection, completion) through mobile inspection app.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-300 text-[10px] text-emerald-900 font-mono">
                <span className="font-bold block">GPS Match:</span>
                26.9124° N, 75.7873° E (99.4% Match)
              </div>
            </div>

            {/* Step 5 */}
            <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs hover:border-blue-500 transition flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shadow-xs">
                  05
                </div>
                <h4 className="text-xs font-bold text-slate-900">AI Audit & Settlement</h4>
                <p className="text-[11px] text-slate-600">
                  Neural audit checks invoices, clears contractor vouchers, and issues Utilization Certificate (UC) into public RTI ledger.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-[10px] text-blue-900 font-mono">
                <span className="font-bold block">Settlement:</span>
                Final UC-2024-411 Dispatched
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 4: IMPACT */}
      {/* ========================================================================= */}
      <section id="impact" className="py-16 px-6 bg-blue-50/40 border-t-2 border-blue-200">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-white text-blue-700 border-2 border-blue-300 shadow-2xs">
              National Development Footprint
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Constituency <span className="text-blue-600">Impact & Delivery</span>
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Real community infrastructure delivered across vital priority sectors under MPLADS FY 2024-25.
            </p>
          </div>

          {/* 5 Sector Breakdown Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 bg-white rounded-xl border-2 border-blue-200 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-200">
                  <Droplets className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold text-blue-700">26% Outlay</span>
              </div>
              <div className="text-xl font-extrabold text-slate-900">32,450</div>
              <div className="text-xs font-bold text-slate-700">Drinking Water & Sanitation</div>
              <p className="text-[11px] text-slate-500">7.4M rural beneficiaries with access to clean RO water filtration.</p>
            </div>

            <div className="p-4 bg-white rounded-xl border-2 border-blue-200 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-200">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold text-blue-700">22% Outlay</span>
              </div>
              <div className="text-xl font-extrabold text-slate-900">28,120</div>
              <div className="text-xs font-bold text-slate-700">Education & Smart Labs</div>
              <p className="text-[11px] text-slate-500">3,200+ digital computer classrooms and school libraries built.</p>
            </div>

            <div className="p-4 bg-white rounded-xl border-2 border-blue-200 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-200">
                  <Layers className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold text-blue-700">20% Outlay</span>
              </div>
              <div className="text-xl font-extrabold text-slate-900">24,800</div>
              <div className="text-xs font-bold text-slate-700">Rural Roads & Culverts</div>
              <p className="text-[11px] text-slate-500">14,200 km of paved all-weather village roads connecting habitations.</p>
            </div>

            <div className="p-4 bg-white rounded-xl border-2 border-blue-200 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-200">
                  <HeartPulse className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold text-blue-700">15% Outlay</span>
              </div>
              <div className="text-xl font-extrabold text-slate-900">19,340</div>
              <div className="text-xs font-bold text-slate-700">Healthcare Sub-Centers</div>
              <p className="text-[11px] text-slate-500">950 primary diagnostic clinics and mobile medical vans deployed.</p>
            </div>

            <div className="p-4 bg-white rounded-xl border-2 border-blue-200 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-200">
                  <SunMedium className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold text-blue-700">17% Outlay</span>
              </div>
              <div className="text-xl font-extrabold text-slate-900">19,822</div>
              <div className="text-xs font-bold text-slate-700">Renewable Solar Grids</div>
              <p className="text-[11px] text-slate-500">42,000+ solar streetlights and community center solar arrays.</p>
            </div>
          </div>

          {/* 3 Featured Real-world Test Projects */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
            <div className="p-5 rounded-2xl bg-white border-2 border-blue-200 shadow-xs space-y-3">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                Completed • 100% Verified
              </span>
              <h4 className="text-sm font-bold text-slate-900">Community Solar Water ATM & RO Plant</h4>
              <p className="text-xs text-slate-600">
                Jaipur Rural (Rajasthan) • Amber Panchayat • Sanctioned Cost: ₹32.50 Lakh. Fully automated dispensing supplying 15,000 liters/day.
              </p>
              <div className="pt-2 flex items-center justify-between text-xs font-bold text-blue-700 border-t border-blue-100">
                <span>Work ID: WRK-2024-8841</span>
                <span>4 Months to Complete</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border-2 border-blue-200 shadow-xs space-y-3">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-300">
                Active Execution • 75% Stage
              </span>
              <h4 className="text-sm font-bold text-slate-900">Modern STEM Laboratory & Digital Classroom</h4>
              <p className="text-xs text-slate-600">
                Varanasi (Uttar Pradesh) • Sevapuri Block • Sanctioned Cost: ₹18.75 Lakh. 30 desktop terminals, broadband link, and solar backup.
              </p>
              <div className="pt-2 flex items-center justify-between text-xs font-bold text-blue-700 border-t border-blue-100">
                <span>Work ID: WRK-2024-9022</span>
                <span>Zero Cost Overrun</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border-2 border-blue-200 shadow-xs space-y-3">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-300">
                Technical Sanction Issued
              </span>
              <h4 className="text-sm font-bold text-slate-900">Primary Health Sub-Center Diagnostic Unit</h4>
              <p className="text-xs text-slate-600">
                Thrissur (Kerala) • Chalakudy • Sanctioned Cost: ₹42.00 Lakh. Outpatient clinic, pathology test facility, and maternal ward.
              </p>
              <div className="pt-2 flex items-center justify-between text-xs font-bold text-blue-700 border-t border-blue-100">
                <span>Work ID: WRK-2024-7189</span>
                <span>AS in 21 Days</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 5: FEATURES */}
      {/* ========================================================================= */}
      <section id="features" className="py-16 px-6 bg-white border-t-2 border-blue-200">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-300">
              Platform Features & Architecture
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              AI-Powered <span className="text-blue-600">Oversight Capabilities</span>
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Designed specifically for the Ministry of Statistics and Programme Implementation to guarantee statutory integrity, fiscal accountability, and public trust.
            </p>
          </div>

          {/* 6 Feature Grid Cards with Test Data Badges */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-white border-2 border-blue-200 shadow-xs hover:border-blue-500 transition space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-300 flex items-center justify-center text-blue-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Neural Anomaly & Duplicate Detection</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Natural Language Processing and cross-scheme database indexing flags duplicate road or borewell recommendations across PMGSY and State PWD schemes.
              </p>
              <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold border border-blue-200">
                1,428 Anomalies Screened
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-white border-2 border-blue-200 shadow-xs hover:border-blue-500 transition space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-300 flex items-center justify-center text-blue-600">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Sub-Meter Geotagged Image Auditing</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Mobile inspection engine validates GPS coordinates, altitude, compass orientation, and timestamp EXIF metadata directly against ISRO Bhuvan satellite overlays.
              </p>
              <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                99.4% Coordinate Precision
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-white border-2 border-blue-200 shadow-xs hover:border-blue-500 transition space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-300 flex items-center justify-center text-blue-600">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Multi-Stakeholder Permission Governance</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Role-based access matrix separating Central Nodal Agency policy administrators, District Authority reviewers, and citizen view-only transparency accounts.
              </p>
              <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-bold border border-purple-200">
                Role-Based Access Enforced
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-white border-2 border-blue-200 shadow-xs hover:border-blue-500 transition space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-300 flex items-center justify-center text-blue-600">
                <Activity className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Real-Time Single Nodal Account (SNA) Tracking</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Continuous reconciliation with State Bank of India CNA accounts ensuring unspent tranches earn accredited interest and avoid parked idle balances.
              </p>
              <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold border border-blue-200">
                Zero Shadow Balances
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-white border-2 border-blue-200 shadow-xs hover:border-blue-500 transition space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-300 flex items-center justify-center text-blue-600">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Predictive Milestone Delay Forecasting</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Historical contractor execution modeling alerts District Collectors 30 days ahead when an infrastructure work faces monsoon or material supply bottlenecks.
              </p>
              <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold border border-amber-200">
                30-Day Early Warning Active
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-white border-2 border-blue-200 shadow-xs hover:border-blue-500 transition space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-300 flex items-center justify-center text-blue-600">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Open RTI Active Disclosure Ledger</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Every sanction order, tender specification, milestone certificate, and contractor invoice is cryptographically hashed and downloadable by citizens.
              </p>
              <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold border border-blue-200">
                100% Proactive Transparency
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 6: CONTACT */}
      {/* ========================================================================= */}
      <section id="contact" className="py-16 px-6 bg-blue-50/40 border-t-2 border-blue-200">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-white text-blue-700 border-2 border-blue-300 shadow-2xs">
              Public Nodal Helpdesk & Grievance Cell
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Official <span className="text-blue-600">Contact & Support</span>
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ministry of Statistics & Programme Implementation (MoSPI) Central Helpdesk for Hon'ble MPs, Nodal District Officials, and Citizens.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Official Nodal Info */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-6 rounded-2xl bg-white border-2 border-blue-200 shadow-xs space-y-4">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  <span>Central Nodal Agency (CNA)</span>
                </h3>
                
                <div className="space-y-3 text-xs text-slate-600">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-800 block">Headquarters:</span>
                      MPLADS Division, Ministry of Statistics & Programme Implementation, Sardar Patel Bhawan, Sansad Marg, New Delhi - 110001
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Phone className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-800 block">Toll-Free National Helpline:</span>
                      1800-11-2024 (Toll-free • Mon - Fri, 09:00 AM - 05:30 PM IST)
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-800 block">Official Portals & Technical Support:</span>
                      support-mplads@nic.in • esakshi-helpdesk@gov.in
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-800 block">Citizen Grievance Redressal SLA:</span>
                      Guaranteed formal status reply within 7 working days
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Official Links */}
              <div className="p-4 rounded-xl bg-white border-2 border-blue-200 shadow-2xs space-y-2">
                <div className="text-xs font-bold text-blue-800 uppercase tracking-wider">Helpful Resources</div>
                <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                  <a href="https://mplads.gov.in" target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-700 hover:underline">
                    <ExternalLink className="w-3 h-3" />
                    <span>eSAKSHI Portal</span>
                  </a>
                  <a href="https://mospi.gov.in" target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-700 hover:underline">
                    <ExternalLink className="w-3 h-3" />
                    <span>MoSPI Guidelines</span>
                  </a>
                  <a href="https://pfms.nic.in" target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-700 hover:underline">
                    <ExternalLink className="w-3 h-3" />
                    <span>PFMS Integration</span>
                  </a>
                  <a href="https://data.gov.in" target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-700 hover:underline">
                    <ExternalLink className="w-3 h-3" />
                    <span>Open Govt Data</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Test Message / Inquiry Form */}
            <div className="lg:col-span-7">
              <div className="p-6 sm:p-8 rounded-2xl bg-white border-2 border-blue-300 shadow-md space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-blue-200">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Public Inquiry & Grievance Submission</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Submit questions regarding sanctions, geotagged milestones, or portal access.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleFillTestData}
                    className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-xs border border-blue-300 transition shadow-2xs"
                    title="Click to automatically fill realistic test inquiry data"
                  >
                    ⚡ Fill Test Data
                  </button>
                </div>

                {submittedTicket ? (
                  <div className="p-6 rounded-xl bg-emerald-50 border-2 border-emerald-400 text-center space-y-3 animate-in fade-in">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center mx-auto text-emerald-700">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-base font-bold text-emerald-950">Inquiry Registered Successfully</div>
                      <div className="text-xs text-emerald-800 mt-1">
                        Your test ticket reference number is: <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-300">{submittedTicket}</span>
                      </div>
                      <div className="text-[11px] text-emerald-700 mt-2">
                        Assigned to: District Nodal Officer, Jaipur Rural (Rajasthan). SLA turnaround: 7 business days.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedTicket(null);
                        setContactMessage('');
                      }}
                      className="px-4 py-1.5 bg-white text-emerald-800 border border-emerald-300 rounded-lg text-xs font-bold hover:bg-emerald-100 transition"
                    >
                      Submit Another Test Inquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitContact} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Vikramaditya Rathore"
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          className="w-full px-3.5 py-2 text-xs bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 text-slate-800 placeholder:text-slate-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          placeholder="e.g. vikram@example.com"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          className="w-full px-3.5 py-2 text-xs bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 text-slate-800 placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Constituency / District *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Jaipur Rural (Rajasthan)"
                          value={contactDistrict}
                          onChange={(e) => setContactDistrict(e.target.value)}
                          className="w-full px-3.5 py-2 text-xs bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 text-slate-800 placeholder:text-slate-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Category *
                        </label>
                        <select
                          value={contactCategory}
                          onChange={(e) => setContactCategory(e.target.value)}
                          className="w-full px-3.5 py-2 text-xs bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 text-slate-800"
                        >
                          <option>Project Status Inquiry</option>
                          <option>Geotagged Verification Clarification</option>
                          <option>Fund Allocation & Sanction Query</option>
                          <option>Public Grievance / Redressal</option>
                          <option>Technical Access Issue</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Inquiry / Grievance Details *
                      </label>
                      <textarea
                        required
                        rows={3}
                        placeholder="Provide details including Work ID or Panchayat name if applicable..."
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs bg-white border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 text-slate-800 placeholder:text-slate-400 resize-none"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                        <span>Submitted directly to District Nodal Authority</span>
                      </span>

                      <button
                        type="submit"
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white border border-blue-700 shadow-sm transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit Inquiry</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* OFFICIAL GOVERNMENT FOOTER */}
      {/* ========================================================================= */}
      <footer className="border-t-2 border-blue-200 bg-white py-8 px-6 text-xs text-slate-600">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/mplads-logo.png"
              alt="MPLADS Logo"
              className="w-8 h-8 object-contain rounded-lg border border-blue-200 p-0.5 bg-white"
            />
            <div>
              <div className="font-bold text-slate-900">
                Ministry of Statistics & Programme Implementation
              </div>
              <div className="text-[10px] text-blue-600">
                Government of India • eSAKSHI Integrated Oversight
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-slate-500 font-medium">
            <button onClick={() => handleNavClick('about')} className="hover:text-blue-600 transition">About MPLADS</button>
            <button onClick={() => handleNavClick('how-it-works')} className="hover:text-blue-600 transition">Workflow Guidelines</button>
            <button onClick={() => handleNavClick('impact')} className="hover:text-blue-600 transition">RTI Active Disclosure</button>
            <button onClick={() => handleNavClick('contact')} className="hover:text-blue-600 transition">Helpdesk</button>
            <button onClick={() => onNavigate('login')} className="text-blue-700 font-bold hover:underline">Official Login</button>
          </div>

          <div className="text-[11px] text-slate-400">
            © {new Date().getFullYear()} MPLADS Watch • Digital India Initiative
          </div>
        </div>
      </footer>
    </div>
  );
};
