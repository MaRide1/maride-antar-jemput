import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Search,
  ShieldCheck,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import type { OrderRecord, ServiceId } from '../types';

export interface ServicePackageItem {
  id: string;
  category: 'hp' | 'motor';
  serviceId: ServiceId;
  title: string;
  badge: string;
  priceStartRaw: number;
  durationLabel: string;
  summary: string;
  checklist: string[];
}

const SERVICE_PACKAGES: ServicePackageItem[] = [
  {
    id: 'hp-cek-diagnosa',
    category: 'hp',
    serviceId: 'Service HP',
    title: 'Cek & Diagnosa HP',
    badge: 'Estimasi Awal',
    priceStartRaw: 35000,
    durationLabel: '± 30–60 mnt',
    summary:
      'Pengecekan awal mati total, konektor cas, mic/speaker, atau kendala software sebelum eksekusi sparepart.',
    checklist: [
      'Cek arus & jalur pengisian',
      'Laporan kendala via chat nota order',
      'Konfirmasi biaya sparepart sebelum ganti',
    ],
  },
  {
    id: 'hp-lcd-baterai',
    category: 'hp',
    serviceId: 'Service HP',
    title: 'Ganti LCD / Baterai HP',
    badge: 'Populer',
    priceStartRaw: 85000,
    durationLabel: '± 1–2 jam',
    summary:
      'Penanganan layar retak/ghost touch, baterai kembung, atau drop daya dengan koordinasi teknisi MaRide.',
    checklist: [
      'Uji touch & charging sebelum serah terima',
      'Catatan tipe unit & seri di nota order',
      'Bisa antar-jemput unit area Malang/Lawang',
    ],
  },
  {
    id: 'hp-software',
    category: 'hp',
    serviceId: 'Service HP',
    title: 'Perbaikan Software & Backup',
    badge: 'Teknisi HP',
    priceStartRaw: 50000,
    durationLabel: '± 45–90 mnt',
    summary:
      'Penanganan bootloop, lemot berat, gagal update, atau pembersihan storage sesuai kesepakatan.',
    checklist: [
      'Konfirmasi data sebelum tindakan',
      'Tanpa klaim sepihak di luar nota',
      'Verifikasi pembayaran QRIS sesuai aturan MaRide',
    ],
  },
  {
    id: 'motor-servis-ringan',
    category: 'motor',
    serviceId: 'Servis Motor',
    title: 'Servis Ringan & Ganti Oli',
    badge: 'Paling Sering',
    priceStartRaw: 65000,
    durationLabel: '± 45–75 mnt',
    summary:
      'Pembersihan filter udara, cek tekanan ban, rem, rantai/CVT, serta penggantian oli mesin.',
    checklist: [
      'Cek rem depan/belakang & lampu',
      'Estimasi oli/part dikonfirmasi di chat',
      'Masuk antrean partner skill service_motor',
    ],
  },
  {
    id: 'motor-cvt-tuneup',
    category: 'motor',
    serviceId: 'Servis Motor',
    title: 'Tune Up & Pembersihan CVT',
    badge: 'Matic & Bebek',
    priceStartRaw: 95000,
    durationLabel: '± 1–2 jam',
    summary:
      'Mengurangi gredek CVT, bersihkan throttle body/karburator, dan setel ulang kenyamanan tarikan.',
    checklist: [
      'Cek roller, v-belt & kampas ganda',
      'Foto/catatan kondisi komponen di chat',
      'Jadwal jemput/bengkel fleksibel',
    ],
  },
  {
    id: 'motor-darurat',
    category: 'motor',
    serviceId: 'Servis Motor',
    title: 'Bantuan Mogok / Cek Kelistrikan',
    badge: 'Respons Cepat',
    priceStartRaw: 45000,
    durationLabel: '± 30–60 mnt',
    summary:
      'Penelusuran aki soak, sekring putus, busi, atau motor susah starter di lokasi/rumah.',
    checklist: [
      'Fokus diagnosa titik gangguan utama',
      'Biaya penggantian part menyusul persetujuan',
      'Terintegrasi dengan alur order MaRide',
    ],
  },
];

interface ServiceCatalogScreenProps {
  initialCategory?: 'all' | 'hp' | 'motor';
  activeServiceOrders?: OrderRecord[];
  onBack: () => void;
  onSelectServiceOrder: (
    serviceId: ServiceId,
    prefill: { destination: string; notes: string }
  ) => void;
}

const INPUT_CLASS =
  'w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40';

