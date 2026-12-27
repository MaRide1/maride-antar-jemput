import type { ServiceItem } from '../types';

export const ADMIN_EMAIL = 'agusnurhidayatpurwaadji@gmail.com';
export const ADMIN_EMAILS = [
  'agusnurhidayatpurwaadji@gmail.com',
  'halomaride@gmail.com',
];
export const isAdminEmail = (email?: string | null): boolean => {
  return Boolean(email && ADMIN_EMAILS.includes(email.toLowerCase()));
};
export const DRIVER_SHEET_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbxUwxBgR2WaOBAaJm2zuih2XSaJ8X4TXozUMkTkZ9qBJWKgzKtCDR_FwEtiND5v7WwVJw/exec';
export const WA_ADMIN_1: string = '6289523819011';
export const WA_ADMIN_2: string = '';

export const DEFAULT_LAT = -7.95249; // Area Kampus Malang (UB / Ketawanggede)
export const DEFAULT_LNG = 112.61389;

export const SERVICES: ServiceItem[] = [
  {
    id: 'Ojek Motor',
    label: 'Antar Jemput Motor',
    tarifLabel: 'Antar Jemput Motor',
    priceStart: 'Mulai Rp 8.000',
    iconBg: '#eaf1fa',
    darkIconBg: '#172554',
    iconName: 'bike',
    category: 'ride',
  },
  {
    id: 'Anjem Mobil',
    label: 'Antar Jemput Mobil',
    tarifLabel: 'Antar Jemput Mobil',
    priceStart: 'Mulai Rp 16.000',
    iconBg: '#e0f2fe',
    darkIconBg: '#0c4a6e',
    iconName: 'car',
    category: 'ride',
  },
  {
    id: 'Jasa Antar Makanan',
    label: 'Antar Makanan',
    tarifLabel: 'Antar Makanan',
    priceStart: 'Mulai Rp 8.000',
    iconBg: '#f3e8ff',
    darkIconBg: '#3b0764',
    iconName: 'utensils',
    category: 'delivery',
  },
  {
    id: 'Jasa Belanja (Titip Beli)',
    label: 'Jastip',
    tarifLabel: 'Jastip (Titip Beli)',
    priceStart: 'Mulai Rp 8.000',
    iconBg: '#fef9c3',
    darkIconBg: '#422006',
    iconName: 'shopping',
    category: 'delivery',
  },
  {
    id: 'Servis Motor',
    label: 'Servis Motor',
    tarifLabel: 'Servis Motor Rutin',
    priceStart: 'Mulai Rp 15.000',
    iconBg: '#fef3c7',
    darkIconBg: '#451a03',
    iconName: 'wrench',
    category: 'service',
  },
  {
    id: 'Service HP',
    label: 'Service HP',
    tarifLabel: 'Perbaikan & Cek HP',
    priceStart: 'Menyesuaikan Mitra',
    iconBg: '#dcfce7',
    darkIconBg: '#052e16',
    iconName: 'smartphone',
    category: 'service',
  },
  {
    id: 'Open Trip',
    label: 'Open Trip',
    tarifLabel: 'Paket Wisata & Trip',
    priceStart: 'Lihat Menu Trip',
    iconBg: '#ffedd5',
    darkIconBg: '#431407',
    iconName: 'compass',
    category: 'trip',
  },
];

export const FAVORITE_LOCATIONS = [
  'UB Malang',
  'UM Malang',
  'Polinema',
  'UIN Malang',
  'Stasiun Kotabaru',
  'Suhat',
  'Dinoyo',
  'Sigura-gura',
];

