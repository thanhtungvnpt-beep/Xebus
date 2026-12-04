import React from 'react';
import { Users } from 'lucide-react';
import { getCapacityLevel, getFillPercentage } from '../utils/tripHelpers.ts';

interface CapacityProgressProps {
  totalPassengers: number;
  capacity: number;
  isCancelled?: boolean;
  compact?: boolean;
}

export const CapacityProgress: React.FC<CapacityProgressProps> = ({
  totalPassengers,
  capacity,
  isCancelled = false,
  compact = false,
}) => {
  const percentage = getFillPercentage(totalPassengers, capacity);
  const level = getCapacityLevel(percentage);

  let barColorClass = 'bg-emerald-500';
  let pctTextClass = 'text-slate-200';

  if (isCancelled) {
    barColorClass = 'bg-slate-600';
    pctTextClass = 'text-slate-500';
  } else if (level === 'full') {
    barColorClass = 'bg-rose-500';
    pctTextClass = 'text-rose-400';
  } else if (level === 'warning') {
    barColorClass = 'bg-amber-400';
    pctTextClass = 'text-amber-300';
  } else {
    barColorClass = 'bg-emerald-500';
    pctTextClass = 'text-emerald-300';
  }

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-slate-300">
          <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          {!compact && <span className="text-slate-400">Tổng khách:</span>}
          <span className="font-mono tabular-nums font-bold text-white">
            {String(totalPassengers).padStart(2, '0')}
            <span className="text-slate-400 font-medium"> / {capacity}</span>
          </span>
        </div>
        <span className={`font-mono tabular-nums font-bold ${pctTextClass}`}>{percentage}%</span>
      </div>

      <div
        className="w-full h-2 rounded-full bg-[#060f22] border border-slate-700/70 overflow-hidden"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Tỷ lệ lấp đầy ${percentage}%`}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
