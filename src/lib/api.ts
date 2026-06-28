export type UserRole = 'user' | 'admin' | 'partner' | 'owner';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  partnerId?: string | null;
  vehiclePlate?: string;
}

export interface ParkingLocation {
  id: string;
  partnerId: string;
  name: string;
  address?: string;
  status: 'Tersedia' | 'Penuh';
  slots: number;
  totalSlots: number;
  occupiedSlots: number;
  distance: number;
  lat: number;
  lng: number;
  image: string;
  hourlyRate: number;
  rating: number;
  isOpen24h: boolean;
}

export interface ParkingSlot {
  id: number;
  locationId: string;
  code: string;
  zone: string;
  status: 'Kosong' | 'Terisi' | 'Dipesan' | 'Rusak';
  plateNumber?: string | null;
  checkInTime?: string | null;
}

export interface Booking {
  id: string;
  userId?: number;
  userName?: string;
  userEmail?: string;
  vehiclePlate?: string;
  locationId?: string;
  locationName: string;
  slotCode: string;
  status: string;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  estimatedAmount?: number;
  amount?: number;
  hourlyRate?: number;
  paymentMethod?: string | null;
  paymentStatus?: string;
  entryQrToken?: string;
  exitQrToken?: string;
  entryQrValue?: string;
  exitQrValue?: string;
  bookingExpiredAt?: string;
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
  lat?: number;
  lng?: number;
}

export interface Transaction {
  id: string;
  bookingId?: string | null;
  user?: string;
  userEmail?: string | null;
  partnerId?: string;
  partner?: string;
  location: string;
  slot: string;
  type: string;
  amount: number;
  status: string;
  paymentMethod?: string | null;
  timeIn: string;
  timeOut: string;
  date: string;
}


export interface MidtransDummyPayment {
  orderId: string;
  transactionId: string;
  bookingId: string;
  token: string;
  redirectUrl: string;
  amount: number;
  paymentMethod: string;
  paymentType: string;
  paymentCode: string;
  qrisPayload: string;
  expiredAt: string;
  transactionStatus: string;
  fraudStatus: string;
  merchantName: string;
  customerName?: string;
  customerEmail?: string;
}

export interface Partner {
  id: string;
  name: string;
  contact: string;
  revenue: number;
  split: number;
  slots: number;
  status: string;
}

export interface HardwareDevice {
  id: string;
  locationId: string;
  locationName: string;
  deviceName: string;
  type: string;
  status: 'Online' | 'Offline' | 'Maintenance';
  battery: number;
  signalStrength: number;
  lastPing: string;
}

export interface AdminSummary {
  totalTransactions: number;
  totalRevenue: number;
  averageTicket: number;
  totalSlots: number;
  occupiedSlots: number;
  availableSlots: number;
  density: number;
  totalHardware: number;
  onlineHardware: number;
  offlineHardware: number;
}

export interface OwnerLocationSummary {
  locationId: string;
  locationName: string;
  address?: string | null;
  partnerId: string;
  partnerName: string;
  split: number;
  image?: string | null;
  hourlyRate: number;
  rating: number;
  totalSlots: number;
  availableSlots: number;
  occupiedSlots: number;
  bookedSlots: number;
  brokenSlots: number;
  totalBookings: number;
  todayBookings: number;
  paidTransactions: number;
  totalRevenue: number;
  todayRevenue: number;
  monthRevenue: number;
  ownerShare: number;
  partnerShare: number;
}

export interface OwnerLocationDetail {
  summary: OwnerLocationSummary;
  slots: ParkingSlot[];
  transactions: Transaction[];
}

export interface GateScanResult {
  ok: boolean;
  type: 'entry' | 'exit' | 'unknown';
  message: string;
  canConfirmEntry: boolean;
  canConfirmExit: boolean;
  booking: Booking;
}

const STORAGE_USER = 'smart_parking_user';
const STORAGE_BOOKING = 'smart_parking_last_booking_id';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(data?.message || 'Gagal memproses permintaan.');
  }
  return data as T;
}

export function getCurrentUser(): User {
  const saved = localStorage.getItem(STORAGE_USER);
  if (saved) return JSON.parse(saved) as User;
  const guest: User = { id: 1, name: 'Ronan Dinar', email: 'user@gmail.com', role: 'user', phone: '081234567890', vehiclePlate: 'H 1234 RD' };
  localStorage.setItem(STORAGE_USER, JSON.stringify(guest));
  return guest;
}

export function setCurrentUser(user: User) {
  localStorage.setItem(STORAGE_USER, JSON.stringify(user));
}

export function clearCurrentUser() {
  localStorage.removeItem(STORAGE_USER);
  localStorage.removeItem(STORAGE_BOOKING);
}

export function setLastBookingId(id: string) {
  localStorage.setItem(STORAGE_BOOKING, id);
}

export function getLastBookingId() {
  return localStorage.getItem(STORAGE_BOOKING);
}

