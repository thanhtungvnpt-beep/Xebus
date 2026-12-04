export type VendorCode =
  | 'SEV'
  | 'HJVN'
  | 'KHV'
  | 'HSTEC'
  | 'HOJEONG'
  | 'KTECH'
  | 'DREAM TECH'
  | 'DAALL';

export type RouteId = 'ROUTE_01' | 'ROUTE_02';
export type ShiftType = 'DAY' | 'NIGHT';
export type DirectionType = 'OUTBOUND' | 'INBOUND';

export type TripStatusType =
  | 'COMPLETED'
  | 'OPERATING'
  | 'OPEN'
  | 'CLOSED'
  | 'PAUSED'
  | 'CANCELLED';

export type SidebarTab =
  | 'overview'
  | 'roadmap'
  | 'booking'
  | 'routes'
  | 'fleet'
  | 'employees'
  | 'reports'
  | 'settings';

export type RoadmapViewMode = 'roadmap' | 'list' | 'route';
export type ShiftFilterMode = 'ALL' | 'DAY' | 'NIGHT';

export interface VendorMeta {
  code: VendorCode;
  shortCode: string;
  fullName: string;
  routeId: RouteId | 'HUB';
  industrialPark: string;
}

export interface RouteConfig {
  id: RouteId;
  name: string;
  shortName: string;
  outboundStops: VendorCode[];
  inboundStops: VendorCode[];
  estimatedMinutes: number;
  distanceKm: number;
}

export interface Vehicle {
  id: string;
  code: string;
  plateNumber: string;
  model: string;
  capacity: number;
  status: 'ACTIVE' | 'MAINTENANCE';
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  licenseClass: string;
  status: 'AVAILABLE' | 'ON_DUTY';
}

export interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  vendor: VendorCode;
  department: string;
  phone: string;
}

export interface Booking {
  id: string;
  tripId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  phone: string;
  pickupVendor: VendorCode;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
}

export interface TripAuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
}

export interface Trip {
  id: string;
  tripCode: string;
  date: string; // YYYY-MM-DD
  shift: ShiftType;
  departureTime: string; // HH:mm
  routeId: RouteId;
  direction: DirectionType;
  vehicleId: string;
  driverId: string;
  status: TripStatusType;
  note?: string;
  auditLogs: TripAuditLog[];
}

export interface BootstrapPayload {
  date: string;
  routes: Record<RouteId, RouteConfig>;
  vendors: Record<VendorCode, VendorMeta>;
  vehicles: Vehicle[];
  drivers: Driver[];
  employees: Employee[];
  trips: Trip[];
  bookings: Booking[];
  serverTime: string;
}
