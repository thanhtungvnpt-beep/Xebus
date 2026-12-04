import React from 'react';
import { DirectionType } from '../types/transport.ts';

interface PassengerCountProps {
  count: number;
  direction: DirectionType;
  isCancelled?: boolean;
  isActive?: boolean;
}

export const PassengerCount: React.FC<PassengerCountProps> = ({
  count,
  direction,
  isCancelled = false,
  isActive = false,
}) => {
  let colorClass = 'text-slate-400';
  if (isCancelled) {
    colorClass = 'text-slate-600';
  } else if (count > 0) {
    colorClass = direction === 'OUTBOUND' ? 'text-lime-400' : 'text-amber-300';
  }

  return (
    <span
      className={`font-mono tabular-nums text-[15px] leading-none font-bold transition-transform duration-150 ${colorClass} ${
        isActive ? 'scale-110 underline decoration-sky-400 underline-offset-4' : ''
      }`}
    >
      {count}
    </span>
  );
};
