import React, { useState } from 'react';
import { INDIA_STATE_PATHS, STATE_NAMES } from './IndiaStatePaths';

export interface DistrictPoint {
  id: string;
  name: string;
  state: string;
  x: number; // SVG coordinate
  y: number;
  riskScore: number;
  riskLevel: 'High' | 'Medium' | 'Low';
  activeProjects: number;
  flaggedIssue: string;
}

// Exactly calibrated coordinates within viewBox: "-114 -50.4 611.9 695.7"
const DISTRICT_MARKERS: DistrictPoint[] = [
  { id: 'dp-1', name: 'Jaipur', state: 'Rajasthan', x: 50, y: 185, riskScore: 78, riskLevel: 'High', activeProjects: 142, flaggedIssue: 'Unusually high cost anomalies in community halls' },
  { id: 'dp-2', name: 'Bhopal', state: 'Madhya Pradesh', x: 135, y: 275, riskScore: 72, riskLevel: 'High', activeProjects: 98, flaggedIssue: 'Single vendor monopoly in 12 works' },
  { id: 'dp-3', name: 'Varanasi', state: 'Uttar Pradesh', x: 230, y: 215, riskScore: 68, riskLevel: 'Medium', activeProjects: 175, flaggedIssue: 'Duplicate image matches detected' },
  { id: 'dp-4', name: 'Nashik', state: 'Maharashtra', x: 45, y: 340, riskScore: 64, riskLevel: 'Medium', activeProjects: 110, flaggedIssue: 'Missing final structural audit forms' },
  { id: 'dp-5', name: 'Patna', state: 'Bihar', x: 255, y: 210, riskScore: 61, riskLevel: 'Medium', activeProjects: 154, flaggedIssue: 'Irregular advance release pattern' },
  { id: 'dp-6', name: 'Surat', state: 'Gujarat', x: 5, y: 325, riskScore: 45, riskLevel: 'Low', activeProjects: 88, flaggedIssue: 'Minor GPS coordinate offsets' },
  { id: 'dp-7', name: 'Mysuru', state: 'Karnataka', x: 70, y: 500, riskScore: 28, riskLevel: 'Low', activeProjects: 74, flaggedIssue: 'Normal developmental milestones' },
  { id: 'dp-8', name: 'Guwahati', state: 'Assam', x: 370, y: 225, riskScore: 24, riskLevel: 'Low', activeProjects: 65, flaggedIssue: 'All sanctions verified' },
  { id: 'dp-9', name: 'Hyderabad', state: 'Telangana', x: 95, y: 415, riskScore: 31, riskLevel: 'Low', activeProjects: 128, flaggedIssue: 'Timely vendor disbursements' },
  { id: 'dp-10', name: 'Amritsar', state: 'Punjab', x: 28, y: 85, riskScore: 38, riskLevel: 'Low', activeProjects: 92, flaggedIssue: 'Standard progress reported' },
];

interface IndiaRiskMapProps {
  onSelectDistrict?: (district: DistrictPoint) => void;
  /** Live district points from the backend dataset; falls back to demo markers */
  points?: DistrictPoint[];
  className?: string;
}

