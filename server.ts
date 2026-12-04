import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  INITIAL_DRIVERS,
  INITIAL_EMPLOYEES,
  INITIAL_VEHICLES,
  VENDORS_META,
  buildTripsAndBookingsForDate,
} from './src/data/transportData.ts';
import {
  Booking,
  Driver,
  Employee,
  Trip,
  TripStatusType,
  Vehicle,
  VendorCode,
} from './src/types/transport.ts';
import {
  ROUTES_CONFIG,
  TRIP_STATUS_META,
  getOrderedStops,
} from './src/utils/tripHelpers.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DEFAULT_DATE = '2026-12-04';

// In-memory enterprise state store (ready to swap for PostgreSQL/Firestore)
const vehicles: Vehicle[] = structuredClone(INITIAL_VEHICLES);
const drivers: Driver[] = structuredClone(INITIAL_DRIVERS);
const employees: Employee[] = structuredClone(INITIAL_EMPLOYEES);
const dateStore = new Map<string, { trips: Trip[]; bookings: Booking[] }>();

// Per-trip async mutex to guarantee atomic capacity checks under concurrent booking requests
const tripLocks = new Map<string, Promise<void>>();

async function withTripLock<T>(tripId: string, fn: () => Promise<T> | T): Promise<T> {
  const prev = tripLocks.get(tripId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  tripLocks.set(tripId, current);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (tripLocks.get(tripId) === current) {
      tripLocks.delete(tripId);
    }
  }
}

function getOrSeedDateState(date: string): { trips: Trip[]; bookings: Booking[] } {
  const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : DEFAULT_DATE;
  let existing = dateStore.get(normalizedDate);
  if (!existing) {
    existing = buildTripsAndBookingsForDate(normalizedDate, employees);
    dateStore.set(normalizedDate, existing);
  }
  return existing;
}

function findTripById(tripId: string): { date: string; state: { trips: Trip[]; bookings: Booking[] }; trip: Trip } | null {
  for (const [date, state] of dateStore.entries()) {
    const trip = state.trips.find((t) => t.id === tripId);
    if (trip) {
      return { date, state, trip };
    }
  }
  return null;
}

