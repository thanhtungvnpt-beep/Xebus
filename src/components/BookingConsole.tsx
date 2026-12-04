import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Ticket,
} from 'lucide-react';
import {
  Booking,
  Employee,
  Trip,
  Vehicle,
  VendorCode,
} from '../types/transport.ts';
import {
  ROUTES_CONFIG,
  getOrderedStops,
  getTripNodeStats,
  getTripTotalPassengers,
} from '../utils/tripHelpers.ts';
import { CapacityProgress } from './CapacityProgress.tsx';
import { RouteNodeTimeline } from './RouteNodeTimeline.tsx';

interface BookingConsoleProps {
  trips: Trip[];
  bookings: Booking[];
  vehicles: Vehicle[];
  employees: Employee[];
  onCreateBooking: (
    tripId: string,
    employeeId: string,
    pickupVendor: VendorCode
  ) => Promise<{ ok: boolean; error?: string }>;
  onRefresh: () => Promise<void>;
}

export const BookingConsole: React.FC<BookingConsoleProps> = ({
  trips,
  bookings,
  vehicles,
  employees,
  onCreateBooking,
  onRefresh,
}) => {
  const openTrips = useMemo(
    () => trips.filter((t) => t.status === 'OPEN'),
    [trips]
  );

  const [selectedTripId, setSelectedTripId] = useState<string>(
    () => openTrips[0]?.id ?? trips[0]?.id ?? ''
  );
  const [selectedVendor, setSelectedVendor] = useState<VendorCode>('HJVN');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [resultMsg, setResultMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [concurrencyReport, setConcurrencyReport] = useState<string[] | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const vehiclesById = useMemo(
    () => new Map(vehicles.map((v) => [v.id, v])),
    [vehicles]
  );

  const selectedTrip = useMemo(
    () => trips.find((t) => t.id === selectedTripId) ?? openTrips[0] ?? trips[0],
    [trips, openTrips, selectedTripId]
  );

  const stops = useMemo(
    () =>
      selectedTrip
        ? getOrderedStops(selectedTrip.routeId, selectedTrip.direction)
        : [],
    [selectedTrip]
  );

  const activeVendor: VendorCode = stops.includes(selectedVendor)
    ? selectedVendor
    : stops[0] ?? 'SEV';

  const bookedIdsOnTrip = useMemo(() => {
    if (!selectedTrip) return new Set<string>();
    return new Set(
      bookings
        .filter((b) => b.tripId === selectedTrip.id && b.status === 'CONFIRMED')
        .map((b) => b.employeeId)
    );
  }, [selectedTrip, bookings]);

  const vendorEmployees = useMemo(
    () =>
      employees.filter(
        (e) => e.vendor === activeVendor && !bookedIdsOnTrip.has(e.id)
      ),
    [employees, activeVendor, bookedIdsOnTrip]
  );

  const effectiveEmployeeId =
    vendorEmployees.find((e) => e.id === selectedEmployeeId)?.id ??
    vendorEmployees[0]?.id ??
    '';

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip || !effectiveEmployeeId) return;
    setSubmitting(true);
    setResultMsg(null);
    const res = await onCreateBooking(
      selectedTrip.id,
      effectiveEmployeeId,
      activeVendor
    );
    setSubmitting(false);
    if (res.ok) {
      const emp = employees.find((em) => em.id === effectiveEmployeeId);
      setResultMsg({
        type: 'success',
        text: `Đặt chỗ thành công cho ${emp?.fullName} tại điểm ${activeVendor} trên chuyến ${selectedTrip.tripCode}.`,
      });
    } else {
      setResultMsg({
        type: 'error',
        text: res.error ?? 'Đặt chỗ thất bại.',
      });
    }
  };

  // Real concurrent booking race-condition test against Express server lock
  const handleConcurrentTest = async () => {
    if (!selectedTrip) return;
    const candidates = employees
      .filter((e) => stops.includes(e.vendor) && !bookedIdsOnTrip.has(e.id))
      .slice(0, 5);

    if (candidates.length === 0) {
      setConcurrencyReport([
        'Không còn nhân viên chưa đặt trên chuyến này để chạy kiểm thử đồng thời.',
      ]);
      return;
    }

    setSubmitting(true);
    setConcurrencyReport(null);

    const responses = await Promise.all(
      candidates.map(async (emp) => {
        const resp = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tripId: selectedTrip.id,
            employeeId: emp.id,
            pickupVendor: emp.vendor,
          }),
        });
        const data = (await resp.json()) as { error?: string; confirmedCount?: number; capacity?: number };
        if (resp.ok) {
          return `✓ ${emp.fullName} (${emp.vendor}): Xếp chỗ thành công (${data.confirmedCount}/${data.capacity})`;
        }
        return `✕ ${emp.fullName} (${emp.vendor}): Từ chối — ${data.error}`;
      })
    );

    await onRefresh();
    setSubmitting(false);
    setConcurrencyReport(responses);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Booking Form */}
      <form
        onSubmit={handleBook}
        className="lg:col-span-7 rounded-xl border border-sky-500/40 bg-[#061124] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Ticket className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-base font-extrabold text-white">
                Đặt chuyến đưa đón Vendor
              </h2>
              <p className="text-xs text-slate-400">
                Kiểm tra tuyến hợp lệ và khóa sức chứa phía máy chủ theo thời gian thực
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              1. Chọn chuyến xe đang mở đăng ký
            </label>
            <select
              value={selectedTrip?.id ?? ''}
              onChange={(e) => setSelectedTripId(e.target.value)}
              className="w-full bg-[#09162e] border border-slate-700 rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-sky-400"
            >
              {trips.map((trip) => {
                const v = vehiclesById.get(trip.vehicleId);
                const total = getTripTotalPassengers(trip, bookings);
                const route = ROUTES_CONFIG[trip.routeId];
                return (
                  <option key={trip.id} value={trip.id}>
                    [{trip.shift === 'DAY' ? 'Ca ngày' : 'Ca đêm'}] {trip.departureTime} ·{' '}
                    {route.name} ({trip.direction === 'OUTBOUND' ? 'Chiều đi' : 'Chiều về'}) ·{' '}
                    {total}/{v?.capacity ?? 0} khách{' '}
                    {trip.status !== 'OPEN' ? `— [${trip.status}]` : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              2. Chọn điểm đón (Vendor thuộc lộ trình)
            </label>
            <div className="flex flex-wrap gap-2">
              {stops.map((vendor) => (
                <button
                  key={vendor}
                  type="button"
                  onClick={() => setSelectedVendor(vendor)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    activeVendor === vendor
                      ? 'bg-sky-600/35 border-sky-400 text-white'
                      : 'bg-[#09162e] border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {vendor}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              3. Chọn nhân viên của {activeVendor}
            </label>
            <select
              value={effectiveEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="w-full bg-[#09162e] border border-slate-700 rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-sky-400"
            >
              {vendorEmployees.length === 0 ? (
                <option value="">Tất cả nhân viên {activeVendor} đã đặt chuyến này</option>
              ) : (
                vendorEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.employeeCode} — {emp.fullName} ({emp.department})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {resultMsg && (
          <div
            className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
              resultMsg.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/60 text-rose-200'
            }`}
          >
            {resultMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            )}
            <span>{resultMsg.text}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting || !effectiveEmployeeId}
            className="px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-xs font-bold text-white transition-colors cursor-pointer"
          >
            Xác nhận đặt chỗ
          </button>

          <button
            type="button"
            disabled={submitting || !selectedTrip}
            onClick={handleConcurrentTest}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-amber-200 transition-colors cursor-pointer"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Giả lập 5 yêu cầu đặt đồng thời</span>
          </button>
        </div>

        {concurrencyReport && (
          <div className="rounded-lg border border-slate-800 bg-[#09162e] p-3 space-y-1.5">
            <p className="text-xs font-bold text-sky-300">
              Kết quả kiểm tra khóa sức chứa phía máy chủ:
            </p>
            <ul className="space-y-1 text-[11px] font-mono text-slate-200">
              {concurrencyReport.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        )}
      </form>

      {/* Right: Live Preview of Selected Trip Card Node State */}
      {selectedTrip && (
        <div className="lg:col-span-5 rounded-xl border border-sky-500/40 bg-[#061124] p-5 space-y-4">
          <h3 className="text-sm font-extrabold text-white border-b border-slate-800 pb-2.5">
            Trạng thái trực tiếp chuyến {selectedTrip.tripCode}
          </h3>

          <RouteNodeTimeline
            nodeStats={getTripNodeStats(selectedTrip, bookings)}
            direction={selectedTrip.direction}
            isCancelled={selectedTrip.status === 'CANCELLED'}
            activeVendor={activeVendor}
            onSelectNode={(v) => setSelectedVendor(v)}
          />

          <CapacityProgress
            totalPassengers={getTripTotalPassengers(selectedTrip, bookings)}
            capacity={vehiclesById.get(selectedTrip.vehicleId)?.capacity ?? 0}
            isCancelled={selectedTrip.status === 'CANCELLED'}
          />

          <div className="rounded-lg border border-slate-800 bg-[#09162e] p-3 text-xs text-slate-300 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Tuyến cố định:</span>
              <span className="font-semibold text-white">
                {ROUTES_CONFIG[selectedTrip.routeId].name}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Chiều chạy:</span>
              <span className="font-semibold text-white">
                {selectedTrip.direction === 'OUTBOUND' ? 'Chiều đi' : 'Chiều về'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Thứ tự điểm dừng:</span>
              <span className="font-mono text-[11px] text-sky-200">
                {stops.join(' → ')}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
