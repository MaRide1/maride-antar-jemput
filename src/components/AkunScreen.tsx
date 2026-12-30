import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  Bell,
  Bike,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  Info,
  LogIn,
  LogOut,
  MessageCircle,
  Moon,
  Send,
  Share,
  Star,
  User as UserIcon,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { WA_ADMIN_1 } from '../lib/constants';
import { db } from '../lib/firebase';
import type { DriverRecord, PartnerSkill, TabName } from '../types';

interface AkunScreenProps {
  user: User | null;
  isAdmin: boolean;
  isDriver: boolean;
  isDriverSuspended?: boolean;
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

const INPUT_CLASS =
  'w-full max-w-full min-w-0 min-h-[44px] px-3 rounded-lg bg-slate-50 dark:bg-[#090d16] border border-slate-200 dark:border-slate-800 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#013880] dark:focus:border-[#EAA32A]';

const SKILL_OPTIONS: { id: PartnerSkill; label: string; desc: string }[] = [
  {
    id: 'driver_motor',
    label: 'Driver Motor',
    desc: 'Ojek Motor, Antar Makanan & Jastip',
  },
  {
    id: 'driver_mobil',
    label: 'Driver Mobil',
    desc: 'Anjem Mobil',
  },
  {
    id: 'service_motor',
    label: 'Servis Motor',
    desc: 'Mekanik servis motor panggilan',
  },
  {
    id: 'service_hp',
    label: 'Service HP',
    desc: 'Teknisi LCD, baterai & software HP',
  },
  {
    id: 'open_trip',
    label: 'Partner Open Trip',
    desc: 'Kelola & buat paket wisata / pendakian',
  },
];

const SOCIAL_LINKS = [
  {
    label: 'Instagram',
    handle: '@maride.id',
    href: 'https://www.instagram.com/maride.id/',
  },
  {
    label: 'TikTok',
    handle: '@maride.id',
    href: 'https://www.tiktok.com/@maride.id',
  },
  {
    label: 'WhatsApp Admin',
    handle: 'Chat langsung',
    href: `https://api.whatsapp.com/send?phone=${WA_ADMIN_1}`,
  },
];

function deriveVehicleFromSkills(skills: PartnerSkill[]): DriverRecord['vehicle'] {
  const hasMotor = skills.includes('driver_motor');
  const hasMobil = skills.includes('driver_mobil');
  if (hasMotor && hasMobil) return 'Motor & Mobil';
  if (hasMobil) return 'Mobil';
  if (hasMotor) return 'Motor';
  return 'Teknisi';
}

function AboutModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const modalNode = (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#013880]/10 dark:bg-[#EAA32A]/15 text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
              <Info className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="about-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Tentang Kami
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Berdiri sejak 2024 · Malang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            aria-label="Tutup modal Tentang Kami"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <p className="leading-relaxed">
            <strong className="text-slate-900 dark:text-slate-100">MaRide</strong>{' '}
            adalah layanan penyedia jasa antar jemput, jastip, servis, serta paket
            perjalanan yang beroperasi sejak 2024.
          </p>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Kanal Resmi
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0b101b] overflow-hidden">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs hover:bg-slate-100/80 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.label}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 truncate">
                      {item.handle}
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0b101b] flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            © 2026 PT MaRide ANTAR JEMPUT
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 rounded-lg bg-[#013880] hover:bg-[#00285c] text-white text-xs font-semibold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
}

