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
  | 'Servis Motor';

export type ServiceIconName =
  | 'bike'
  | 'car'
  | 'shopping'
  | 'utensils'
  | 'wrench'
  | 'snowflake'
  | 'cpu'
  | 'plug';

export interface ServiceItem {
  id: ServiceId;
  label: string;
  tarifLabel: string;
  priceStart: string;
  iconBg: string;
  darkIconBg: string;
  iconName: ServiceIconName;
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
  isAnonymousAuthor?: boolean;
  rating: number;
  tags?: string[];
  lowRatingReasons?: string[];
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

export type DriverApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface DriverApplicationRecord {
  uid: string;
  name: string;
  email: string;
  birthDate: string;
  phone: string;
  vehicle: DriverRecord['vehicle'];
  vehicleDetail: string;
  simUrl?: string;
  stnkUrl?: string;
  status: DriverApplicationStatus;
  createdAtMs: number;
}

export type OrderChatRole = 'buyer' | 'driver' | 'admin';

export interface OrderMessageRecord {
  id: string;
  orderId: string;
  senderUid: string;
  senderRole: OrderChatRole;
  senderName: string;
  text: string;
  createdAtMs: number;
}