import React, { useState } from 'react';
import { ScreenView } from '../types';
import { WORKFLOW_STAGES } from '../data/mockData';
import { 
  FileSpreadsheet, 
  Stamp, 
  Hammer, 
  CreditCard, 
  CheckCheck, 
  Sparkles, 
  ArrowRight, 
  Cpu
} from 'lucide-react';

interface WorkflowViewProps {
  onNavigate: (view: ScreenView) => void;
}

export const WorkflowView: React.FC<WorkflowViewProps> = ({ onNavigate }) => {
  const [activeStep, setActiveStep] = useState<number>(1);

  const getStepIcon = (iconName: string) => {
    switch (iconName) {
      case 'FileSpreadsheet': return <FileSpreadsheet className="w-5 h-5" />;
      case 'Stamp': return <Stamp className="w-5 h-5" />;
      case 'Hammer': return <Hammer className="w-5 h-5" />;
      case 'CreditCard': return <CreditCard className="w-5 h-5" />;
      case 'CheckCheck': return <CheckCheck className="w-5 h-5" />;
      default: return <Sparkles className="w-5 h-5" />;
    }
  };

  const selectedStage = WORKFLOW_STAGES.find(s => s.step === activeStep) || WORKFLOW_STAGES[0];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-sans bg-white">
      {/* Header */}
      <div className="border-b-2 border-blue-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-300">
              eSAKSHI Platform Flow
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Work Lifecycle & Process Flow
          </h1>
          <p className="text-xs text-blue-700 font-medium mt-0.5">
            How MPLADS Works (eSAKSHI Workflow) — Track every step from recommendation to completion with AI-powered verification.
          </p>
        </div>

        <button
          onClick={() => onNavigate('project-detail')}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl border border-blue-700 shadow-sm transition"
        >
          <span>Inspect Active Work</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4-Step Pipeline Card with Blue Lines */}
      <div className="bg-white p-6 rounded-2xl border-2 border-blue-200 shadow-xs">
        <div className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-6 border-b border-blue-100 pb-2">
          eSAKSHI End-to-End Governance Lifecycle
        </div>

        <div className="relative">
          {/* Steps Grid (4 Columns, Perfect Uniform Alignment, No line inside boxes) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-stretch relative z-10">
            {WORKFLOW_STAGES.map((stage, index) => {
              const isSelected = activeStep === stage.step;
              return (
                <div key={stage.step} className="relative h-full flex flex-col">
                  <div
                    onClick={() => setActiveStep(stage.step)}
                    className={`cursor-pointer rounded-2xl p-5 transition-all duration-200 flex flex-col items-center text-center border-2 h-full justify-between ${
                      isSelected
                        ? 'bg-blue-50 border-blue-600 shadow-md ring-2 ring-blue-300'
                        : 'bg-white border-blue-200 hover:border-blue-400 hover:bg-blue-50/20'
                    }`}
                  >
                    {/* Top Section: Step Circle, Title & Actor */}
                    <div className="flex flex-col items-center w-full">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 shadow-xs transition border ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-700 ring-4 ring-blue-100'
                            : 'bg-white border-blue-200 text-blue-700'
                        }`}
                      >
                        {getStepIcon(stage.icon)}
                      </div>

                      <div className="text-sm font-bold text-slate-900 leading-tight">
                        {stage.step}. {stage.title}
                      </div>
                      <div className="text-[11px] font-bold text-blue-600 mt-1 mb-2 h-5 flex items-center justify-center">
                        {stage.actor}
                      </div>
                    </div>

                    {/* Middle Section: Balanced Description */}
                    <div className="flex-1 flex items-center justify-center my-2 w-full">
                      <p className="text-xs text-slate-600 leading-relaxed text-center">
                        {stage.description}
                      </p>
                    </div>

                    {/* Bottom Section: Aligned Footer */}
                    <div className="mt-3 pt-3 border-t border-blue-100 w-full flex items-center justify-center text-[10px] h-8">
                      <span className={isSelected ? 'text-blue-700 font-bold' : 'text-slate-400 font-medium'}>
                        {isSelected ? 'Viewing AI Rules' : 'Click to inspect'}
                      </span>
                    </div>
                  </div>

                  {/* Connector Arrow/Line ONLY in the gap between boxes (never inside!) */}
                  {index < WORKFLOW_STAGES.length - 1 && (
                    <div className="hidden md:flex absolute top-[43px] -right-6 w-6 h-[2px] bg-blue-300 z-10 items-center justify-end pointer-events-none">
                      <div className="w-2 h-2 border-t-2 border-r-2 border-blue-500 rotate-45 -mr-0.5"></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Stage Deep-Dive Card */}
        <div className="mt-6 p-4 rounded-xl bg-white border-2 border-blue-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-50 border border-blue-200 text-blue-600 rounded-lg shrink-0 mt-0.5">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-xs">
                  AI Continuous Supervision for Step {selectedStage.step}: {selectedStage.title} ({selectedStage.actor})
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {selectedStage.aiOversight}
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate('verification')}
            className="px-3.5 py-2 bg-white hover:bg-blue-50 border-2 border-blue-300 rounded-lg text-xs font-bold text-blue-700 whitespace-nowrap transition"
          >
            Review Documents & Geo Verification
          </button>
        </div>
      </div>
    </div>
  );
};
