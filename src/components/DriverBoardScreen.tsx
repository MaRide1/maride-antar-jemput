import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { deleteDoc, doc, onSnapshot } from 'firebase/firestore';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  LogIn,
  MapPin,
  Menu,
  MessageSquare,
  Navigation,
  PackageCheck,
  Phone,
  Power,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Trash2,
  UserCheck,
  Wallet,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import { db } from '../lib/firebase';
import type {
  DriverApplicationRecord,
  DriverRecord,
  OrderRecord,
  OrderStage,
  PartnerSkill,
  ReviewRecord,
} from '../types';
import { OrderRouteModal } from './OrderRouteModal';

interface DriverBoardScreenProps {
  user: User | null;
  isAdmin: boolean;
  isDriver: boolean;
  isDriverSuspended: boolean;
  driverSkills: PartnerSkill[];
  orders: OrderRecord[];
  drivers: DriverRecord[];
  applications: DriverApplicationRecord[];
  unreadChatByOrderId: Record<string, number>;
  reviews?: ReviewRecord[];
  onBack: () => void;
  onSignIn: () => Promise<User | null>;
  onClaimOrder: (order: OrderRecord, driverDisplayName: string) => Promise<void>;
  onAdvanceStage: (order: OrderRecord, nextStage: OrderStage) => Promise<void>;
  onCompleteOrder: (order: OrderRecord) => Promise<void>;
  onReleaseOrder: (order: OrderRecord) => Promise<void>;
  onCancelOrder: (order: OrderRecord) => Promise<void>;
  onUpdateQuote: (order: OrderRecord, priceRaw: number) => Promise<void>;
  onSaveDriver: (driver: {
    uid: string;
    name: string;
    email: string;
    vehicle: DriverRecord['vehicle'];
    active: boolean;
    skills?: PartnerSkill[];
  }) => Promise<void>;
  onApproveApplication: (app: DriverApplicationRecord) => Promise<void>;
  onRejectApplication: (app: DriverApplicationRecord) => Promise<void>;
  onOpenChat: (order: OrderRecord) => void;
  onVerifyQris?: (order: OrderRecord) => Promise<void>;
  onToast?: (msg: string) => void;
}

type ServiceSkill = Extract<PartnerSkill, 'service_hp' | 'service_motor'>;

interface ServicePricingConfig {
  radiusKm: number;
  baseFee: number;
  zoneNote: string;
}

const SERVICE_SKILLS: ServiceSkill[] = ['service_hp', 'service_motor'];

const DEFAULT_SERVICE_CONFIG: Record<ServiceSkill, ServicePricingConfig> = {
  service_hp: {
    radiusKm: 18,
    baseFee: 10000,
    zoneNote: 'Koridor Lawang -> UM & kampus Malkot',
  },
  service_motor: {
    radiusKm: 12,
    baseFee: 15000,
    zoneNote: 'Dekat kampus Malkot (kecuali UMM; bisa diupdate admin)',
  },
};

const SKILL_LABELS: Record<PartnerSkill, string> = {
  driver_motor: 'Ojek / Jastip Motor',
  driver_mobil: 'Anjem Mobil',
  service_motor: 'Service Motor',
  service_hp: 'Service HP',
  open_trip: 'Open Trip',
};

const ALL_SKILLS: PartnerSkill[] = [
  'driver_motor',
  'driver_mobil',
  'service_motor',
  'service_hp',
  'open_trip',
];

function getRequiredSkill(serviceName: string): PartnerSkill | null {
  const s = (serviceName || '').toLowerCase();
  if (s.includes('mobil') || s.includes('car')) return 'driver_mobil';
  if (
    s.includes('service motor') ||
    s.includes('servis motor') ||
    s.includes('bengkel') ||
    s.includes('mekanik')
  ) {
    return 'service_motor';
  }
  if (
    s.includes('service hp') ||
    s.includes('servis hp') ||
    s.includes('teknisi hp') ||
    s.includes('lcd') ||
    s.includes('hp')
  ) {
    return 'service_hp';
  }
  if (s.includes('trip') || s.includes('wisata') || s.includes('bromo')) {
    return 'open_trip';
  }
  if (
    s.includes('ojek') ||
    s.includes('motor') ||
    s.includes('makanan') ||
    s.includes('belanja') ||
    s.includes('jastip') ||
    s.includes('anjem')
  ) {
    return 'driver_motor';
  }
  return null;
}

function isOrderWaitingQrisApproval(order: OrderRecord): boolean {
  return (
    (order.paymentMethod || '').toLowerCase() === 'qris' &&
    order.qrisPaymentStatus !== 'verified'
  );
}

interface MapActionLink {
  label: string;
  href: string;
}