export const SHOP_CHIPS: { name: string; info: string; short: string }[] = [
  { name: 'Mie Gacoan Soekarno-Hatta', info: 'Buka 24 Jam', short: 'Gacoan Suhat' },
  { name: 'MCD Kayutangan', info: 'Buka 24 Jam', short: 'MCD Kayutangan' },
  { name: 'Malang Town Square (Matos)', info: 'Tutup 22.00 WIB', short: 'Matos' },
  { name: 'Mall Olympic Garden (MOG)', info: 'Tutup 22.00 WIB', short: 'MOG' },
  { name: 'Transmart MX Mall', info: 'Tutup 22.00 WIB', short: 'Transmart MX' },
  { name: 'Dinoyo City Mall', info: 'Tutup 22.00 WIB', short: 'Dinoyo Mall' },
  { name: 'Fotocopy Sumbersari', info: 'Toko ATK/Print', short: 'FC Sumbersari' },
  { name: 'Fotocopy Kerto', info: 'Toko ATK/Print', short: 'FC Kerto' },
  { name: 'Kopi Kenangan Suhat', info: 'Minuman', short: 'Kopi Kenangan' },
  { name: 'Mixue Sumbersari', info: 'Es Krim & Teh', short: 'Mixue Sumbersari' },
];

export const HOW_IT_WORKS = [
  {
    title: 'Pilih layanan',
    desc: 'Ketuk salah satu ikon layanan di Beranda.',
  },
  {
    title: 'Isi lokasi',
    desc: 'Tulis titik jemput & tujuan, atau tandai langsung di peta.',
  },
  {
    title: 'Kirim ke admin',
    desc: 'Pesanan tersimpan dan bisa langsung diteruskan ke WhatsApp admin.',
  },
  {
    title: 'Driver menuju lokasimu',
    desc: 'Driver yang mengambil order akan datang menjemput.',
  },
  {
    title: 'Kasih ulasan',
    desc: 'Sampai tujuan? Ceritakan pengalamanmu untuk membantu kami.',
  },
];

export const isOnSiteService = (serviceName: string): boolean => {
  return serviceName.includes('Servis') || serviceName.includes('Service');
};

export const isShoppingService = (serviceName: string): boolean => {
  return (
    serviceName.includes('Makanan') ||
    serviceName.includes('Belanja') ||
    serviceName.includes('Titip')
  );
};

export const isRideService = (serviceName: string): boolean => {
  return serviceName === 'Ojek Motor' || serviceName === 'Anjem Mobil';
};

export const isTripService = (serviceName: string): boolean => {
  return serviceName === 'Open Trip';
};

export const calculatePrice = (serviceName: string, distanceKm: number): number => {
  if (isOnSiteService(serviceName) || isTripService(serviceName)) return 0;
  if (!distanceKm || distanceKm <= 0) return 0;
  if (serviceName.includes('Mobil')) {
    const mobilPrice = Math.round(distanceKm * 16000);
    return mobilPrice < 16000 ? 16000 : mobilPrice;
  }
  const motorPrice = Math.round(distanceKm * 3000);
  return motorPrice < 8000 ? 8000 : motorPrice;
};

export const formatRupiah = (amount: number): string => {
  if (!amount || amount <= 0) return 'Menyesuaikan Admin';
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
};

export const generateOrderId = (): string => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(2);
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MARIDE-${yy}${mm}${dd}-${rand}`;
};

export const buildWhatsAppOrderText = (params: {
  orderId: string;
  customerName: string;
  phone: string;
  sosmed: string;
  serviceName: string;
  pickupAddress: string;
  destination: string;
  mapsLink: string;
  pickupTime: string;
  notes: string;
  estimatedPrice: string;
}): string => {
  return (
    `*PESANAN BARU - ${params.orderId}*\n\n` +
    `Pemesan: ${params.customerName}\n` +
    `WA: ${params.phone}\n` +
    `IG/TT: ${params.sosmed || '-'}\n` +
    `Layanan: ${params.serviceName}\n` +
    `Lokasi Jemput/Beli: ${params.pickupAddress}\n` +
    `Tujuan Antar: ${params.destination || '-'}\n` +
    `Maps:\n${params.mapsLink}\n` +
    `Waktu: ${params.pickupTime}\n` +
    `Notes / Detail:\n${params.notes || '-'}\n\n` +
    `*Estimasi Total: ${params.estimatedPrice}*\n\n` +
    `Mohon konfirmasi ketersediaan driver ya admin. Terima kasih!`
  );
};