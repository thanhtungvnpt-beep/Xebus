import React, { useEffect, useMemo, useState } from 'react';
import {
  Bus,
  Download,
  History,
  Lock,
  LockOpen,
  MapPin,
  Plus,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  Booking,
  Driver,
  Employee,
  Trip,
  TripStatusType,
  Vehicle,
  VendorCode,
} from '../types/transport.ts';
import {
  ROUTES_CONFIG,
  TRIP_STATUS_META,
  exportTripPassengersCsv,
  getOrderedStops,
  getTripConfirmedBookings,
  getTripNodeStats,
  getTripTotalPassengers,
} from '../utils/tripHelpers.ts';
import { CapacityProgress } from './CapacityProgress.tsx';
import { RouteNodeTimeline } from './RouteNodeTimeline.tsx';
import { TripStatus } from './TripStatus.tsx';

interface TripDetailDrawerProps {
  trip: Trip | null;
  initialVendor?: VendorCode | null;
  bookings: Booking[];
  vehicles: Vehicle[];
  drivers: Driver[];
  employees: Employee[];
  onClose: () => void;
  onUpdateTrip: (
    tripId: string,
    patch: { status?: TripStatusType; vehicleId?: string; driverId?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  onCreateBooking: (
    tripId: string,
    employeeId: string,
    pickupVendor: VendorCode
  ) => Promise<{ ok: boolean; error?: string }>;
  onCancelBooking: (bookingId: string) => Promise<{ ok: boolean; error?: string }>;
}

export const TripDetailDrawer: React.FC<TripDetailDrawerProps> = ({
  trip,
  initialVendor = null,
  bookings,
  vehicles,
  drivers,
  employees,
  onClose,
  onUpdateTrip,
  onCreateBooking,
  onCancelBooking,
}) => {
  const [selectedVendor, setSelectedVendor] = useState<VendorCode | 'ALL'>('ALL');
  const [activeTab, setActiveTab] = useState<'passengers' | 'history'>('passengers');
  const [addEmployeeId, setAddEmployeeId] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSelectedVendor(initialVendor ?? 'ALL');
    setActiveTab('passengers');
    setFeedback(null);
  }, [trip?.id, initialVendor]);

  const orderedStops = useMemo(
    () => (trip ? getOrderedStops(trip.routeId, trip.direction) : []),
    [trip]
  );

  const nodeStats = useMemo(
    () => (trip ? getTripNodeStats(trip, bookings) : []),
    [trip, bookings]
  );

  const confirmedBookings = useMemo(
    () => (trip ? getTripConfirmedBookings(trip.id, bookings) : []),
    [trip, bookings]
  );

  const filteredBookings = useMemo(() => {
    if (selectedVendor === 'ALL') return confirmedBookings;
    return confirmedBookings.filter((b) => b.pickupVendor === selectedVendor);
  }, [confirmedBookings, selectedVendor]);

  // Eligible employees on this route who are not yet booked on this trip
  const eligibleUnbookedEmployees = useMemo(() => {
    if (!trip) return [];
    const bookedIds = new Set(confirmedBookings.map((b) => b.employeeId));
    return employees.filter((e) => {
      if (bookedIds.has(e.id)) return false;
      if (!orderedStops.includes(e.vendor)) return false;
      if (selectedVendor !== 'ALL' && e.vendor !== selectedVendor) return false;
      return true;
    });
  }, [trip, employees, confirmedBookings, orderedStops, selectedVendor]);

  useEffect(() => {
    if (eligibleUnbookedEmployees.length > 0) {
      setAddEmployeeId(eligibleUnbookedEmployees[0].id);
    } else {
      setAddEmployeeId('');
    }
  }, [eligibleUnbookedEmployees]);

  if (!trip) return null;

  const route = ROUTES_CONFIG[trip.routeId];
  const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
  const driver = drivers.find((d) => d.id === trip.driverId);
  const totalPassengers = getTripTotalPassengers(trip, bookings);
  const capacity = vehicle?.capacity ?? 0;

