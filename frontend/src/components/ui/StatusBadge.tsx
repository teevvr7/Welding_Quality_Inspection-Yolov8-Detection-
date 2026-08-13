import React from 'react';
import { CheckCircle2, AlertTriangle, HelpCircle, Activity } from 'lucide-react';

interface StatusBadgeProps {
  status: 'GOOD' | 'DEFECT' | 'NO_DETECTION' | 'WARNING' | string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'md',
  showIcon = true,
  className = '',
}) => {
  const normStatus = status.toUpperCase();

  let bg = 'bg-industrial-800 text-industrial-300 border-industrial-700';
  let icon = <HelpCircle className="w-3.5 h-3.5" />;
  let label = normStatus;

  if (normStatus === 'GOOD' || normStatus === 'PASS') {
    bg = 'bg-emerald-950/80 text-emerald-400 border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.15)]';
    icon = <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    label = 'GOOD';
  } else if (normStatus === 'DEFECT' || normStatus === 'FAIL' || normStatus === 'DEFECTIVE') {
    bg = 'bg-rose-950/90 text-rose-300 border-rose-500/50 shadow-[0_0_12px_rgba(244,63,94,0.2)]';
    icon = <AlertTriangle className="w-4 h-4 text-rose-400" />;
    label = 'DEFECT';
  } else if (normStatus === 'NO_DETECTION') {
    bg = 'bg-amber-950/60 text-amber-300 border-amber-500/40';
    icon = <Activity className="w-3.5 h-3.5 text-amber-400" />;
    label = 'NO WELD DETECTED';
  }

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1 font-mono font-medium',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-mono font-semibold tracking-wider',
    lg: 'text-sm px-4 py-1.5 gap-2 font-mono font-bold tracking-widest',
  };

  return (
    <span
      className={`inline-flex items-center rounded border uppercase transition-colors ${sizeClasses[size]} ${bg} ${className}`}
    >
      {showIcon && icon}
      <span>{label}</span>
    </span>
  );
};
