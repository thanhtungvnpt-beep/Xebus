import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bus,
  CheckCircle2,
  Download,
  RefreshCw,
  Search,
  Settings2,
  Users,
} from 'lucide-react';
import { VENDORS_META } from '../data/transportData.ts';
import {
  Booking,
  Driver,
  Employee,
  RouteId,
  Trip,
  Vehicle,
  VendorCode,
} from '../types/transport.ts';
import {
  DAY_SCHEDULE,
  NIGHT_SCHEDULE,
  ROUTES_CONFIG,
  TRIP_STATUS_META,
  getFillPercentage,
  getTripTotalPassengers,
} from '../utils/tripHelpers.ts';

interface OverviewViewProps {
  trips: Trip[];
  bookings: Booking[];
  vehicles: Vehicle[];
  onGoToRoadmap: () => void;
  onSelectTrip: (trip: Trip) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  trips,
  bookings,
  vehicles,
  onGoToRoadmap,
  onSelectTrip,
}) => {
  const vehiclesById = useMemo(
    () => new Map(vehicles.map((v) => [v.id, v])),
    [vehicles]
  );

  const vendorCounts = useMemo(() => {
    const map = new Map<VendorCode, number>();
    (Object.keys(VENDORS_META) as VendorCode[]).forEach((v) => map.set(v, 0));
    for (const b of bookings) {
      if (b.status === 'CONFIRMED') {
        map.set(b.pickupVendor, (map.get(b.pickupVendor) ?? 0) + 1);
      }
    }
    return Array.from(map.entries()).map(([vendor, count]) => ({
      vendor,
      meta: VENDORS_META[vendor],
      count,
    }));
  }, [bookings]);

  const maxVendorCount = Math.max(1, ...vendorCounts.map((v) => v.count));

  const dayTrips = trips.filter((t) => t.shift === 'DAY');
  const nightTrips = trips.filter((t) => t.shift === 'NIGHT');

  const calcShiftOccupancy = (list: Trip[]) => {
    let pax = 0;
    let cap = 0;
    for (const t of list) {
      if (t.status === 'CANCELLED') continue;
      pax += getTripTotalPassengers(t, bookings);
      cap += vehiclesById.get(t.vehicleId)?.capacity ?? 0;
    }
    return { pax, cap, pct: getFillPercentage(pax, cap) };
  };

  const dayOcc = calcShiftOccupancy(dayTrips);
  const nightOcc = calcShiftOccupancy(nightTrips);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-sky-500/40 bg-[#061124] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-white">
                Phân bổ hành khách theo 7 Vendor & Hub SEV
              </h2>
              <p className="text-xs text-slate-400">
                Tổng hợp lượt lên xe hợp lệ trên cả Ca Ngày và Ca Đêm
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToRoadmap}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white transition-colors cursor-pointer"
            >
              Mở Daily Roadmap
            </button>
          </div>

          <div className="space-y-2.5">
            {vendorCounts.map((item) => (
              <div key={item.vendor} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white w-24">{item.vendor}</span>
                    <span className="text-slate-400 hidden sm:inline">
                      {item.meta.fullName}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums font-bold text-sky-300">
                    {item.count} khách
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#09162e] border border-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400"
                    style={{ width: `${(item.count / maxVendorCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-sky-500/40 bg-[#061124] p-5 space-y-4">
          <h2 className="text-base font-extrabold text-white">Hiệu suất theo ca</h2>

          <div className="rounded-xl border border-sky-500/35 bg-[#09162e] p-4 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-bold text-sky-300">CA NGÀY (10 chuyến)</span>
              <span className="font-mono tabular-nums font-bold text-white">
                {dayOcc.pct}%
              </span>
            </div>
            <p className="font-mono tabular-nums text-lg font-extrabold text-white">
              {dayOcc.pax} / {dayOcc.cap} ghế
            </p>
          </div>

          <div className="rounded-xl border border-violet-500/35 bg-[#09162e] p-4 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-bold text-violet-300">CA ĐÊM (8 chuyến)</span>
              <span className="font-mono tabular-nums font-bold text-white">
                {nightOcc.pct}%
              </span>
            </div>
            <p className="font-mono tabular-nums text-lg font-extrabold text-white">
              {nightOcc.pax} / {nightOcc.cap} ghế
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <h3 className="text-xs font-bold text-slate-300 uppercase">
              Chuyến cần lưu ý
            </h3>
            {trips
              .filter(
                (t) =>
                  t.status === 'PAUSED' ||
                  t.status === 'CANCELLED' ||
                  getFillPercentage(
                    getTripTotalPassengers(t, bookings),
                    vehiclesById.get(t.vehicleId)?.capacity ?? 1
                  ) >= 90
              )
              .slice(0, 4)
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTrip(t)}
                  className="w-full flex items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-950/20 px-3 py-2 text-left text-xs hover:border-amber-400 transition-colors cursor-pointer"
                >
                  <span className="font-mono font-bold text-white">
                    {t.departureTime} · {ROUTES_CONFIG[t.routeId].shortName}
                  </span>
                  <span className="text-amber-300 font-semibold">
                    {TRIP_STATUS_META[t.status].shortLabel}
                  </span>
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const RoutesConfigView: React.FC = () => {
  const routes: RouteId[] = ['ROUTE_01', 'ROUTE_02'];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {routes.map((id) => {
          const r = ROUTES_CONFIG[id];
          return (
            <div
              key={id}
              className="rounded-xl border border-sky-500/40 bg-[#061124] p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h2 className="text-base font-extrabold text-white">{r.name}</h2>
                  <p className="text-xs text-slate-400">
                    Cự ly {r.distanceKm} km · Thời gian dự kiến {r.estimatedMinutes} phút
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-sky-500/15 border border-sky-400/40 text-xs font-bold text-sky-200">
                  Cố định thứ tự dừng
                </span>
              </div>

              <div className="space-y-3">
                <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-3 space-y-1.5">
                  <span className="text-xs font-bold text-emerald-300">
                    Chiều đi (Outbound)
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white">
                    {r.outboundStops.map((stop, idx) => (
                      <React.Fragment key={`out-${stop}`}>
                        <span className="px-2.5 py-1 rounded bg-[#09162e] border border-emerald-500/40">
                          {stop}
                        </span>
                        {idx < r.outboundStops.length - 1 && (
                          <span className="text-emerald-400">→</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-violet-500/35 bg-violet-950/20 p-3 space-y-1.5">
                  <span className="text-xs font-bold text-violet-300">
                    Chiều về (Inbound — Đảo ngược)
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white">
                    {r.inboundStops.map((stop, idx) => (
                      <React.Fragment key={`in-${stop}`}>
                        <span className="px-2.5 py-1 rounded bg-[#09162e] border border-violet-500/40">
                          {stop}
                        </span>
                        {idx < r.inboundStops.length - 1 && (
                          <span className="text-violet-400">→</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-sky-500/40 bg-[#061124] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="w-4 h-4 text-sky-400" />
          <h3 className="text-sm font-extrabold text-white">
            Lịch trình cố định Ca Ngày & Ca Đêm
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-lg border border-slate-800 bg-[#09162e] p-3.5 space-y-2">
            <p className="font-bold text-sky-300">Ca Ngày (5 khung giờ × 2 tuyến = 10 chuyến)</p>
            <div className="flex flex-wrap gap-2">
              {DAY_SCHEDULE.map((s) => (
                <span
                  key={`day-${s.time}`}
                  className={`font-mono px-2.5 py-1 rounded border ${
                    s.direction === 'OUTBOUND'
                      ? 'border-emerald-500/40 text-emerald-300 bg-emerald-950/30'
                      : 'border-violet-500/40 text-violet-300 bg-violet-950/30'
                  }`}
                >
                  {s.time} ({s.direction === 'OUTBOUND' ? 'Đi' : 'Về'})
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#09162e] p-3.5 space-y-2">
            <p className="font-bold text-violet-300">Ca Đêm (4 khung giờ × 2 tuyến = 8 chuyến)</p>
            <div className="flex flex-wrap gap-2">
              {NIGHT_SCHEDULE.map((s) => (
                <span
                  key={`night-${s.time}`}
                  className={`font-mono px-2.5 py-1 rounded border ${
                    s.direction === 'OUTBOUND'
                      ? 'border-emerald-500/40 text-emerald-300 bg-emerald-950/30'
                      : 'border-violet-500/40 text-violet-300 bg-violet-950/30'
                  }`}
                >
                  {s.time} ({s.direction === 'OUTBOUND' ? 'Đi' : 'Về'})
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const FleetDriversView: React.FC<{
  vehicles: Vehicle[];
  drivers: Driver[];
  trips: Trip[];
}> = ({ vehicles, drivers, trips }) => (
  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
    <div className="rounded-xl border border-sky-500/40 bg-[#061124] overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800 bg-[#0a1a38]">
        <Bus className="w-4 h-4 text-sky-400" />
        <h2 className="text-sm font-extrabold text-white">Đội xe đưa đón ({vehicles.length})</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#09162e] text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-4">Mã xe</th>
              <th className="py-2.5 px-3">Biển số</th>
              <th className="py-2.5 px-3">Dòng xe</th>
              <th className="py-2.5 px-3">Số ghế</th>
              <th className="py-2.5 px-3">Số chuyến/ngày</th>
              <th className="py-2.5 px-4">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {vehicles.map((v) => {
              const assignedCount = trips.filter((t) => t.vehicleId === v.id).length;
              return (
                <tr key={v.id} className="hover:bg-[#0c1d3d]">
                  <td className="py-2.5 px-4 font-mono font-bold text-sky-300">{v.code}</td>
                  <td className="py-2.5 px-3 font-mono text-white">{v.plateNumber}</td>
                  <td className="py-2.5 px-3 text-slate-300">{v.model}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums font-bold text-white">
                    {v.capacity}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-300">
                    {assignedCount}
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        v.status === 'ACTIVE'
                          ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
                          : 'bg-amber-950/70 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {v.status === 'ACTIVE' ? 'Sẵn sàng' : 'Bảo trì'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>

    <div className="rounded-xl border border-sky-500/40 bg-[#061124] overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800 bg-[#0a1a38]">
        <Users className="w-4 h-4 text-emerald-400" />
        <h2 className="text-sm font-extrabold text-white">Đội ngũ tài xế ({drivers.length})</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#09162e] text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-4">Họ và tên</th>
              <th className="py-2.5 px-3">Số điện thoại</th>
              <th className="py-2.5 px-3">Hạng bằng</th>
              <th className="py-2.5 px-3">Chuyến phân công</th>
              <th className="py-2.5 px-4">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {drivers.map((d) => {
              const assignedCount = trips.filter((t) => t.driverId === d.id).length;
              return (
                <tr key={d.id} className="hover:bg-[#0c1d3d]">
                  <td className="py-2.5 px-4 font-bold text-white">{d.name}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-300">{d.phone}</td>
                  <td className="py-2.5 px-3 font-mono font-bold text-sky-300">
                    Bằng {d.licenseClass}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-300">
                    {assignedCount}
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        d.status === 'ON_DUTY'
                          ? 'bg-sky-950/70 text-sky-300 border border-sky-500/40'
                          : 'bg-slate-800 text-slate-300 border border-slate-600'
                      }`}
                    >
                      {d.status === 'ON_DUTY' ? 'Đang chạy ca' : 'Trực dự phòng'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

export const EmployeesView: React.FC<{
  employees: Employee[];
  bookings: Booking[];
}> = ({ employees, bookings }) => {
  const [vendorFilter, setVendorFilter] = useState<VendorCode | 'ALL'>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees.filter((e) => {
      if (vendorFilter !== 'ALL' && e.vendor !== vendorFilter) return false;
      if (q) {
        return (
          e.fullName.toLowerCase().includes(q) ||
          e.employeeCode.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [employees, vendorFilter, query]);

  return (
    <div className="rounded-xl border border-sky-500/40 bg-[#061124] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-white">
            Danh bạ nhân viên 7 Vendor & Hub SEV ({filtered.length})
          </h2>
          <p className="text-xs text-slate-400">
            Mỗi nhân viên chỉ được phép lên xe tại Vendor tương ứng trên tuyến
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên, mã NV..."
              className="bg-[#09162e] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
            />
          </div>
          <select
            value={vendorFilter}
            onChange={(e) => setVendorFilter(e.target.value as VendorCode | 'ALL')}
            className="bg-[#09162e] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
          >
            <option value="ALL">Tất cả Vendor</option>
            {(Object.keys(VENDORS_META) as VendorCode[]).map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto max-h-[540px]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#09162e] text-slate-400 border-b border-slate-800 sticky top-0">
            <tr>
              <th className="py-2.5 px-4">Mã NV</th>
              <th className="py-2.5 px-3">Họ tên</th>
              <th className="py-2.5 px-3">Vendor</th>
              <th className="py-2.5 px-3">Bộ phận</th>
              <th className="py-2.5 px-3">SĐT</th>
              <th className="py-2.5 px-4">Lượt đặt hôm nay</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {filtered.slice(0, 60).map((emp) => {
              const count = bookings.filter(
                (b) => b.employeeId === emp.id && b.status === 'CONFIRMED'
              ).length;
              return (
                <tr key={emp.id} className="hover:bg-[#0c1d3d]">
                  <td className="py-2.5 px-4 font-mono text-sky-300">{emp.employeeCode}</td>
                  <td className="py-2.5 px-3 font-semibold text-white">{emp.fullName}</td>
                  <td className="py-2.5 px-3 font-bold text-emerald-300">{emp.vendor}</td>
                  <td className="py-2.5 px-3 text-slate-300">{emp.department}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-400">{emp.phone}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-white">{count}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ReportsView: React.FC<{
  date: string;
  trips: Trip[];
  bookings: Booking[];
  vehicles: Vehicle[];
}> = ({ date, trips, bookings, vehicles }) => {
  const vehiclesById = useMemo(
    () => new Map(vehicles.map((v) => [v.id, v])),
    [vehicles]
  );

  const exportSummaryCsv = () => {
    const headers = ['Mã chuyến', 'Ca', 'Giờ', 'Tuyến', 'Chiều', 'Số khách', 'Sức chứa', 'Lấp đầy (%)', 'Trạng thái'];
    const rows = trips.map((t) => {
      const cap = vehiclesById.get(t.vehicleId)?.capacity ?? 0;
      const pax = getTripTotalPassengers(t, bookings);
      return [
        t.tripCode,
        t.shift === 'DAY' ? 'Ca ngày' : 'Ca đêm',
        t.departureTime,
        ROUTES_CONFIG[t.routeId].name,
        t.direction === 'OUTBOUND' ? 'Chiều đi' : 'Chiều về',
        pax,
        cap,
        getFillPercentage(pax, cap),
        TRIP_STATUS_META[t.status].label,
      ];
    });
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bao_cao_van_tai_${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-sky-500/40 bg-[#061124] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-white">
            Báo cáo vận hành ngày {date}
          </h2>
          <p className="text-xs text-slate-400">
            Thống kê tỷ lệ lấp đầy từng chuyến xe theo Ca Ngày và Ca Đêm
          </p>
        </div>
        <button
          type="button"
          onClick={exportSummaryCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600/25 border border-emerald-500/50 text-xs font-bold text-emerald-200 hover:bg-emerald-600/40 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Tải báo cáo CSV</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#09162e] text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-4">Mã chuyến</th>
              <th className="py-2.5 px-3">Ca</th>
              <th className="py-2.5 px-3">Giờ</th>
              <th className="py-2.5 px-3">Tuyến & Chiều</th>
              <th className="py-2.5 px-3">Số khách / Sức chứa</th>
              <th className="py-2.5 px-3">Tỷ lệ lấp đầy</th>
              <th className="py-2.5 px-4">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {trips.map((t) => {
              const cap = vehiclesById.get(t.vehicleId)?.capacity ?? 0;
              const pax = getTripTotalPassengers(t, bookings);
              const pct = getFillPercentage(pax, cap);
              return (
                <tr key={t.id} className="hover:bg-[#0c1d3d]">
                  <td className="py-2.5 px-4 font-mono font-bold text-sky-300">{t.tripCode}</td>
                  <td className="py-2.5 px-3 text-slate-300">
                    {t.shift === 'DAY' ? 'Ca ngày' : 'Ca đêm'}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-white">{t.departureTime}</td>
                  <td className="py-2.5 px-3 text-slate-200">
                    {ROUTES_CONFIG[t.routeId].name} ·{' '}
                    {t.direction === 'OUTBOUND' ? 'Chiều đi' : 'Chiều về'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-white">
                    {pax} / {cap}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums font-bold text-emerald-300">
                    {pct}%
                  </td>
                  <td className="py-2.5 px-4 text-slate-200">
                    {TRIP_STATUS_META[t.status].label}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const SettingsView: React.FC<{
  date: string;
  onResetDemo: () => Promise<void>;
}> = ({ date, onResetDemo }) => {
  const [warningThreshold, setWarningThreshold] = useState(80);
  const [cutoffMinutes, setCutoffMinutes] = useState(30);
  const [saved, setSaved] = useState(false);

  return (
    <div className="max-w-2xl rounded-xl border border-sky-500/40 bg-[#061124] p-5 space-y-5">
      <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
        <Settings2 className="w-5 h-5 text-sky-400" />
        <div>
          <h2 className="text-base font-extrabold text-white">Cấu hình vận hành hệ thống</h2>
          <p className="text-xs text-slate-400">
            Ngưỡng cảnh báo sức chứa và quy tắc khóa đăng ký tự động
          </p>
        </div>
      </div>

      <div className="space-y-4 text-xs">
        <div>
          <label className="block font-semibold text-slate-300 mb-1.5">
            Ngưỡng cảnh báo vàng trên thanh sức chứa (%)
          </label>
          <input
            type="number"
            min={50}
            max={95}
            value={warningThreshold}
            onChange={(e) => setWarningThreshold(Number(e.target.value))}
            className="w-36 bg-[#09162e] border border-slate-700 rounded-lg px-3 py-2 font-mono text-white"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-300 mb-1.5">
            Thời gian đóng đăng ký trước giờ xuất phát (phút)
          </label>
          <input
            type="number"
            min={5}
            max={120}
            value={cutoffMinutes}
            onChange={(e) => setCutoffMinutes(Number(e.target.value))}
            className="w-36 bg-[#09162e] border border-slate-700 rounded-lg px-3 py-2 font-mono text-white"
          />
        </div>
      </div>

      {saved && (
        <div className="flex items-center gap-2 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4" />
          <span>Đã lưu cấu hình điều phối.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800">
        <button
          type="button"
          onClick={() => {
            setSaved(true);
            setTimeout(() => setSaved(false), 2500);
          }}
          className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
        >
          Lưu cấu hình
        </button>

        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 bg-[#09162e] hover:border-sky-400 text-xs font-bold text-slate-200 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Khôi phục dữ liệu mẫu ngày {date}</span>
        </button>
      </div>
    </div>
  );
};