function formatNowTime(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Seed default date on startup
  getOrSeedDateState(DEFAULT_DATE);

  app.get('/api/health', (_req, res) => {
    const defaultState = getOrSeedDateState(DEFAULT_DATE);
    res.json({
      ok: true,
      serverTime: new Date().toISOString(),
      activeTrips: defaultState.trips.length,
    });
  });

  app.get('/api/bootstrap', (req, res) => {
    const dateParam = typeof req.query.date === 'string' ? req.query.date : DEFAULT_DATE;
    const state = getOrSeedDateState(dateParam);
    res.json({
      date: dateParam,
      routes: ROUTES_CONFIG,
      vendors: VENDORS_META,
      vehicles,
      drivers,
      employees,
      trips: state.trips,
      bookings: state.bookings,
      serverTime: new Date().toISOString(),
    });
  });

  app.post('/api/bookings', async (req, res) => {
    const { tripId, employeeId, pickupVendor } = req.body as {
      tripId?: string;
      employeeId?: string;
      pickupVendor?: VendorCode;
    };

    if (!tripId || !employeeId) {
      res.status(400).json({ error: 'Thiếu thông tin chuyến xe hoặc nhân viên.' });
      return;
    }

    const found = findTripById(tripId);
    if (!found) {
      res.status(404).json({ error: 'Không tìm thấy chuyến xe.' });
      return;
    }

    const employee = employees.find((e) => e.id === employeeId);
    if (!employee) {
      res.status(404).json({ error: 'Không tìm thấy thông tin nhân viên.' });
      return;
    }

    try {
      const result = await withTripLock(tripId, async () => {
        const { state, trip } = found;

        if (trip.status !== 'OPEN') {
          return {
            status: 409,
            body: {
              error: `Chuyến ${trip.tripCode} đang ở trạng thái "${TRIP_STATUS_META[trip.status].label}", không nhận đăng ký mới.`,
            },
          };
        }

        const allowedStops = getOrderedStops(trip.routeId, trip.direction);
        const vendorToUse = pickupVendor ?? employee.vendor;
        if (!allowedStops.includes(vendorToUse)) {
          return {
            status: 400,
            body: {
              error: `Vendor ${vendorToUse} không thuộc lộ trình ${ROUTES_CONFIG[trip.routeId].name}.`,
            },
          };
        }

        const alreadyBooked = state.bookings.some(
          (b) => b.tripId === trip.id && b.employeeId === employee.id && b.status === 'CONFIRMED'
        );
        if (alreadyBooked) {
          return {
            status: 409,
            body: {
              error: `Nhân viên ${employee.fullName} (${employee.employeeCode}) đã có vé trên chuyến ${trip.tripCode}.`,
            },
          };
        }

        const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
        if (!vehicle) {
          return { status: 500, body: { error: 'Chuyến xe chưa được gán phương tiện hợp lệ.' } };
        }

        const currentConfirmed = state.bookings.filter(
          (b) => b.tripId === trip.id && b.status === 'CONFIRMED'
        ).length;

        if (currentConfirmed >= vehicle.capacity) {
          return {
            status: 409,
            body: {
              error: `Chuyến ${trip.tripCode} đã đủ sức chứa (${currentConfirmed}/${vehicle.capacity}). Hệ thống từ chối đặt vượt số ghế.`,
            },
          };
        }

        const newBooking: Booking = {
          id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          tripId: trip.id,
          employeeId: employee.id,
          employeeCode: employee.employeeCode,
          employeeName: employee.fullName,
          department: employee.department,
          phone: employee.phone,
          pickupVendor: vendorToUse,
          bookedAt: formatNowTime(),
          status: 'CONFIRMED',
        };

        state.bookings.push(newBooking);
        trip.auditLogs.unshift({
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: formatNowTime(),
          actor: 'Admin Vận hành',
          action: 'Đăng ký hành khách',
          detail: `Thêm ${employee.fullName} (${employee.employeeCode}) lên xe tại điểm ${vendorToUse}. (${currentConfirmed + 1}/${vehicle.capacity})`,
        });

        return {
          status: 201,
          body: {
            booking: newBooking,
            trip,
            confirmedCount: currentConfirmed + 1,
            capacity: vehicle.capacity,
          },
        };
      });

      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Lỗi máy chủ khi xử lý đặt chỗ.' });
    }
  });

  app.delete('/api/bookings/:bookingId', async (req, res) => {
    const { bookingId } = req.params;
    let targetTripId: string | null = null;
    let targetState: { trips: Trip[]; bookings: Booking[] } | null = null;

    for (const state of dateStore.values()) {
      const bk = state.bookings.find((b) => b.id === bookingId && b.status === 'CONFIRMED');
      if (bk) {
        targetTripId = bk.tripId;
        targetState = state;
        break;
      }
    }

    if (!targetTripId || !targetState) {
      res.status(404).json({ error: 'Không tìm thấy lượt đăng ký hợp lệ.' });
      return;
    }

    const result = await withTripLock(targetTripId, async () => {
      const booking = targetState!.bookings.find((b) => b.id === bookingId);
      const trip = targetState!.trips.find((t) => t.id === targetTripId);
      if (!booking || !trip || booking.status === 'CANCELLED') {
        return { status: 404, body: { error: 'Lượt đăng ký đã bị hủy trước đó.' } };
      }
      booking.status = 'CANCELLED';
      trip.auditLogs.unshift({
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: formatNowTime(),
        actor: 'Admin Vận hành',
        action: 'Hủy vé hành khách',
        detail: `Hủy vé của ${booking.employeeName} (${booking.employeeCode}) tại điểm ${booking.pickupVendor}.`,
      });
      return { status: 200, body: { booking, trip } };
    });

    res.status(result.status).json(result.body);
  });

  app.patch('/api/trips/:tripId', async (req, res) => {
    const { tripId } = req.params;
    const { status, vehicleId, driverId } = req.body as {
      status?: TripStatusType;
      vehicleId?: string;
      driverId?: string;
    };

    const found = findTripById(tripId);
    if (!found) {
      res.status(404).json({ error: 'Không tìm thấy chuyến xe.' });
      return;
    }

    const result = await withTripLock(tripId, async () => {
      const { state, trip } = found;
      const changes: string[] = [];

      if (vehicleId && vehicleId !== trip.vehicleId) {
        const nextVehicle = vehicles.find((v) => v.id === vehicleId);
        if (!nextVehicle) {
          return { status: 404, body: { error: 'Không tìm thấy phương tiện.' } };
        }
        const confirmedCount = state.bookings.filter(
          (b) => b.tripId === trip.id && b.status === 'CONFIRMED'
        ).length;
        if (nextVehicle.capacity < confirmedCount) {
          return {
            status: 409,
            body: {
              error: `Không thể đổi sang xe ${nextVehicle.plateNumber} (${nextVehicle.capacity} chỗ) vì chuyến đã có ${confirmedCount} hành khách.`,
            },
          };
        }
        const prevVehicle = vehicles.find((v) => v.id === trip.vehicleId);
        trip.vehicleId = nextVehicle.id;
        changes.push(
          `Đổi xe ${prevVehicle?.plateNumber ?? ''} → ${nextVehicle.plateNumber} (${nextVehicle.capacity} chỗ)`
        );
      }

      if (driverId && driverId !== trip.driverId) {
        const nextDriver = drivers.find((d) => d.id === driverId);
        if (!nextDriver) {
          return { status: 404, body: { error: 'Không tìm thấy tài xế.' } };
        }
        const prevDriver = drivers.find((d) => d.id === trip.driverId);
        trip.driverId = nextDriver.id;
        changes.push(`Đổi tài xế ${prevDriver?.name ?? ''} → ${nextDriver.name}`);
      }

      if (status && status !== trip.status) {
        if (!TRIP_STATUS_META[status]) {
          return { status: 400, body: { error: 'Trạng thái chuyến không hợp lệ.' } };
        }
        const prevLabel = TRIP_STATUS_META[trip.status].label;
        trip.status = status;
        changes.push(`Trạng thái: ${prevLabel} → ${TRIP_STATUS_META[status].label}`);
      }

      if (changes.length > 0) {
        trip.auditLogs.unshift({
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: formatNowTime(),
          actor: 'Admin Vận hành',
          action: 'Cập nhật điều phối',
          detail: changes.join(' · '),
        });
      }

      return { status: 200, body: { trip } };
    });

    res.status(result.status).json(result.body);
  });

  app.post('/api/reset-demo', (req, res) => {
    const dateParam = typeof req.body?.date === 'string' ? req.body.date : DEFAULT_DATE;
    dateStore.delete(dateParam);
    const fresh = getOrSeedDateState(dateParam);
    res.json({ ok: true, date: dateParam, tripsCount: fresh.trips.length });
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vendor Trip Booking Pro server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
