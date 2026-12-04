import React from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Lock,
  PauseCircle,
  PlayCircle,
  XCircle,
} from 'lucide-react';
import { TripStatusType } from '../types/transport.ts';
import { TRIP_STATUS_META } from '../utils/tripHelpers.ts';

interface TripStatusProps {
  status: TripStatusType;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

const STATUS_STYLE_MAP: Record<
  TripStatusType,
  {
    container: string;
    iconClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  COMPLETED: {
    container: 'bg-emerald-950/75 border-emerald-500/60 text-emerald-200',
    iconClass: 'text-emerald-400',
    Icon: CheckCircle2,
  },
  OPERATING: {
    container: 'bg-teal-950/80 border-emerald-400/70 text-emerald-100',
    iconClass: 'text-emerald-400',
    Icon: PlayCircle,
  },
  OPEN: {
    container: 'bg-sky-950/75 border-sky-500/60 text-sky-100',
    iconClass: 'text-sky-400',
    Icon: CalendarCheck,
  },
  CLOSED: {
    container: 'bg-slate-900/90 border-slate-500/60 text-slate-300',
    iconClass: 'text-slate-400',
    Icon: Lock,
  },
  PAUSED: {
    container: 'bg-amber-950/75 border-amber-500/65 text-amber-200',
    iconClass: 'text-amber-400',
    Icon: PauseCircle,
  },
  CANCELLED: {
    container: 'bg-rose-950/80 border-rose-500/70 text-rose-200',
    iconClass: 'text-rose-400',
    Icon: XCircle,
  },
};

export const TripStatus: React.FC<TripStatusProps> = ({
  status,
  size = 'sm',
  fullWidth = false,
}) => {
  const meta = TRIP_STATUS_META[status];
  const style = STATUS_STYLE_MAP[status];
  const Icon = style.Icon;

  return (
    <div
      className={`inline-flex items-center justify-center gap-1.5 rounded-md border font-semibold whitespace-nowrap shrink-0 ${
        style.container
      } ${fullWidth ? 'w-full' : ''} ${
        size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
      }`}
    >
      <Icon className={`w-3.5 h-3.5 shrink-0 ${style.iconClass}`} />
      <span>{meta.label}</span>
    </div>
  );
};
