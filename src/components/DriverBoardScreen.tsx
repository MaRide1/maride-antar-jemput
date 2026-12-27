import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import type {
  DriverApplicationRecord,
  DriverRecord,
  OrderRecord,
  OrderStage,
} from '../types';

interface DriverBoardScreenProps {
  user: User | null;
  isAdmin: boolean;
  isDriver: boolean;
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
    active: boolean;
  }) => Promise<void>;
  onApproveApplication: (app: DriverApplicationRecord) => Promise<void>;
  onRejectApplication: (app: DriverApplicationRecord) => Promise<void>;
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

export function DriverBoardScreen({
  user,
  isAdmin,
  isDriver,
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
}: DriverBoardScreenProps) {
  const [filter, setFilter] = useState<'active' | 'done' | 'drivers'>('active');
  const [driverNameInput, setDriverNameInput] = useState(user?.displayName || 'Driver MaRide');
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, string>>({});

  // Admin add driver form
  const [newUid, setNewUid] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newVehicle, setNewVehicle] = useState<DriverRecord['vehicle']>('Motor');

  const stats = useMemo(() => {
    const waiting = orders.filter((o) => o.status === 'MENUNGGU DRIVER').length;
    const inProgress = orders.filter((o) => o.status === 'DIPICKUP').length;
    const done = orders.filter((o) => o.status === 'SELESAI');
    const driverEarnings = done.reduce((acc, o) => acc + (o.driverPayout || 0), 0);
    return { waiting, inProgress, doneCount: done.length, driverEarnings };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (filter === 'active') {
      return orders.filter((o) => o.status === 'MENUNGGU DRIVER' || o.status === 'DIPICKUP');
    }
    return orders.filter((o) => o.status === 'SELESAI' || o.status === 'BATAL');
  }, [orders, filter]);

  const handleAddDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUid.trim() || !newName.trim() || !newEmail.trim()) return;
    await onSaveDriver({
      uid: newUid.trim(),
      name: newName.trim(),
      email: newEmail.trim(),
      vehicle: newVehicle,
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
          <h1 className="text-lg sm:text-xl font-bold tracking-tight">Papan Driver</h1>
        </header>
        <div className="px-4 sm:px-6 mt-6 max-w-md mx-auto">
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 text-center border border-slate-200/90 dark:border-slate-800">
            <ShieldCheck className="w-10 h-10 text-[#013880] dark:text-[#EAA32A] mx-auto mb-3" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Masuk Akun Driver / Admin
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
          <h1 className="text-lg sm:text-xl font-bold tracking-tight">Papan Driver</h1>
        </header>
        <div className="px-4 sm:px-6 mt-6 max-w-md mx-auto">
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 text-center border border-slate-200/90 dark:border-slate-800 space-y-3">
            <ShieldCheck className="w-10 h-10 text-amber-500 mx-auto" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Akun belum terdaftar sebagai driver
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Berikan UID berikut kepada admin MaRide Antar Jemput untuk mengaktifkan akses driver:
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
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">Papan Driver</h1>
              <p className="text-xs text-blue-100/85">
                {isAdmin ? 'Admin & Driver' : 'Driver aktif'} · {user.email}
              </p>
            </div>
          </div>

          <input
            type="text"
            value={driverNameInput}
            onChange={(e) => setDriverNameInput(e.target.value)}
            placeholder="Nama driver"
            aria-label="Nama tampilan driver"
            className="h-10 px-3.5 rounded-xl bg-white/15 text-white placeholder:text-blue-200 text-xs font-semibold border border-white/20 focus:outline-none focus:ring-2 focus:ring-[#EAA32A]/60"
          />
        </div>
      </header>

      <div className="px-4 sm:px-6 mt-5 space-y-5">
        {/* KPI Row */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Menunggu
            </div>
            <div className="text-2xl font-bold text-amber-700 dark:text-[#EAA32A] mt-1 tabular-nums">
              {stats.waiting}
            </div>
          </div>
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Berjalan
            </div>
            <div className="text-2xl font-bold text-[#013880] dark:text-blue-400 mt-1 tabular-nums">
              {stats.inProgress}
            </div>
          </div>
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Selesai
            </div>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {stats.doneCount}
            </div>
          </div>
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pendapatan Driver (85%)
            </div>
            <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums truncate">
              {stats.driverEarnings > 0 ? formatRupiah(stats.driverEarnings) : 'Rp 0'}
            </div>
          </div>
        </section>

        {/* Segmented filter tabs */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
          role="tablist"
          aria-label="Filter papan driver"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'active'}
            onClick={() => setFilter('active')}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              filter === 'active'
                ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 border-[#013880] dark:border-[#EAA32A]'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            Orderan Aktif ({stats.waiting + stats.inProgress})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'done'}
            onClick={() => setFilter('done')}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              filter === 'done'
                ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 border-[#013880] dark:border-[#EAA32A]'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            Riwayat
          </button>
          {isAdmin && (
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'drivers'}
              onClick={() => setFilter('drivers')}
              className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                filter === 'drivers'
                  ? 'bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 border-[#013880] dark:border-[#EAA32A]'
                  : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              Kelola Driver {applications.length > 0 ? `(${applications.length})` : ''}
            </button>
          )}
        </div>

        {/* Driver Registry (Admin only) */}
        {filter === 'drivers' && isAdmin ? (
          <div className="space-y-5">
            {/* Pengajuan Driver Masuk */}
            <section className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-amber-200/90 dark:border-amber-800/60">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Pengajuan Driver Masuk ({applications.length})
                </h2>
              </div>
              {applications.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada pengajuan driver yang menunggu verifikasi.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {applications.map((app) => (
                    <div
                      key={app.uid}
                      className="py-3.5 flex flex-wrap items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          {app.name} · {app.vehicle}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {app.email}
                          {app.phone ? ` · ${app.phone}` : ''}
                          {app.birthDate ? ` · Lahir: ${app.birthDate}` : ''}
                        </div>
                        {app.vehicleDetail && (
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            Kendaraan: {app.vehicleDetail}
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
                  ))}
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
                  Tambah Driver Manual
                </div>
                <input
                  type="text"
                  required
                  value={newUid}
                  onChange={(e) => setNewUid(e.target.value)}
                  placeholder="Firebase UID driver"
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
                />
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama driver"
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
                />
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email Google driver"
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
                />
                <select
                  value={newVehicle}
                  onChange={(e) => setNewVehicle(e.target.value as DriverRecord['vehicle'])}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
                >
                  <option value="Motor">Motor</option>
                  <option value="Mobil">Mobil</option>
                  <option value="Motor & Mobil">Motor &amp; Mobil</option>
                  <option value="Teknisi">Teknisi</option>
                </select>
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  Simpan Driver
                </button>
              </form>

              <section className="lg:col-span-7 bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  Daftar Driver Terdaftar
                </h2>
                {drivers.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Belum ada driver tambahan terdaftar.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {drivers.map((d) => (
                      <div key={d.uid} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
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
                            {d.email} · {d.vehicle}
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
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-10 text-center border border-slate-200/80 dark:border-slate-800">
            <CheckCircle2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {filter === 'active'
                ? 'Belum ada orderan aktif saat ini'
                : 'Belum ada riwayat order selesai'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visibleOrders.map((order) => {
              const isMine = order.driverUid === user.uid || isAdmin;
              const phoneDigits = order.phone.replace(/\D/g, '').replace(/^0/, '62');
              const badge = getOrderStatusBadge(order);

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
                        {order.estimatedPrice}
                      </div>
                      {order.driverPayout > 0 && (
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                          Jatah: {formatRupiah(order.driverPayout)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200/70 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-300 space-y-1 leading-relaxed">
                    <p>
                      <strong className="font-semibold text-slate-800 dark:text-slate-100">
                        Pemesan:
                      </strong>{' '}
                      {order.customerName} ({order.phone})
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
                          Tujuan:
                        </strong>{' '}
                        {order.destination}
                      </p>
                    )}
                    <p>
                      <strong className="font-semibold text-slate-800 dark:text-slate-100">
                        Waktu:
                      </strong>{' '}
                      {order.pickupTime}
                    </p>
                    {order.notes && order.notes !== '-' && (
                      <p className="whitespace-pre-line">
                        <strong className="font-semibold text-slate-800 dark:text-slate-100">
                          Catatan:
                        </strong>{' '}
                        {order.notes}
                      </p>
                    )}
                  </div>

                  {/* Admin Quote Adjuster */}
                  {isAdmin && order.status !== 'SELESAI' && order.status !== 'BATAL' && (
                    <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        placeholder="Update tarif (Rp)"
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
                        onClick={() => onClaimOrder(order, driverNameInput.trim() || 'Driver MaRide')}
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
                    {order.status === 'DIPICKUP' && isMine && order.stage === 'DALAM PERJALANAN' && (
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
                    {phoneDigits && (
                      <a
                        href={`https://wa.me/${phoneDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-10 px-3 rounded-xl border border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Chat
                      </a>
                    )}
                    {order.mapsLink.includes('https://') && (
                      <a
                        href={order.mapsLink.match(/https:\/\/[^\s]+/)?.[0] || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Maps
                      </a>
                    )}
                    {isAdmin && order.status !== 'SELESAI' && order.status !== 'BATAL' && (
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
    </div>
  );
}