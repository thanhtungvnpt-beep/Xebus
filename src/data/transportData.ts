import {
  Booking,
  Driver,
  Employee,
  RouteId,
  ShiftType,
  Trip,
  TripStatusType,
  Vehicle,
  VendorCode,
  VendorMeta,
} from '../types/transport.ts';
import { DAY_SCHEDULE, NIGHT_SCHEDULE } from '../utils/tripHelpers.ts';

export const VENDORS_META: Record<VendorCode, VendorMeta> = {
  SEV: {
    code: 'SEV',
    shortCode: 'SEV',
    fullName: 'Samsung Electronics Vietnam (Hub Trung Tâm)',
    routeId: 'HUB',
    industrialPark: 'KCN Yên Bình, Thái Nguyên',
  },
  HJVN: {
    code: 'HJVN',
    shortCode: 'HJVN',
    fullName: 'HJVN Vina Co., Ltd',
    routeId: 'ROUTE_01',
    industrialPark: 'KCN Điềm Thụy',
  },
  KHV: {
    code: 'KHV',
    shortCode: 'KHV',
    fullName: 'KH Vatec Vietnam',
    routeId: 'ROUTE_01',
    industrialPark: 'KCN Phú Bình',
  },
  HSTEC: {
    code: 'HSTEC',
    shortCode: 'HSTEC',
    fullName: 'HSTEC Precision Vina',
    routeId: 'ROUTE_01',
    industrialPark: 'KCN Sông Công II',
  },
  HOJEONG: {
    code: 'HOJEONG',
    shortCode: 'HOJ',
    fullName: 'Hojeong Tech Vietnam',
    routeId: 'ROUTE_02',
    industrialPark: 'KCN Quế Võ',
  },
  KTECH: {
    code: 'KTECH',
    shortCode: 'KTECH',
    fullName: 'K-Tech Electronics Vina',
    routeId: 'ROUTE_02',
    industrialPark: 'KCN Yên Phong',
  },
  'DREAM TECH': {
    code: 'DREAM TECH',
    shortCode: 'DREAM',
    fullName: 'DreamTech Vietnam',
    routeId: 'ROUTE_02',
    industrialPark: 'KCN VSIP Bắc Ninh',
  },
  DAALL: {
    code: 'DAALL',
    shortCode: 'DAALL',
    fullName: 'Daall Industrial Vina',
    routeId: 'ROUTE_02',
    industrialPark: 'KCN Đại Đồng - Hoàn Sơn',
  },
};

export const INITIAL_VEHICLES: Vehicle[] = [
  { id: 'v1', code: 'BUS-01', plateNumber: '20B-018.45', model: 'Hyundai Solati 16', capacity: 16, status: 'ACTIVE' },
  { id: 'v2', code: 'BUS-02', plateNumber: '20B-024.19', model: 'Ford Transit 16', capacity: 16, status: 'ACTIVE' },
  { id: 'v3', code: 'BUS-03', plateNumber: '20B-031.88', model: 'Thaco Meadow 29', capacity: 29, status: 'ACTIVE' },
  { id: 'v4', code: 'BUS-04', plateNumber: '20B-042.12', model: 'Hyundai County 29', capacity: 29, status: 'ACTIVE' },
  { id: 'v5', code: 'BUS-05', plateNumber: '99B-055.64', model: 'Thaco Garden 29', capacity: 29, status: 'ACTIVE' },
  { id: 'v6', code: 'BUS-06', plateNumber: '99B-063.77', model: 'Hyundai Solati 16', capacity: 16, status: 'ACTIVE' },
  { id: 'v7', code: 'BUS-07', plateNumber: '20B-079.31', model: 'Hyundai Universe 45', capacity: 45, status: 'ACTIVE' },
  { id: 'v8', code: 'BUS-08', plateNumber: '99B-084.50', model: 'Samco Felix 29', capacity: 29, status: 'ACTIVE' },
  { id: 'v9', code: 'BUS-09', plateNumber: '20B-091.05', model: 'Hyundai Solati 16', capacity: 16, status: 'ACTIVE' },
  { id: 'v10', code: 'BUS-10', plateNumber: '99B-102.68', model: 'Thaco Meadow 29', capacity: 29, status: 'MAINTENANCE' },
];

