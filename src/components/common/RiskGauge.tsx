import React from 'react';

interface RiskGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  showDetails?: boolean;
}

export const RiskGauge: React.FC<RiskGaugeProps> = ({
  score,
  size = 140,
  strokeWidth = 14,
  showDetails = true,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let strokeColor = '#10B981'; // Emerald Green
  let textColor = 'text-emerald-600';
  let statusText = 'Low Risk';

  if (score >= 70) {
    strokeColor = '#EF4444'; // Red
    textColor = 'text-red-600';
    statusText = 'High Risk';
  } else if (score >= 40) {
    strokeColor = '#F59E0B'; // Amber
    textColor = 'text-amber-600';
    statusText = 'Medium Risk';
  }

  return (
    <div className="flex flex-col items-center justify-center relative">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          className="transform -rotate-90 w-full h-full"
          viewBox={`0 0 ${size} ${size}`}
        >
          {/* Background track circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Dynamic colored progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`text-3xl font-extrabold tracking-tight leading-none ${textColor}`}>
            {score}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider mt-1 ${textColor}`}>
            {statusText}
          </span>
        </div>
      </div>

      {showDetails && (
        <span className="mt-2 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs">
          AI Calculated Score
        </span>
      )}
    </div>
  );
};
