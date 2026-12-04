import React from 'react';
import { ArrowLeft, ArrowRight, Bus, Moon, Sun } from 'lucide-react';
import {
  Booking,
  DirectionType,
  Driver,
  RouteId,
  ShiftType,
  Trip,
  Vehicle,
  VendorCode,
} from '../types/transport.ts';
import {
  DAY_SCHEDULE,
  NIGHT_SCHEDULE,
  ROUTES_CONFIG,
  getOrderedStops,
  getTripNodeStats,
} from '../utils/tripHelpers.ts';
import { TripCard } from './TripCard.tsx';

interface ShiftSectionProps {
  shift: ShiftType;
  trips: Trip[];
  bookings: Booking[];
  vehiclesById: Map<string, Vehicle>;
  driversById: Map<string, Driver>;
  selectedTripId: string | null;
  onSelectTrip: (trip: Trip, initialVendor?: VendorCode) => void;
}

const ROUTE_IDS: RouteId[] = ['ROUTE_01', 'ROUTE_02'];

function getAggregatedShiftDirectionStats(
  trips: Trip[],
  bookings: Booking[],
  routeId: RouteId,
  direction: DirectionType
) {
  const stops = getOrderedStops(routeId, direction);
  const matchingTrips = trips.filter(
    (t) => t.routeId === routeId && t.direction === direction && t.status !== 'CANCELLED'
  );
  const totals = new Map<VendorCode, number>();
  for (const s of stops) totals.set(s, 0);

  for (const trip of matchingTrips) {
    const nodeStats = getTripNodeStats(trip, bookings);
    for (const ns of nodeStats) {
      totals.set(ns.vendor, (totals.get(ns.vendor) ?? 0) + ns.count);
    }
  }

  return stops.map((vendor) => ({
    vendor,
    count: totals.get(vendor) ?? 0,
  }));
}

