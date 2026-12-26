import type { User } from 'firebase/auth';
import {
  Bell,
  Bike,
  ChevronRight,
  LogIn,
  LogOut,
  MessageCircle,
  Moon,
  Star,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { TabName } from '../types';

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

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      <div className="bg-[#013880] text-white px-5 sm:px-7 py-5 lg:rounded-t-3xl lg:mx-6 lg:mt-6">
        <h1 className="text-lg sm:text-xl font-extrabold">Akun</h1>
        <p className="text-xs sm:text-sm text-blue-100/90 mt-1">
          Pengaturan profil, tampilan, notifikasi, dan Mode Driver.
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

        {/* Mode Driver */}
        <button
          type="button"
          onClick={() => onGoTab('driver')}
          className="w-full flex items-center gap-3.5 p-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 text-left cursor-pointer"
        >
          <span className="w-10 h-10 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
            <Bike className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white">Mode Driver</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Papan orderan khusus driver &amp; admin
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <p className="text-center text-[11px] text-slate-400 dark:text-slate-500 pt-2">
          © 2026 PT MaRide ANTAR JEMPUT
        </p>
      </div>
    </div>
  );
}