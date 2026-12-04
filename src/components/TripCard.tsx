import React from 'react';
import { Bus, UserRound } from 'lucide-react';
import { Booking, Driver, Trip, Vehicle, VendorCode } from '../types/transport.ts';
import {
  ROUTES_CONFIG,
  getCapacityLevel,
  getFillPercentage,
  getTripNodeStats,
  getTripTotalPassengers,
} from '../utils/tripHelpers.ts';
import { CapacityProgress } from './CapacityProgress.tsx';
import { RouteNodeTimeline } from './RouteNodeTimeline.tsx';
import { TripStatus } from './TripStatus.tsx';

interface TripCardProps {
  trip: Trip;
  bookings: Booking[];
  vehicle?: Vehicle;
  driver?: Driver;
  isSelected?: boolean;
  onSelectTrip: (trip: Trip, initialVendor?: VendorCode) => void;
}

export const TripCard: React.FC<TripCardProps> = ({
  trip,
  bookings,
  vehicle,
  driver,
  isSelected = false,
  onSelectTrip,
}) => {
  const route = ROUTES_CONFIG[trip.routeId];
  const nodeStats = getTripNodeStats(trip, bookings);
  const totalPassengers = getTripTotalPassengers(trip, bookings);
  const capacity = vehicle?.capacity ?? 0;
  const pct = getFillPercentage(totalPassengers, capacity);
  const capacityLevel = getCapacityLevel(pct);
  const isCancelled = trip.status === 'CANCELLED';
  const isPaused = trip.status === 'PAUSED';

  // Determine subtle neon-edged enterprise border matching TradingView-style Dark Navy theme
  let borderClass = 'border-sky-500/40 hover:border-sky-400';
  if (isSelected) {
    borderClass = 'border-cyan-400 ring-1 ring-cyan-400/60';
  } else if (isCancelled) {
    borderClass = 'border-rose-500/60 hover:border-rose-400';
  } else if (isPaused || capacityLevel === 'warning') {
    borderClass = 'border-amber-400/55 hover:border-amber-300';
  } else if (capacityLevel === 'full') {
    borderClass = 'border-rose-500/65 hover:border-rose-400';
  }

  const directionColor =
    trip.direction === 'OUTBOUND'
      ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30'
      : 'text-violet-300 bg-violet-500/10 border-violet-500/30';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelectTrip(trip)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectTrip(trip);
        }
      }}
      className={`group flex flex-col justify-between gap-2.5 rounded-xl border bg-[#09162e] p-3 text-left transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${borderClass} ${
        isCancelled ? 'opacity-80' : 'hover:bg-[#0c1d3d]'
      }`}
    >
      {/* Top row: Departure time · Route & Direction */}
      <div className="flex items-center justify-between gap-1.5 border-b border-slate-800/90 pb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Bus
            className={`w-3.5 h-3.5 shrink-0 ${
              trip.direction === 'OUTBOUND' ? 'text-emerald-400' : 'text-violet-400'
            }`}
          />
          <span className="font-mono tabular-nums text-xs font-bold text-white whitespace-nowrap">
            {trip.departureTime}
          </span>
          <span className="text-slate-500 text-xs">·</span>
          <span className="text-[11px] font-bold tracking-wide text-sky-200 truncate">
            {route.shortName}
          </span>
        </div>

        <span
          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 ${directionColor}`}
        >
          {trip.direction === 'OUTBOUND' ? 'Chiều đi' : 'Chiều về'}
        </span>
      </div>

      {/* Priority #1: Embedded Node-Based Route Diagram */}
      <div className="py-1">
        <RouteNodeTimeline
          nodeStats={nodeStats}
          direction={trip.direction}
          isCancelled={isCancelled}
          onSelectNode={(vendor) => onSelectTrip(trip, vendor)}
        />
      </div>

      {/* Capacity bar & total passenger count */}
      <CapacityProgress
        totalPassengers={totalPassengers}
        capacity={capacity}
        isCancelled={isCancelled}
      />

      {/* Vehicle & Driver details */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300 pt-0.5 border-t border-slate-800/80">
        <span className="font-mono tabular-nums text-slate-200 truncate" title={vehicle?.model}>
          {vehicle?.plateNumber ?? 'Chưa gán xe'}
        </span>
        <span className="inline-flex items-center gap-1 text-slate-400 truncate max-w-[115px]" title={driver?.name}>
          <UserRound className="w-3 h-3 text-slate-400 shrink-0" />
          <span className="truncate">{driver?.name ?? 'Chưa phân công'}</span>
        </span>
      </div>

      {/* Bottom Status */}
      <TripStatus status={trip.status} size="sm" fullWidth />
    </div>
  );
};