export const INITIAL_DRIVERS: Driver[] = [
  { id: 'd1', name: 'Nguyễn Văn Hùng', phone: '0912 345 601', licenseClass: 'D', status: 'ON_DUTY' },
  { id: 'd2', name: 'Trần Quốc Bảo', phone: '0912 345 602', licenseClass: 'E', status: 'ON_DUTY' },
  { id: 'd3', name: 'Lê Minh Tuấn', phone: '0912 345 603', licenseClass: 'D', status: 'ON_DUTY' },
  { id: 'd4', name: 'Phạm Đức Mạnh', phone: '0912 345 604', licenseClass: 'E', status: 'ON_DUTY' },
  { id: 'd5', name: 'Hoàng Văn Long', phone: '0912 345 605', licenseClass: 'D', status: 'ON_DUTY' },
  { id: 'd6', name: 'Vũ Đình Khoa', phone: '0912 345 606', licenseClass: 'E', status: 'ON_DUTY' },
  { id: 'd7', name: 'Đặng Xuân Hải', phone: '0912 345 607', licenseClass: 'D', status: 'AVAILABLE' },
  { id: 'd8', name: 'Bùi Thanh Tùng', phone: '0912 345 608', licenseClass: 'E', status: 'ON_DUTY' },
  { id: 'd9', name: 'Ngô Quang Vinh', phone: '0912 345 609', licenseClass: 'D', status: 'AVAILABLE' },
  { id: 'd10', name: 'Đỗ Tiến Dũng', phone: '0912 345 610', licenseClass: 'E', status: 'AVAILABLE' },
];

const FIRST_NAMES = [
  'Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương',
];
const MIDDLE_NAMES = [
  'Minh', 'Văn', 'Thị', 'Ngọc', 'Quốc', 'Anh', 'Đức', 'Thanh', 'Hữu', 'Gia', 'Thu', 'Tuấn',
];
const LAST_NAMES = [
  'Huy', 'Linh', 'Trang', 'Nam', 'Anh', 'Hương', 'Kiên', 'Phương', 'Thảo', 'Đạt', 'Sơn', 'Vy', 'Quân', 'Mai', 'Tâm', 'Phúc',
];
const DEPARTMENTS = ['QA/QC', 'Sản xuất SMT', 'Kỹ thuật IQC', 'Kho vận', 'Kế hoạch', 'Bảo trì', 'R&D Vendor'];

function generateEmployees(): Employee[] {
  const vendors: VendorCode[] = [
    'SEV',
    'HJVN',
    'KHV',
    'HSTEC',
    'HOJEONG',
    'KTECH',
    'DREAM TECH',
    'DAALL',
  ];

  const employees: Employee[] = [];
  let seq = 1;

  for (const vendor of vendors) {
    // 20 employees per vendor so any trip can fill up without running out of unique employees
    for (let i = 0; i < 20; i++) {
      const fn = FIRST_NAMES[(seq * 3 + i) % FIRST_NAMES.length];
      const mn = MIDDLE_NAMES[(seq * 5 + i) % MIDDLE_NAMES.length];
      const ln = LAST_NAMES[(seq * 7 + i) % LAST_NAMES.length];
      const prefix = vendor.replace(/\s+/g, '').slice(0, 3).toUpperCase();
      employees.push({
        id: `emp-${prefix}-${String(i + 1).padStart(2, '0')}`,
        employeeCode: `${prefix}-${String(1000 + seq).slice(1)}`,
        fullName: `${fn} ${mn} ${ln}`,
        vendor,
        department: DEPARTMENTS[(seq + i) % DEPARTMENTS.length],
        phone: `098${String(1000000 + seq * 1731).slice(0, 7)}`,
      });
      seq++;
    }
  }
  return employees;
}

export const INITIAL_EMPLOYEES: Employee[] = generateEmployees();

