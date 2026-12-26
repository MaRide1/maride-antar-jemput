import { useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  Bell,
  Bike,
  ChevronRight,
  LogIn,
  LogOut,
  MessageCircle,
  Moon,
  Send,
  Star,
  User as UserIcon,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { WA_ADMIN_1 } from '../lib/constants';
import { db } from '../lib/firebase';
import type { DriverRecord, TabName } from '../types';

interface AkunScreenProps {
  user: User | null;
  isAdmin: boolean;
  isDriver: boolean;
  localName: string;
  localPhone: string;
  darkMode: boolean;
  sfxMuted: boolean;
  notifPermission: string;
  onToggleDark: () => void;
  onToggleSfx: () => void;
  onEnableNotif: () => void;
  onGoTab: (tab: TabName) => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function AkunScreen({
  user,
  isAdmin,
  isDriver,
  localName,
  localPhone,
  darkMode,
  sfxMuted,
  notifPermission,
  onToggleDark,
  onToggleSfx,
  onEnableNotif,
  onGoTab,
  onSignIn,
  onSignOut,
}: AkunScreenProps) {
  const displayName = user?.displayName || localName || 'Pelanggan';
  const subtitle = user?.email || localPhone || 'Belum masuk akun';

  const [applyOpen, setApplyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fullName, setFullName] = useState(user?.displayName || localName || '');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState(localPhone || '');
  const [vehicle, setVehicle] = useState<DriverRecord['vehicle']>('Motor');
  const [vehicleDetail, setVehicleDetail] = useState('');

  const handleOpenApply = () => {
    if (!user) {
      onSignIn();
      return;
    }
    setFullName((prev) => prev || user.displayName || localName || '');
    setPhone((prev) => prev || localPhone || '');
    setApplyOpen(true);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || submitting) return;

    setSubmitting(true);
    try {
      // 1. Simpan ke Firestore (koleksi driver_applications)
      await setDoc(doc(db, 'driver_applications', user.uid), {
        uid: user.uid,
        name: fullName.trim(),
        email: user.email || '',
        birthDate,
        phone: phone.trim(),
        vehicle,
        vehicleDetail: vehicleDetail.trim(),
        status: 'PENDING',
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Gagal menyimpan pengajuan driver ke Firestore:', err);
    } finally {
      setSubmitting(false);
    }

    // 2. Buka WhatsApp Admin dengan format pesan rapi
    const text = [
      '*PENDAFTARAN DRIVER MARIDE*',
      '',
      `Nama Lengkap: ${fullName.trim()}`,
      `Tanggal Lahir: ${birthDate}`,
      `No. WhatsApp: ${phone.trim()}`,
      `Jenis Kendaraan: ${vehicle}`,
      `Merk / Plat Nomor: ${vehicleDetail.trim()}`,
      `Email Google: ${user.email || '-'}`,
      `UID Firebase: ${user.uid}`,
      '',
      'Data sudah tersimpan di database. Mohon diverifikasi dan diaktifkan sebagai driver MaRide. Terima kasih!',
    ].join('\n');

    const waUrl = `https://api.whatsapp.com/send?phone=${WA_ADMIN_1}&text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setApplyOpen(false);
  };

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      <div className="bg-[#013880] text-white px-5 sm:px-7 py-5 lg:rounded-t-3xl lg:mx-6 lg:mt-6">
        <h1 className="text-lg sm:text-xl font-extrabold">Akun</h1>
        <p className="text-xs sm:text-sm text-blue-100/90 mt-1">
          Pengaturan profil, tampilan, notifikasi, dan kemitraan driver.
        </p>
      </div>

      <div className="px-4 sm:px-6 mt-5 max-w-2xl space-y-3">
        {/* Profile Card */}
        <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-13 h-13 rounded-full bg-[#013880] text-white flex items-center justify-center shrink-0">
              <UserIcon className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {displayName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {subtitle}
              </div>
              {(isAdmin || isDriver) && (
                <div className="text-[11px] font-bold text-[#013880] dark:text-[#EAA32A] mt-0.5">
                  {isAdmin ? 'Admin · Driver aktif' : 'Driver terdaftar'}
                </div>
              )}
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              Masuk
            </button>
          )}
        </div>

        {/* Dark mode toggle */}
        <button
          type="button"
          onClick={onToggleDark}
          className="w-full flex items-center gap-3.5 p-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 text-left cursor-pointer"
        >
          <span className="w-10 h-10 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
            <Moon className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white">Mode Gelap</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Nyaman dipakai malam hari
            </div>
          </div>
          <span
            className={`w-12 h-7 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
              darkMode ? 'bg-[#EAA32A] justify-end' : 'bg-slate-300 dark:bg-slate-600 justify-start'
            }`}
            aria-hidden="true"
          >
            <span className="w-6 h-6 rounded-full bg-white shadow-sm" />
          </span>
        </button>

        {/* Ulasan */}
        <button
          type="button"
          onClick={() => onGoTab('ulasan')}
          className="w-full flex items-center gap-3.5 p-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 text-left cursor-pointer"
        >
          <span className="w-10 h-10 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
            <Star className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white">Ulasan</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Baca &amp; tulis ulasan
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {/* Bantuan */}
        <button
          type="button"
          onClick={() => onGoTab('chat')}
          className="w-full flex items-center gap-3.5 p-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 text-left cursor-pointer"
        >
          <span className="w-10 h-10 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
            <MessageCircle className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white">Bantuan</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Chat admin lewat WhatsApp
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {/* Notifikasi */}
        <button
          type="button"
          onClick={onEnableNotif}
          className="w-full flex items-center gap-3.5 p-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 text-left cursor-pointer"
        >
          <span className="w-10 h-10 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              Notifikasi Pesanan
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {notifPermission === 'granted'
                ? 'Aktif · Kabari saat driver menjemput'
                : 'Kabari saat driver menjemput'}
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {/* Suara Notifikasi */}
        <button
          type="button"
          onClick={onToggleSfx}
          className="w-full flex items-center gap-3.5 p-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 text-left cursor-pointer"
        >
          <span className="w-10 h-10 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
            {sfxMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              Suara Notifikasi
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {sfxMuted ? 'Dimatikan' : 'Aktif'}
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {/* Mode Driver / Panel Admin (hanya tampil untuk Admin & Driver) */}
        {(isAdmin || isDriver) && (
          <button
            type="button"
            onClick={() => onGoTab('driver')}
            className="w-full flex items-center gap-3.5 p-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-sm border border-[#013880]/20 dark:border-[#EAA32A]/30 text-left cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-[#013880] text-white dark:bg-[#EAA32A] dark:text-[#0f172a] flex items-center justify-center shrink-0">
              <Bike className="w-5 h-5" />
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {isAdmin ? 'Panel Admin & Driver' : 'Papan Driver'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isAdmin
                  ? 'Kelola orderan, komisi 15%, & daftar driver'
                  : 'Lihat & proses orderan masuk'}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        )}

        {/* Daftar sebagai Driver (hanya tampil untuk konsumen biasa) */}
        {!isAdmin && !isDriver && (
          <button
            type="button"
            onClick={handleOpenApply}
            className="w-full flex items-center gap-3.5 p-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 text-left cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Daftar sebagai Driver
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {user
                  ? 'Simpan data & kirim UID otomatis ke WhatsApp admin'
                  : 'Masuk dengan Google terlebih dahulu untuk mendaftar'}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        )}

        <p className="text-center text-[11px] text-slate-400 dark:text-slate-500 pt-2">
          © 2026 PT MaRide ANTAR JEMPUT
        </p>
      </div>

      {/* Modal Form Pendaftaran Driver */}
      {applyOpen && user && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#1e293b] rounded-3xl p-6 shadow-2xl animate-fade-in max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#013880] dark:text-[#EAA32A]">
                  Daftar sebagai Driver
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Data tersimpan ke sistem &amp; terkirim ke WA Admin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitApplication} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Sesuai KTP / SIM"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Lahir
                </label>
                <input
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  No. WhatsApp Aktif
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Jenis Kendaraan / Keahlian
                </label>
                <select
                  value={vehicle}
                  onChange={(e) => setVehicle(e.target.value as DriverRecord['vehicle'])}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="Motor">Motor</option>
                  <option value="Mobil">Mobil</option>
                  <option value="Motor & Mobil">Motor &amp; Mobil</option>
                  <option value="Teknisi">Teknisi</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Merk &amp; Plat Nomor Kendaraan
                </label>
                <input
                  type="text"
                  required
                  value={vehicleDetail}
                  onChange={(e) => setVehicleDetail(e.target.value)}
                  placeholder="Contoh: Honda Beat - N 1234 AB"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] p-3 text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5">
                <div>
                  <strong className="text-slate-700 dark:text-slate-200">Email:</strong>{' '}
                  {user.email}
                </div>
                <div className="font-mono break-all">
                  <strong className="font-sans text-slate-700 dark:text-slate-200">UID:</strong>{' '}
                  {user.uid}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] rounded-xl bg-[#25D366] hover:bg-[#1fb959] disabled:opacity-60 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Menyimpan...' : 'Kirim & Simpan Pendaftaran'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}