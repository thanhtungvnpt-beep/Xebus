import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  CalendarCheck,
  CheckCircle2,
  GitBranch,
  LayoutGrid,
  List,
  Moon,
  PauseCircle,
  PlayCircle,
  Search,
  Sun,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Booking,
  Driver,
  RoadmapViewMode,
  RouteId,
  ShiftFilterMode,
  Trip,
  TripStatusType,
  Vehicle,
  VendorCode,
} from '../types/transport.ts';
import {
  ROUTES_CONFIG,
  getFillPercentage,
  getTripNodeStats,
  getTripTotalPassengers,
  isTripAttentionRequired,
} from '../utils/tripHelpers.ts';
import { CapacityProgress } from './CapacityProgress.tsx';
import { RouteNodeTimeline } from './RouteNodeTimeline.tsx';
import { ShiftSection } from './ShiftSection.tsx';
import { TripCard } from './TripCard.tsx';
import { TripStatus } from './TripStatus.tsx';

interface DailyRoadmapProps {
  trips: Trip[];
  bookings: Booking[];
  vehicles: Vehicle[];
  drivers: Driver[];
  selectedTripId: string | null;
  onSelectTrip: (trip: Trip, initialVendor?: VendorCode) => void;
}

export const DailyRoadmap: React.FC<DailyRoadmapProps> = ({
  trips,
  bookings,
  vehicles,
  drivers,
  selectedTripId,
  onSelectTrip,
}) => {
  const [shiftFilter, setShiftFilter] = useState<ShiftFilterMode>('ALL');
  const [viewMode, setViewMode] = useState<RoadmapViewMode>('roadmap');
  const [statusFilter, setStatusFilter] = useState<TripStatusType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const vehiclesById = useMemo(
    () => new Map(vehicles.map((v) => [v.id, v])),
    [vehicles]
  );
  const driversById = useMemo(
    () => new Map(drivers.map((d) => [d.id, d])),
    [drivers]
  );

  // KPI calculations strictly synced with live booking/trip data
  const kpi = useMemo(() => {
    const dayTripsCount = trips.filter((t) => t.shift === 'DAY').length;
    const nightTripsCount = trips.filter((t) => t.shift === 'NIGHT').length;

    let totalPassengers = 0;
    const activeVehicleIds = new Set<string>();
    let attentionCount = 0;

    for (const trip of trips) {
      if (trip.status !== 'CANCELLED') {
        totalPassengers += getTripTotalPassengers(trip, bookings);
        if (trip.status !== 'PAUSED') {
          activeVehicleIds.add(trip.vehicleId);
        }
      }
      if (isTripAttentionRequired(trip, bookings, vehiclesById)) {
        attentionCount++;
      }
    }

    return {
      totalTrips: trips.length,
      dayTripsCount,
      nightTripsCount,
      totalPassengers,
      activeVehicles: activeVehicleIds.size,
      attentionCount,
    };
  }, [trips, bookings, vehiclesById]);

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trips.filter((trip) => {
      if (shiftFilter !== 'ALL' && trip.shift !== shiftFilter) return false;
      if (statusFilter !== 'ALL' && trip.status !== statusFilter) return false;
      if (q) {
        const vehicle = vehiclesById.get(trip.vehicleId);
        const driver = driversById.get(trip.driverId);
        const route = ROUTES_CONFIG[trip.routeId];
        const stops =
          trip.direction === 'OUTBOUND' ? route.outboundStops : route.inboundStops;
        const haystack = [
          trip.tripCode,
          trip.departureTime,
          route.name,
          vehicle?.plateNumber ?? '',
          driver?.name ?? '',
          ...stops,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [trips, shiftFilter, statusFilter, searchQuery, vehiclesById, driversById]);

  return (
    <div className="space-y-4">
      {/* 4 KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* KPI 1: Tổng số chuyến */}
        <div className="flex items-center gap-3.5 rounded-xl border border-sky-500/45 bg-gradient-to-br from-[#0b1f44] to-[#08152e] px-4 py-3">
          <div className="flex items-center justify-center w-11 h-11 rounded-full bg-sky-500/15 border border-sky-400/50 text-sky-300 shrink-0">
            <Bus className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-300">Tổng số chuyến</p>
            <div className="flex items-baseline gap-2">
              <span className="font-mono tabular-nums text-2xl font-extrabold text-white">
                {kpi.totalTrips}
              </span>
              <span className="text-xs font-medium text-sky-300 whitespace-nowrap">
                ({kpi.dayTripsCount} ngày + {kpi.nightTripsCount} đêm)
              </span>
            </div>
          </div>
        </div>

        {/* KPI 2: Tổng hành khách */}
        <div className="flex items-center gap-3.5 rounded-xl border border-emerald-500/45 bg-gradient-to-br from-[#09292b] to-[#081726] px-4 py-3">
          <div className="flex items-center justify-center w-11 h-11 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-300">Tổng hành khách</p>
            <div className="flex items-baseline gap-2">
              <span className="font-mono tabular-nums text-2xl font-extrabold text-white">
                {kpi.totalPassengers}
              </span>
              <span className="text-xs font-medium text-emerald-300 whitespace-nowrap">
                7 Vendor + SEV
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Xe hoạt động */}
        <div className="flex items-center gap-3.5 rounded-xl border border-cyan-500/45 bg-gradient-to-br from-[#0a2342] to-[#08152e] px-4 py-3">
          <div className="flex items-center justify-center w-11 h-11 rounded-full bg-cyan-500/15 border border-cyan-400/50 text-cyan-300 shrink-0">
            <Bus className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-300">Xe hoạt động</p>
            <div className="flex items-baseline gap-2">
              <span className="font-mono tabular-nums text-2xl font-extrabold text-white">
                {kpi.activeVehicles}
              </span>
              <span className="text-xs font-medium text-cyan-300 whitespace-nowrap">
                xe đang vận hành
              </span>
            </div>
          </div>
        </div>

        {/* KPI 4: Chuyến cần xử lý */}
        <div className="flex items-center gap-3.5 rounded-xl border border-amber-500/50 bg-gradient-to-br from-[#2d210b] to-[#121626] px-4 py-3">
          <div className="flex items-center justify-center w-11 h-11 rounded-full bg-amber-500/15 border border-amber-400/50 text-amber-300 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-300">Chuyến cần xử lý</p>
            <div className="flex items-baseline gap-2">
              <span className="font-mono tabular-nums text-2xl font-extrabold text-white">
                {kpi.attentionCount}
              </span>
              <span className="text-xs font-medium text-amber-300 whitespace-nowrap">
                đầy chỗ / tạm dừng / hủy
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Shift Selector, Search/Status Filter & View Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Shift Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShiftFilter('ALL')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              shiftFilter === 'ALL'
                ? 'bg-sky-600/30 border-sky-400 text-white'
                : 'bg-[#09162e] border-slate-700/80 text-slate-300 hover:border-slate-500'
            }`}
          >
            Tất cả ({trips.length})
          </button>

          <button
            type="button"
            onClick={() => setShiftFilter('DAY')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              shiftFilter === 'DAY'
                ? 'bg-gradient-to-r from-sky-600/40 to-blue-600/40 border-sky-400 text-white'
                : 'bg-[#09162e] border-slate-700/80 text-slate-300 hover:border-sky-500/60'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Ca Ngày</span>
            <span className="font-mono tabular-nums text-[11px] text-sky-200">(09:05 – 20:30)</span>
          </button>

          <button
            type="button"
            onClick={() => setShiftFilter('NIGHT')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              shiftFilter === 'NIGHT'
                ? 'bg-gradient-to-r from-violet-600/40 to-purple-700/40 border-violet-400 text-white'
                : 'bg-[#09162e] border-slate-700/80 text-slate-300 hover:border-violet-500/60'
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-violet-300 shrink-0" />
            <span>Ca Đêm</span>
            <span className="font-mono tabular-nums text-[11px] text-violet-200">(20:05 – 08:30)</span>
          </button>
        </div>

        {/* Right: Search, Status Filter & View Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {viewMode !== 'roadmap' && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã, vendor, tài xế..."
                  className="bg-[#09162e] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400 w-48"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as TripStatusType | 'ALL')}
                aria-label="Lọc theo trạng thái chuyến"
                className="bg-[#09162e] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
              >
                <option value="ALL">Mọi trạng thái</option>
                <option value="OPEN">Đang mở đăng ký</option>
                <option value="OPERATING">Đang vận hành</option>
                <option value="COMPLETED">Hoàn thành</option>
                <option value="CLOSED">Đã đóng đăng ký</option>
                <option value="PAUSED">Tạm dừng</option>
                <option value="CANCELLED">Đã hủy</option>
              </select>
            </>
          )}

          <div className="inline-flex items-center rounded-lg bg-[#09162e] border border-slate-700/80 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('roadmap')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'roadmap'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Roadmap</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Danh sách</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('route')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'route'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Theo tuyến</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area by ViewMode */}
      {viewMode === 'roadmap' && (
        <div className="space-y-4">
          {(shiftFilter === 'ALL' || shiftFilter === 'DAY') && (
            <ShiftSection
              shift="DAY"
              trips={trips}
              bookings={bookings}
              vehiclesById={vehiclesById}
              driversById={driversById}
              selectedTripId={selectedTripId}
              onSelectTrip={onSelectTrip}
            />
          )}

          {(shiftFilter === 'ALL' || shiftFilter === 'NIGHT') && (
            <ShiftSection
              shift="NIGHT"
              trips={trips}
              bookings={bookings}
              vehiclesById={vehiclesById}
              driversById={driversById}
              selectedTripId={selectedTripId}
              onSelectTrip={onSelectTrip}
            />
          )}
        </div>
      )}

      {viewMode === 'list' && (
        <div className="rounded-xl border border-sky-500/40 bg-[#061124] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0b1b38] text-[11px] font-bold text-slate-300 uppercase">
                  <th className="py-3 px-4">Mã / Giờ</th>
                  <th className="py-3 px-3">Ca & Tuyến</th>
                  <th className="py-3 px-4 w-[320px]">Sơ đồ Node & Số khách</th>
                  <th className="py-3 px-4 w-[180px]">Sức chứa</th>
                  <th className="py-3 px-3">Xe & Tài xế</th>
                  <th className="py-3 px-4">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-xs">
                {filteredTrips.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Không tìm thấy chuyến xe phù hợp với bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (
                  filteredTrips.map((trip) => {
                    const vehicle = vehiclesById.get(trip.vehicleId);
                    const driver = driversById.get(trip.driverId);
                    const nodeStats = getTripNodeStats(trip, bookings);
                    const total = getTripTotalPassengers(trip, bookings);
                    const route = ROUTES_CONFIG[trip.routeId];
                    return (
                      <tr
                        key={trip.id}
                        onClick={() => onSelectTrip(trip)}
                        className="hover:bg-[#0c1d3d] cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-mono tabular-nums font-bold text-white text-sm">
                            {trip.departureTime}
                          </div>
                          <div className="font-mono text-[11px] text-slate-400">
                            {trip.tripCode}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-sky-200">
                            {route.name} ·{' '}
                            <span
                              className={
                                trip.direction === 'OUTBOUND'
                                  ? 'text-emerald-300'
                                  : 'text-violet-300'
                              }
                            >
                              {trip.direction === 'OUTBOUND' ? 'Chiều đi' : 'Chiều về'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {trip.shift === 'DAY' ? 'Ca ngày' : 'Ca đêm'}
                          </div>
                        </td>
                        <td className="py-2.5 px-4">
                          <RouteNodeTimeline
                            nodeStats={nodeStats}
                            direction={trip.direction}
                            isCancelled={trip.status === 'CANCELLED'}
                            onSelectNode={(vendor) => onSelectTrip(trip, vendor)}
                            compact
                          />
                        </td>
                        <td className="py-3 px-4">
                          <CapacityProgress
                            totalPassengers={total}
                            capacity={vehicle?.capacity ?? 0}
                            isCancelled={trip.status === 'CANCELLED'}
                            compact
                          />
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-mono text-slate-200">
                            {vehicle?.plateNumber} ({vehicle?.capacity} chỗ)
                          </div>
                          <div className="text-slate-400">{driver?.name}</div>
                        </td>
                        <td className="py-3 px-4">
                          <TripStatus status={trip.status} size="sm" />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewMode === 'route' && (
        <div className="space-y-4">
          {(['ROUTE_01', 'ROUTE_02'] as RouteId[]).map((routeId) => {
            const route = ROUTES_CONFIG[routeId];
            const routeTrips = filteredTrips.filter((t) => t.routeId === routeId);
            return (
              <div
                key={routeId}
                className="rounded-xl border border-sky-500/40 bg-[#061124] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div>
                    <h3 className="text-sm font-extrabold text-white">{route.name}</h3>
                    <p className="text-xs text-slate-400">
                      Chiều đi: {route.outboundStops.join(' → ')} | Chiều về:{' '}
                      {route.inboundStops.join(' → ')}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-xs text-sky-300 font-semibold">
                    {routeTrips.length} chuyến
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
                  {routeTrips.map((trip) => (
                    <TripCard
                      key={trip.id}
                      trip={trip}
                      bookings={bookings}
                      vehicle={vehiclesById.get(trip.vehicleId)}
                      driver={driversById.get(trip.driverId)}
                      isSelected={selectedTripId === trip.id}
                      onSelectTrip={onSelectTrip}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Legend Bar */}
      <footer className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/35 bg-[#08152d] px-4 py-2.5 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-semibold text-slate-200">Trạng thái chuyến:</span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Hoàn thành</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <PlayCircle className="w-4 h-4 text-teal-400" />
            <span>Đang vận hành</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarCheck className="w-4 h-4 text-sky-400" />
            <span>Đang mở đăng ký</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <PauseCircle className="w-4 h-4 text-amber-400" />
            <span>Tạm dừng</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <XCircle className="w-4 h-4 text-rose-400" />
            <span>Đã hủy</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-mono text-white font-semibold">X / Y</span>
            <span className="text-slate-400">Số khách / Sức chứa</span>
          </span>
          <div className="inline-flex items-center gap-2">
            <div className="flex items-center gap-1">
              <span className="w-3 h-2 rounded-sm bg-emerald-500" title="<80%" />
              <span className="w-3 h-2 rounded-sm bg-amber-400" title="80-99%" />
              <span className="w-3 h-2 rounded-sm bg-rose-500" title="100%" />
            </div>
            <span className="text-slate-400">Tỷ lệ lấp đầy (&lt;80% / 80–99% / 100%)</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
