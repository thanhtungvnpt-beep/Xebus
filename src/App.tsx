import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Bus,
  Calendar,
  CalendarDays,
  ChevronDown,
  GitBranch,
  Home,
  Menu,
  PenSquare,
  Route,
  Settings,
  ShieldCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { BookingConsole } from './components/BookingConsole.tsx';
import { DailyRoadmap } from './components/DailyRoadmap.tsx';
import {
  EmployeesView,
  FleetDriversView,
  OverviewView,
  ReportsView,
  RoutesConfigView,
  SettingsView,
} from './components/OperationsViews.tsx';
import { TripDetailDrawer } from './components/TripDetailDrawer.tsx';
import {
  Booking,
  BootstrapPayload,
  Driver,
  Employee,
  SidebarTab,
  Trip,
  TripStatusType,
  Vehicle,
  VendorCode,
} from './types/transport.ts';
import {
  ROUTES_CONFIG,
  TRIP_STATUS_META,
  formatVietnameseDateHeader,
  isTripAttentionRequired,
} from './utils/tripHelpers.ts';

const TODAY_DATE = '2026-12-04';

interface SidebarItem {
  id: SidebarTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { id: 'overview', label: 'Tổng quan', Icon: Home },
  { id: 'roadmap', label: 'Daily Roadmap', Icon: CalendarDays },
  { id: 'booking', label: 'Đặt chuyến', Icon: PenSquare },
  { id: 'routes', label: 'Tuyến & Lộ trình', Icon: Route },
  { id: 'fleet', label: 'Xe & Tài xế', Icon: Bus },
  { id: 'employees', label: 'Nhân viên', Icon: Users },
  { id: 'reports', label: 'Báo cáo', Icon: BarChart3 },
  { id: 'settings', label: 'Cài đặt', Icon: Settings },
];