export function ServiceCatalogScreen({
  initialCategory = 'all',
  activeServiceOrders = [],
  onBack,
  onSelectServiceOrder,
}: ServiceCatalogScreenProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'hp' | 'motor'>(
    initialCategory
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPkg, setSelectedPkg] = useState<ServicePackageItem | null>(null);
  const [deviceModel, setDeviceModel] = useState('');
  const [complaintDetail, setComplaintDetail] = useState('');

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SERVICE_PACKAGES.filter((pkg) => {
      if (categoryFilter !== 'all' && pkg.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        pkg.title.toLowerCase().includes(q) ||
        pkg.summary.toLowerCase().includes(q) ||
        pkg.badge.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  const handleOpenDetail = (pkg: ServicePackageItem) => {
    setDeviceModel('');
    setComplaintDetail('');
    setSelectedPkg(pkg);
  };

  const handleProceedOrder = (
    pkg: ServicePackageItem,
    modelText = '',
    complaintText = ''
  ) => {
    const destination =
      pkg.category === 'hp'
        ? 'Workshop / Teknisi Service HP MaRide'
        : 'Bengkel / Mekanik Servis Motor MaRide';

    const notes = [
      `Paket: ${pkg.title}`,
      `Estimasi mulai: ${formatRupiah(pkg.priceStartRaw)} (${pkg.durationLabel})`,
      modelText.trim() ? `Unit/Tipe: ${modelText.trim()}` : 'Unit/Tipe: Diisi di form',
      complaintText.trim()
        ? `Keluhan awal: ${complaintText.trim()}`
        : 'Keluhan awal: Menunggu diagnosa teknisi',
      'Catatan: Nota & foto diagnosa dibagikan lewat chat order; QRIS wajib terverifikasi admin sebelum claim.',
    ].join(' | ');

    setSelectedPkg(null);
    onSelectServiceOrder(pkg.serviceId, {
      destination,
      notes,
    });
  };

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      <header className="relative overflow-hidden bg-gradient-to-br from-[#013880] to-[#0a2540] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-slate-200/15 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-[#EAA32A]">
              <Wrench className="w-3.5 h-3.5" />
              Katalog Teknisi &amp; Bengkel MaRide
            </p>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">
              Service HP &amp; Servis Motor
            </h1>
            <p className="text-xs text-slate-200/90">
              Pilih paket estimasi lalu lanjutkan diagnosa &amp; nota ke OrderModal MaRide
            </p>
          </div>
        </div>
      </header>

      <div className="px-4 sm:px-6 mt-5 space-y-5">
        <div className="bg-white dark:bg-[#111827] rounded-2xl p-3.5 border border-slate-200/90 dark:border-slate-800 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari paket LCD, baterai, ganti oli, CVT, atau diagnosa..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`h-9 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-[#013880] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('hp')}
              className={`h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                categoryFilter === 'hp'
                  ? 'bg-[#013880] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> HP
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('motor')}
              className={`h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                categoryFilter === 'motor'
                  ? 'bg-[#013880] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" /> Motor
            </button>
          </div>
        </div>

        {activeServiceOrders.length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <div className="text-xs font-extrabold text-[#013880] dark:text-[#EAA32A]">
              Order Service Aktif Kamu ({activeServiceOrders.length})
            </div>
            {activeServiceOrders.slice(0, 3).map((ord) => (
              <div
                key={ord.orderId}
                className="flex items-center justify-between text-xs py-1.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
              >
                <span className="font-bold truncate">
                  #{ord.orderId} · {ord.serviceName}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {ord.stage}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPackages.map((pkg) => {
            const Icon = pkg.category === 'hp' ? Smartphone : Wrench;
            return (
              <article
                key={pkg.id}
                className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-4 shadow-sm hover:border-[#013880]/40 dark:hover:border-[#EAA32A]/40 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[#013880] dark:text-[#EAA32A] text-[10px] font-extrabold">
                          {pkg.badge}
                        </span>
                        <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                          {pkg.title}
                        </h2>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                        Mulai {formatRupiah(pkg.priceStartRaw)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {pkg.durationLabel}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pkg.summary}
                  </p>

                  <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                    {pkg.checklist.map((item) => (
                      <li key={item} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleOpenDetail(pkg)}
                    className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Diagnosa
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProceedOrder(pkg)}
                    className="flex-1 h-10 px-4 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Pesan Paket Ini
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {selectedPkg && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Diagnosa ${selectedPkg.title}`}
        >
          <div className="w-full max-w-lg bg-white dark:bg-[#111827] rounded-t-3xl sm:rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-extrabold text-[#013880] dark:text-[#EAA32A]">
                  {selectedPkg.category === 'hp' ? 'Teknisi HP' : 'Mekanik Motor'}
                </div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {selectedPkg.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                aria-label="Tutup modal"
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {selectedPkg.category === 'hp'
                  ? 'Merk & Tipe HP'
                  : 'Jenis & Tahun Motor'}
              </span>
              <input
                type="text"
                value={deviceModel}
                onChange={(e) => setDeviceModel(e.target.value)}
                placeholder={
                  selectedPkg.category === 'hp'
                    ? 'Contoh: Redmi Note 12 / iPhone 11'
                    : 'Contoh: Honda Beat 2021 / Vario 150'
                }
                className={INPUT_CLASS}
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Keluhan / Catatan Awal
              </span>
              <textarea
                rows={3}
                value={complaintDetail}
                onChange={(e) => setComplaintDetail(e.target.value)}
                placeholder="Ceritakan gejala singkat agar teknisi siap sebelum dihubungi..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
            </label>

            <div className="rounded-xl bg-[#f8fafc] dark:bg-[#0b101b] p-3 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Estimasi {formatRupiah(selectedPkg.priceStartRaw)} adalah patokan awal.
                Nota final &amp; foto sparepart dikirim lewat chat order MaRide.
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                handleProceedOrder(selectedPkg, deviceModel, complaintDetail)
              }
              className="w-full h-11 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-sm font-bold cursor-pointer transition-colors"
            >
              Lanjut ke Form Order MaRide
            </button>
          </div>
        </div>
      )}
    </div>
  );
}