function extractSafeHttpUrl(raw: string): string | null {
  const match = raw.match(/https?:\/\/[^\s)]+/i);
  if (!match) return null;
  try {
    const parsed = new URL(match[0]);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function buildMapsSearchUrl(queryText: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`;
}

function getOrderMapLinks(order: OrderRecord): MapActionLink[] {
  const links: MapActionLink[] = [];
  const rawMaps = (order.mapsLink || '').trim();

  if (rawMaps && !rawMaps.toLowerCase().startsWith('manual')) {
    const lines = rawMaps.split(/\r?\n/).filter(Boolean);
    lines.forEach((line, idx) => {
      const url = extractSafeHttpUrl(line);
      if (!url) return;
      const lower = line.toLowerCase();
      const label =
        lower.includes('titik 1') || lower.includes('jemput') || lower.includes('beli')
          ? 'GMaps Jemput'
          : lower.includes('titik 2') || lower.includes('tujuan') || lower.includes('antar')
          ? 'GMaps Tujuan'
          : lines.length > 1
          ? `GMaps Titik ${idx + 1}`
          : 'Buka GMaps';
      links.push({ label, href: url });
    });
  }

  if (links.length > 0) return links;

  const coordMatch = rawMaps.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (coordMatch) {
    return [
      {
        label: 'Buka GMaps',
        href: buildMapsSearchUrl(`${coordMatch[1]},${coordMatch[2]}`),
      },
    ];
  }

  const fallback: MapActionLink[] = [];
  if (order.pickupAddress && order.pickupAddress.trim() !== '-') {
    fallback.push({
      label: 'GMaps Jemput',
      href: buildMapsSearchUrl(order.pickupAddress.trim()),
    });
  }
  if (order.destination && order.destination.trim() !== '-') {
    fallback.push({
      label: 'GMaps Tujuan',
      href: buildMapsSearchUrl(order.destination.trim()),
    });
  }
  return fallback;
}

function buildOrderReceiptText(order: OrderRecord): string {
  const gross = Number(order.priceRaw) || 0;
  const adminFee = Number(order.adminFee) || Math.round(gross * 0.15);
  const driverPayout = Number(order.driverPayout) || Math.round(gross * 0.85);
  return [
    '========================================',
    '        NOTA RESMI MARIDE (SEJAK 2024)    ',
    '========================================',
    `Order ID    : #${order.orderId}`,
    `Layanan     : ${order.serviceName}`,
    `Status      : ${order.stage}`,
    `Pelanggan   : ${order.customerName} (${order.phone})`,
    `Partner     : ${order.driverName || 'Menunggu Partner'}`,
    `Jemput      : ${order.pickupAddress}`,
    `Tujuan      : ${order.destination || '-'}`,
    `Waktu       : ${order.pickupTime}`,
    `Pembayaran  : ${(order.paymentMethod || 'tunai').toUpperCase()} (${order.qrisPaymentStatus || 'standard'})`,
    '----------------------------------------',
    `Total Tarif : ${formatRupiah(gross)}`,
    `Fee Admin   : ${formatRupiah(adminFee)}`,
    `Payout Mitra: ${formatRupiah(driverPayout)}`,
    '----------------------------------------',
    order.notes ? `Catatan: ${order.notes}` : 'Catatan: -',
    'Terima kasih telah menggunakan MaRide.',
  ].join('\n');
}

const NEXT_STAGE_MAP: Partial<Record<OrderStage, { next: OrderStage; label: string }>> = {
  DIAMBIL: { next: 'MENUJU LOKASI', label: 'Menuju Jemput' },
  'MENUJU LOKASI': { next: 'DALAM PERJALANAN', label: 'Mulai Jalan' },
};