export const IndiaRiskMap: React.FC<IndiaRiskMapProps> = ({
  onSelectDistrict,
  points,
  className = '',
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<DistrictPoint | null>(null);
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const markers = points && points.length > 0 ? points : DISTRICT_MARKERS;

  const getMarkerColor = (level: 'High' | 'Medium' | 'Low') => {
    switch (level) {
      case 'High':
        return '#EF4444'; // Red for High Risk
      case 'Medium':
        return '#F59E0B'; // Amber for Medium Risk
      case 'Low':
        return '#3B82F6'; // Blue for Low Risk
    }
  };

  return (
    <div className={`relative w-full h-[360px] flex items-center justify-center rounded-xl select-none overflow-hidden bg-white border-2 border-blue-200 ${className}`}>
      {/* SVG Official Exact Map of India with Blue Boundary Lines */}
      <svg
        viewBox="-114 -50.4 611.9 695.7"
        className="w-full h-full max-h-[360px] filter drop-shadow-xs transition-all duration-300"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Render each state with white fill and crisp blue boundary lines */}
        <g id="states-group">
          {Object.entries(INDIA_STATE_PATHS).map(([stateCode, pathData]) => {
            const isStateHovered = hoveredState === stateCode;

            return (
              <path
                key={stateCode}
                id={stateCode}
                d={pathData}
                fill={isStateHovered ? '#EFF6FF' : '#FFFFFF'}
                stroke="#2563EB"
                strokeWidth={isStateHovered ? '2' : '1.1'}
                strokeLinejoin="round"
                strokeLinecap="round"
                className="transition-colors duration-150 cursor-pointer"
                onMouseEnter={() => setHoveredState(stateCode)}
                onMouseLeave={() => setHoveredState(null)}
              />
            );
          })}
        </g>

        {/* Pulsing District Risk Markers in Red, Amber, and Blue */}
        <g id="district-pins">
          {markers.map((point) => {
            const isSelected = hoveredPoint?.id === point.id;
            const color = getMarkerColor(point.riskLevel);

            return (
              <g
                key={point.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredPoint(point)}
                onMouseLeave={() => setHoveredPoint(null)}
                onClick={() => onSelectDistrict?.(point)}
              >
                {/* Outer animated ping ring */}
                {point.riskLevel === 'High' && (
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={isSelected ? 18 : 12}
                    fill={color}
                    opacity="0.4"
                    className="animate-ping origin-center"
                  />
                )}

                {/* Soft halo */}
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isSelected ? 14 : 9}
                  fill={color}
                  opacity="0.25"
                />

                {/* Outer solid marker circle */}
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isSelected ? 8 : 5.5}
                  fill={color}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />

                {/* Inner dot */}
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isSelected ? 3 : 2}
                  fill="#FFFFFF"
                />
              </g>
            );
          })}
        </g>
      </svg>

      {/* State Hover Badge (Top Left of Map) with Blue Lines */}
      {hoveredState && STATE_NAMES[hoveredState] && !hoveredPoint && (
        <div className="absolute top-2 left-2 bg-white text-blue-900 px-3 py-1.5 rounded-lg text-xs font-bold shadow-md pointer-events-none border-2 border-blue-400 animate-in fade-in">
          <span>{STATE_NAMES[hoveredState]}</span>
          <span className="text-[10px] text-blue-600 ml-1.5 font-normal font-mono">({hoveredState})</span>
        </div>
      )}

      {/* Floating Hover Tooltip for District Pin in White & Blue */}
      {hoveredPoint && (
        <div 
          className="absolute z-30 pointer-events-none bg-white text-slate-800 p-3.5 rounded-xl shadow-xl border-2 border-blue-400 text-xs max-w-xs transition-all duration-150 animate-in fade-in zoom-in-95"
          style={{
            left: '50%',
            top: '20%',
            transform: 'translate(-50%, -20%)'
          }}
        >
          <div className="flex items-center justify-between gap-2 border-b border-blue-200 pb-1.5 mb-1.5">
            <span className="font-bold text-sm text-slate-900">{hoveredPoint.name}, {hoveredPoint.state}</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
              hoveredPoint.riskLevel === 'High'
                ? 'bg-red-50 text-red-700 border-red-300'
                : hoveredPoint.riskLevel === 'Medium'
                ? 'bg-amber-50 text-amber-700 border-amber-300'
                : 'bg-blue-50 text-blue-700 border-blue-300'
            }`}>
              Score: {hoveredPoint.riskScore}
            </span>
          </div>
          <div className="space-y-1 text-slate-700">
            <div className="flex justify-between">
              <span className="text-slate-500">Active Works:</span>
              <span className="font-bold text-slate-900">{hoveredPoint.activeProjects}</span>
            </div>
            <div className="text-[11px] text-slate-800 pt-1 border-t border-blue-100 flex items-start gap-1 font-medium">
              <span className={hoveredPoint.riskLevel === 'High' ? 'text-red-600' : hoveredPoint.riskLevel === 'Medium' ? 'text-amber-600' : 'text-blue-600'}>ℹ️</span>
              <span>{hoveredPoint.flaggedIssue}</span>
            </div>
          </div>
        </div>
      )}

      {/* Map Legend (Bottom Right Corner) in White Box with Blue Border */}
      <div className="absolute bottom-3 right-3 flex flex-col gap-1.5 px-3 py-2.5 rounded-xl text-xs bg-white border-2 border-blue-300 text-slate-700 shadow-sm">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-800 border-b border-blue-100 pb-1 mb-0.5">
          RISK LEVEL
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 border border-red-600"></span>
          <span className="font-semibold text-[11px] text-slate-800">High Risk (70+)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-amber-600"></span>
          <span className="font-medium text-[11px] text-slate-700">Medium Risk (40-69)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500 border border-blue-600"></span>
          <span className="font-medium text-[11px] text-slate-700">Low Risk (&lt;40)</span>
        </div>
      </div>
    </div>
  );
};
