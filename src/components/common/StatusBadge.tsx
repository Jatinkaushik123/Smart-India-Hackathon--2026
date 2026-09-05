import React from 'react';

interface StatusBadgeProps {
  status: string;
  type?: 'risk' | 'project' | 'user';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  className = '',
}) => {
  let colorClasses = 'bg-slate-50 text-slate-700 border-slate-200';
  let dotColor = 'bg-slate-400';

  if (status === 'High' || status === 'High Risk' || status === 'Delayed' || status === 'Open' || status === 'Critical') {
    colorClasses = 'bg-red-50 text-red-700 border-red-200 font-bold';
    dotColor = 'bg-red-500';
  } else if (status === 'Medium' || status === 'Medium Risk' || status === 'In Review' || status === 'In Progress' || status === 'Pending') {
    colorClasses = 'bg-amber-50 text-amber-700 border-amber-200 font-bold';
    dotColor = 'bg-amber-500';
  } else if (status === 'Low' || status === 'Low Risk' || status === 'Completed' || status === 'Resolved' || status === 'Active' || status === 'Verified') {
    colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold';
    dotColor = 'bg-emerald-500';
  } else if (status === 'Sanctioned' || status === 'Proposed' || status === 'New') {
    colorClasses = 'bg-blue-50 text-blue-700 border-blue-200 font-bold';
    dotColor = 'bg-blue-500';
  } else {
    colorClasses = 'bg-slate-50 text-slate-700 border-slate-200 font-medium';
    dotColor = 'bg-slate-400';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border ${colorClasses} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${dotColor}`}></span>
      {status}
    </span>
  );
};
