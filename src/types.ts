export type TabName =
  | 'home'
  | 'tarif'
  | 'aktivitas'
  | 'ulasan'
  | 'akun'
  | 'chat'
  | 'driver'
  | 'open-trip'
  | 'travel'
  | 'service-catalog';

export type OrderStatus = 'MENUNGGU DRIVER' | 'DIPICKUP' | 'SELESAI' | 'BATAL';

export type OrderStage =
  | 'WAIT'
  | 'DIAMBIL'
  | 'MENUJU LOKASI'
  | 'DALAM PERJALANAN'
  | 'SELESAI'
  | 'BATAL';

export type QrisPaymentStatus = 'unpaid' | 'buyer_claimed' | 'verified';

export type ServiceId =
  | 'Ojek Motor'
  | 'Anjem Mobil'
  | 'Travel & Carter'
  | 'Jasa Antar Makanan'
  | 'Jasa Belanja (Titip Beli)'
  | 'Servis Motor'
  | 'Service HP'
  | 'Open Trip';

export type PartnerSkill =
  | 'driver_motor'
  | 'driver_mobil'
  | 'service_motor'
  | 'service_hp'
  | 'open_trip';

export type ServiceIconName =
  | 'bike'
  | 'car'
  | 'shopping'
  | 'utensils'
  | 'wrench'
  | 'snowflake'
  | 'cpu'
  | 'plug'
  | 'smartphone'
  | 'compass';

export interface ServiceItem {
  id: ServiceId;
  label: string;
  tarifLabel: string;
  priceStart: string;
  iconBg: string;
  darkIconBg: string;
  iconName: ServiceIconName;
  category: 'ride' | 'delivery' | 'service' | 'trip';
}

export interface OpenTripRecord {
  id: string;
  title: string;
  destination: string;
  departureDate: string;
  priceRaw: number;
  quota: number;
  description: string;
  imageUrl?: string;
  partnerUid: string;
  partnerName: string;
  active: boolean;
  createdAtMs: number;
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
  paymentMethod?: 'cash' | 'qris' | 'transfer' | string;
  qrisPaymentStatus?: QrisPaymentStatus;
  qrisClaimedAtMs?: number;
  qrisVerifiedAtMs?: number;
  qrisVerifiedByUid?: string;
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
  skills?: PartnerSkill[];
  walletBalance?: number;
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
  skills?: PartnerSkill[];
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