interface TripSeedSpec {
  shift: ShiftType;
  time: string;
  routeId: RouteId;
  vehicleId: string;
  driverId: string;
  status: TripStatusType;
  nodeCounts: Partial<Record<VendorCode, number>>;
  note?: string;
}

const DEFAULT_TRIP_SPECS: TripSeedSpec[] = [
  // ==================== CA NGÀY (10 chuyến: 5 khung giờ × 2 tuyến) ====================
  // 09:05 - Chiều đi
  {
    shift: 'DAY',
    time: '09:05',
    routeId: 'ROUTE_01',
    vehicleId: 'v3', // 29 chỗ -> 13/29 = 45% (giống ví dụ trong prompt!)
    driverId: 'd1',
    status: 'COMPLETED',
    nodeCounts: { SEV: 0, HJVN: 6, KHV: 4, HSTEC: 3 },
  },
  {
    shift: 'DAY',
    time: '09:05',
    routeId: 'ROUTE_02',
    vehicleId: 'v4', // 29 chỗ -> 29/29 = 100% (đầy chỗ!)
    driverId: 'd2',
    status: 'COMPLETED',
    nodeCounts: { SEV: 4, HOJEONG: 8, KTECH: 6, 'DREAM TECH': 6, DAALL: 5 },
  },
  // 09:30 - Chiều đi
  {
    shift: 'DAY',
    time: '09:30',
    routeId: 'ROUTE_01',
    vehicleId: 'v1', // 16 chỗ -> 14/16 = 88% (vàng cảnh báo!)
    driverId: 'd3',
    status: 'OPERATING',
    nodeCounts: { SEV: 2, HJVN: 5, KHV: 4, HSTEC: 3 },
  },
  {
    shift: 'DAY',
    time: '09:30',
    routeId: 'ROUTE_02',
    vehicleId: 'v5', // 29 chỗ -> 21/29 = 72%
    driverId: 'd4',
    status: 'OPERATING',
    nodeCounts: { SEV: 3, HOJEONG: 5, KTECH: 5, 'DREAM TECH': 4, DAALL: 4 },
  },
  // 17:30 - Chiều về
  {
    shift: 'DAY',
    time: '17:30',
    routeId: 'ROUTE_01',
    vehicleId: 'v2', // 16 chỗ -> 16/16 = 100% (đỏ đầy chỗ, cần xử lý!)
    driverId: 'd5',
    status: 'OPEN',
    nodeCounts: { HSTEC: 5, KHV: 5, HJVN: 4, SEV: 2 },
    note: 'Đã đạt 100% sức chứa, cân nhắc đổi xe 29 chỗ.',
  },
  {
    shift: 'DAY',
    time: '17:30',
    routeId: 'ROUTE_02',
    vehicleId: 'v8', // 29 chỗ -> 24/29 = 83% (vàng cảnh báo)
    driverId: 'd6',
    status: 'OPEN',
    nodeCounts: { DAALL: 5, 'DREAM TECH': 6, KTECH: 5, HOJEONG: 5, SEV: 3 },
  },
  // 18:30 - Chiều về
  {
    shift: 'DAY',
    time: '18:30',
    routeId: 'ROUTE_01',
    vehicleId: 'v6', // 16 chỗ -> 9/16 = 56%
    driverId: 'd7',
    status: 'OPEN',
    nodeCounts: { HSTEC: 3, KHV: 2, HJVN: 3, SEV: 1 },
  },
  {
    shift: 'DAY',
    time: '18:30',
    routeId: 'ROUTE_02',
    vehicleId: 'v3', // 29 chỗ -> 16/29 = 55%
    driverId: 'd8',
    status: 'OPEN',
    nodeCounts: { DAALL: 4, 'DREAM TECH': 3, KTECH: 4, HOJEONG: 3, SEV: 2 },
  },
  // 20:30 - Chiều về
  {
    shift: 'DAY',
    time: '20:30',
    routeId: 'ROUTE_01',
    vehicleId: 'v9', // 16 chỗ -> 6/16 = 38%
    driverId: 'd9',
    status: 'OPEN',
    nodeCounts: { HSTEC: 2, KHV: 1, HJVN: 2, SEV: 1 },
  },
  {
    shift: 'DAY',
    time: '20:30',
    routeId: 'ROUTE_02',
    vehicleId: 'v4', // 29 chỗ -> 0/29 = 0% (Tạm dừng chờ xác nhận tăng ca)
    driverId: 'd10',
    status: 'PAUSED',
    nodeCounts: { DAALL: 0, 'DREAM TECH': 0, KTECH: 0, HOJEONG: 0, SEV: 0 },
    note: 'Tạm dừng chờ xác nhận danh sách tăng ca ca tối.',
  },

  // ==================== CA ĐÊM (8 chuyến: 4 khung giờ × 2 tuyến) ====================
  // 20:05 - Chiều đi (duy nhất một chuyến)
  {
    shift: 'NIGHT',
    time: '20:05',
    routeId: 'ROUTE_01',
    vehicleId: 'v1', // 16 chỗ -> 14/16 = 88%
    driverId: 'd1',
    status: 'OPERATING',
    nodeCounts: { SEV: 2, HJVN: 5, KHV: 4, HSTEC: 3 },
  },
  {
    shift: 'NIGHT',
    time: '20:05',
    routeId: 'ROUTE_02',
    vehicleId: 'v5', // 29 chỗ -> 21/29 = 72%
    driverId: 'd2',
    status: 'OPERATING',
    nodeCounts: { SEV: 3, HOJEONG: 5, KTECH: 4, 'DREAM TECH': 5, DAALL: 4 },
  },
  // 05:30 - Chiều về
  {
    shift: 'NIGHT',
    time: '05:30',
    routeId: 'ROUTE_01',
    vehicleId: 'v2', // 16 chỗ -> 11/16 = 69%
    driverId: 'd3',
    status: 'OPEN',
    nodeCounts: { HSTEC: 3, KHV: 3, HJVN: 3, SEV: 2 },
  },
  {
    shift: 'NIGHT',
    time: '05:30',
    routeId: 'ROUTE_02',
    vehicleId: 'v8', // 29 chỗ -> 17/29 = 59%
    driverId: 'd4',
    status: 'OPEN',
    nodeCounts: { DAALL: 4, 'DREAM TECH': 4, KTECH: 3, HOJEONG: 4, SEV: 2 },
  },
  // 06:30 - Chiều về
  {
    shift: 'NIGHT',
    time: '06:30',
    routeId: 'ROUTE_01',
    vehicleId: 'v6', // 16 chỗ -> 8/16 = 50%
    driverId: 'd5',
    status: 'OPEN',
    nodeCounts: { HSTEC: 2, KHV: 2, HJVN: 2, SEV: 2 },
  },
  {
    shift: 'NIGHT',
    time: '06:30',
    routeId: 'ROUTE_02',
    vehicleId: 'v3', // 29 chỗ -> 14/29 = 48%
    driverId: 'd6',
    status: 'CLOSED',
    nodeCounts: { DAALL: 3, 'DREAM TECH': 3, KTECH: 3, HOJEONG: 3, SEV: 2 },
  },
  // 08:30 - Chiều về
  {
    shift: 'NIGHT',
    time: '08:30',
    routeId: 'ROUTE_01',
    vehicleId: 'v9', // 16 chỗ -> 5/16 = 31%
    driverId: 'd7',
    status: 'OPEN',
    nodeCounts: { HSTEC: 1, KHV: 2, HJVN: 1, SEV: 1 },
  },
  {
    shift: 'NIGHT',
    time: '08:30',
    routeId: 'ROUTE_02',
    vehicleId: 'v4', // 29 chỗ -> 0/29 = 0% (Đã hủy do gộp chuyến 06:30)
    driverId: 'd8',
    status: 'CANCELLED',
    nodeCounts: { DAALL: 0, 'DREAM TECH': 0, KTECH: 0, HOJEONG: 0, SEV: 0 },
    note: 'Đã hủy theo thông báo gộp chuyến cuối ca đêm.',
  },
];

