import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  ShieldCheck,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import type {
  DriverApplicationRecord,
  DriverRecord,
  OrderRecord,
  OrderStage,
  PartnerSkill,
} from '../types';

interface DriverBoardScreenProps {
  user: User | null;
  isAdmin: boolean;
  isDriver: boolean;
  isDriverSuspended?: boolean;
  driverSkills?: PartnerSkill[];
  orders: OrderRecord[];
  drivers: DriverRecord[];
  applications: DriverApplicationRecord[];
  onBack: () => void;
  onSignIn: () => void;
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
    skills?: PartnerSkill[];
    active: boolean;
  }) => Promise<void>;
  onApproveApplication: (app: DriverApplicationRecord) => Promise<void>;
  onRejectApplication: (app: DriverApplicationRecord) => Promise<void>;
  onOpenChat?: (order: OrderRecord) => void;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const ALL_SKILLS: PartnerSkill[] = [
  'driver_motor',
  'driver_mobil',
  'service_motor',
  'service_hp',
  'open_trip',
];

const SKILL_LABEL: Record<PartnerSkill, string> = {
  driver_motor: 'Driver Motor',
  driver_mobil: 'Driver Mobil',
  service_motor: 'Servis Motor',
  service_hp: 'Service HP',
  open_trip: 'Open Trip',
};

function resolvePartnerSkills(
  record?: Pick<DriverRecord, 'skills' | 'vehicle'>
): PartnerSkill[] {
  if (record?.skills && record.skills.length > 0) {
    return record.skills;
  }
  switch (record?.vehicle) {
    case 'Mobil':
      return ['driver_mobil'];
    case 'Motor & Mobil':
      return ['driver_motor', 'driver_mobil'];
    case 'Teknisi':
      return ['service_motor', 'service_hp'];
    case 'Motor':
    default:
      return ['driver_motor'];
  }
}