export const api = {
  login: (email: string, password: string) => request<{ user: User }>('/api/auth/login', {
    method: 'POST', body: JSON.stringify({ email, password }),
  }),
  register: (payload: { name: string; email: string; phone: string; password: string }) => request<{ user: User }>('/api/auth/register', {
    method: 'POST', body: JSON.stringify(payload),
  }),
  users: () => request<User[]>('/api/users'),
  addUser: (payload: { name: string; email: string; phone: string; password: string; role?: UserRole; vehiclePlate?: string }) => request<{ user: User }>('/api/users', {
    method: 'POST', body: JSON.stringify(payload),
  }),
  updateUser: (id: number, payload: { name: string; phone?: string; vehiclePlate?: string; role?: UserRole }) => request<{ user: User }>(`/api/users/${id}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  }),
  deleteUser: (id: number) => request<{ ok: boolean }>(`/api/users/${id}`, { method: 'DELETE' }),
  locations: () => request<ParkingLocation[]>('/api/locations'),
  location: (id: string) => request<ParkingLocation>(`/api/locations/${id}`),
  slots: (locationId: string) => request<ParkingSlot[]>(`/api/locations/${locationId}/slots`),
  updateDummySlotStatus: (payload: { deviceId?: string; locationId: string; slotCode: string; status: 'Kosong' | 'Terisi' | 'Dipesan' | 'Rusak'; battery?: number; signalStrength?: number }) => request<{ ok: boolean; message: string; deviceId?: string; locationId: string; slotCode: string; status: string; updatedAt: string }>('/api/dummy/slot-status', {
    method: 'PATCH', body: JSON.stringify(payload),
  }),
  createBooking: (payload: { userId: number; locationId: string; slotCode: string }) => request<Booking>('/api/bookings', {
    method: 'POST', body: JSON.stringify(payload),
  }),
  booking: (id: string) => request<Booking>(`/api/bookings/${id}`),
  activeBooking: (userId: number) => request<Booking | null>(`/api/bookings/active?userId=${userId}`),
  payBooking: (id: string, paymentMethod: string) => request<{ id: string; amount: number; status: string; paymentMethod: string }>(`/api/bookings/${id}/pay`, {
    method: 'POST', body: JSON.stringify({ paymentMethod }),
  }),
  createMidtransDummyPayment: (id: string, paymentMethod: string) => request<{ booking: Booking; payment: MidtransDummyPayment }>(`/api/bookings/${id}/midtrans/create`, {
    method: 'POST', body: JSON.stringify({ paymentMethod }),
  }),
  settleMidtransDummyPayment: (id: string) => request<{ booking: Booking; payment: MidtransDummyPayment }>(`/api/bookings/${id}/midtrans/settlement`, {
    method: 'POST', body: JSON.stringify({}),
  }),
  midtransDummyStatus: (id: string) => request<{ booking: Booking; payment: MidtransDummyPayment }>(`/api/bookings/${id}/midtrans/status`),
  cancelBooking: (id: string) => request<{ ok: boolean }>(`/api/bookings/${id}/cancel`, { method: 'PATCH' }),
  transactions: (params?: { userId?: number; partnerId?: string }) => {
    const search = new URLSearchParams();
    if (params?.userId) search.set('userId', String(params.userId));
    if (params?.partnerId) search.set('partnerId', params.partnerId);
    const suffix = search.toString() ? `?${search.toString()}` : '';
    return request<Transaction[]>(`/api/transactions${suffix}`);
  },
  cancelTransaction: (id: string) => request<{ ok: boolean }>(`/api/transactions/${id}/cancel`, { method: 'PATCH' }),
  adminScanBookings: () => request<Booking[]>('/api/admin/scan-bookings'),
  partnerScanBookings: () => request<Booking[]>('/api/partner/scan-bookings'),
  gateDummyScan: (payload: { bookingId?: string; qrValue?: string; type?: 'entry' | 'exit' }) => request<GateScanResult>('/api/gate/dummy-scan', {
    method: 'POST', body: JSON.stringify(payload),
  }),
  gateConfirmEntry: (bookingId: string) => request<{ ok: boolean; message: string; booking: Booking }>('/api/gate/confirm-entry', {
    method: 'POST', body: JSON.stringify({ bookingId }),
  }),
  gateConfirmExit: (bookingId: string) => request<{ ok: boolean; message: string; booking: Booking }>('/api/gate/confirm-exit', {
    method: 'POST', body: JSON.stringify({ bookingId }),
  }),
  partners: () => request<Partner[]>('/api/partners'),
  addPartner: (payload: { name: string; contact: string; split: number; slots: number; status: string }) => request<Partner>('/api/partners', {
    method: 'POST', body: JSON.stringify(payload),
  }),
  hardware: () => request<HardwareDevice[]>('/api/hardware'),
  adminSummary: () => request<AdminSummary>('/api/admin/summary'),
  ownerLocations: () => request<OwnerLocationSummary[]>('/api/owner/locations'),
  ownerLocation: (id: string) => request<OwnerLocationDetail>(`/api/owner/locations/${id}`),
  notifications: () => request<{ id: number; title: string; message: string; createdAt: string }[]>('/api/notifications'),
};

export function formatCurrency(value: number) {
  return `Rp ${Number(value || 0).toLocaleString('id-ID')}`;
}

export function shortCurrency(value: number) {
  if (value >= 1_000_000) return `Rp ${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)}M`;
  if (value >= 1_000) return `Rp ${(value / 1_000).toFixed(value % 1_000 === 0 ? 0 : 1)}k`;
  return formatCurrency(value);
}

export function minutesToDuration(minutes = 0) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h <= 0) return `${m}m`;
  return `${h}j ${m}m`;
}