  const handleToggleRegistration = async () => {
    setBusy(true);
    setFeedback(null);
    const nextStatus: TripStatusType = trip.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    const res = await onUpdateTrip(trip.id, { status: nextStatus });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error ?? 'Không thể cập nhật trạng thái.' });
    } else {
      setFeedback({
        type: 'success',
        message:
          nextStatus === 'OPEN'
            ? 'Đã mở đăng ký cho chuyến xe.'
            : 'Đã đóng đăng ký cho chuyến xe.',
      });
    }
  };

  const handleQuickAdd = async () => {
    if (!addEmployeeId) return;
    const emp = employees.find((e) => e.id === addEmployeeId);
    if (!emp) return;
    setBusy(true);
    setFeedback(null);
    const res = await onCreateBooking(trip.id, emp.id, emp.vendor);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error ?? 'Không thể thêm hành khách.' });
    } else {
      setFeedback({
        type: 'success',
        message: `Đã xếp chỗ cho ${emp.fullName} tại điểm ${emp.vendor}.`,
      });
    }
  };

  const handleRemovePassenger = async (booking: Booking) => {
    setBusy(true);
    setFeedback(null);
    const res = await onCancelBooking(booking.id);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error ?? 'Không thể hủy vé.' });
    } else {
      setFeedback({
        type: 'success',
        message: `Đã hủy vé của ${booking.employeeName}.`,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-label="Đóng chi tiết chuyến xe"
      />

      <aside
        className="relative z-10 w-full max-w-[540px] h-full bg-[#071329] border-l border-sky-500/45 shadow-2xl flex flex-col overflow-hidden"
        aria-label={`Chi tiết chuyến ${trip.tripCode}`}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-[#0a1a38]">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono tabular-nums text-xs font-bold px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-sky-200">
                {trip.tripCode}
              </span>
              <span className="text-xs font-semibold text-slate-300">
                {trip.shift === 'DAY' ? 'Ca ngày' : 'Ca đêm'} ·{' '}
                {trip.direction === 'OUTBOUND' ? 'Chiều đi' : 'Chiều về'}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-white">
              {trip.departureTime} — {route.name}
            </h2>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              Ngày {trip.date} · Lộ trình: {orderedStops.join(' → ')}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:border-sky-400 transition-colors cursor-pointer"
            aria-label="Đóng bảng chi tiết"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Interactive Node Diagram Card */}
          <div className="rounded-xl border border-sky-500/35 bg-[#09162e] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-200">
                Sơ đồ điểm đón & số hành khách (nhấn node để lọc)
              </span>
              <TripStatus status={trip.status} size="sm" />
            </div>

            <RouteNodeTimeline
              nodeStats={nodeStats}
              direction={trip.direction}
              isCancelled={trip.status === 'CANCELLED'}
              activeVendor={selectedVendor === 'ALL' ? null : selectedVendor}
              onSelectNode={(vendor) =>
                setSelectedVendor((prev) => (prev === vendor ? 'ALL' : vendor))
              }
            />

            <CapacityProgress
              totalPassengers={totalPassengers}
              capacity={capacity}
              isCancelled={trip.status === 'CANCELLED'}
            />
          </div>

          {/* Feedback Alert */}
          {feedback && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                feedback.type === 'error'
                  ? 'bg-rose-950/70 border-rose-500/60 text-rose-200'
                  : 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
              }`}
            >
              {feedback.message}
            </div>
          )}

          {/* Admin Dispatch Controls */}
          <div className="rounded-xl border border-slate-800 bg-[#09162e] p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Điều phối xe, tài xế & trạng thái
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Phương tiện (Sức chứa)
                </label>
                <div className="relative">
                  <Bus className="w-3.5 h-3.5 text-sky-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    disabled={busy}
                    value={trip.vehicleId}
                    onChange={async (e) => {
                      setBusy(true);
                      setFeedback(null);
                      const res = await onUpdateTrip(trip.id, { vehicleId: e.target.value });
                      setBusy(false);
                      if (!res.ok) {
                        setFeedback({ type: 'error', message: res.error ?? 'Lỗi đổi xe.' });
                      } else {
                        setFeedback({ type: 'success', message: 'Đã cập nhật phương tiện.' });
                      }
                    }}
                    className="w-full bg-[#061124] border border-slate-700 rounded-lg pl-8 pr-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id} disabled={v.status === 'MAINTENANCE'}>
                        {v.plateNumber} · {v.capacity} chỗ ({v.model})
                        {v.status === 'MAINTENANCE' ? ' [Bảo trì]' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Tài xế phụ trách
                </label>
                <div className="relative">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    disabled={busy}
                    value={trip.driverId}
                    onChange={async (e) => {
                      setBusy(true);
                      setFeedback(null);
                      const res = await onUpdateTrip(trip.id, { driverId: e.target.value });
                      setBusy(false);
                      if (!res.ok) {
                        setFeedback({ type: 'error', message: res.error ?? 'Lỗi đổi tài xế.' });
                      } else {
                        setFeedback({ type: 'success', message: 'Đã phân công tài xế mới.' });
                      }
                    }}
                    className="w-full bg-[#061124] border border-slate-700 rounded-lg pl-8 pr-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                  >
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.phone})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Trạng thái chuyến
                </label>
                <select
                  disabled={busy}
                  value={trip.status}
                  onChange={async (e) => {
                    setBusy(true);
                    setFeedback(null);
                    const res = await onUpdateTrip(trip.id, {
                      status: e.target.value as TripStatusType,
                    });
                    setBusy(false);
                    if (!res.ok) {
                      setFeedback({ type: 'error', message: res.error ?? 'Lỗi cập nhật.' });
                    } else {
                      setFeedback({ type: 'success', message: 'Đã cập nhật trạng thái chuyến.' });
                    }
                  }}
                  className="w-full bg-[#061124] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                >
                  {(Object.keys(TRIP_STATUS_META) as TripStatusType[]).map((st) => (
                    <option key={st} value={st}>
                      {TRIP_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleToggleRegistration}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    trip.status === 'OPEN'
                      ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                      : 'bg-sky-600/30 border-sky-400 text-sky-100 hover:bg-sky-600/45'
                  }`}
                >
                  {trip.status === 'OPEN' ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Đóng đăng ký</span>
                    </>
                  ) : (
                    <>
                      <LockOpen className="w-3.5 h-3.5" />
                      <span>Mở đăng ký</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    exportTripPassengersCsv(
                      trip,
                      bookings,
                      vehicle,
                      driver?.name ?? 'Chưa phân công'
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border border-emerald-500/50 bg-emerald-600/20 text-emerald-200 hover:bg-emerald-600/35 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Xuất CSV</span>
                </button>
              </div>
            </div>
          </div>

          {/* Sub-navigation Tabs: Passenger List vs Audit History */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('passengers')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'passengers'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Danh sách hành khách ({filteredBookings.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Lịch sử ({trip.auditLogs.length})</span>
              </button>
            </div>
          </div>

          {activeTab === 'passengers' ? (
            <div className="space-y-3">
              {/* Vendor Node Filter Strip */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedVendor('ALL')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                    selectedVendor === 'ALL'
                      ? 'bg-sky-500/25 border-sky-400 text-white'
                      : 'bg-[#09162e] border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  Tất cả ({confirmedBookings.length})
                </button>
                {nodeStats.map((stat) => (
                  <button
                    key={`filter-${stat.vendor}`}
                    type="button"
                    onClick={() => setSelectedVendor(stat.vendor)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                      selectedVendor === stat.vendor
                        ? 'bg-sky-500/25 border-sky-400 text-white'
                        : 'bg-[#09162e] border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {stat.vendor} ({stat.count})
                  </button>
                ))}
              </div>

              {/* Quick Add Passenger (respecting server capacity & OPEN status) */}
              {trip.status === 'OPEN' && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#09162e] p-2.5">
                  <select
                    value={addEmployeeId}
                    onChange={(e) => setAddEmployeeId(e.target.value)}
                    aria-label="Chọn nhân viên thêm vào chuyến"
                    className="flex-1 min-w-[200px] bg-[#061124] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                  >
                    {eligibleUnbookedEmployees.length === 0 ? (
                      <option value="">Không còn nhân viên khả dụng cho điểm này</option>
                    ) : (
                      eligibleUnbookedEmployees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          [{emp.vendor}] {emp.fullName} ({emp.employeeCode})
                        </option>
                      ))
                    )}
                  </select>
                  <button
                    type="button"
                    disabled={busy || !addEmployeeId}
                    onClick={handleQuickAdd}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm khách</span>
                  </button>
                </div>
              )}

              {/* Passenger Table */}
              {filteredBookings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 py-8 px-4 text-center text-xs text-slate-400">
                  {selectedVendor === 'ALL'
                    ? 'Chưa có hành khách đăng ký trên chuyến xe này.'
                    : `Chưa có nhân viên của ${selectedVendor} đăng ký lên xe tại điểm này.`}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-800 bg-[#09162e] divide-y divide-slate-800/80">
                  {filteredBookings.map((booking, index) => (
                    <div
                      key={booking.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[#0c1d3d] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono tabular-nums text-[11px] text-slate-500 w-5">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white truncate">
                              {booking.employeeName}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {booking.employeeCode}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400">
                            <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                              <MapPin className="w-3 h-3" />
                              {booking.pickupVendor}
                            </span>
                            <span>·</span>
                            <span>{booking.department}</span>
                            <span>·</span>
                            <span className="font-mono">{booking.phone}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRemovePassenger(booking)}
                        title="Hủy vé hành khách"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {trip.auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-slate-800 bg-[#09162e] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-300">{log.action}</span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-400">
                      {log.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200">{log.detail}</p>
                  <p className="text-[11px] text-slate-500">Thực hiện: {log.actor}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
