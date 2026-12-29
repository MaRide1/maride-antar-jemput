import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  LogIn,
  MapPin,
  Menu,
  MessageSquare,
  Navigation,
  PackageCheck,
  Phone,
  Power,
  QrCode,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserCheck,
  Wallet,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import type {
  DriverApplicationRecord,
  DriverRecord,
  OrderRecord,
  OrderStage,
  PartnerSkill,
  ReviewRecord,
} from '../types';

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
}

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

const NEXT_STAGE_MAP: Partial<Record<OrderStage, { next: OrderStage; label: string }>> = {
  DIAMBIL: { next: 'MENUJU LOKASI', label: 'Menuju Jemput' },
  'MENUJU LOKASI': { next: 'DALAM PERJALANAN', label: 'Mulai Jalan / Kerjakan' },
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
}: DriverBoardScreenProps) {
  const [mainTab, setMainTab] = useState<'orders' | 'heatmap'>('orders');
  const [orderFilter, setOrderFilter] = useState<'waiting' | 'mine' | 'history'>('waiting');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [workActive, setWorkActive] = useState<boolean>(isAdmin || (isDriver && !isDriverSuspended));
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, string>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  // Admin Partner Form
  const [partnerUid, setPartnerUid] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [partnerVehicle, setPartnerVehicle] = useState<DriverRecord['vehicle']>('Motor');
  const [partnerSkills, setPartnerSkills] = useState<PartnerSkill[]>(['driver_motor']);
  const [partnerActive, setPartnerActive] = useState(true);

  const currentDriverRecord = useMemo(
    () => drivers.find((d) => d.uid === user?.uid),
    [drivers, user?.uid]
  );

  const displayName =
    currentDriverRecord?.name ||
    user?.displayName ||
    (isAdmin ? 'Admin MaRide' : 'Partner MaRide');

  const avgRating = useMemo(() => {
    if (!reviews.length) return '5.00';
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    return (sum / reviews.length).toFixed(2);
  }, [reviews]);

  const myCompletedOrders = useMemo(() => {
    if (!user) return [];
    return orders.filter(
      (o) => o.stage === 'SELESAI' && (isAdmin || o.driverUid === user.uid)
    );
  }, [orders, user, isAdmin]);

  const completionRate = useMemo(() => {
    if (!user) return '0.0%';
    const mine = orders.filter((o) => isAdmin || o.driverUid === user.uid);
    if (!mine.length) return '100%';
    const done = mine.filter((o) => o.stage === 'SELESAI').length;
    return `${((done / mine.length) * 100).toFixed(0)}%`;
  }, [orders, user, isAdmin]);

  const financeSummary = useMemo(() => {
    const source = isAdmin ? orders.filter((o) => o.stage === 'SELESAI') : myCompletedOrders;
    const gross = source.reduce((acc, o) => acc + (Number(o.priceRaw) || 0), 0);
    const adminFee = source.reduce(
      (acc, o) => acc + (Number(o.adminFee) || Math.round((Number(o.priceRaw) || 0) * 0.15)),
      0
    );
    const driverPayout = source.reduce(
      (acc, o) =>
        acc + (Number(o.driverPayout) || Math.round((Number(o.priceRaw) || 0) * 0.85)),
      0
    );
    return { gross, adminFee, driverPayout, count: source.length };
  }, [isAdmin, orders, myCompletedOrders]);

  const isWorking = isAdmin ? true : isDriver && !isDriverSuspended && workActive;

  const filteredOrders = useMemo(() => {
    if (!user) return [];
    if (orderFilter === 'waiting') {
      if (!isWorking && !isAdmin) return [];
      return orders.filter((o) => {
        if (o.status !== 'MENUNGGU DRIVER') return false;
        if (isAdmin) return true;
        const req = getRequiredSkill(o.serviceName);
        if (!req) return true;
        return driverSkills.includes(req);
      });
    }
    if (orderFilter === 'mine') {
      return orders.filter(
        (o) =>
          o.status === 'DIPICKUP' &&
          (isAdmin || o.driverUid === user.uid)
      );
    }
    return orders.filter(
      (o) =>
        (o.stage === 'SELESAI' || o.stage === 'BATAL') &&
        (isAdmin || o.driverUid === user.uid)
    );
  }, [orders, user, orderFilter, isWorking, isAdmin, driverSkills]);

  const heatmapSpots = useMemo(() => {
    const map = new Map<string, { label: string; count: number; totalFee: number }>();
    orders.forEach((o) => {
      const key = (o.pickupAddress || 'Area Malang').split(',')[0].trim().slice(0, 36) || 'Area Malang';
      const prev = map.get(key) || { label: key, count: 0, totalFee: 0 };
      prev.count += 1;
      prev.totalFee += Number(o.priceRaw) || 0;
      map.set(key, prev);
    });
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [orders]);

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
      skills: driverSkills,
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
            Masuk Akun Partner / Admin
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gunakan akun Google terdaftar untuk membuka papan order, heatmap, dan rekap komisi.
          </p>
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
            Akun belum terdaftar sebagai Partner aktif
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isDriverSuspended
              ? 'Status kemitraan kamu sedang dinonaktifkan admin.'
              : 'Ajukan kemitraan di menu Akun atau hubungi Admin MaRide.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-28 lg:pb-24 min-h-dvh bg-[#f2f5fa] dark:bg-[#0f172a]">
      {/* Top Partner App Bar */}
      <div className="sticky top-0 lg:top-16 z-30 bg-white dark:bg-[#1e293b] border-b border-slate-200 dark:border-slate-800">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu partner"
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
              <div className="flex items-center gap-1.5 text-[11px]">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    isWorking ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                <span className="text-slate-500 dark:text-slate-400 truncate">
                  {isAdmin
                    ? 'Mode Admin Aktif'
                    : isWorking
                    ? 'Status kerja aktif'
                    : 'Status kerja tidak aktif'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-current" />
              {avgRating}
            </div>
            <div className="hidden sm:flex px-2.5 py-1 rounded-lg bg-[#eaf1fa] dark:bg-[#0f172a] text-[11px] font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
              {completionRate}
            </div>
          </div>
        </div>

        {/* Main Segmented Tabs (Heatmap / Daftar Pesanan) */}
        <div className="grid grid-cols-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setMainTab('heatmap')}
            className={`relative py-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
              mainTab === 'heatmap'
                ? 'text-[#013880] dark:text-[#EAA32A]'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Heatmap
            {mainTab === 'heatmap' && (
              <span className="absolute bottom-0 left-6 right-6 h-[3px] rounded-t-full bg-[#EAA32A]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMainTab('orders')}
            className={`relative py-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
              mainTab === 'orders'
                ? 'text-[#013880] dark:text-[#EAA32A]'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Daftar Pesanan
            {mainTab === 'orders' && (
              <span className="absolute bottom-0 left-6 right-6 h-[3px] rounded-t-full bg-[#EAA32A]" />
            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5 max-w-4xl mx-auto space-y-4">
        {/* Skill Pills for Partner */}
        {!isAdmin && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
              Skill aktif:
            </span>
            {driverSkills.length ? (
              driverSkills.map((sk) => (
                <span
                  key={sk}
                  className="px-2.5 py-0.5 rounded-full bg-[#eaf1fa] dark:bg-[#1e293b] text-[#013880] dark:text-[#EAA32A] text-[11px] font-bold"
                >
                  {SKILL_LABELS[sk]}
                </span>
              ))
            ) : (
              <span className="text-[11px] text-amber-700 dark:text-amber-300">
                Belum ada skill (semua order umum tampil)
              </span>
            )}
          </div>
        )}

        {/* Finance Summary Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-3">
            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              {isAdmin ? 'Omzet Selesai' : 'Payout Partner (85%)'}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
              {formatRupiah(isAdmin ? financeSummary.gross : financeSummary.driverPayout)}
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-3">
            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Fee Admin (15%)
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums mt-0.5">
              {formatRupiah(financeSummary.adminFee)}
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-3">
            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Order Selesai
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
              {financeSummary.count}
            </div>
          </div>
        </div>

        {mainTab === 'heatmap' ? (
          <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#013880] dark:text-[#EAA32A]">
                <Flame className="w-4 h-4" /> Titik Ramai Jemputan
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Real-time dari order
              </span>
            </div>
            {heatmapSpots.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                Belum ada data titik jemput untuk heatmap.
              </p>
            ) : (
              <div className="space-y-2">
                {heatmapSpots.map((spot, idx) => (
                  <div
                    key={spot.label}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#f8fafc] dark:bg-[#0f172a] border border-slate-200/70 dark:border-slate-800 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#013880] text-[#EAA32A] text-[11px] font-extrabold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {spot.label}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                          Akumulasi tarif: {formatRupiah(spot.totalFee)}
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold tabular-nums shrink-0">
                      {spot.count} order
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Sub-filter */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'waiting', label: 'Antrean Masuk' },
                  { id: 'mine', label: 'Sedang Jalan' },
                  { id: 'history', label: 'Riwayat' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOrderFilter(f.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                    orderFilter === f.id
                      ? 'bg-[#013880] text-white'
                      : 'bg-white dark:bg-[#1e293b] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {!isWorking && !isAdmin && orderFilter === 'waiting' ? (
              <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-8 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] mx-auto flex items-center justify-center">
                  <Power className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Status kerja tidak aktif
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Geser atau tekan tombol <strong>Mulai Bekerja</strong> di bagian bawah untuk menerima pesanan sesuai skill kamu.
                </p>
                <button
                  type="button"
                  onClick={() => setMainTab('heatmap')}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cek Heatmap
                </button>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada pesanan pada tab ini.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => {
                  const unread = unreadChatByOrderId[order.orderId] || 0;
                  const nextStage = NEXT_STAGE_MAP[order.stage];
                  const busy = busyOrderId === order.orderId;
                  const quoteVal = quoteDrafts[order.orderId] ?? String(order.priceRaw || '');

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
                            {order.paymentMethod === 'qris' && (
                              <span className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-[10px] font-bold inline-flex items-center gap-1">
                                <QrCode className="w-3 h-3" />
                                {order.qrisPaymentStatus === 'verified'
                                  ? 'QRIS Verified'
                                  : order.qrisPaymentStatus === 'buyer_claimed'
                                  ? 'Klaim QRIS'
                                  : 'QRIS'}
                              </span>
                            )}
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

                      <div className="rounded-xl bg-[#f8fafc] dark:bg-[#0f172a] p-3 text-xs space-y-1 text-slate-700 dark:text-slate-200">
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>
                            <strong>Jemput:</strong> {order.pickupAddress}
                          </span>
                        </div>
                        {order.destination && order.destination !== '-' && (
                          <div className="flex items-start gap-1.5">
                            <Navigation className="w-3.5 h-3.5 text-[#013880] dark:text-[#EAA32A] shrink-0 mt-0.5" />
                            <span>
                              <strong>Tujuan:</strong> {order.destination}
                            </span>
                          </div>
                        )}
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

                      {/* Admin Quote Editor */}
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

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2">
                        {order.status === 'MENUNGGU DRIVER' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void runOrderAction(order.orderId, () =>
                                onClaimOrder(order, displayName)
                              )
                            }
                            className="min-h-[38px] px-4 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                          >
                            Ambil Order
                          </button>
                        )}

                        {order.status === 'DIPICKUP' && nextStage && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void runOrderAction(order.orderId, () =>
                                onAdvanceStage(order, nextStage.next)
                              )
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
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Action Bar (Ala Mulai Bekerja) */}
      <div className="fixed bottom-16 lg:bottom-0 left-0 right-0 z-30 px-4 py-2.5 bg-white/95 dark:bg-[#1e293b]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="text-[11px] text-slate-600 dark:text-slate-300">
            <strong className="text-[#013880] dark:text-[#EAA32A]">
              {isWorking ? 'Siap terima order' : 'Mode off'}
            </strong>{' '}
            · Panggilan &amp; notifikasi suara aktif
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
            {isAdmin ? 'Admin Aktif' : isWorking ? 'Nonaktifkan Kerja' : 'Mulai Bekerja'}
          </button>
        </div>
      </div>

      {/* Drawer Menu Samping */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-80 max-w-[85vw] bg-white dark:bg-[#1e293b] h-full overflow-y-auto p-5 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {displayName}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAdmin ? 'Administrator MaRide' : 'Mitra Partner MaRide'}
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

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMainTab('orders');
                  setOrderFilter('waiting');
                  setDrawerOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span>Status Kerja &amp; Antrean</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMainTab('orders');
                  setOrderFilter('history');
                  setDrawerOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span>Riwayat Pesanan</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="px-3 py-2.5 rounded-xl bg-[#f8fafc] dark:bg-[#0f172a] text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#013880] dark:text-[#EAA32A]">
                  <Wallet className="w-3.5 h-3.5" /> Rekap Saldo &amp; Komisi
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                  Payout 85%: {formatRupiah(financeSummary.driverPayout)} · Fee 15%:{' '}
                  {formatRupiah(financeSummary.adminFee)}
                </div>
              </div>
            </div>

            {/* Admin Partner Management & Applications */}
            {isAdmin && (
              <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="text-xs font-extrabold text-[#013880] dark:text-[#EAA32A] flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Kelola Partner &amp; Skill
                </div>

                {applications.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                      Pengajuan Pending ({applications.length})
                    </div>
                    {applications.map((app) => (
                      <div
                        key={app.uid}
                        className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/25 p-2.5 space-y-2 text-[11px]"
                      >
                        <div className="font-bold text-slate-900 dark:text-white">
                          {app.name} · {app.vehicle}
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => void onApproveApplication(app)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => void onRejectApplication(app)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2 text-xs">
                  <input
                    type="text"
                    value={partnerUid}
                    onChange={(e) => setPartnerUid(e.target.value)}
                    placeholder="UID Firebase Partner"
                    className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    type="text"
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    placeholder="Nama Partner"
                    className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700"
                  />
                  <input
                    type="email"
                    value={partnerEmail}
                    onChange={(e) => setPartnerEmail(e.target.value)}
                    placeholder="Email Google Partner"
                    className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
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
                          className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold text-left cursor-pointer ${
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
                  <label className="flex items-center gap-2 text-[11px] font-bold">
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
                    className="w-full h-9 rounded-xl bg-[#013880] text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Simpan Partner
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                    <Wrench className="w-3 h-3" /> Partner Terdaftar ({drivers.length})
                  </div>
                  {drivers.map((d) => (
                    <button
                      key={d.uid}
                      type="button"
                      onClick={() => {
                        setPartnerUid(d.uid);
                        setPartnerName(d.name);
                        setPartnerEmail(d.email);
                        setPartnerVehicle(d.vehicle);
                        setPartnerActive(d.active);
                        setPartnerSkills(d.skills || []);
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 text-[11px] flex items-center justify-between cursor-pointer"
                    >
                      <span className="font-bold truncate">{d.name}</span>
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          d.active ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {d.active ? 'Aktif' : 'Off'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}