interface PartnerApplySheetProps {
  user: User;
  fullName: string;
  birthDate: string;
  phone: string;
  skills: PartnerSkill[];
  vehicleBrand: string;
  plateNumber: string;
  skillDetail: string;
  skillError: string;
  submitting: boolean;
  onChangeFullName: (v: string) => void;
  onChangeBirthDate: (v: string) => void;
  onChangePhone: (v: string) => void;
  onToggleSkill: (id: PartnerSkill) => void;
  onChangeVehicleBrand: (v: string) => void;
  onChangePlateNumber: (v: string) => void;
  onChangeSkillDetail: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

function PartnerApplySheet({
  user,
  fullName,
  birthDate,
  phone,
  skills,
  vehicleBrand,
  plateNumber,
  skillDetail,
  skillError,
  submitting,
  onChangeFullName,
  onChangeBirthDate,
  onChangePhone,
  onToggleSkill,
  onChangeVehicleBrand,
  onChangePlateNumber,
  onChangeSkillDetail,
  onSubmit,
  onClose,
}: PartnerApplySheetProps) {
  const [viewport, setViewport] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  }>(() => {
    const vv = window.visualViewport;
    return {
      top: vv ? vv.offsetTop : 0,
      left: vv ? vv.offsetLeft : 0,
      width: vv ? vv.width : window.innerWidth,
      height: vv ? vv.height : window.innerHeight,
    };
  });

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflowX = html.style.overflowX;
    const prevBodyOverflowX = body.style.overflowX;
    const prevBodyOverflowY = body.style.overflowY;
    const prevBodyTouchAction = body.style.touchAction;

    html.style.overflowX = 'clip';
    body.style.overflowX = 'clip';
    body.style.overflowY = 'hidden';
    body.style.touchAction = 'none';

    const vv = window.visualViewport;
    const updateViewport = () => {
      if (!vv) {
        setViewport({
          top: 0,
          left: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        });
        return;
      }
      setViewport({
        top: vv.offsetTop,
        left: vv.offsetLeft,
        width: vv.width,
        height: vv.height,
      });
    };

    updateViewport();
    vv?.addEventListener('resize', updateViewport);
    vv?.addEventListener('scroll', updateViewport);

