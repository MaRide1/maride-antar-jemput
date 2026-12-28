import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Loader2,
  MessageCircle,
  Navigation,
  Power,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import {
  getOrderPaymentProof,
  verifyQrisAndPurgeProof,
  type PaymentProofDoc,
} from '../lib/paymentProof';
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
  unreadChatByOrderId?: Record<string, number>;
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

const STAGE_STEPS: { stage: OrderStage; label: string }[] = [
  { stage: 'DIAMBIL', label: 'Diambil' },
  { stage: 'MENUJU LOKASI', label: 'Menuju' },
  { stage: 'DALAM PERJALANAN', label: 'Proses' },
  { stage: 'SELESAI', label: 'Selesai' },
];

function isQrisPaymentMethod(method?: string): boolean {
  return (method || '').trim().toLowerCase() === 'qris';
}

function playIncomingOrderChime() {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 783.99, start: 0, duration: 0.14 },
      { freq: 1046.5, start: 0.15, duration: 0.24 },
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.16, now + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration + 0.02);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Abaikan jika browser memblokir autoplay audio sebelum interaksi
  }
}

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
    label: 'ORDER MASUK',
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

function getStageIndex(order: OrderRecord): number {
  if (order.status === 'MENUNGGU DRIVER') return -1;
  if (order.stage === 'DIAMBIL') return 0;
  if (order.stage === 'MENUJU LOKASI') return 1;
  if (order.stage === 'DALAM PERJALANAN') return 2;
  if (order.stage === 'SELESAI' || order.status === 'SELESAI') return 3;
  return -1;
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
  unreadChatByOrderId = {},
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
  const [shiftOnline, setShiftOnline] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [driverNameInput, setDriverNameInput] = useState(user?.displayName || 'Partner MaRide');
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Admin QRIS proof preview state (ephemeral — purged on verify)
  const [proofModalOrder, setProofModalOrder] = useState<OrderRecord | null>(null);
  const [proofDoc, setProofDoc] = useState<PaymentProofDoc | null>(null);
  const [proofLoading, setProofLoading] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [proofVerifying, setProofVerifying] = useState(false);

  // Order filters & desktop split inspector
  const [orderFilter, setOrderFilter] = useState<'all' | 'incoming' | 'mine' | PartnerSkill>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // History filter
  const [historyFilter, setHistoryFilter] = useState<'all' | 'SELESAI' | 'BATAL'>('all');

  // Admin partner directory filter & confirm suspend
  const [partnerFilter, setPartnerFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [partnerSearch, setPartnerSearch] = useState('');
  const [confirmToggleUid, setConfirmToggleUid] = useState<string | null>(null);

  // Admin add driver form
  const [newUid, setNewUid] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newSkills, setNewSkills] = useState<PartnerSkill[]>(['driver_motor']);

  const seenWaitingOrderIdsRef = useRef<Set<string>>(new Set());
  const hasInitializedOrdersRef = useRef(false);

  const nowMs = Date.now();
  const cutoff7dMs = nowMs - SEVEN_DAYS_MS;
  const todayKey = getDayKey(nowMs);

  const copyText = (key: string, value: string) => {
    if (!value || typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(value).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    });
  };

  const handleOpenProofModal = async (order: OrderRecord) => {
    if (!isAdmin) return;
    setProofModalOrder(order);
    setProofDoc(null);
    setProofError(null);
    setProofLoading(true);
    try {
      const docData = await getOrderPaymentProof(order.orderId);
      setProofDoc(docData);
      if (!docData) {
        setProofError(
          'Bukti transfer tidak ditemukan atau sudah otomatis dihapus setelah diverifikasi.'
        );
      }
    } catch {
      setProofError('Gagal memuat bukti transfer. Periksa koneksi atau rules Firestore.');
    } finally {
      setProofLoading(false);
    }
  };

  const handleVerifyAndPurgeProof = async () => {
    if (!isAdmin || !user || !proofModalOrder || proofVerifying) return;
    setProofVerifying(true);
    setProofError(null);
    try {
      await verifyQrisAndPurgeProof(proofModalOrder.orderId, user.uid);
      setProofDoc(null);
      setProofModalOrder(null);
    } catch {
      setProofError('Gagal memverifikasi QRIS & menghapus bukti transfer. Coba lagi.');
    } finally {
      setProofVerifying(false);
    }
  };

  const closeProofModal = () => {
    if (proofVerifying) return;
    setProofModalOrder(null);
    setProofDoc(null);
    setProofError(null);
  };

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
      if (!shiftOnline) return false;
      if (o.status !== 'MENUNGGU DRIVER') return false;
      const requiredSkill = getRequiredSkillForService(o.serviceName);
      if (!requiredSkill) return true;
      return mySkills.includes(requiredSkill);
    });
  }, [orders, isAdmin, user, mySkills, shiftOnline]);

  useEffect(() => {
    if (!user) {
      seenWaitingOrderIdsRef.current = new Set();
      hasInitializedOrdersRef.current = false;
      return;
    }

    const waitingIds = new Set(
      scopedOrders
        .filter((o) => o.status === 'MENUNGGU DRIVER')
        .map((o) => o.orderId)
    );

    if (!hasInitializedOrdersRef.current) {
      seenWaitingOrderIdsRef.current = waitingIds;
      hasInitializedOrdersRef.current = true;
      return;
    }

    const hasNewIncoming = Array.from(waitingIds).some(
      (id) => !seenWaitingOrderIdsRef.current.has(id)
    );

    seenWaitingOrderIdsRef.current = waitingIds;

    if (hasNewIncoming && shiftOnline && soundEnabled) {
      playIncomingOrderChime();
    }
  }, [scopedOrders, user, shiftOnline, soundEnabled]);

  const activeOrders = useMemo(
    () =>
      scopedOrders.filter(
        (o) => o.status === 'MENUNGGU DRIVER' || o.status === 'DIPICKUP'
      ),
    [scopedOrders]
  );

  const filteredActiveOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return activeOrders.filter((o) => {
      if (orderFilter === 'incoming' && o.status !== 'MENUNGGU DRIVER') return false;
      if (orderFilter === 'mine' && (!user || o.driverUid !== user.uid)) return false;
      if (ALL_SKILLS.includes(orderFilter as PartnerSkill)) {
        const req = getRequiredSkillForService(o.serviceName);
        if (req !== orderFilter) return false;
      }
      if (q) {
        const hay = `${o.orderId} ${o.serviceName} ${o.customerName} ${o.pickupAddress} ${o.destination}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeOrders, orderFilter, orderSearch, user]);

  useEffect(() => {
    if (filteredActiveOrders.length === 0) {
      setSelectedOrderId(null);
      return;
    }
    if (!selectedOrderId || !filteredActiveOrders.some((o) => o.orderId === selectedOrderId)) {
      setSelectedOrderId(filteredActiveOrders[0].orderId);
    }
  }, [filteredActiveOrders, selectedOrderId]);

  const selectedOrder = useMemo(
    () =>
      filteredActiveOrders.find((o) => o.orderId === selectedOrderId) ??
      filteredActiveOrders[0] ??
      null,
    [filteredActiveOrders, selectedOrderId]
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

  const filteredHistoryOrders = useMemo(() => {
    if (historyFilter === 'all') return history7dOrders;
    return history7dOrders.filter((o) => o.status === historyFilter);
  }, [history7dOrders, historyFilter]);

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

    const dailyBreakdown = Array.from(dayMap.values()).reverse();
    const maxDailyPayout = Math.max(1, ...dailyBreakdown.map((d) => d.payout));

    return {
      waitingCount: activeOrders.filter((o) => o.status === 'MENUNGGU DRIVER').length,
      inProgressCount: activeOrders.filter((o) => o.status === 'DIPICKUP').length,
      todayCount: todayCompleted.length,
      todayPayout,
      weekCount: completed7d.length,
      weekPayout,
      weekAdminFee,
      weekGross,
      dailyBreakdown,
      maxDailyPayout,
    };
  }, [history7dOrders, activeOrders, todayKey, nowMs]);

  const filteredDrivers = useMemo(() => {
    const q = partnerSearch.trim().toLowerCase();
    return drivers.filter((d) => {
      if (partnerFilter === 'active' && !d.active) return false;
      if (partnerFilter === 'inactive' && d.active) return false;
      if (q) {
        const hay = `${d.name} ${d.email} ${d.uid}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [drivers, partnerFilter, partnerSearch]);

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

  const renderOrderCard = (order: OrderRecord, compact = false) => {
    const isMine = order.driverUid === user?.uid || isAdmin;
    const badge = getOrderStatusBadge(order);
    const stageIdx = getStageIndex(order);
    const pickupMapsUrl = order.mapsLink.match(/https:\/\/[^\s]+/)?.[0] || '';
    const routeUrl = buildDirectionsUrl(order.pickupAddress, order.destination);
    const canOpenRoomChat =
      Boolean(onOpenChat) &&
      order.source === 'cloud' &&
      order.status !== 'BATAL';
    const unreadCount = unreadChatByOrderId[order.orderId] || 0;
    const isSelected = !compact && selectedOrder?.orderId === order.orderId;
    const isQrisOrder = isQrisPaymentMethod(order.paymentMethod);
    const isQrisVerified = order.qrisPaymentStatus === 'verified';
    const isQrisLockedForClaim = !isAdmin && isQrisOrder && !isQrisVerified;

    return (
      <article
        key={order.orderId}
        onClick={() => {
          if (!compact) setSelectedOrderId(order.orderId);
        }}
        className={`bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-5 border transition-all space-y-3.5 ${
          order.status === 'MENUNGGU DRIVER'
            ? 'border-l-4 border-l-[#EAA32A]'
            : order.status === 'DIPICKUP'
            ? 'border-l-4 border-l-emerald-500'
            : ''
        } ${
          isSelected
            ? 'border-[#013880] dark:border-[#EAA32A] ring-2 ring-[#013880]/15 dark:ring-[#EAA32A]/20'
            : 'border-slate-200/90 dark:border-slate-800'
        } ${!compact ? 'lg:cursor-pointer' : ''}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {order.serviceName}
              </h2>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${badge.className}`}
              >
                {badge.label}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1 flex-wrap">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  copyText(`order_${order.orderId}`, order.orderId);
                }}
                className="inline-flex items-center gap-1 font-mono text-[11px] hover:text-[#013880] dark:hover:text-[#EAA32A] cursor-pointer"
                title="Salin ID Order"
              >
                {copiedKey === `order_${order.orderId}` ? (
                  <Check className="w-3 h-3 text-emerald-600" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                {order.orderId}
              </button>
              {order.driverName && order.driverName !== '-' && (
                <span>· {order.driverName}</span>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
              {order.estimatedPrice || 'Menunggu Tarif Admin'}
            </div>
            {order.driverPayout > 0 && (
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                {isAdmin ? `Partner (85%): ` : `Pendapatan: `}
                {formatRupiah(order.driverPayout)}
              </div>
            )}
          </div>
        </div>

        {/* Stepper 4 Tahap */}
        <div className="grid grid-cols-4 gap-1.5" aria-label="Tahap pesanan">
          {STAGE_STEPS.map((s, idx) => {
            const done = stageIdx >= idx;
            const current = stageIdx === idx;
            return (
              <div key={s.stage} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    done
                      ? current
                        ? 'bg-[#EAA32A]'
                        : 'bg-emerald-500'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
                <div
                  className={`text-[10px] font-semibold truncate ${
                    current
                      ? 'text-[#013880] dark:text-[#EAA32A]'
                      : done
                      ? 'text-slate-700 dark:text-slate-300'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {s.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Route Timeline ala Dispatch */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200/70 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800">
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {order.customerName}
              {isAdmin && order.phone ? (
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  {' '}
                  · {order.phone}
                </span>
              ) : null}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
              {order.distanceKm > 0 ? `± ${order.distanceKm.toFixed(1)} km` : 'Jarak menyusul'} ·{' '}
              {order.pickupTime}
            </span>
          </div>

          <div className="relative pl-5 space-y-2.5">
            <span
              className="absolute left-[6px] top-2 bottom-2 w-0.5 bg-slate-300 dark:bg-slate-700"
              aria-hidden="true"
            />
            <div className="relative">
              <span
                className="absolute -left-5 top-1 w-3 h-3 rounded-full bg-[#013880] dark:bg-[#EAA32A] ring-4 ring-slate-50 dark:ring-[#0b101b]"
                aria-hidden="true"
              />
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Titik Jemput
              </div>
              <div className="font-medium text-slate-800 dark:text-slate-100 leading-snug">
                {order.pickupAddress}
              </div>
            </div>

            {order.destination && order.destination !== '-' && (
              <div className="relative">
                <span
                  className="absolute -left-5 top-1 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-slate-50 dark:ring-[#0b101b]"
                  aria-hidden="true"
                />
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Tujuan / Antar
                </div>
                <div className="font-medium text-slate-800 dark:text-slate-100 leading-snug">
                  {order.destination}
                </div>
              </div>
            )}
          </div>

          {order.notes && order.notes !== '-' && (
            <div className="rounded-lg bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-[11px] whitespace-pre-line">
              <strong className="font-semibold text-slate-800 dark:text-slate-100">
                Catatan:
              </strong>{' '}
              {order.notes}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {pickupMapsUrl && (
              <a
                href={pickupMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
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
              onClick={(e) => e.stopPropagation()}
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Navigation className="w-3 h-3" />
              Navigasi Rute
            </a>
          </div>
        </div>

        {/* Admin-Only Private QRIS Proof Panel (Hidden from Partners) */}
        {isAdmin && isQrisOrder && (
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200/80 dark:border-slate-800 px-3 py-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 min-w-0">
              <QrCode className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
              <div className="text-[11px] min-w-0">
                <div className="font-bold text-slate-800 dark:text-slate-100">
                  QRIS Jasa (Privat Admin)
                </div>
                <div
                  className={`font-semibold truncate ${
                    order.qrisPaymentStatus === 'verified'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : order.qrisPaymentStatus === 'buyer_claimed'
                      ? 'text-amber-700 dark:text-[#EAA32A]'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {order.qrisPaymentStatus === 'verified'
                    ? 'Terverifikasi (bukti sudah dihapus)'
                    : order.qrisPaymentStatus === 'buyer_claimed'
                    ? 'Menunggu cek bukti TF'
                    : 'Belum ada bukti TF'}
                </div>
              </div>
            </div>

            {order.qrisPaymentStatus === 'buyer_claimed' && (
              <button
                type="button"
                onClick={() => void handleOpenProofModal(order)}
                className="h-8 px-3 rounded-lg bg-[#013880] hover:bg-[#00285c] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                Lihat Bukti TF
              </button>
            )}
          </div>
        )}

        {/* Admin Quote Adjuster */}
        {isAdmin && (
          <div
            className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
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
                  void onUpdateQuote(order, num);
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
        <div
          className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {order.status === 'MENUNGGU DRIVER' && (
            <button
              type="button"
              disabled={isQrisLockedForClaim}
              onClick={() =>
                void onClaimOrder(order, driverNameInput.trim() || 'Partner MaRide')
              }
              className="flex-1 h-10 px-3 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-xs font-bold cursor-pointer whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isQrisLockedForClaim ? 'Menunggu Verifikasi QRIS' : 'Ambil Order'}
            </button>
          )}
          {order.status === 'DIPICKUP' && isMine && order.stage === 'DIAMBIL' && (
            <button
              type="button"
              onClick={() => void onAdvanceStage(order, 'MENUJU LOKASI')}
              className="flex-1 h-10 px-3 rounded-xl bg-[#EAA32A] hover:bg-[#d8941e] text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
            >
              Menuju Lokasi
            </button>
          )}
          {order.status === 'DIPICKUP' && isMine && order.stage === 'MENUJU LOKASI' && (
            <button
              type="button"
              onClick={() => void onAdvanceStage(order, 'DALAM PERJALANAN')}
              className="flex-1 h-10 px-3 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
            >
              Mulai Antar / Kerjakan
            </button>
          )}
          {order.status === 'DIPICKUP' &&
            isMine &&
            order.stage === 'DALAM PERJALANAN' && (
              <button
                type="button"
                onClick={() => void onCompleteOrder(order)}
                className="flex-1 h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
              >
                Selesaikan Order
              </button>
            )}
          {order.status === 'DIPICKUP' && isMine && (
            <button
              type="button"
              onClick={() => void onReleaseOrder(order)}
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap transition-colors"
            >
              Lepas
            </button>
          )}
          {canOpenRoomChat && (
            <button
              type="button"
              onClick={() => onOpenChat?.(order)}
              className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Room Chat</span>
              {unreadCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => void onCancelOrder(order)}
              className="h-10 px-3 rounded-xl border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
            >
              Batalkan
            </button>
          )}
        </div>
      </article>
    );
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
            <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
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
      {/* Header Dispatch */}
      <header className="relative overflow-hidden bg-[#013880] text-white px-5 sm:px-7 py-5 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#012a63] via-[#013880] to-[#001a3d]"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-wide uppercase text-blue-100/95">
                <span
                  className={`w-2 h-2 rounded-full ${
                    shiftOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-300'
                  }`}
                  aria-hidden="true"
                />
                {isAdmin ? 'Admin Dispatch Console' : shiftOnline ? 'Shift Online' : 'Shift Offline'}
              </div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate">
                Papan Partner
              </h1>
              <p className="text-xs text-blue-100/85 truncate">
                {isAdmin
                  ? `${user.email} · Komisi 15% Admin / 85% Partner`
                  : `Keahlian: ${mySkills.map((s) => SKILL_LABEL[s]).join(', ')}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playIncomingOrderChime();
              }}
              aria-pressed={soundEnabled}
              title={
                soundEnabled
                  ? 'Suara order masuk aktif (klik untuk mute)'
                  : 'Suara order masuk mati'
              }
              className={`h-10 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                soundEnabled
                  ? 'bg-white/15 hover:bg-white/25 text-white border-white/20'
                  : 'bg-white/5 hover:bg-white/15 text-blue-200 border-white/15'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#EAA32A]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              {soundEnabled ? 'Suara On' : 'Mute'}
            </button>
            {!isAdmin && (
              <button
                type="button"
                onClick={() => {
                  const next = !shiftOnline;
                  setShiftOnline(next);
                  if (next && soundEnabled) playIncomingOrderChime();
                }}
                className={`h-10 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  shiftOnline
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-400/60'
                    : 'bg-white/15 hover:bg-white/25 text-blue-100 border-white/20'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {shiftOnline ? 'Online' : 'Offline'}
              </button>
            )}
            <input
              type="text"
              value={driverNameInput}
              onChange={(e) => setDriverNameInput(e.target.value)}
              placeholder="Nama partner"
              aria-label="Nama tampilan partner"
              className="h-10 w-36 sm:w-44 px-3 rounded-xl bg-white/15 text-white placeholder:text-blue-200 text-xs font-semibold border border-white/20 focus:outline-none focus:ring-2 focus:ring-[#EAA32A]/60"
            />
          </div>
        </div>
      </header>

      <div className="px-4 sm:px-6 mt-5 space-y-5">
        {/* KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Order Masuk
            </div>
            <div className="text-2xl font-extrabold text-amber-700 dark:text-[#EAA32A] mt-1 tabular-nums">
              {earningsSummary.waitingCount}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Siap diklaim</div>
          </div>

          <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Sedang Jalan
            </div>
            <div className="text-2xl font-extrabold text-[#013880] dark:text-blue-400 mt-1 tabular-nums">
              {earningsSummary.inProgressCount}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Dalam proses</div>
          </div>

          <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Pendapatan Hari Ini
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {formatRupiah(earningsSummary.todayPayout)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {earningsSummary.todayCount} selesai
            </div>
          </div>

          <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {isAdmin ? 'Fee Admin 7 Hari' : 'Rekap 7 Hari'}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
              {formatRupiah(isAdmin ? earningsSummary.weekAdminFee : earningsSummary.weekPayout)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {earningsSummary.weekCount} order
            </div>
          </div>
        </section>

        {/* Segmented Dashboard Tabs */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 overflow-x-auto max-w-full no-scrollbar"
          role="tablist"
          aria-label="Mode dashboard partner"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'orders'}
            onClick={() => setActiveTab('orders')}
            className={`h-8 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Orderan ({activeOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'earnings'}
            onClick={() => setActiveTab('earnings')}
            className={`h-8 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'earnings'
                ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Pendapatan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`h-8 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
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
              className={`h-8 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                activeTab === 'drivers'
                  ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Kelola Partner</span>
              {applications.length > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                  {applications.length}
                </span>
              )}
            </button>
          )}
        </div>

        {/* TAB 1: ORDERAN */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {!isAdmin && !shiftOnline && (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
                <span>
                  Shift kamu sedang <strong>Offline</strong>. Orderan baru disembunyikan sementara (orderan yang sedang kamu kerjakan tetap tampil).
                </span>
                <button
                  type="button"
                  onClick={() => setShiftOnline(true)}
                  className="h-8 px-3 rounded-lg bg-[#013880] text-white font-semibold shrink-0 cursor-pointer"
                >
                  Aktifkan
                </button>
              </div>
            )}

            {/* Filter Bar + Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'incoming', label: 'Masuk' },
                    { id: 'mine', label: 'Milik Saya' },
                    ...(isAdmin
                      ? ALL_SKILLS.map((s) => ({ id: s, label: SKILL_LABEL[s] }))
                      : []),
                  ] as { id: 'all' | 'incoming' | 'mine' | PartnerSkill; label: string }[]
                ).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setOrderFilter(chip.id)}
                    className={`h-8 px-3 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                      orderFilter === chip.id
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <div className="relative sm:w-64 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Cari ID, pemesan, alamat..."
                  className="w-full h-9 pl-8 pr-3 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#013880] dark:focus:border-[#EAA32A]"
                />
              </div>
            </div>

            {filteredActiveOrders.length === 0 ? (
              <div className="bg-white dark:bg-[#111827] rounded-2xl p-10 text-center border border-slate-200/80 dark:border-slate-800">
                <CheckCircle2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Tidak ada orderan aktif yang cocok dengan filter saat ini
                </p>
              </div>
            ) : (
              <>
                {/* Mobile / Tablet Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
                  {filteredActiveOrders.map((order) => renderOrderCard(order, true))}
                </div>

                {/* Desktop Split-View Dispatch Console */}
                <div className="hidden lg:grid lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-5 space-y-2.5 max-h-[72vh] overflow-y-auto pr-1">
                    {filteredActiveOrders.map((order) => {
                      const badge = getOrderStatusBadge(order);
                      const active = selectedOrder?.orderId === order.orderId;
                      const unreadCount = unreadChatByOrderId[order.orderId] || 0;
                      return (
                        <button
                          key={order.orderId}
                          type="button"
                          onClick={() => setSelectedOrderId(order.orderId)}
                          className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                            active
                              ? 'bg-white dark:bg-[#111827] border-[#013880] dark:border-[#EAA32A] ring-2 ring-[#013880]/15 dark:ring-[#EAA32A]/20'
                              : 'bg-white/90 dark:bg-[#111827]/80 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                  {order.serviceName}
                                </span>
                                {unreadCount > 0 && (
                                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                                {order.orderId} · {order.customerName}
                              </div>
                            </div>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 truncate">
                            {order.pickupAddress} → {order.destination || '-'}
                          </div>
                          <div className="mt-2 flex items-center justify-between text-[11px] font-semibold tabular-nums">
                            <span className="text-[#013880] dark:text-[#EAA32A]">
                              {order.estimatedPrice || 'Menunggu Tarif'}
                            </span>
                            <span className="text-slate-400">
                              {order.distanceKm > 0
                                ? `± ${order.distanceKm.toFixed(1)} km`
                                : order.pickupTime}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-7 sticky top-20">
                    {selectedOrder && renderOrderCard(selectedOrder, false)}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: PENDAPATAN */}
        {activeTab === 'earnings' && (
          <div className="space-y-4">
            <section className={`grid grid-cols-1 ${isAdmin ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
              <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                  Pendapatan Hari Ini
                </div>
                <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                  {formatRupiah(earningsSummary.todayPayout)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {earningsSummary.todayCount} order selesai
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isAdmin ? 'Rekap Partner 7 Hari (85%)' : 'Rekap 7 Hari'}
                </div>
                <div className="text-xl font-extrabold text-[#013880] dark:text-[#EAA32A] mt-1 tabular-nums">
                  {formatRupiah(earningsSummary.weekPayout)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {earningsSummary.weekCount} order selesai
                </div>
              </div>

              {isAdmin && (
                <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Fee Admin 7 Hari (15%)
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {formatRupiah(earningsSummary.weekAdminFee)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Omzet jasa: {formatRupiah(earningsSummary.weekGross)}
                  </div>
                </div>
              )}
            </section>

            <section className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#013880] dark:text-[#EAA32A]" />
                  Rekap Harian 7 Hari Terakhir
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Data lebih dari 7 hari tidak dihitung
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {earningsSummary.dailyBreakdown.map((day) => {
                  const isToday = day.dayKey === todayKey;
                  const pct = Math.max(
                    4,
                    Math.round((day.payout / earningsSummary.maxDailyPayout) * 100)
                  );
                  return (
                    <div key={day.dayKey} className="py-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-3">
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
                            ({day.count} order
                            {isAdmin ? ` · fee ${formatRupiah(day.adminFee)}` : ''})
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#013880] dark:bg-[#EAA32A] transition-all"
                          style={{ width: `${day.payout > 0 ? pct : 0}%` }}
                        />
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
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/60 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
                <span>
                  Arsip 7 hari terakhir (TTL server di <code className="font-mono">expireAt</code>).
                </span>
              </div>

              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'SELESAI', label: 'Selesai' },
                    { id: 'BATAL', label: 'Batal' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setHistoryFilter(f.id)}
                    className={`h-8 px-3 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                      historyFilter === f.id
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredHistoryOrders.length === 0 ? (
              <div className="bg-white dark:bg-[#111827] rounded-2xl p-10 text-center border border-slate-200/80 dark:border-slate-800">
                <CheckCircle2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Belum ada riwayat order pada filter ini
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredHistoryOrders.map((order) => {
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
                              className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${badge.className}`}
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
                          <button
                            type="button"
                            onClick={() => copyText(`app_${app.uid}`, app.uid)}
                            className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-[#013880] dark:hover:text-[#EAA32A] break-all cursor-pointer"
                          >
                            {copiedKey === `app_${app.uid}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            UID: {app.uid}
                          </button>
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
                            onClick={() => void onApproveApplication(app)}
                            className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Terima
                          </button>
                          <button
                            type="button"
                            onClick={() => void onRejectApplication(app)}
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
                onSubmit={(e) => void handleAddDriver(e)}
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

              <section className="lg:col-span-7 bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#013880] dark:text-[#EAA32A]" />
                    Daftar Partner Terdaftar ({filteredDrivers.length})
                  </h2>
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: 'all', label: 'Semua' },
                        { id: 'active', label: 'Aktif' },
                        { id: 'inactive', label: 'Nonaktif' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setPartnerFilter(f.id);
                          setConfirmToggleUid(null);
                        }}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          partnerFilter === f.id
                            ? 'bg-[#013880] text-white border-[#013880] dark:bg-[#EAA32A] dark:text-slate-950 dark:border-[#EAA32A]'
                            : 'bg-slate-50 dark:bg-[#0b101b] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={partnerSearch}
                    onChange={(e) => setPartnerSearch(e.target.value)}
                    placeholder="Cari nama, email, atau UID partner..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#013880] dark:focus:border-[#EAA32A]"
                  />
                </div>

                {filteredDrivers.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                    Belum ada partner pada filter ini.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredDrivers.map((d) => {
                      const dSkills = resolvePartnerSkills(d);
                      const isConfirming = confirmToggleUid === d.uid;
                      return (
                        <div
                          key={d.uid}
                          className="py-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                {d.name}
                              </span>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                                  d.active
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70'
                                    : 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70'
                                }`}
                              >
                                {d.active ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {d.email} · {dSkills.map((s) => SKILL_LABEL[s]).join(', ')}
                            </div>
                          </div>
                          {d.active && isConfirming ? (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmToggleUid(null);
                                  void onSaveDriver({ ...d, active: false });
                                }}
                                className="h-9 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                Ya, Nonaktifkan
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmToggleUid(null)}
                                className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (d.active) {
                                  setConfirmToggleUid(d.uid);
                                } else {
                                  void onSaveDriver({ ...d, active: true });
                                }
                              }}
                              className={`h-9 px-3 rounded-lg border text-xs font-semibold cursor-pointer shrink-0 transition-colors ${
                                d.active
                                  ? 'border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {d.active ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          )}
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

      {/* Admin Ephemeral Payment Proof Preview Modal */}
      {isAdmin && proofModalOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="proof-modal-title"
          onClick={closeProofModal}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#111827] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2
                  id="proof-modal-title"
                  className="text-sm sm:text-base font-extrabold text-[#013880] dark:text-[#EAA32A]"
                >
                  Cek Bukti Transfer QRIS
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {proofModalOrder.orderId} · {proofModalOrder.customerName}
                </p>
              </div>
              <button
                type="button"
                onClick={closeProofModal}
                disabled={proofVerifying}
                aria-label="Tutup preview"
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {proofLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin text-[#013880] dark:text-[#EAA32A]" />
                  <span>Memuat bukti transfer privat...</span>
                </div>
              ) : proofDoc?.imageDataUrl ? (
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-800 p-2">
                  <img
                    src={proofDoc.imageDataUrl}
                    alt={`Bukti transfer ${proofModalOrder.orderId}`}
                    className="w-full max-h-[55vh] object-contain rounded-xl"
                  />
                </div>
              ) : (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4 text-xs text-amber-900 dark:text-amber-200">
                  {proofError || 'Bukti transfer tidak tersedia.'}
                </div>
              )}

              {proofError && proofDoc?.imageDataUrl && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300">
                  {proofError}
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Setelah kamu klik <strong>Verifikasi &amp; Hapus Bukti</strong>, status pesanan menjadi <strong>Terverifikasi</strong> dan foto bukti transfer langsung dihapus permanen dari Firestore agar hemat memori database.
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closeProofModal}
                  disabled={proofVerifying}
                  className="flex-1 h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={proofLoading || proofVerifying}
                  onClick={() => void handleVerifyAndPurgeProof()}
                  className="flex-[1.5] h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {proofVerifying ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  {proofVerifying ? 'Memproses...' : 'Verifikasi & Hapus Bukti'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}