export function DriverBoardScreen({
  user,
  isAdmin,
  isDriver,
  isDriverSuspended,
  driverSkills,
  orders,
  drivers,
  applications,
  unreadChatByOrderId,
  reviews = [],
  onBack,
  onSignIn,
  onClaimOrder,
  onAdvanceStage,
  onCompleteOrder,
  onReleaseOrder,
  onCancelOrder,
  onUpdateQuote,
  onSaveDriver,
  onApproveApplication,
  onRejectApplication,
  onOpenChat,
  onVerifyQris,
  onToast,
}: DriverBoardScreenProps) {
  const [adminTab, setAdminTab] = useState<'orders' | 'drivers' | 'pricing'>('orders');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showHistoryInDrawer, setShowHistoryInDrawer] = useState(false);
  const [workActive, setWorkActive] = useState<boolean>(
    isAdmin || (isDriver && !isDriverSuspended)
  );
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, string>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  // Route Modal (jemput -> antar sesuai stage)
  const [routeOrder, setRouteOrder] = useState<OrderRecord | null>(null);

  // Receipt Modal (nota otomatis yang bisa diunduh)
  const [receiptOrder, setReceiptOrder] = useState<OrderRecord | null>(null);

  // Admin Proof Modal (dipicu dari kartu order)
  const [proofOrder, setProofOrder] = useState<OrderRecord | null>(null);
  const [proofImageUrl, setProofImageUrl] = useState<string | null>(null);
  const [proofLoading, setProofLoading] = useState(false);

  // Admin Partner Form
  const [partnerUid, setPartnerUid] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [partnerVehicle, setPartnerVehicle] = useState<DriverRecord['vehicle']>('Motor');
  const [partnerSkills, setPartnerSkills] = useState<PartnerSkill[]>(['driver_motor']);
  const [partnerActive, setPartnerActive] = useState(true);

  // Konfigurasi Harga & Radius KHUSUS Layanan Service
  const [serviceConfigs, setServiceConfigs] = useState<Record<ServiceSkill, ServicePricingConfig>>(
    DEFAULT_SERVICE_CONFIG
  );

  const currentDriverRecord = useMemo(
    () => drivers.find((d) => d.uid === user?.uid),
    [drivers, user?.uid]
  );

  const activePartnerSkills = useMemo<PartnerSkill[]>(() => {
    if (currentDriverRecord?.skills && currentDriverRecord.skills.length > 0) {
      return currentDriverRecord.skills;
    }
    return driverSkills;
  }, [currentDriverRecord?.skills, driverSkills]);

  const editableServiceSkills = useMemo<ServiceSkill[]>(() => {
    if (isAdmin) return SERVICE_SKILLS;
    return SERVICE_SKILLS.filter((sk) => activePartnerSkills.includes(sk));
  }, [isAdmin, activePartnerSkills]);

  const canManageServicePricing = useMemo(() => {
    if (isAdmin) return true;
    return isDriver && !isDriverSuspended && editableServiceSkills.length > 0;
  }, [isAdmin, isDriver, isDriverSuspended, editableServiceSkills.length]);

  useEffect(() => {
    if (!canManageServicePricing && adminTab === 'pricing') {
      setAdminTab('orders');
    }
  }, [canManageServicePricing, adminTab]);

  useEffect(() => {
    if (!user?.uid) return;
    try {
      const raw = localStorage.getItem(`maride_service_cfg_${user.uid}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Record<ServiceSkill, ServicePricingConfig>>;
      setServiceConfigs((prev) => ({
        service_hp: { ...prev.service_hp, ...parsed.service_hp },
        service_motor: { ...prev.service_motor, ...parsed.service_motor },
      }));
    } catch {
      // Abaikan error parse localStorage
    }
  }, [user?.uid]);

  useEffect(() => {
    if (!proofOrder || !isAdmin || proofOrder.source === 'local') {
      setProofImageUrl(null);
      setProofLoading(false);
      return;
    }

    setProofLoading(true);
    const ref = doc(db, 'orders', proofOrder.orderId, 'payment_proofs', 'latest');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setProofImageUrl(null);
          setProofLoading(false);
          return;
        }
        const data = snap.data() as Record<string, unknown>;
        setProofImageUrl(
          typeof data.imageDataUrl === 'string' && data.imageDataUrl.length > 0
            ? data.imageDataUrl
            : null
        );
        setProofLoading(false);
      },
      () => {
        setProofImageUrl(null);
        setProofLoading(false);
      }
    );

    return unsub;
  }, [proofOrder, isAdmin]);

  const displayName =
    currentDriverRecord?.name ||
    user?.displayName ||
    (isAdmin ? 'Admin MaRide' : 'Partner MaRide');

  const avgRating = useMemo(() => {
    if (!reviews.length) return '5.00';
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    return (sum / reviews.length).toFixed(2);
  }, [reviews]);

  const financeSummary = useMemo(() => {
    const completed = orders.filter(
      (o) => o.stage === 'SELESAI' && (isAdmin || o.driverUid === user?.uid)
    );
    const gross = completed.reduce((acc, o) => acc + (Number(o.priceRaw) || 0), 0);
    const adminFee = completed.reduce(
      (acc, o) =>
        acc + (Number(o.adminFee) || Math.round((Number(o.priceRaw) || 0) * 0.15)),
      0
    );
    const driverPayout = completed.reduce(
      (acc, o) =>
        acc + (Number(o.driverPayout) || Math.round((Number(o.priceRaw) || 0) * 0.85)),
      0
    );
    return { gross, adminFee, driverPayout, count: completed.length };
  }, [isAdmin, orders, user?.uid]);

  const historyOrders = useMemo(() => {
    if (!user) return [];
    return orders.filter(
      (o) =>
        (o.stage === 'SELESAI' || o.stage === 'BATAL') &&
        (isAdmin || o.driverUid === user.uid)
    );
  }, [orders, user, isAdmin]);

  const isWorking = isAdmin ? true : isDriver && !isDriverSuspended && workActive;

  const incomingOrders = useMemo(() => {
    if (!user) return [];
    return orders.filter((o) => {
      if (o.status === 'DIPICKUP') {
        return isAdmin || o.driverUid === user.uid;
      }
      if (o.status !== 'MENUNGGU DRIVER') return false;
      if (!isWorking && !isAdmin) return false;
      if (isAdmin) return true;
      if (isOrderWaitingQrisApproval(o)) return false;
      const req = getRequiredSkill(o.serviceName);
      if (!req) return true;
      return activePartnerSkills.includes(req);
    });
  }, [orders, user, isWorking, isAdmin, activePartnerSkills]);

  const handleToggleWork = async () => {
    if (!user || user.isAnonymous) {
      await onSignIn();
      return;
    }
    if (isAdmin) {
      setWorkActive(true);
      return;
    }
    if (!isDriver) return;
    const next = !workActive;
    setWorkActive(next);
    await onSaveDriver({
      uid: user.uid,
      name: displayName,
      email: user.email || currentDriverRecord?.email || '',
      vehicle: currentDriverRecord?.vehicle || 'Motor',
      active: next,
      skills: activePartnerSkills,
    });
  };

  const runOrderAction = async (orderId: string, fn: () => Promise<void>) => {
    setBusyOrderId(orderId);
    try {
      await fn();
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSaveServiceConfig = () => {
    if (!user?.uid || !canManageServicePricing) return;
    try {
      const payload: Partial<Record<ServiceSkill, ServicePricingConfig>> = {};
      editableServiceSkills.forEach((sk) => {
        payload[sk] = serviceConfigs[sk];
      });
      localStorage.setItem(`maride_service_cfg_${user.uid}`, JSON.stringify(payload));
      onToast?.('Harga & radius layanan service tersimpan.');
    } catch {
      onToast?.('Gagal menyimpan pengaturan service.');
    }
  };

  const handleDownloadReceipt = (order: OrderRecord) => {
    const content = buildOrderReceiptText(order);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `nota-maride-${order.orderId}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    onToast?.(`Nota #${order.orderId} berhasil diunduh.`);
  };

  const handleDeleteProof = async (order: OrderRecord) => {
    if (!isAdmin || order.source === 'local') return;
    try {
      await deleteDoc(doc(db, 'orders', order.orderId, 'payment_proofs', 'latest'));
      setProofImageUrl(null);
      onToast?.('Bukti transfer dihapus.');
    } catch {
      onToast?.('Gagal menghapus bukti transfer.');
    }
  };

  const handleSelectDriver = (d: DriverRecord) => {
    setPartnerUid(d.uid);
    setPartnerName(d.name);
    setPartnerEmail(d.email);
    setPartnerVehicle(d.vehicle);
    setPartnerActive(d.active);
    setPartnerSkills(d.skills || []);
  };

  if (!user || user.isAnonymous) {
    return (
      <div className="p-5 pb-24 max-w-xl mx-auto space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#013880] dark:text-[#EAA32A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Akun
        </button>
        <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-6 text-center space-y-3">
          <ShieldCheck className="w-10 h-10 mx-auto text-[#013880] dark:text-[#EAA32A]" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Masuk Akun Partner / Admin MaRide
          </h2>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl bg-[#013880] text-white text-xs font-bold cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Masuk Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin && !isDriver) {
    return (
      <div className="p-5 pb-24 max-w-xl mx-auto space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#013880] dark:text-[#EAA32A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Akun
        </button>
        <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-6 text-center space-y-2">
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
            Akun belum terdaftar sebagai Partner aktif MaRide
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isDriverSuspended
              ? 'Status kemitraan kamu sedang dinonaktifkan admin.'
              : 'Ajukan kemitraan di menu Akun.'}
          </p>
        </div>
      </div>
    );
  }

  const tabGridClass = isAdmin
    ? 'grid-cols-3'
    : canManageServicePricing
    ? 'grid-cols-2'
    : 'grid-cols-1';

  return (
    <div className="pb-28 lg:pb-24 min-h-dvh bg-[#f2f5fa] dark:bg-[#0f172a]">
      {/* Top Bar */}
      <div className="sticky top-0 lg:top-16 z-30 bg-white dark:bg-[#1e293b] border-b border-slate-200 dark:border-slate-800">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu"
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="w-9 h-9 rounded-full bg-[#013880] text-[#EAA32A] font-extrabold text-xs flex items-center justify-center shrink-0">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {displayName}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    isWorking ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                {isAdmin
                  ? 'Admin MaRide'
                  : isWorking
                  ? 'Status kerja aktif'
                  : 'Status kerja tidak aktif'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-current" />
              {avgRating}
            </span>
            {isAdmin && applications.length > 0 && (
              <button
                type="button"
                onClick={() => setAdminTab('drivers')}
                className="px-2.5 py-1 rounded-lg bg-[#013880] text-white text-[11px] font-extrabold cursor-pointer"
              >
                {applications.length} Pending
              </button>
            )}
          </div>
        </div>

        <div className={`grid ${tabGridClass} border-t border-slate-100 dark:border-slate-800`}>
          <button
            type="button"
            onClick={() => setAdminTab('orders')}
            className={`relative py-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
              adminTab === 'orders'
                ? 'text-[#013880] dark:text-[#EAA32A]'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Orderan ({incomingOrders.length})
            {adminTab === 'orders' && (
              <span className="absolute bottom-0 left-6 right-6 h-[3px] rounded-t-full bg-[#EAA32A]" />
            )}
          </button>

          {canManageServicePricing && (
            <button
              type="button"
              onClick={() => setAdminTab('pricing')}
              className={`relative py-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
                adminTab === 'pricing'
                  ? 'text-[#013880] dark:text-[#EAA32A]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Harga &amp; Radius Service
              {adminTab === 'pricing' && (
                <span className="absolute bottom-0 left-6 right-6 h-[3px] rounded-t-full bg-[#EAA32A]" />
              )}
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setAdminTab('drivers')}
              className={`relative py-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
                adminTab === 'drivers'
                  ? 'text-[#013880] dark:text-[#EAA32A]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Driver ({drivers.length})
              {adminTab === 'drivers' && (
                <span className="absolute bottom-0 left-6 right-6 h-[3px] rounded-t-full bg-[#EAA32A]" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Konten Utama */}
      {isAdmin && adminTab === 'drivers' ? (
        <div className="p-4 sm:p-5 max-w-4xl mx-auto space-y-4">
          {applications.length > 0 && (
            <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
                Pengajuan Driver Pending ({applications.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {applications.map((app) => (
                  <div
                    key={app.uid}
                    className="rounded-xl bg-white dark:bg-[#1e293b] border border-amber-200/80 dark:border-amber-800/60 p-3 space-y-2 text-xs"
                  >
                    <div className="font-bold text-slate-900 dark:text-white">
                      {app.name} · {app.vehicle}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {app.email || app.uid}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void onApproveApplication(app)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void onRejectApplication(app)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Tolak
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A]">
                  Tambah / Edit Driver
                </h2>
                {partnerUid && (
                  <button
                    type="button"
                    onClick={() => {
                      setPartnerUid('');
                      setPartnerName('');
                      setPartnerEmail('');
                      setPartnerVehicle('Motor');
                      setPartnerSkills(['driver_motor']);
                      setPartnerActive(true);
                    }}
                    className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <input
                type="text"
                value={partnerUid}
                onChange={(e) => setPartnerUid(e.target.value)}
                placeholder="UID Firebase Partner"
                className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="Nama Partner"
                className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-xs"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="email"
                  value={partnerEmail}
                  onChange={(e) => setPartnerEmail(e.target.value)}
                  placeholder="Email Google Partner"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-xs"
                />
                <select
                  value={partnerVehicle}
                  onChange={(e) =>
                    setPartnerVehicle(e.target.value as DriverRecord['vehicle'])
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="Motor">Motor</option>
                  <option value="Mobil">Mobil</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Skill Layanan
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_SKILLS.map((sk) => {
                    const checked = partnerSkills.includes(sk);
                    return (
                      <button
                        key={sk}
                        type="button"
                        onClick={() =>
                          setPartnerSkills((prev) =>
                            checked ? prev.filter((x) => x !== sk) : [...prev, sk]
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          checked
                            ? 'bg-[#013880] text-white border-[#013880]'
                            : 'bg-slate-50 dark:bg-[#0f172a] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {SKILL_LABELS[sk]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={partnerActive}
                  onChange={(e) => setPartnerActive(e.target.checked)}
                />
                Aktifkan Partner
              </label>

              <button
                type="button"
                onClick={() => {
                  if (!partnerUid.trim() || !partnerName.trim()) return;
                  void onSaveDriver({
                    uid: partnerUid.trim(),
                    name: partnerName.trim(),
                    email: partnerEmail.trim(),
                    vehicle: partnerVehicle,
                    active: partnerActive,
                    skills: partnerSkills,
                  });
                }}
                className="w-full min-h-[42px] rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="w-4 h-4" /> Simpan Partner
              </button>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] inline-flex items-center gap-1.5">
                  <Wrench className="w-4 h-4" /> Driver Terdaftar ({drivers.length})
                </h2>
                <span className="text-[11px] text-slate-400">Klik untuk edit</span>
              </div>

              {drivers.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Belum ada driver terdaftar.
                </p>
              ) : (
                <div className="space-y-2">
                  {drivers.map((d) => (
                    <div
                      key={d.uid}
                      className="rounded-xl bg-[#f8fafc] dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 p-3 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectDriver(d)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {d.name} ·{' '}
                          <span className="font-semibold text-slate-500">
                            {d.vehicle}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {(d.skills || []).map((s) => SKILL_LABELS[s]).join(', ') ||
                            'Semua umum'}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void onSaveDriver({
                            uid: d.uid,
                            name: d.name,
                            email: d.email,
                            vehicle: d.vehicle,
                            active: !d.active,
                            skills: d.skills || [],
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                          d.active
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {d.active ? 'Aktif' : 'Off'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : adminTab === 'pricing' && canManageServicePricing ? (
        <div className="p-4 sm:p-5 max-w-4xl mx-auto space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#013880] dark:text-[#EAA32A]" />
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Harga &amp; Radius Khusus Layanan Service
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Hanya untuk partner dengan keahlian Service HP / Servis Motor aktif (dan admin).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSaveServiceConfig}
                className="h-9 px-4 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-extrabold cursor-pointer"
              >
                Simpan Konfigurasi
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {editableServiceSkills.map((sk) => {
                const cfg = serviceConfigs[sk];
                return (
                  <div
                    key={sk}
                    className="rounded-xl bg-[#f8fafc] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 text-xs"
                  >
                    <div className="font-extrabold text-[#013880] dark:text-[#EAA32A]">
                      {SKILL_LABELS[sk]}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Radius (km)
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={cfg.radiusKm}
                          onChange={(e) =>
                            setServiceConfigs((prev) => ({
                              ...prev,
                              [sk]: {
                                ...prev[sk],
                                radiusKm: Math.max(1, Number(e.target.value) || 1),
                              },
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Tarif Dasar (Rp)
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={cfg.baseFee}
                          onChange={(e) =>
                            setServiceConfigs((prev) => ({
                              ...prev,
                              [sk]: {
                                ...prev[sk],
                                baseFee: Math.max(0, Number(e.target.value) || 0),
                              },
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 tabular-nums"
                        />
                      </label>
                    </div>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Catatan Zona / Area
                      </span>
                      <input
                        type="text"
                        value={cfg.zoneNote}
                        onChange={(e) =>
                          setServiceConfigs((prev) => ({
                            ...prev,
                            [sk]: { ...prev[sk], zoneNote: e.target.value },
                          }))
                        }
                        className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 max-w-4xl mx-auto space-y-3">
          <div className="flex items-center justify-between px-1">
            <h1 className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A]">
              Orderan Masuk
            </h1>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
              {incomingOrders.length} order
            </span>
          </div>

          {!isWorking && !isAdmin ? (
            <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-8 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] mx-auto flex items-center justify-center">
                <Power className="w-6 h-6" />
              </div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Status kerja tidak aktif
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tekan <strong>Mulai Bekerja</strong> di bawah untuk melihat orderan yang masuk.
              </p>
            </div>
          ) : incomingOrders.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Belum ada orderan masuk saat ini.
            </div>
          ) : (
            incomingOrders.map((order) => {
              const unread = unreadChatByOrderId[order.orderId] || 0;
              const nextStage = NEXT_STAGE_MAP[order.stage];
              const busy = busyOrderId === order.orderId;
              const quoteVal = quoteDrafts[order.orderId] ?? String(order.priceRaw || '');
              const waitingQris = isOrderWaitingQrisApproval(order);
              const mapLinks = getOrderMapLinks(order);

              return (
                <div
                  key={order.orderId}
                  className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-4 space-y-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-extrabold text-[#013880] dark:text-[#EAA32A]">
                          {order.serviceName}
                        </span>
                        <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                          #{order.orderId}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                        {order.customerName} ·{' '}
                        <a
                          href={`tel:${order.phone}`}
                          className="inline-flex items-center gap-0.5 text-[#013880] dark:text-[#EAA32A] underline"
                        >
                          <Phone className="w-3 h-3" /> {order.phone}
                        </a>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {order.estimatedPrice}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {order.stage}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#f8fafc] dark:bg-[#0f172a] p-3 text-xs space-y-1.5 text-slate-700 dark:text-slate-200">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{order.pickupAddress}</span>
                    </div>
                    {order.destination && order.destination !== '-' && (
                      <div className="flex items-start gap-1.5">
                        <Navigation className="w-3.5 h-3.5 text-[#013880] dark:text-[#EAA32A] shrink-0 mt-0.5" />
                        <span>{order.destination}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setRouteOrder(order)}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#013880] text-white text-[11px] font-extrabold cursor-pointer hover:bg-[#00214d] transition-colors"
                      >
                        <Navigation className="w-3 h-3" />
                        {order.stage === 'DALAM PERJALANAN' ? 'Rute Antar' : 'Rute Jemput'}
                      </button>
                      {mapLinks.map((link) => (
                        <a
                          key={`${order.orderId}-${link.label}`}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#eaf1fa] dark:bg-[#1e293b] border border-[#013880]/25 dark:border-[#EAA32A]/40 text-[#013880] dark:text-[#EAA32A] text-[11px] font-extrabold hover:bg-[#dce8f7] dark:hover:bg-slate-800 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {link.label}
                        </a>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <Clock className="w-3 h-3" /> {order.pickupTime}
                      {order.distanceKm > 0 ? ` · ${order.distanceKm} km` : ''}
                    </div>
                    {order.notes && (
                      <p className="text-[11px] whitespace-pre-line text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                        {order.notes}
                      </p>
                    )}
                  </div>

                  {/* Panel Bukti TF & Verifikasi QRIS tepat di lokasi kotak kuning */}
                  {isAdmin && waitingQris && (
                    <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        QRIS belum terverifikasi
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setProofOrder(order)}
                          className="h-8 px-3 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Lihat Bukti TF
                        </button>
                        {onVerifyQris && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void runOrderAction(order.orderId, () =>
                                onVerifyQris(order)
                              )
                            }
                            className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verifikasi QRIS
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {isAdmin && order.stage !== 'SELESAI' && order.stage !== 'BATAL' && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={quoteVal}
                        onChange={(e) =>
                          setQuoteDrafts((prev) => ({
                            ...prev,
                            [order.orderId]: e.target.value,
                          }))
                        }
                        placeholder="Set tarif (Rp)"
                        className="flex-1 h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const raw = Number(quoteVal);
                          if (raw > 0) {
                            void runOrderAction(order.orderId, () =>
                              onUpdateQuote(order, raw)
                            );
                          }
                        }}
                        className="h-9 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        Update Tarif
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {order.status === 'MENUNGGU DRIVER' && (
                      <button
                        type="button"
                        disabled={busy || waitingQris}
                        onClick={() =>
                          void runOrderAction(order.orderId, () =>
                            onClaimOrder(order, displayName)
                          )
                        }
                        className="min-h-[38px] px-4 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {waitingQris ? 'Menunggu Validasi QRIS' : 'Ambil Order'}
                      </button>
                    )}

                    {order.status === 'DIPICKUP' && nextStage && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runOrderAction(order.orderId, async () => {
                            await onAdvanceStage(order, nextStage.next);
                            setRouteOrder({ ...order, stage: nextStage.next });
                          })
                        }
                        className="min-h-[38px] px-4 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        {nextStage.label}
                      </button>
                    )}

                    {order.status === 'DIPICKUP' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runOrderAction(order.orderId, () =>
                            onCompleteOrder(order)
                          )
                        }
                        className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <PackageCheck className="w-3.5 h-3.5" /> Selesaikan
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenChat(order)}
                      className="relative min-h-[38px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Chat
                      {unread > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#EAA32A] text-slate-950 text-[10px] font-extrabold tabular-nums">
                          {unread}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setReceiptOrder(order)}
                      className="min-h-[38px] px-3 rounded-xl border border-[#013880]/30 dark:border-[#EAA32A]/40 text-xs font-bold text-[#013880] dark:text-[#EAA32A] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" /> Nota
                    </button>

                    {order.status === 'DIPICKUP' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runOrderAction(order.orderId, () =>
                            onReleaseOrder(order)
                          )
                        }
                        className="min-h-[38px] px-3 rounded-xl border border-amber-300 text-amber-700 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Lepas
                      </button>
                    )}

                    {isAdmin && order.stage !== 'SELESAI' && order.stage !== 'BATAL' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runOrderAction(order.orderId, () =>
                            onCancelOrder(order)
                          )
                        }
                        className="min-h-[38px] px-3 rounded-xl border border-rose-300 text-rose-600 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Batal
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal Rute Dalam App (Jemput -> Antar) */}
      <OrderRouteModal
        open={Boolean(routeOrder)}
        order={routeOrder}
        onClose={() => setRouteOrder(null)}
      />

      {/* Modal Nota Otomatis MaRide */}
      {receiptOrder && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/75 flex items-center justify-center p-4"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                Nota Otomatis MaRide · #{receiptOrder.orderId}
              </div>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                aria-label="Tutup nota"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <pre className="rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3 text-[11px] font-mono whitespace-pre-wrap text-slate-700 dark:text-slate-200 max-h-80 overflow-y-auto">
              {buildOrderReceiptText(receiptOrder)}
            </pre>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Cetak / PDF
              </button>
              <button
                type="button"
                onClick={() => handleDownloadReceipt(receiptOrder)}
                className="h-9 px-4 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Unduh Nota
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Bukti TF Privat (Admin) */}
      {isAdmin && proofOrder && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/75 flex items-center justify-center p-4"
          onClick={() => setProofOrder(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                Bukti Transfer QRIS · #{proofOrder.orderId}
              </div>
              <button
                type="button"
                onClick={() => setProofOrder(null)}
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                aria-label="Tutup bukti transfer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3 min-h-[220px] flex items-center justify-center">
              {proofLoading ? (
                <span className="text-xs text-slate-500">Memuat bukti...</span>
              ) : proofImageUrl ? (
                <img
                  src={proofImageUrl}
                  alt="Bukti transfer QRIS"
                  className="max-h-72 w-auto rounded-lg object-contain"
                />
              ) : (
                <span className="text-xs text-slate-500">
                  Belum ada bukti transfer tersimpan.
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              {proofImageUrl && (
                <button
                  type="button"
                  onClick={() => void handleDeleteProof(proofOrder)}
                  className="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus Bukti
                </button>
              )}
              {onVerifyQris && isOrderWaitingQrisApproval(proofOrder) && (
                <button
                  type="button"
                  onClick={() => {
                    const target = proofOrder;
                    setProofOrder(null);
                    void runOrderAction(target.orderId, () => onVerifyQris(target));
                  }}
                  className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  Verifikasi &amp; Hapus Bukti
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="fixed bottom-16 lg:bottom-0 left-0 right-0 z-30 px-4 py-2.5 bg-white/95 dark:bg-[#1e293b]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
            {isAdmin
              ? `Fee 15%: ${formatRupiah(financeSummary.adminFee)} · Selesai: ${financeSummary.count}`
              : `Payout 85%: ${formatRupiah(financeSummary.driverPayout)} · Selesai: ${financeSummary.count}`}
          </div>
          <button
            type="button"
            onClick={() => void handleToggleWork()}
            className={`min-h-[42px] px-5 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer transition-colors ${
              isWorking
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-[#013880] hover:bg-[#00214d] text-white'
            }`}
          >
            <Power className="w-4 h-4" />
            {isAdmin ? 'Admin Aktif' : isWorking ? 'Nonaktifkan' : 'Mulai Bekerja'}
          </button>
        </div>
      </div>

      {/* Drawer Menu */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-80 max-w-[85vw] bg-white dark:bg-[#1e293b] h-full overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {displayName}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAdmin ? 'Admin MaRide' : 'Mitra Partner MaRide'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#f8fafc] dark:bg-[#0f172a] border border-slate-200/70 dark:border-slate-800 p-3.5 text-xs space-y-2">
              <div className="flex items-center gap-1.5 font-extrabold text-[#013880] dark:text-[#EAA32A]">
                <Wallet className="w-3.5 h-3.5" /> Rekap Saldo &amp; Komisi
              </div>
              <div className="space-y-1 text-[11px] tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    {isAdmin ? 'Payout Driver (85%)' : 'Payout Kamu (85%)'}
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {formatRupiah(financeSummary.driverPayout)}
                  </span>
                </div>
                {isAdmin && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      Fee Admin (15%)
                    </span>
                    <span className="font-bold text-[#013880] dark:text-[#EAA32A]">
                      {formatRupiah(financeSummary.adminFee)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Order selesai</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {financeSummary.count}
                  </span>
                </div>
              </div>
            </div>

            {!isAdmin && activePartnerSkills.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-500">Skill Aktif</div>
                <div className="flex flex-wrap gap-1.5">
                  {activePartnerSkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2.5 py-1 rounded-lg bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] text-[11px] font-bold"
                    >
                      {SKILL_LABELS[sk]}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowHistoryInDrawer((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <span>Riwayat Pesanan ({historyOrders.length})</span>
              <ChevronRight
                className={`w-4 h-4 transition-transform ${
                  showHistoryInDrawer ? 'rotate-90' : ''
                }`}
              />
            </button>

            {showHistoryInDrawer && (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {historyOrders.length === 0 ? (
                  <p className="text-[11px] text-slate-500 px-2">Belum ada riwayat.</p>
                ) : (
                  historyOrders.slice(0, 15).map((item) => (
                    <div
                      key={item.orderId}
                      className="rounded-xl bg-[#f8fafc] dark:bg-[#0f172a] border border-slate-200/70 dark:border-slate-800 px-3 py-2 text-[11px] space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="truncate">{item.serviceName}</span>
                        <span className="tabular-nums">{item.estimatedPrice}</span>
                      </div>
                      <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                        <span>
                          #{item.orderId} · {item.stage}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerOpen(false);
                            setReceiptOrder(item);
                          }}
                          className="text-[#013880] dark:text-[#EAA32A] font-bold hover:underline cursor-pointer"
                        >
                          Nota
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setAdminTab('drivers');
                  setDrawerOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-[#013880] dark:text-[#EAA32A] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span>Buka Kelola Driver</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onBack();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <span>Kembali ke Akun</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}