export function buildTripsAndBookingsForDate(
  date: string,
  employees: Employee[]
): { trips: Trip[]; bookings: Booking[] } {
  const employeesByVendor = new Map<VendorCode, Employee[]>();
  for (const emp of employees) {
    const arr = employeesByVendor.get(emp.vendor) ?? [];
    arr.push(emp);
    employeesByVendor.set(emp.vendor, arr);
  }

  // Deterministic variation for other dates while keeping 2026-12-04 exact
  const isBaseDate = date === '2026-12-04';
  const dateHash = date.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const trips: Trip[] = [];
  const bookings: Booking[] = [];
  let bookingSeq = 1;

  for (const spec of DEFAULT_TRIP_SPECS) {
    const scheduleList = spec.shift === 'DAY' ? DAY_SCHEDULE : NIGHT_SCHEDULE;
    const sched = scheduleList.find((s) => s.time === spec.time);
    const direction = sched ? sched.direction : 'OUTBOUND';
    const routeShort = spec.routeId === 'ROUTE_01' ? 'T01' : 'T02';
    const shiftShort = spec.shift === 'DAY' ? 'CN' : 'CD';
    const timeCompact = spec.time.replace(':', '');
    const tripId = `trip-${date}-${shiftShort}-${timeCompact}-${routeShort}`;
    const tripCode = `${shiftShort}-${timeCompact}-${routeShort}`;

    let status = spec.status;
    if (!isBaseDate) {
      // Future/past date adjustment
      if (date > '2026-12-04') {
        status = spec.status === 'CANCELLED' ? 'CANCELLED' : 'OPEN';
      } else {
        status = spec.status === 'CANCELLED' ? 'CANCELLED' : 'COMPLETED';
      }
    }

    const trip: Trip = {
      id: tripId,
      tripCode,
      date,
      shift: spec.shift,
      departureTime: spec.time,
      routeId: spec.routeId,
      direction,
      vehicleId: spec.vehicleId,
      driverId: spec.driverId,
      status,
      note: spec.note,
      auditLogs: [
        {
          id: `log-${tripId}-1`,
          timestamp: `${date} 06:00`,
          actor: 'Hệ thống điều phối',
          action: 'Khởi tạo lịch trình',
          detail: `Phân bổ ${routeShort} khung giờ ${spec.time} (${direction === 'OUTBOUND' ? 'Chiều đi' : 'Chiều về'}).`,
        },
        ...(spec.note
          ? [
              {
                id: `log-${tripId}-2`,
                timestamp: `${date} 07:45`,
                actor: 'Admin Vận hành',
                action: 'Cập nhật ghi chú',
                detail: spec.note,
              },
            ]
          : []),
      ],
    };

    trips.push(trip);

    // Create exact CONFIRMED bookings per vendor node
    const vendorEntries = Object.entries(spec.nodeCounts) as Array<[VendorCode, number]>;
    for (const [vendor, baseCount] of vendorEntries) {
      let count = baseCount ?? 0;
      if (!isBaseDate && count > 0) {
        const delta = ((dateHash + vendor.length + timeCompact.length) % 3) - 1;
        count = Math.max(0, count + delta);
      }
      const pool = employeesByVendor.get(vendor) ?? [];
      for (let i = 0; i < count; i++) {
        const emp = pool[(i + (isBaseDate ? 0 : dateHash)) % pool.length];
        if (!emp) continue;
        bookings.push({
          id: `bk-${date}-${bookingSeq++}`,
          tripId: trip.id,
          employeeId: emp.id,
          employeeCode: emp.employeeCode,
          employeeName: emp.fullName,
          department: emp.department,
          phone: emp.phone,
          pickupVendor: vendor,
          bookedAt: `${date} ${String(6 + (i % 3)).padStart(2, '0')}:${String(10 + ((i * 7) % 45)).padStart(2, '0')}`,
          status: 'CONFIRMED',
        });
      }
    }
  }

  return { trips, bookings };
}