export default function App() {
  const [selectedDate, setSelectedDate] = useState<string>(TODAY_DATE);
  const [activeTab, setActiveTab] = useState<SidebarTab>('roadmap');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [serverOnline, setServerOnline] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [drawerTripId, setDrawerTripId] = useState<string | null>(null);
  const [drawerInitialVendor, setDrawerInitialVendor] = useState<VendorCode | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [busImageFailed, setBusImageFailed] = useState(false);

  const fetchData = useCallback(async (dateToLoad: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const resp = await fetch(`/api/bootstrap?date=${encodeURIComponent(dateToLoad)}`);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as BootstrapPayload;
      setVehicles(data.vehicles);
      setDrivers(data.drivers);
      setEmployees(data.employees);
      setTrips(data.trips);
      setBookings(data.bookings);
      setServerOnline(true);
    } catch {
      setServerOnline(false);
      setLoadError('Không thể kết nối máy chủ dữ liệu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData(selectedDate);
  }, [selectedDate, fetchData]);

  // Keep drawer trip synced with live trips state
  const activeDrawerTrip = useMemo(
    () => trips.find((t) => t.id === drawerTripId) ?? null,
    [trips, drawerTripId]
  );

  const vehiclesById = useMemo(
    () => new Map(vehicles.map((v) => [v.id, v])),
    [vehicles]
  );

  const attentionAlerts = useMemo(
    () => trips.filter((t) => isTripAttentionRequired(t, bookings, vehiclesById)),
    [trips, bookings, vehiclesById]
  );

  const handleSelectTrip = (trip: Trip, initialVendor?: VendorCode) => {
    setDrawerTripId(trip.id);
    setDrawerInitialVendor(initialVendor ?? null);
  };

  const handleUpdateTrip = async (
    tripId: string,
    patch: { status?: TripStatusType; vehicleId?: string; driverId?: string }
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const resp = await fetch(`/api/trips/${encodeURIComponent(tripId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = (await resp.json()) as { trip?: Trip; error?: string };
      if (!resp.ok) {
        return { ok: false, error: data.error ?? 'Cập nhật thất bại.' };
      }
      if (data.trip) {
        setTrips((prev) => prev.map((t) => (t.id === tripId ? data.trip! : t)));
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Lỗi kết nối máy chủ.' };
    }
  };

  const handleCreateBooking = async (
    tripId: string,
    employeeId: string,
    pickupVendor: VendorCode
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const resp = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId, employeeId, pickupVendor }),
      });
      const data = (await resp.json()) as {
        booking?: Booking;
        trip?: Trip;
        error?: string;
      };
      if (!resp.ok) {
        return { ok: false, error: data.error ?? 'Đặt chỗ thất bại.' };
      }
      if (data.booking) {
        setBookings((prev) => [...prev, data.booking!]);
      }
      if (data.trip) {
        setTrips((prev) => prev.map((t) => (t.id === tripId ? data.trip! : t)));
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Lỗi kết nối máy chủ.' };
    }
  };

  const handleCancelBooking = async (
    bookingId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const resp = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'DELETE',
      });
      const data = (await resp.json()) as {
        booking?: Booking;
        trip?: Trip;
        error?: string;
      };
      if (!resp.ok) {
        return { ok: false, error: data.error ?? 'Không thể hủy vé.' };
      }
      if (data.booking) {
        setBookings((prev) =>
          prev.map((b) => (b.id === bookingId ? data.booking! : b))
        );
      }
      if (data.trip) {
        setTrips((prev) =>
          prev.map((t) => (t.id === data.trip!.id ? data.trip! : t))
        );
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Lỗi kết nối máy chủ.' };
    }
  };

  const handleResetDemo = async () => {
    await fetch('/api/reset-demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: selectedDate }),
    });
    await fetchData(selectedDate);
  };

  const activeNavTitle =
    activeTab === 'roadmap'
      ? 'DAILY ROADMAP'
      : SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label.toUpperCase() ?? 'DAILY ROADMAP';

  return (
    <div className="min-h-screen bg-[#050c1a] text-slate-100 flex flex-col">
      {/* Top Enterprise Header */}
      <header className="sticky top-0 z-30 border-b border-sky-500/35 bg-[#071329]/95 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          {/* Left: Brand & Current Screen Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-slate-700 text-slate-200 hover:border-sky-400 cursor-pointer"
              aria-label="Mở menu điều hướng"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('roadmap')}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            >
              <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 border border-sky-300/40 text-white shadow-sm">
                <Bus className="w-5 h-5" />
              </span>
              <div className="leading-tight">
                <div className="text-sm sm:text-base font-extrabold tracking-wide text-white whitespace-nowrap">
                  VENDOR TRIP BOOKING PRO
                </div>
                <div className="text-[11px] text-slate-400 whitespace-nowrap">
                  Hệ thống đặt xe đi Vendor
                </div>
              </div>
            </button>

            <div className="hidden md:block h-7 w-px bg-slate-700/80 mx-1" />

            <div className="hidden md:flex items-center gap-2 min-w-0">
              <GitBranch className="w-4 h-4 text-sky-400 shrink-0" />
              <div className="leading-tight">
                <div className="text-sm font-extrabold tracking-wide text-white whitespace-nowrap">
                  {activeNavTitle}
                </div>
                <div className="text-[11px] text-slate-400 whitespace-nowrap">
                  Lộ trình tất cả chuyến xe (Ca Ngày &amp; Ca Đêm)
                </div>
              </div>
            </div>
          </div>

          {/* Right: Date Selector, Today Button, System Status, Notifications, Admin Account */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Date Picker */}
            <label className="relative flex items-center gap-2 bg-[#0b1b38] border border-sky-500/40 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-sky-400 transition-colors cursor-pointer">
              <Calendar className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">
                {formatVietnameseDateHeader(selectedDate)}
              </span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                aria-label="Chọn ngày vận hành"
                className="bg-transparent text-xs font-mono text-sky-200 focus:outline-none w-[108px] cursor-pointer"
              />
            </label>

            {/* Hôm nay Button */}
            <button
              type="button"
              onClick={() => setSelectedDate(TODAY_DATE)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedDate === TODAY_DATE
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-[#0b1b38] border-slate-700 text-slate-200 hover:border-sky-400'
              }`}
            >
              Hôm nay
            </button>

            {/* System Status */}
            <div
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                serverOnline
                  ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                  : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
              }`}
            >
              <ShieldCheck
                className={`w-3.5 h-3.5 ${
                  serverOnline ? 'text-emerald-400' : 'text-rose-400'
                }`}
              />
              <span>{serverOnline ? 'Đang hoạt động' : 'Mất kết nối'}</span>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((v) => !v);
                  setAdminMenuOpen(false);
                }}
                className="relative p-2 rounded-lg border border-slate-700 bg-[#0b1b38] text-slate-200 hover:border-sky-400 transition-colors cursor-pointer"
                aria-label="Thông báo vận hành"
              >
                <Bell className="w-4 h-4" />
                {attentionAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center font-mono tabular-nums">
                    {attentionAlerts.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-sky-500/50 bg-[#08152d] shadow-2xl p-3 z-50 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-white">
                      Cảnh báo cần xử lý ({attentionAlerts.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {attentionAlerts.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">
                      Tất cả chuyến xe đang vận hành ổn định.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-60 overflow-y-auto">
                      {attentionAlerts.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setNotificationsOpen(false);
                            handleSelectTrip(t);
                          }}
                          className="w-full text-left rounded-lg border border-slate-800 bg-[#0b1c3a] hover:border-sky-400 p-2 text-xs space-y-0.5 cursor-pointer"
                        >
                          <div className="flex justify-between font-bold text-white">
                            <span>
                              {t.departureTime} · {ROUTES_CONFIG[t.routeId].name}
                            </span>
                            <span className="text-amber-300">
                              {TRIP_STATUS_META[t.status].shortLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">
                            {t.note ?? 'Chuyến đã đạt 100% sức chứa hoặc cần điều phối xe.'}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Admin Account */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAdminMenuOpen((v) => !v);
                  setNotificationsOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#0b1b38] hover:border-sky-400 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserCircle2 className="w-4 h-4 text-sky-400" />
                <span>Admin</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {adminMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-sky-500/45 bg-[#08152d] shadow-2xl p-2 z-50 text-xs space-y-1">
                  <div className="px-2.5 py-2 border-b border-slate-800">
                    <p className="font-bold text-white">Quản trị viên Vận tải</p>
                    <p className="text-[11px] text-slate-400">Điều phối SEV &amp; 7 Vendor</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('booking');
                      setAdminMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-slate-200 hover:bg-sky-600/25 cursor-pointer"
                  >
                    Đặt chuyến mới
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('settings');
                      setAdminMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-slate-200 hover:bg-sky-600/25 cursor-pointer"
                  >
                    Cài đặt hệ thống
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleResetDemo();
                      setAdminMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-amber-300 hover:bg-amber-950/40 cursor-pointer"
                  >
                    Khôi phục dữ liệu mẫu
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace: Sidebar + Content */}
      <div className="flex flex-1 min-h-0">
        {/* Desktop & Mobile Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden lg:flex'
          } w-[214px] shrink-0 flex-col justify-between border-r border-sky-500/25 bg-[#061024] select-none`}
        >
          <nav className="p-2.5 space-y-1 pt-4" aria-label="Menu chính">
            {SIDEBAR_ITEMS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-md shadow-sky-900/50 border border-sky-300/40'
                      : 'text-slate-300 hover:text-white hover:bg-[#0b1b38] border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Bottom-left Sleek Shuttle Bus Visual matching Reference Dashboard */}
          <div className="p-3 pt-2">
            <div className="relative rounded-xl overflow-hidden border border-sky-500/30 bg-[#08152d] aspect-[4/3]">
              {!busImageFailed ? (
                <img
                  src="/src/assets/images/sidebar_shuttle_bus_1796366180325.jpg"
                  alt="Xe đưa đón nhân viên Vendor"
                  referrerPolicy="no-referrer"
                  onError={() => setBusImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#0a1d42] to-[#061024] text-sky-300">
                  <Bus className="w-8 h-8" />
                  <span className="text-[11px] font-bold">Vendor Shuttle Fleet</span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#050c1a] via-[#050c1a]/70 to-transparent px-2.5 py-2">
                <p className="text-[11px] font-bold text-white leading-tight">
                  2 Tuyến · 7 Vendor
                </p>
                <p className="text-[10px] text-sky-300 font-mono tabular-nums">
                  18 chuyến / ngày
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 p-3 sm:p-4 overflow-y-auto">
          {loadError ? (
            <div className="rounded-xl border border-rose-500/50 bg-rose-950/40 p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-rose-200">{loadError}</p>
              <button
                type="button"
                onClick={() => void fetchData(selectedDate)}
                className="px-4 py-2 rounded-lg bg-sky-600 text-xs font-bold text-white cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          ) : loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-20 rounded-xl border border-slate-800 bg-[#09162e]"
                  />
                ))}
              </div>
              <div className="h-72 rounded-xl border border-slate-800 bg-[#09162e]" />
              <div className="h-72 rounded-xl border border-slate-800 bg-[#09162e]" />
            </div>
          ) : (
            <>
              {activeTab === 'roadmap' && (
                <DailyRoadmap
                  trips={trips}
                  bookings={bookings}
                  vehicles={vehicles}
                  drivers={drivers}
                  selectedTripId={drawerTripId}
                  onSelectTrip={handleSelectTrip}
                />
              )}

              {activeTab === 'overview' && (
                <OverviewView
                  trips={trips}
                  bookings={bookings}
                  vehicles={vehicles}
                  onGoToRoadmap={() => setActiveTab('roadmap')}
                  onSelectTrip={(t) => handleSelectTrip(t)}
                />
              )}

              {activeTab === 'booking' && (
                <BookingConsole
                  trips={trips}
                  bookings={bookings}
                  vehicles={vehicles}
                  employees={employees}
                  onCreateBooking={handleCreateBooking}
                  onRefresh={() => fetchData(selectedDate)}
                />
              )}

              {activeTab === 'routes' && <RoutesConfigView />}

              {activeTab === 'fleet' && (
                <FleetDriversView
                  vehicles={vehicles}
                  drivers={drivers}
                  trips={trips}
                />
              )}

              {activeTab === 'employees' && (
                <EmployeesView employees={employees} bookings={bookings} />
              )}

              {activeTab === 'reports' && (
                <ReportsView
                  date={selectedDate}
                  trips={trips}
                  bookings={bookings}
                  vehicles={vehicles}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView date={selectedDate} onResetDemo={handleResetDemo} />
              )}
            </>
          )}
        </main>
      </div>

      {/* Trip Detail Side Drawer */}
      <TripDetailDrawer
        trip={activeDrawerTrip}
        initialVendor={drawerInitialVendor}
        bookings={bookings}
        vehicles={vehicles}
        drivers={drivers}
        employees={employees}
        onClose={() => setDrawerTripId(null)}
        onUpdateTrip={handleUpdateTrip}
        onCreateBooking={handleCreateBooking}
        onCancelBooking={handleCancelBooking}
      />
    </div>
  );
}