    return () => {
      vv?.removeEventListener('resize', updateViewport);
      vv?.removeEventListener('scroll', updateViewport);
      html.style.overflowX = prevHtmlOverflowX;
      body.style.overflowX = prevBodyOverflowX;
      body.style.overflowY = prevBodyOverflowY;
      body.style.touchAction = prevBodyTouchAction;
    };
  }, []);

  const sheetNode = (
    <div
      className="fixed z-[90] flex items-end sm:items-center justify-center bg-black/60 sm:p-4 overflow-hidden select-none"
      style={{
        top: `${viewport.top}px`,
        left: `${viewport.left}px`,
        width: `${viewport.width}px`,
        height: `${viewport.height}px`,
        touchAction: 'none',
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-full sm:max-w-md h-full sm:h-auto sm:max-h-[88vh] bg-white dark:bg-[#111827] sm:rounded-2xl border-t sm:border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden select-text"
        style={{ touchAction: 'pan-y' }}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Daftar sebagai Partner
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pilih keahlian agar orderan yang masuk sesuai bidangmu.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 min-w-0">
          <div
            className="flex-1 overflow-y-auto overflow-x-hidden px-5 py-4 space-y-3 min-w-0"
            style={{
              overscrollBehavior: 'contain',
              WebkitOverflowScrolling: 'touch',
              touchAction: 'pan-y',
            }}
          >
            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => onChangeFullName(e.target.value)}
                placeholder="Sesuai KTP / SIM"
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
              <div className="min-w-0">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Tanggal Lahir
                </label>
                <input
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => onChangeBirthDate(e.target.value)}
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  No. WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => onChangePhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Pilih Peran / Keahlian (boleh lebih dari 1)
              </label>
              <div className="space-y-1.5">
                {SKILL_OPTIONS.map((opt) => {
                  const checked = skills.includes(opt.id);
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#013880]/5 border-[#013880]/40 dark:bg-[#EAA32A]/10 dark:border-[#EAA32A]/50'
                          : 'bg-slate-50 border-slate-200 dark:bg-[#090d16] dark:border-slate-800'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleSkill(opt.id)}
                        className="mt-0.5 accent-[#013880] dark:accent-[#EAA32A] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {opt.desc}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
              {skillError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                  {skillError}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Merek Kendaraan
              </label>
              <input
                type="text"
                value={vehicleBrand}
                onChange={(e) => onChangeVehicleBrand(e.target.value)}
                placeholder="Contoh: Honda Vario 160 / Toyota Avanza"
                className={INPUT_CLASS}
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Plat Nomor
              </label>
              <input
                type="text"
                value={plateNumber}
                onChange={(e) => onChangePlateNumber(e.target.value.toUpperCase())}
                placeholder="Contoh: N 1234 AB"
                className={`${INPUT_CLASS} uppercase tabular-nums`}
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Data Keahlian
              </label>
              <input
                type="text"
                value={skillDetail}
                onChange={(e) => onChangeSkillDetail(e.target.value)}
                placeholder="Contoh: Servis LCD HP / Mekanik motor / Guide Bromo"
                className={INPUT_CLASS}
              />
            </div>

            <div className="rounded-lg bg-slate-50 dark:bg-[#090d16] border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400 flex flex-col gap-0.5 min-w-0">
              <span className="truncate">Email: {user.email}</span>
              <span className="font-mono truncate">UID: {user.uid}</span>
            </div>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#111827] shrink-0">
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-lg bg-[#013880] hover:bg-[#00285c] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Menyimpan...' : 'Simpan & Kirim ke WA Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(sheetNode, document.body);
}

export function AkunScreen({
  user,
  isAdmin,
  isDriver,
  isDriverSuspended = false,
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
  const roleLabel = isAdmin
    ? 'ADMIN'
    : isDriver
    ? 'PARTNER'
    : isDriverSuspended
    ? 'NONAKTIF'
    : user
    ? 'MEMBER'
    : 'GUEST';

  const { canPromptInstall, isInstalled, isInstalling, isIosSafari, promptInstall } =
    useInstallPrompt();
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  const [applyOpen, setApplyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fullName, setFullName] = useState(user?.displayName || localName || '');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState(localPhone || '');
  const [skills, setSkills] = useState<PartnerSkill[]>(['driver_motor']);
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [skillDetail, setSkillDetail] = useState('');
  const [skillError, setSkillError] = useState('');

  const handleInstallClick = async () => {
    const result = await promptInstall();
    if (result === 'ios' || result === 'unavailable') {
      setShowIosGuide((prev) => !prev);
    }
  };

  const handleOpenApply = () => {
    if (isDriverSuspended) return;
    if (!user) {
      onSignIn();
      return;
    }
    setFullName((prev) => prev || user.displayName || localName || '');
    setPhone((prev) => prev || localPhone || '');
    setSkillError('');
    setApplyOpen(true);
  };

  const toggleSkill = (id: PartnerSkill) => {
    setSkillError('');
    setSkills((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || submitting || isDriverSuspended) return;

    if (skills.length === 0) {
      setSkillError('Pilih minimal 1 keahlian / peran partner.');
      return;
    }

    const vehicle = deriveVehicleFromSkills(skills);
    const skillLabels = SKILL_OPTIONS.filter((opt) => skills.includes(opt.id))
      .map((opt) => opt.label)
      .join(', ');

    const cleanBrand = vehicleBrand.trim();
    const cleanPlate = plateNumber.trim().toUpperCase();
    const cleanSkillDetail = skillDetail.trim();
    const vehicleDetail = [
      cleanBrand,
      cleanPlate ? `Plat: ${cleanPlate}` : '',
      cleanSkillDetail ? `Keahlian: ${cleanSkillDetail}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    setSubmitting(true);
    try {
      await setDoc(doc(db, 'driver_applications', user.uid), {
        uid: user.uid,
        name: fullName.trim(),
        email: user.email || '',
        birthDate,
        phone: phone.trim(),
        vehicle,
        skills,
        vehicleBrand: cleanBrand,
        plateNumber: cleanPlate,
        skillDetail: cleanSkillDetail,
        vehicleDetail,
        status: 'PENDING',
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Gagal menyimpan pengajuan partner ke Firestore:', err);
    } finally {
      setSubmitting(false);
    }

    const text = [
      '*PENDAFTARAN PARTNER MARIDE*',
      '',
      `Nama Lengkap: ${fullName.trim()}`,
      `Tanggal Lahir: ${birthDate}`,
      `No. WhatsApp: ${phone.trim()}`,
      `Peran Dipilih: ${skillLabels}`,
      `Kategori Kendaraan: ${vehicle}`,
      `Merek Kendaraan: ${cleanBrand || '-'}`,
      `Plat Nomor: ${cleanPlate || '-'}`,
      `Data Keahlian: ${cleanSkillDetail || '-'}`,
      `Email Google: ${user.email || '-'}`,
      `UID Firebase: ${user.uid}`,
      '',
      'Data sudah tersimpan di database. Mohon diverifikasi dan diaktifkan sebagai partner MaRide. Terima kasih!',
    ].join('\n');

    const waUrl = `https://api.whatsapp.com/send?phone=${WA_ADMIN_1}&text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setApplyOpen(false);
  };

  return (
    <div className="pb-24 lg:pb-12 overflow-x-clip">
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#090d16]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800/90 px-4 sm:px-6 h-14 flex items-center justify-between lg:static lg:bg-transparent lg:dark:bg-transparent lg:border-0 lg:px-6 lg:pt-6 lg:h-auto">
        <div className="flex items-center gap-2.5">
          <h1 className="text-base lg:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Akun
          </h1>
          <span
            className={`px-2 py-0.5 text-[10px] font-semibold tracking-wider rounded ${
              isDriverSuspended && !isAdmin
                ? 'bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70'
                : 'bg-[#013880]/10 text-[#013880] dark:bg-[#EAA32A]/15 dark:text-[#EAA32A]'
            }`}
          >
            {roleLabel}
          </span>
        </div>
        <span className="hidden lg:inline text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          MaRide Malang
        </span>
      </header>

      <div className="px-4 sm:px-6 mt-4 max-w-2xl space-y-5">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#013880] text-white flex items-center justify-center shrink-0">
                <UserIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {displayName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                  {subtitle}
                </div>
              </div>
            </div>

            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-[#013880] hover:bg-[#00285c] text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Masuk
              </button>
            )}
          </div>

          {user && (
            <div className="grid grid-cols-2 border-t border-slate-100 dark:border-slate-800/80 divide-x divide-slate-100 dark:divide-slate-800/80 bg-slate-50/70 dark:bg-[#0b101b] text-[11px]">
              <div className="px-4 py-2 min-w-0">
                <div className="text-slate-400 dark:text-slate-500">Notifikasi</div>
                <div className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                  {notifPermission === 'granted' ? 'Aktif' : 'Belum aktif'}
                </div>
              </div>
              <div className="px-4 py-2 min-w-0">
                <div className="text-slate-400 dark:text-slate-500">UID</div>
                <div className="font-mono text-slate-700 dark:text-slate-300 truncate">
                  {user.uid}
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="space-y-1.5">
          <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Preferensi
          </h2>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
            <div className="px-4 py-3.5 space-y-2.5">
              <div className="flex items-center gap-3">
                <Download className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      Pasang Aplikasi MaRide
                    </span>
                    {isInstalled && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70">
                        <CheckCircle2 className="w-3 h-3" />
                        Terpasang
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {isInstalled
                      ? 'Sudah aktif di layar utama'
                      : 'Tambahkan ke layar utama seperti aplikasi'}
                  </div>
                </div>
                {!isInstalled && (
                  <button
                    type="button"
                    disabled={isInstalling}
                    onClick={handleInstallClick}
                    className="h-9 px-3 rounded-lg bg-[#013880] hover:bg-[#00285c] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {isInstalling ? 'Memproses...' : canPromptInstall ? 'Pasang' : 'Cara Pasang'}
                  </button>
                )}
              </div>

              {(showIosGuide || (!canPromptInstall && !isInstalled && isIosSafari)) && (
                <div className="rounded-lg bg-slate-50 dark:bg-[#0b101b] border border-slate-200/80 dark:border-slate-800 p-2.5 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                  <Share className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0 mt-0.5" />
                  <span>
                    {isIosSafari ? (
                      <>
                        Di Safari iPhone/iPad: ketuk tombol <strong>Bagikan</strong> lalu pilih{' '}
                        <strong>Tambah ke Layar Utama</strong>.
                      </>
                    ) : (
                      <>
                        Di Chrome/Edge: buka menu <strong>⋮</strong> di pojok kanan atas lalu pilih{' '}
                        <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.
                      </>
                    )}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleDark}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
            >
              <Moon className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Mode Gelap
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {darkMode ? 'Aktif' : 'Nonaktif'}
                </div>
              </div>
              <span
                className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                  darkMode
                    ? 'bg-[#013880] dark:bg-[#EAA32A] justify-end'
                    : 'bg-slate-300 dark:bg-slate-700 justify-start'
                }`}
                aria-hidden="true"
              >
                <span className="w-4 h-4 rounded-full bg-white" />
              </span>
            </button>

            <button
              type="button"
              onClick={onEnableNotif}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Notifikasi Pesanan
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {notifPermission === 'granted'
                    ? 'Kabari saat driver menjemput'
                    : 'Ketuk untuk mengizinkan'}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onToggleSfx}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
            >
              {sfxMuted ? (
                <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Suara Notifikasi
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {sfxMuted ? 'Dimatikan' : 'Aktif'}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </section>

        <section className="space-y-1.5">
          <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Dukungan
          </h2>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
            <button
              type="button"
              onClick={() => onGoTab('ulasan')}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
            >
              <Star className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Ulasan
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Lihat &amp; tulis penilaian layanan
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onGoTab('chat')}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Bantuan
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Hubungi admin via WhatsApp
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
            >
              <Info className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Tentang Kami
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Profil MaRide &amp; kanal sosial resmi
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </section>

        <section className="space-y-1.5">
          <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Kemitraan
          </h2>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
            {isAdmin || isDriver ? (
              <button
                type="button"
                onClick={() => onGoTab('driver')}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <Bike className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {isAdmin ? 'Panel Admin & Partner' : 'Papan Partner'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {isAdmin
                      ? 'Kelola order, komisi 15%, & daftar partner'
                      : 'Lihat & proses orderan sesuai keahlian'}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ) : isDriverSuspended ? (
              <button
                type="button"
                onClick={() => onGoTab('chat')}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-rose-50/60 dark:hover:bg-rose-950/20 transition-colors cursor-pointer"
              >
                <Bike className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-rose-700 dark:text-rose-400">
                    Akun Partner Dinonaktifkan
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Hubungi admin untuk informasi pengaktifan kembali
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-rose-400 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenApply}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Daftar sebagai Partner
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {user
                      ? 'Gabung sebagai driver, teknisi, atau mitra trip'
                      : 'Masuk Google dulu untuk mendaftar'}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            )}
          </div>
        </section>

        <footer className="pt-1 text-center text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
          © 2026 PT MaRide ANTAR JEMPUT
        </footer>
      </div>

      {aboutOpen && <AboutModal onClose={() => setAboutOpen(false)} />}

      {applyOpen && user && !isDriverSuspended && (
        <PartnerApplySheet
          user={user}
          fullName={fullName}
          birthDate={birthDate}
          phone={phone}
          skills={skills}
          vehicleBrand={vehicleBrand}
          plateNumber={plateNumber}
          skillDetail={skillDetail}
          skillError={skillError}
          submitting={submitting}
          onChangeFullName={setFullName}
          onChangeBirthDate={setBirthDate}
          onChangePhone={setPhone}
          onToggleSkill={toggleSkill}
          onChangeVehicleBrand={setVehicleBrand}
          onChangePlateNumber={setPlateNumber}
          onChangeSkillDetail={setSkillDetail}
          onSubmit={handleSubmitApplication}
          onClose={() => setApplyOpen(false)}
        />
      )}
    </div>
  );
}