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
        <div className="bg-[#013880] text-white px-5 sm:px-7 py-5 lg:rounded-t-3xl lg:mx-6 lg:mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-lg font-extrabold">Papan Driver</h1>
        </div>
        <div className="px-4 sm:px-6 mt-6 max-w-md mx-auto">
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-6 text-center shadow-sm border border-slate-100 dark:border-slate-800">
            <ShieldCheck className="w-10 h-10 text-[#013880] dark:text-[#EAA32A] mx-auto mb-3" />
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Masuk Akun Driver / Admin
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Papan orderan dilindungi autentikasi Google agar data pelanggan tetap aman.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-sm font-bold cursor-pointer"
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
        <div className="bg-[#013880] text-white px-5 sm:px-7 py-5 lg:rounded-t-3xl lg:mx-6 lg:mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-lg font-extrabold">Papan Driver</h1>
        </div>
        <div className="px-4 sm:px-6 mt-6 max-w-md mx-auto">
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-6 text-center shadow-sm border border-slate-100 dark:border-slate-800 space-y-3">
            <ShieldCheck className="w-10 h-10 text-amber-500 mx-auto" />
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Akun belum terdaftar sebagai driver
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Berikan UID berikut kepada admin MaRide Antar Jemput untuk mengaktifkan akses driver:
            </p>
            <div className="bg-[#f2f5fa] dark:bg-[#0f172a] rounded-xl p-3 text-xs font-mono text-slate-800 dark:text-slate-200 break-all select-all">
              {user.uid}
            </div>
            <button
              type="button"
              onClick={onBack}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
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
      <div className="bg-[#013880] text-white px-5 sm:px-7 py-5 lg:rounded-t-3xl lg:mx-6 lg:mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold">Papan Driver</h1>
            <p className="text-xs text-blue-100/90">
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
          className="min-h-[38px] px-3 rounded-xl bg-white/15 text-white placeholder:text-blue-200 text-xs font-bold border border-white/20 focus:outline-none"
        />
      </div>

      <div className="px-4 sm:px-6 mt-5 space-y-5">
        {/* KPI Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Menunggu
            </div>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-[#EAA32A] mt-1 tabular-nums">
              {stats.waiting}
            </div>
          </div>
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Berjalan
            </div>
            <div className="text-2xl font-extrabold text-[#013880] dark:text-blue-400 mt-1 tabular-nums">
              {stats.inProgress}
            </div>
          </div>
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Selesai
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              {stats.doneCount}
            </div>
          </div>
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Pendapatan Driver (85%)
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums truncate">
              {stats.driverEarnings > 0 ? formatRupiah(stats.driverEarnings) : 'Rp 0'}
            </div>
          </div>
        </div>

        {/* Segmented filter tabs */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setFilter('active')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'active'
                ? 'bg-white dark:bg-[#1e293b] text-[#013880] dark:text-[#EAA32A] shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Orderan Aktif ({stats.waiting + stats.inProgress})
          </button>
          <button
            type="button"
            onClick={() => setFilter('done')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'done'
                ? 'bg-white dark:bg-[#1e293b] text-[#013880] dark:text-[#EAA32A] shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Riwayat
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setFilter('drivers')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                filter === 'drivers'
                  ? 'bg-white dark:bg-[#1e293b] text-[#013880] dark:text-[#EAA32A] shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Kelola Driver {applications.length > 0 ? `(${applications.length})` : ''}
            </button>
          )}
        </div>

        {/* Driver Registry (Admin only) */}
        {filter === 'drivers' && isAdmin ? (
          <div className="space-y-5">
            {/* Pengajuan Driver Masuk (1-klik Terima / Tolak) */}
            <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-5 shadow-sm border border-amber-200 dark:border-amber-800/60">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white mb-3">
                Pengajuan Driver Masuk ({applications.length})
              </h2>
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
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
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
                              className="text-xs font-bold text-[#013880] dark:text-[#EAA32A] inline-flex items-center gap-1 underline"
                            >
                              Lihat SIM <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {app.stnkUrl && (
                            <a
                              href={app.stnkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-bold text-[#013880] dark:text-[#EAA32A] inline-flex items-center gap-1 underline"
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
                          className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Terima
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectApplication(app)}
                          className="min-h-[38px] px-3.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-xs font-bold cursor-pointer"
                        >
                          Tolak
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleAddDriver}
                className="lg:col-span-5 bg-white dark:bg-[#1e293b] rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                  <UserPlus className="w-4 h-4 text-[#013880] dark:text-[#EAA32A]" />
                  Tambah Driver Manual
                </div>
                <input
                  type="text"
                  required
                  value={newUid}
                  onChange={(e) => setNewUid(e.target.value)}
                  placeholder="Firebase UID driver"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama driver"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email Google driver"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
                <select
                  value={newVehicle}
                  onChange={(e) => setNewVehicle(e.target.value as DriverRecord['vehicle'])}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="Motor">Motor</option>
                  <option value="Mobil">Mobil</option>
                  <option value="Motor & Mobil">Motor &amp; Mobil</option>
                  <option value="Teknisi">Teknisi</option>
                </select>
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-sm font-bold cursor-pointer"
                >
                  Simpan Driver
                </button>
              </form>

              <div className="lg:col-span-7 bg-white dark:bg-[#1e293b] rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-800">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white mb-3">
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
                          <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {d.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {d.email} · {d.vehicle} · {d.active ? 'Aktif' : 'Nonaktif'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSaveDriver({ ...d, active: !d.active })}
                          className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                        >
                          {d.active ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-10 text-center border border-slate-100 dark:border-slate-800">
            <CheckCircle2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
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
              return (
                <article
                  key={order.orderId}
                  className="bg-white dark:bg-[#1e293b] rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/70 dark:border-slate-700 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                        {order.serviceName}
                      </h2>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {order.orderId} · {order.status} · {order.stage}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                        {order.estimatedPrice}
                      </div>
                      {order.driverPayout > 0 && (
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                          Jatah: {formatRupiah(order.driverPayout)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 leading-relaxed">
                    <p>
                      <strong className="text-slate-800 dark:text-slate-100">Pemesan:</strong>{' '}
                      {order.customerName} ({order.phone})
                    </p>
                    <p>
                      <strong className="text-slate-800 dark:text-slate-100">Jemput:</strong>{' '}
                      {order.pickupAddress}
                    </p>
                    {order.destination && order.destination !== '-' && (
                      <p>
                        <strong className="text-slate-800 dark:text-slate-100">Tujuan:</strong>{' '}
                        {order.destination}
                      </p>
                    )}
                    <p>
                      <strong className="text-slate-800 dark:text-slate-100">Waktu:</strong>{' '}
                      {order.pickupTime}
                    </p>
                    {order.notes && order.notes !== '-' && (
                      <p className="whitespace-pre-line">
                        <strong className="text-slate-800 dark:text-slate-100">Catatan:</strong>{' '}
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
                        className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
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
                        className="min-h-[38px] px-3 rounded-lg bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] text-xs font-bold cursor-pointer whitespace-nowrap"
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
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        Ambil Order
                      </button>
                    )}
                    {order.status === 'DIPICKUP' && isMine && order.stage === 'DIAMBIL' && (
                      <button
                        type="button"
                        onClick={() => onAdvanceStage(order, 'MENUJU LOKASI')}
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#EAA32A] hover:bg-[#d8941e] text-[#0f172a] text-xs font-extrabold cursor-pointer whitespace-nowrap"
                      >
                        Menuju Lokasi
                      </button>
                    )}
                    {order.status === 'DIPICKUP' && isMine && order.stage === 'MENUJU LOKASI' && (
                      <button
                        type="button"
                        onClick={() => onAdvanceStage(order, 'DALAM PERJALANAN')}
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        Mulai Antar / Kerjakan
                      </button>
                    )}
                    {order.status === 'DIPICKUP' && isMine && order.stage === 'DALAM PERJALANAN' && (
                      <button
                        type="button"
                        onClick={() => onCompleteOrder(order)}
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        Selesaikan Order
                      </button>
                    )}
                    {order.status === 'DIPICKUP' && isMine && (
                      <button
                        type="button"
                        onClick={() => onReleaseOrder(order)}
                        className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
                      >
                        Lepas
                      </button>
                    )}
                    {phoneDigits && (
                      <a
                        href={`https://wa.me/${phoneDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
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
                        className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Maps
                      </a>
                    )}
                    {isAdmin && order.status !== 'SELESAI' && order.status !== 'BATAL' && (
                      <button
                        type="button"
                        onClick={() => onCancelOrder(order)}
                        className="min-h-[40px] px-3 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-xs font-bold cursor-pointer whitespace-nowrap"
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