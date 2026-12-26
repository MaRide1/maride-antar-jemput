export type TabName = 'home' | 'tarif' | 'aktivitas' | 'ulasan' | 'akun' | 'chat' | 'driver';

export type OrderStatus = 'MENUNGGU DRIVER' | 'DIPICKUP' | 'SELESAI' | 'BATAL';

export type OrderStage =
  | 'WAIT'
  | 'DIAMBIL'
  | 'MENUJU LOKASI'
  | 'DALAM PERJALANAN'
  | 'SELESAI'
  | 'BATAL';

export type ServiceId =
  | 'Ojek Motor'
  | 'Anjem Mobil'
  | 'Jasa Antar Makanan'
  | 'Jasa Belanja (Titip Beli)'
  | 'Servis AC'
  | 'Servis Motor'
  | 'Remap ECU'
  | 'Scan Injeksi Honda';

export interface ServiceItem {
  id: ServiceId;
  label: string;
  tarifLabel: string;
  priceStart: string;
  iconBg: string;
  darkIconBg: string;
  iconName: 'bike' | 'car' | 'utensils' | 'shopping' | 'snowflake' | 'wrench' | 'cpu' | 'plug';
  category: 'ride' | 'delivery' | 'service';
}

export interface Coords {
  lat: number | null;
  lng: number | null;
}

export interface GeoSuggestion {
  place_id: number;
  name?: string;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    road?: string;
    suburb?: string;
    neighbourhood?: string;
    village?: string;
    city_district?: string;
    city?: string;
    town?: string;
  };
}

export interface OrderRecord {
  orderId: string;
  ownerUid: string;
  customerName: string;
  phone: string;
  sosmed: string;
  serviceName: string;
  pickupAddress: string;
  destination: string;
  pickupTime: string;
  distanceKm: number;
  mapsLink: string;
  notes: string;
  estimatedPrice: string;
  priceRaw: number;
  adminFee: number;
  driverPayout: number;
  status: OrderStatus;
  stage: OrderStage;
  driverUid: string;
  driverName: string;
  completedAt: string;
  createdAtMs: number;
  source?: 'cloud' | 'local';
}

export interface ReviewRecord {
  id: string;
  authorUid: string;
  authorName: string;
  rating: number;
  comment: string;
  orderId: string;
  serviceName: string;
  createdAtMs: number;
}

export interface DriverRecord {
  uid: string;
  name: string;
  email: string;
  vehicle: 'Motor' | 'Mobil' | 'Motor & Mobil' | 'Teknisi';
  active: boolean;
  createdAtMs: number;
}