export const ShiftSection: React.FC<ShiftSectionProps> = ({
  shift,
  trips,
  bookings,
  vehiclesById,
  driversById,
  selectedTripId,
  onSelectTrip,
}) => {
  const isDay = shift === 'DAY';
  const schedule = isDay ? DAY_SCHEDULE : NIGHT_SCHEDULE;
  const shiftTrips = trips.filter((t) => t.shift === shift);

  const sectionBorder = isDay ? 'border-sky-500/45' : 'border-violet-500/45';
  const headerGradient = isDay
    ? 'bg-gradient-to-r from-[#0a2d66] via-[#0e3c82] to-[#08214b] border-b border-sky-500/40'
    : 'bg-gradient-to-r from-[#2c1557] via-[#3c1b75] to-[#1d1442] border-b border-violet-500/40';

  const gridTemplateColumns = `136px 264px repeat(${schedule.length}, minmax(218px, 1fr))`;

  const outboundTimes = schedule
    .filter((s) => s.direction === 'OUTBOUND')
    .map((s) => s.time)
    .join(' / ');
  const inboundTimes = schedule
    .filter((s) => s.direction === 'INBOUND')
    .map((s) => s.time)
    .join(' / ');

  return (
    <section
      className={`rounded-xl border bg-[#061124]/95 overflow-hidden shadow-lg shadow-black/30 ${sectionBorder}`}
      aria-label={isDay ? 'Lịch trình Ca Ngày' : 'Lịch trình Ca Đêm'}
    >
      {/* Shift Banner Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 ${headerGradient}`}
      >
        <div className="flex items-center gap-2.5">
          {isDay ? (
            <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-300">
              <Sun className="w-4 h-4" />
            </span>
          ) : (
            <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-violet-400/15 border border-violet-400/40 text-violet-200">
              <Moon className="w-4 h-4" />
            </span>
          )}
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-sm sm:text-base font-extrabold tracking-wide text-white uppercase">
              {isDay ? 'CA NGÀY' : 'CA ĐÊM'}
            </h2>
            <span className="text-xs text-slate-300 font-medium">
              {isDay
                ? '(5 chuyến/ngày: 2 chuyến đi + 3 chuyến về)'
                : '(4 chuyến/ngày: 1 chuyến đi + 3 chuyến về)'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-200 font-mono tabular-nums">
          <span className="text-slate-400 font-sans">Khung giờ:</span>
          <span className="font-semibold text-white">
            {schedule.map((s) => s.time).join(' | ')}
          </span>
        </div>
      </div>

      {/* Aligned Matrix Grid (Identical Structure for Day & Night) */}
      <div className="overflow-x-auto">
        <div className="p-3 min-w-max">
          <div className="grid gap-2.5" style={{ gridTemplateColumns }}>
            {/* Column Headers Row */}
            <div className="flex items-center justify-center px-2 py-2 rounded-lg bg-[#0b1b38] border border-slate-800 text-xs font-bold text-slate-300">
              Tuyến xe
            </div>

            <div className="flex items-center justify-center px-2 py-2 rounded-lg bg-[#0b1b38] border border-slate-800 text-xs font-bold text-slate-300">
              Lộ trình (số người tại từng điểm)
            </div>

            {schedule.map((slot) => {
              const isOutbound = slot.direction === 'OUTBOUND';
              const isSingleNightOutbound = !isDay && isOutbound;
              return (
                <div
                  key={`${shift}-${slot.time}`}
                  className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-lg border text-white ${
                    isOutbound
                      ? 'bg-gradient-to-b from-emerald-700/90 to-emerald-800/90 border-emerald-400/50'
                      : 'bg-gradient-to-b from-violet-700/90 to-purple-900/90 border-violet-400/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {isOutbound ? (
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                    ) : (
                      <ArrowLeft className="w-3.5 h-3.5 text-violet-200 shrink-0" />
                    )}
                    <span className="font-mono tabular-nums text-sm font-extrabold tracking-tight">
                      {slot.time}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-white/90 whitespace-nowrap">
                    {isOutbound
                      ? isSingleNightOutbound
                        ? 'Đi (Duy nhất)'
                        : 'Đi'
                      : 'Về'}
                  </span>
                </div>
              );
            })}

            {/* Route Rows (Route 01 & Route 02) */}
            {ROUTE_IDS.map((routeId) => {
              const route = ROUTES_CONFIG[routeId];
              const isRoute1 = routeId === 'ROUTE_01';
              const outboundSummary = getAggregatedShiftDirectionStats(
                shiftTrips,
                bookings,
                routeId,
                'OUTBOUND'
              );
              const inboundSummary = getAggregatedShiftDirectionStats(
                shiftTrips,
                bookings,
                routeId,
                'INBOUND'
              );

              return (
                <React.Fragment key={`${shift}-${routeId}`}>
                  {/* Column 1: Route Identifier */}
                  <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-sky-500/30 bg-[#09162e] p-2.5 text-center">
                    <div
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-extrabold tracking-wide whitespace-nowrap ${
                        isRoute1
                          ? 'bg-sky-600/25 border-sky-400/60 text-sky-200'
                          : 'bg-violet-600/25 border-violet-400/60 text-violet-200'
                      }`}
                    >
                      <Bus className="w-3.5 h-3.5 shrink-0" />
                      <span>{route.shortName}</span>
                    </div>

                    <p className="text-[11px] leading-snug text-slate-300 font-medium">
                      {route.outboundStops.join(' ↔ ')}
                    </p>
                  </div>

                  {/* Column 2: Route Direction Summary (Outbound + Inbound) */}
                  <div className="flex flex-col justify-center gap-2 rounded-xl border border-slate-700/80 bg-[#09162e] p-2.5">
                    {/* Chiều đi */}
                    <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/25 px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-bold text-emerald-300 uppercase">
                          Chiều đi
                        </span>
                        <span className="font-mono tabular-nums text-[10px] text-slate-400">
                          {outboundTimes}
                        </span>
                      </div>
                      <div
                        className="grid items-center gap-1 text-center"
                        style={{
                          gridTemplateColumns: `repeat(${outboundSummary.length}, minmax(0, 1fr))`,
                        }}
                      >
                        {outboundSummary.map((item) => (
                          <div key={`sum-out-${item.vendor}`} className="flex flex-col items-center">
                            <span className="text-[9px] font-semibold text-slate-300 truncate max-w-full">
                              {item.vendor === 'DREAM TECH' ? 'DREAM' : item.vendor}
                            </span>
                            <span className="font-mono tabular-nums text-[11px] font-bold text-emerald-400">
                              ({item.count})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Chiều về */}
                    <div className="rounded-lg bg-violet-950/35 border border-violet-500/25 px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-bold text-violet-300 uppercase">
                          Chiều về
                        </span>
                        <span className="font-mono tabular-nums text-[10px] text-slate-400">
                          {inboundTimes}
                        </span>
                      </div>
                      <div
                        className="grid items-center gap-1 text-center"
                        style={{
                          gridTemplateColumns: `repeat(${inboundSummary.length}, minmax(0, 1fr))`,
                        }}
                      >
                        {inboundSummary.map((item) => (
                          <div key={`sum-in-${item.vendor}`} className="flex flex-col items-center">
                            <span className="text-[9px] font-semibold text-slate-300 truncate max-w-full">
                              {item.vendor === 'DREAM TECH' ? 'DREAM' : item.vendor}
                            </span>
                            <span className="font-mono tabular-nums text-[11px] font-bold text-violet-300">
                              ({item.count})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Columns 3..N: Time-Slot TripCards */}
                  {schedule.map((slot) => {
                    const trip = shiftTrips.find(
                      (t) => t.routeId === routeId && t.departureTime === slot.time
                    );
                    if (!trip) {
                      return (
                        <div
                          key={`empty-${shift}-${routeId}-${slot.time}`}
                          className="rounded-xl border border-dashed border-slate-800 bg-[#071226]/60 flex items-center justify-center text-xs text-slate-500"
                        >
                          Chưa có chuyến
                        </div>
                      );
                    }
                    return (
                      <TripCard
                        key={trip.id}
                        trip={trip}
                        bookings={bookings}
                        vehicle={vehiclesById.get(trip.vehicleId)}
                        driver={driversById.get(trip.driverId)}
                        isSelected={selectedTripId === trip.id}
                        onSelectTrip={onSelectTrip}
                      />
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
