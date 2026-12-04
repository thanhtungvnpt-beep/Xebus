import {
  Booking,
  DirectionType,
  RouteConfig,
  RouteId,
  Trip,
  TripStatusType,
  Vehicle,
  VendorCode,
} from '../types/transport.ts';

export const ROUTES_CONFIG: Record<RouteId, RouteConfig> = {
  ROUTE_01: {
    id: 'ROUTE_01',
    name: 'Tuyến 01',
    shortName: 'TUYẾN 01',
    outboundStops: ['SEV', 'HJVN', 'KHV', 'HSTEC'],
    inboundStops: ['HSTEC', 'KHV', 'HJVN', 'SEV'],
    estimatedMinutes: 45,
    distanceKm: 28,
  },
  ROUTE_02: {
    id: 'ROUTE_02',
    name: 'Tuyến 02',
    shortName: 'TUYẾN 02',
    outboundStops: ['SEV', 'HOJEONG', 'KTECH', 'DREAM TECH', 'DAALL'],
    inboundStops: ['DAALL', 'DREAM TECH', 'KTECH', 'HOJEONG', 'SEV'],
    estimatedMinutes: 60,
    distanceKm: 39,
  },
};

export const DAY_SCHEDULE: Array<{ time: string; direction: DirectionType }> = [
  { time: '09:05', direction: 'OUTBOUND' },
  { time: '09:30', direction: 'OUTBOUND' },
  { time: '17:30', direction: 'INBOUND' },
  { time: '18:30', direction: 'INBOUND' },
  { time: '20:30', direction: 'INBOUND' },
];

export const NIGHT_SCHEDULE: Array<{ time: string; direction: DirectionType }> = [
  { time: '20:05', direction: 'OUTBOUND' },
  { time: '05:30', direction: 'INBOUND' },
  { time: '06:30', direction: 'INBOUND' },
  { time: '08:30', direction: 'INBOUND' },
];

export function getOrderedStops(routeId: RouteId, direction: DirectionType): VendorCode[] {
  const route = ROUTES_CONFIG[routeId];
  return direction === 'OUTBOUND' ? [...route.outboundStops] : [...route.inboundStops];
}

export interface NodePassengerStat {
  vendor: VendorCode;
  count: number;
}

export function getTripConfirmedBookings(tripId: string, bookings: Booking[]): Booking[] {
  return bookings.filter((b) => b.tripId === tripId && b.status === 'CONFIRMED');
}

export function getTripNodeStats(trip: Trip, bookings: Booking[]): NodePassengerStat[] {
  const stops = getOrderedStops(trip.routeId, trip.direction);
  const confirmed = getTripConfirmedBookings(trip.id, bookings);

  const countMap = new Map<VendorCode, number>();
  for (const stop of stops) {
    countMap.set(stop, 0);
  }

  for (const booking of confirmed) {
    if (countMap.has(booking.pickupVendor)) {
      countMap.set(booking.pickupVendor, (countMap.get(booking.pickupVendor) ?? 0) + 1);
    }
  }

  return stops.map((vendor) => ({
    vendor,
    count: countMap.get(vendor) ?? 0,
  }));
}

export function getTripTotalPassengers(trip: Trip, bookings: Booking[]): number {
  const stats = getTripNodeStats(trip, bookings);
  return stats.reduce((sum, node) => sum + node.count, 0);
}

export function getFillPercentage(totalPassengers: number, capacity: number): number {
  if (capacity <= 0) return 0;
  return Math.min(100, Math.round((totalPassengers / capacity) * 100));
}

export function getCapacityLevel(percentage: number): 'normal' | 'warning' | 'full' {
  if (percentage >= 100) return 'full';
  if (percentage >= 80) return 'warning';
  return 'normal';
}

export interface TripStatusMeta {
  label: string;
  shortLabel: string;
  needsAttention: boolean;
}

export const TRIP_STATUS_META: Record<TripStatusType, TripStatusMeta> = {
  COMPLETED: {
    label: 'Hoàn thành',
    shortLabel: 'Hoàn thành',
    needsAttention: false,
  },
  OPERATING: {
    label: 'Đang vận hành',
    shortLabel: 'Đang vận hành',
    needsAttention: false,
  },
  OPEN: {
    label: 'Đang mở đăng ký',
    shortLabel: 'Đang mở ĐK',
    needsAttention: false,
  },
  CLOSED: {
    label: 'Đã đóng đăng ký',
    shortLabel: 'Đã đóng ĐK',
    needsAttention: false,
  },
  PAUSED: {
    label: 'Tạm dừng',
    shortLabel: 'Tạm dừng',
    needsAttention: true,
  },
  CANCELLED: {
    label: 'Đã hủy',
    shortLabel: 'Đã hủy',
    needsAttention: true,
  },
};

export function isTripAttentionRequired(
  trip: Trip,
  bookings: Booking[],
  vehiclesById: Map<string, Vehicle>
): boolean {
  if (trip.status === 'PAUSED' || trip.status === 'CANCELLED') {
    return true;
  }
  const vehicle = vehiclesById.get(trip.vehicleId);
  if (!vehicle) return false;
  const total = getTripTotalPassengers(trip, bookings);
  const pct = getFillPercentage(total, vehicle.capacity);
  return pct >= 100 && trip.status === 'OPEN';
}

export function formatShortVendorLabel(vendor: VendorCode): string {
  switch (vendor) {
    case 'DREAM TECH':
      return 'DREAM';
    default:
      return vendor;
  }
}

export function formatVietnameseDateHeader(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekdays = [
    'Chủ Nhật',
    'Thứ Hai',
    'Thứ Ba',
    'Thứ Tư',
    'Thứ Năm',
    'Thứ Sáu',
    'Thứ Bảy',
  ];
  const dayName = weekdays[dt.getUTCDay()];
  const dd = String(d).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return `${dayName}, ${dd}/${mm}/${y}`;
}

export function exportTripPassengersCsv(
  trip: Trip,
  bookings: Booking[],
  vehicle: Vehicle | undefined,
  driverName: string
): void {
  const confirmed = getTripConfirmedBookings(trip.id, bookings);
  const headers = [
    'Mã chuyến',
    'Ngày',
    'Giờ xuất phát',
    'Ca',
    'Tuyến',
    'Chiều',
    'Xe',
    'Tài xế',
    'Mã NV',
    'Họ tên',
    'Bộ phận',
    'Điểm đón (Vendor)',
    'SĐT',
    'Thời gian đặt',
  ];

  const rows = confirmed.map((b) => [
    trip.tripCode,
    trip.date,
    trip.departureTime,
    trip.shift === 'DAY' ? 'Ca ngày' : 'Ca đêm',
    ROUTES_CONFIG[trip.routeId].name,
    trip.direction === 'OUTBOUND' ? 'Chiều đi' : 'Chiều về',
    vehicle ? `${vehicle.plateNumber} (${vehicle.capacity} chỗ)` : '',
    driverName,
    b.employeeCode,
    b.employeeName,
    b.department,
    b.pickupVendor,
    b.phone,
    b.bookedAt,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${trip.tripCode}_${trip.date}_hanh_khach.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