function getRequiredSkillForService(serviceName: string): PartnerSkill | null {
  const s = (serviceName || '').toLowerCase();
  if (s.includes('mobil') || s.includes('car')) return 'driver_mobil';
  if (
    s.includes('servis motor') ||
    s.includes('service motor') ||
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
    s.includes('baterai') ||
    s.includes('software hp') ||
    s.includes('hp')
  ) {
    return 'service_hp';
  }
  if (
    s.includes('open trip') ||
    s.includes('trip') ||
    s.includes('wisata') ||
    s.includes('pendakian') ||
    s.includes('bromo')
  ) {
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

function getOrderStatusBadge(order: OrderRecord): {
  label: string;
  className: string;
} {
  if (order.status === 'BATAL') {
    return {
      label: 'BATAL',
      className:
        'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
    };
  }
  if (order.status === 'SELESAI') {
    return {
      label: 'SELESAI',
      className:
        'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    };
  }
  if (order.status === 'DIPICKUP') {
    return {
      label: order.stage,
      className:
        'bg-blue-50 text-[#013880] border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/70',
    };
  }
  return {
    label: 'MENUNGGU DRIVER',
    className:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-[#EAA32A] dark:border-amber-800/60',
  };
}

function getDayKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDayLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return date.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

function buildDirectionsUrl(pickup: string, destination: string): string {
  const origin = encodeURIComponent(pickup);
  const dest =
    destination && destination !== '-'
      ? encodeURIComponent(destination)
      : encodeURIComponent(pickup);
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=driving`;
}

export function DriverBoardScreen({
  user,
  isAdmin,
  isDriver,
  isDriverSuspended = false,
  driverSkills,
  orders,
  drivers,
  applications,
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
  const [activeTab, setActiveTab] = useState<'orders' | 'earnings' | 'history' | 'drivers'>('orders');
  const [driverNameInput, setDriverNameInput] = useState(user?.displayName || 'Partner MaRide');
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, string>>({});

  // Admin add driver form
  const [newUid, setNewUid] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newSkills, setNewSkills] = useState<PartnerSkill[]>(['driver_motor']);

  const nowMs = Date.now();
  const cutoff7dMs = nowMs - SEVEN_DAYS_MS;
  const todayKey = getDayKey(nowMs);

  const currentDriverRecord = useMemo(
    () => drivers.find((d) => d.uid === user?.uid),
    [drivers, user?.uid]
  );

  const mySkills = useMemo(() => {
    if (driverSkills && driverSkills.length > 0) {
      return driverSkills;
    }
    return resolvePartnerSkills(currentDriverRecord);
  }, [driverSkills, currentDriverRecord]);

  const scopedOrders = useMemo(() => {
    if (isAdmin || !user) return orders;
    return orders.filter((o) => {
      if (o.driverUid === user.uid) return true;
      if (o.status !== 'MENUNGGU DRIVER') return false;
      const requiredSkill = getRequiredSkillForService(o.serviceName);
      if (!requiredSkill) return true;
      return mySkills.includes(requiredSkill);
    });
  }, [orders, isAdmin, user, mySkills]);

  const activeOrders = useMemo(
    () =>
      scopedOrders.filter(
        (o) => o.status === 'MENUNGGU DRIVER' || o.status === 'DIPICKUP'
      ),
    [scopedOrders]
  );

  const history7dOrders = useMemo(
    () =>
      scopedOrders
        .filter(
          (o) =>
            (o.status === 'SELESAI' || o.status === 'BATAL') &&
            o.createdAtMs >= cutoff7dMs
        )
        .sort((a, b) => b.createdAtMs - a.createdAtMs),
    [scopedOrders, cutoff7dMs]
  );

  const earningsSummary = useMemo(() => {
    const completed7d = history7dOrders.filter((o) => o.status === 'SELESAI');
    const todayCompleted = completed7d.filter((o) => getDayKey(o.createdAtMs) === todayKey);

    const todayPayout = todayCompleted.reduce((acc, o) => acc + (o.driverPayout || 0), 0);
    const weekPayout = completed7d.reduce((acc, o) => acc + (o.driverPayout || 0), 0);
    const weekAdminFee = completed7d.reduce((acc, o) => acc + (o.adminFee || 0), 0);
    const weekGross = completed7d.reduce((acc, o) => acc + (o.priceRaw || 0), 0);

    const dayMap = new Map<
      string,
      { dayKey: string; count: number; payout: number; adminFee: number }
    >();

    for (let i = 6; i >= 0; i--) {
      const key = getDayKey(nowMs - i * 24 * 60 * 60 * 1000);
      dayMap.set(key, { dayKey: key, count: 0, payout: 0, adminFee: 0 });
    }

    for (const order of completed7d) {
      const key = getDayKey(order.createdAtMs);
      const entry = dayMap.get(key);
      if (entry) {
        entry.count += 1;
        entry.payout += order.driverPayout || 0;
        entry.adminFee += order.adminFee || 0;
      }
    }

    return {
      waitingCount: activeOrders.filter((o) => o.status === 'MENUNGGU DRIVER').length,
      inProgressCount: activeOrders.filter((o) => o.status === 'DIPICKUP').length,
      todayCount: todayCompleted.length,
      todayPayout,
      weekCount: completed7d.length,
      weekPayout,
      weekAdminFee,
      weekGross,
      dailyBreakdown: Array.from(dayMap.values()).reverse(),
    };
  }, [history7dOrders, activeOrders, todayKey, nowMs]);

  const toggleNewSkill = (skill: PartnerSkill) => {
    setNewSkills((prev) =>
      prev.includes(skill) ? prev.filter((item) => item !== skill) : [...prev, skill]
    );
  };

  const handleAddDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUid.trim() || !newName.trim() || !newEmail.trim()) return;
    const skillsToSave: PartnerSkill[] =
      newSkills.length > 0 ? newSkills : ['driver_motor'];
    const hasMotor = skillsToSave.includes('driver_motor');
    const hasMobil = skillsToSave.includes('driver_mobil');
    const vehicle: DriverRecord['vehicle'] =
      hasMotor && hasMobil
        ? 'Motor & Mobil'
        : hasMobil
        ? 'Mobil'
        : hasMotor
        ? 'Motor'
        : 'Teknisi';

    await onSaveDriver({
      uid: newUid.trim(),
      name: newName.trim(),
      email: newEmail.trim(),
      vehicle,
      skills: skillsToSave,
      active: true,
    });
    setNewUid('');
    setNewName('');
    setNewEmail('');
  };

  if (!user) {
    return (
      <div className="animate-fade-in pb-24 lg:pb-12">
        <header className="relative overflow-hidden bg-[#013880] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight">Papan Partner</h1>
        </header>
        <div className="px-4 sm:px-6 mt-6 max-w-md mx-auto">
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 text-center border border-slate-200/90 dark:border-slate-800">
            <ShieldCheck className="w-10 h-10 text-[#013880] dark:text-[#EAA32A] mx-auto mb-3" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Masuk Akun Partner / Admin
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Papan orderan dilindungi autentikasi Google agar data pelanggan tetap aman.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="mt-5 w-full h-11 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              Masuk dengan Google
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin && isDriverSuspended) {
    return (
      <div className="animate-fade-in pb-24 lg:pb-12">
        <header className="relative overflow-hidden bg-[#013880] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight">Papan Partner</h1>
        </header>
        <div className="px-4 sm:px-6 mt-6 max-w-md mx-auto">
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 text-center border border-rose-200/80 dark:border-rose-800/60 space-y-3">
            <ShieldCheck className="w-10 h-10 text-rose-500 mx-auto" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Akun Partner Dinonaktifkan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Akses partner untuk akun ini sedang dinonaktifkan oleh admin. Kamu tidak dapat menerima order atau mendaftar ulang sebagai partner.
            </p>
            <div className="bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-800 dark:text-slate-200 break-all select-all">
              {user.uid}
            </div>
            <button
              type="button"
              onClick={onBack}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              Kembali ke Akun
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin && !isDriver) {
    return (
      <div className="animate-fade-in pb-24 lg:pb-12">
        <header className="relative overflow-hidden bg-[#013880] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight">Papan Partner</h1>
        </header>
        <div className="px-4 sm:px-6 mt-6 max-w-md mx-auto">
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 text-center border border-slate-200/90 dark:border-slate-800 space-y-3">
            <ShieldCheck className="w-10 h-10 text-amber-500 mx-auto" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Akun belum terdaftar sebagai partner
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Berikan UID berikut kepada admin MaRide Antar Jemput untuk mengaktifkan akses partner:
            </p>
            <div className="bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-800 dark:text-slate-200 break-all select-all">
              {user.uid}
            </div>
            <button
              type="button"
              onClick={onBack}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              Kembali ke Akun
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      {/* Header */}
      <header className="relative overflow-hidden bg-[#013880] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#012a63] via-[#013880] to-[#001a3d]"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-blue-100/90">
                <span className="w-1.5 h-1.5 rounded-full bg-[#EAA32A]" aria-hidden="true" />
                Konsol Operasional
              </p>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">Papan Partner</h1>
              <p className="text-xs text-blue-100/85">
                {isAdmin
                  ? `Admin · ${user.email}`
                  : `Keahlian: ${mySkills.map((s) => SKILL_LABEL[s]).join(', ')}`}
              </p>
            </div>
          </div>

          <input
            type="text"
            value={driverNameInput}
            onChange={(e) => setDriverNameInput(e.target.value)}
            placeholder="Nama partner"
            aria-label="Nama tampilan partner"
            className="h-10 px-3.5 rounded-xl bg-white/15 text-white placeholder:text-blue-200 text-xs font-semibold border border-white/20 focus:outline-none focus:ring-2 focus:ring-[#EAA32A]/60"
          />
        </div>
      </header>

      <div className="px-4 sm:px-6 mt-5 space-y-5">
        {/* Segmented Dashboard Tabs */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
          role="tablist"
          aria-label="Mode dashboard partner"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'orders'}
            onClick={() => setActiveTab('orders')}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 border-[#013880] dark:border-[#EAA32A]'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            Orderan ({activeOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'earnings'}
            onClick={() => setActiveTab('earnings')}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              activeTab === 'earnings'
                ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 border-[#013880] dark:border-[#EAA32A]'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            Pendapatan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 border-[#013880] dark:border-[#EAA32A]'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            Riwayat 7 Hari ({history7dOrders.length})
          </button>
          {isAdmin && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'drivers'}
              onClick={() => setActiveTab('drivers')}
              className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                activeTab === 'drivers'
                  ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 border-[#013880] dark:border-[#EAA32A]'
                  : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              Kelola Partner {applications.length > 0 ? `(${applications.length})` : ''}
            </button>
          )}
        </div>

        {/* TAB 1: ORDERAN */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {isAdmin && (
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Menunggu Partner
                  </div>
                  <div className="text-2xl font-bold text-amber-700 dark:text-[#EAA32A] mt-1 tabular-nums">
                    {earningsSummary.waitingCount}
                  </div>
                </div>
                <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Sedang Berjalan
                  </div>
                  <div className="text-2xl font-bold text-[#013880] dark:text-blue-400 mt-1 tabular-nums">
                    {earningsSummary.inProgressCount}
                  </div>
                </div>
              </div>
            )}

            {activeOrders.length === 0 ? (
              <div className="bg-white dark:bg-[#111827] rounded-2xl p-10 text-center border border-slate-200/80 dark:border-slate-800">
                <CheckCircle2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Belum ada orderan aktif sesuai keahlianmu saat ini
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {activeOrders.map((order) => {
                  const isMine = order.driverUid === user.uid || isAdmin;
                  const badge = getOrderStatusBadge(order);
                  const pickupMapsUrl = order.mapsLink.match(/https:\/\/[^\s]+/)?.[0] || '';
                  const routeUrl = buildDirectionsUrl(order.pickupAddress, order.destination);
                  const canOpenRoomChat =
                    Boolean(onOpenChat) &&
                    order.source === 'cloud' &&
                    order.status !== 'BATAL';

                  return (
                    <article
                      key={order.orderId}
                      className="bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 space-y-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                              {order.serviceName}
                            </h2>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
                            {order.orderId}
                            {order.driverName && order.driverName !== '-' ? ` · ${order.driverName}` : ''}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                            {order.estimatedPrice || 'Menunggu Tarif Admin'}
                          </div>
                          {order.driverPayout > 0 && (
                            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                              Jatah: {formatRupiah(order.driverPayout)}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Ringkasan Maps Jemput & Antar + Keterangan */}
                      <div className="rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200/70 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
                        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/70 dark:border-slate-800">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#013880] dark:text-[#EAA32A]">
                            <MapPin className="w-3.5 h-3.5" />
                            Rute Jemput &amp; Antar
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                            {order.distanceKm > 0 ? `± ${order.distanceKm.toFixed(1)} km` : 'Jarak menyusul'} · {order.pickupTime}
                          </span>
                        </div>

                        <p>
                          <strong className="font-semibold text-slate-800 dark:text-slate-100">
                            Pemesan:
                          </strong>{' '}
                          {order.customerName}
                          {isAdmin && order.phone ? ` (${order.phone})` : ''}
                        </p>
                        <p>
                          <strong className="font-semibold text-slate-800 dark:text-slate-100">
                            Jemput:
                          </strong>{' '}
                          {order.pickupAddress}
                        </p>
                        {order.destination && order.destination !== '-' && (
                          <p>
                            <strong className="font-semibold text-slate-800 dark:text-slate-100">
                              Antar / Tujuan:
                            </strong>{' '}
                            {order.destination}
                          </p>
                        )}
                        {order.notes && order.notes !== '-' && (
                          <p className="whitespace-pre-line">
                            <strong className="font-semibold text-slate-800 dark:text-slate-100">
                              Catatan:
                            </strong>{' '}
                            {order.notes}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2 pt-1">
                          {pickupMapsUrl && (
                            <a
                              href={pickupMapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-[#013880] dark:text-[#EAA32A] text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Maps Jemput
                            </a>
                          )}
                          <a
                            href={routeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Navigation className="w-3 h-3" />
                            Rute Antar (Maps)
                          </a>
                        </div>
                      </div>

                      {/* Admin Quote Adjuster */}
                      {isAdmin && (
                        <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <input
                            type="number"
                            min="0"
                            step="1000"
                            placeholder="Update tarif jasa (Rp)"
                            value={quoteDrafts[order.orderId] ?? ''}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [order.orderId]: e.target.value,
                              }))
                            }
                            className="flex-1 h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const num = parseInt(quoteDrafts[order.orderId] || '0', 10);
                              if (num > 0) {
                                onUpdateQuote(order, num);
                                setQuoteDrafts((prev) => ({ ...prev, [order.orderId]: '' }));
                              }
                            }}
                            className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b101b] hover:bg-slate-100 dark:hover:bg-slate-800 text-[#013880] dark:text-[#EAA32A] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                          >
                            Simpan Tarif
                          </button>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        {order.status === 'MENUNGGU DRIVER' && (
                          <button
                            type="button"
                            onClick={() =>
                              onClaimOrder(order, driverNameInput.trim() || 'Partner MaRide')
                            }
                            className="flex-1 h-10 px-3 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                          >
                            Ambil Order
                          </button>
                        )}
                        {order.status === 'DIPICKUP' && isMine && order.stage === 'DIAMBIL' && (
                          <button
                            type="button"
                            onClick={() => onAdvanceStage(order, 'MENUJU LOKASI')}
                            className="flex-1 h-10 px-3 rounded-xl bg-[#EAA32A] hover:bg-[#d8941e] text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                          >
                            Menuju Lokasi
                          </button>
                        )}
                        {order.status === 'DIPICKUP' && isMine && order.stage === 'MENUJU LOKASI' && (
                          <button
                            type="button"
                            onClick={() => onAdvanceStage(order, 'DALAM PERJALANAN')}
                            className="flex-1 h-10 px-3 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                          >
                            Mulai Antar / Kerjakan
                          </button>
                        )}
                        {order.status === 'DIPICKUP' &&
                          isMine &&
                          order.stage === 'DALAM PERJALANAN' && (
                            <button
                              type="button"
                              onClick={() => onCompleteOrder(order)}
                              className="flex-1 h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                            >
                              Selesaikan Order
                            </button>
                          )}
                        {order.status === 'DIPICKUP' && isMine && (
                          <button
                            type="button"
                            onClick={() => onReleaseOrder(order)}
                            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap transition-colors"
                          >
                            Lepas
                          </button>
                        )}
                        {canOpenRoomChat && (
                          <button
                            type="button"
                            onClick={() => onOpenChat?.(order)}
                            className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            Room Chat
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => onCancelOrder(order)}
                            className="h-10 px-3 rounded-xl border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                          >
                            Batalkan
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PENDAPATAN */}
        {activeTab === 'earnings' && (
          <div className="space-y-4">
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                  Pendapatan Hari Ini
                </div>
                <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                  {formatRupiah(earningsSummary.todayPayout)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {earningsSummary.todayCount} order selesai
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Rekap 7 Hari (85%)
                </div>
                <div className="text-xl font-bold text-[#013880] dark:text-[#EAA32A] mt-1 tabular-nums">
                  {formatRupiah(earningsSummary.weekPayout)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {earningsSummary.weekCount} order selesai
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isAdmin ? 'Fee Admin 7 Hari (15%)' : 'Estimasi Setoran Fee (15%)'}
                </div>
                <div className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {formatRupiah(earningsSummary.weekAdminFee)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {isAdmin
                    ? `Omzet jasa: ${formatRupiah(earningsSummary.weekGross)}`
                    : 'Untuk order cash, setor berkala ke admin'}
                </div>
              </div>
            </section>

            <section className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Rekap Harian 7 Hari Terakhir
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Data lebih dari 7 hari tidak dihitung
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {earningsSummary.dailyBreakdown.map((day) => {
                  const isToday = day.dayKey === todayKey;
                  return (
                    <div
                      key={day.dayKey}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {formatDayLabel(day.dayKey)}
                        </span>
                        {isToday && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70">
                            Hari ini
                          </span>
                        )}
                      </div>
                      <div className="text-right tabular-nums">
                        <span className="font-bold text-[#013880] dark:text-[#EAA32A]">
                          {formatRupiah(day.payout)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 ml-2">
                          ({day.count} order · fee {formatRupiah(day.adminFee)})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: RIWAYAT 7 HARI */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/60 px-4 py-3 text-xs text-slate-700 dark:text-slate-200 flex items-center gap-2.5">
              <CalendarClock className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
              <span>
                Menampilkan arsip 7 hari terakhir saja. Untuk penghapusan otomatis di server setelah 7
                hari, aktifkan Firestore TTL pada field <code className="font-mono">expireAt</code>.
              </span>
            </div>

            {history7dOrders.length === 0 ? (
              <div className="bg-white dark:bg-[#111827] rounded-2xl p-10 text-center border border-slate-200/80 dark:border-slate-800">
                <CheckCircle2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Belum ada riwayat order dalam 7 hari terakhir
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {history7dOrders.map((order) => {
                  const badge = getOrderStatusBadge(order);
                  return (
                    <article
                      key={order.orderId}
                      className="bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {order.serviceName}
                            </h2>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                            {order.orderId} · {formatDayLabel(getDayKey(order.createdAtMs))}
                            {order.completedAt ? ` · ${order.completedAt}` : ''}
                          </div>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                            {order.driverPayout > 0
                              ? formatRupiah(order.driverPayout)
                              : order.estimatedPrice}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                        <p className="truncate">
                          <strong className="font-semibold">Jemput:</strong> {order.pickupAddress}
                        </p>
                        {order.destination && order.destination !== '-' && (
                          <p className="truncate">
                            <strong className="font-semibold">Antar:</strong> {order.destination}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: KELOLA PARTNER (Admin only) */}
        {activeTab === 'drivers' && isAdmin && (
          <div className="space-y-5">
            <section className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-amber-200/90 dark:border-amber-800/60">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Pengajuan Partner Masuk ({applications.length})
                </h2>
              </div>
              {applications.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada pengajuan partner yang menunggu verifikasi.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {applications.map((app) => {
                    const appSkills = resolvePartnerSkills(app);
                    return (
                      <div
                        key={app.uid}
                        className="py-3.5 flex flex-wrap items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {app.name} · {appSkills.map((s) => SKILL_LABEL[s]).join(', ')}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {app.email}
                            {app.phone ? ` · ${app.phone}` : ''}
                            {app.birthDate ? ` · Lahir: ${app.birthDate}` : ''}
                          </div>
                          {app.vehicleDetail && (
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                              Kendaraan / Detail: {app.vehicleDetail}
                            </div>
                          )}
                          <div className="text-[11px] font-mono text-slate-400 break-all">
                            UID: {app.uid}
                          </div>
                          <div className="flex flex-wrap gap-3 pt-1">
                            {app.simUrl && (
                              <a
                                href={app.simUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-[#013880] dark:text-[#EAA32A] inline-flex items-center gap-1 underline"
                              >
                                Lihat SIM <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {app.stnkUrl && (
                              <a
                                href={app.stnkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-[#013880] dark:text-[#EAA32A] inline-flex items-center gap-1 underline"
                              >
                                Lihat STNK <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onApproveApplication(app)}
                            className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Terima
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectApplication(app)}
                            className="h-9 px-3.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleAddDriver}
                className="lg:col-span-5 bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <UserPlus className="w-4 h-4 text-[#013880] dark:text-[#EAA32A]" />
                  Tambah Partner Manual
                </div>
                <input
                  type="text"
                  required
                  value={newUid}
                  onChange={(e) => setNewUid(e.target.value)}
                  placeholder="Firebase UID partner"
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
                />
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama partner"
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
                />
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email Google partner"
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
                />
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Keahlian / Peran
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_SKILLS.map((skill) => {
                      const active = newSkills.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => toggleNewSkill(skill)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#013880] text-white border-[#013880] dark:bg-[#EAA32A] dark:text-slate-950 dark:border-[#EAA32A]'
                              : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-[#0b101b] dark:text-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {SKILL_LABEL[skill]}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  Simpan Partner
                </button>
              </form>

              <section className="lg:col-span-7 bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  Daftar Partner Terdaftar
                </h2>
                {drivers.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Belum ada partner tambahan terdaftar.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {drivers.map((d) => {
                      const dSkills = resolvePartnerSkills(d);
                      return (
                        <div key={d.uid} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                {d.name}
                              </span>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                                  d.active
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70'
                                    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                                }`}
                              >
                                {d.active ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {d.email} · {dSkills.map((s) => SKILL_LABEL[s]).join(', ')}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSaveDriver({ ...d, active: !d.active })}
                            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0 transition-colors"
                          >
                            {d.active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}