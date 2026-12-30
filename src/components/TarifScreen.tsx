import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Compass,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { calculatePrice, formatRupiah, SERVICES } from '../lib/constants';
import type { ServiceId } from '../types';
import { getServiceTileClasses, ServiceIcon } from './ServiceIcon';

interface TarifScreenProps {
  onOpenOrder: (serviceId: ServiceId) => void;
}

const DISTANCE_PRESETS = [
  { label: '2.5 km (Kos–Kampus)', km: '2.5' },
  { label: '6 km (Dalam Kota)', km: '6' },
  { label: '14 km (Lawang–UM)', km: '14' },
] as const;

export function TarifScreen({ onOpenOrder }: TarifScreenProps) {
  const [selectedService, setSelectedService] = useState<ServiceId>('Ojek Motor');
  const [distanceKm, setDistanceKm] = useState('2.5');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'ride' | 'service'>('all');

  const parsedKm = Math.max(0, parseFloat(distanceKm) || 0);
  const est = calculatePrice(selectedService, parsedKm);

  const visibleServices = useMemo(() => {
    if (categoryFilter === 'service') {
      return SERVICES.filter((s) => s.category === 'service');
    }
    if (categoryFilter === 'ride') {
      return SERVICES.filter((s) => s.category !== 'service');
    }
    return SERVICES;
  }, [categoryFilter]);

  const selectedServiceMeta = useMemo(
    () => SERVICES.find((s) => s.id === selectedService) || SERVICES[0],
    [selectedService]
  );

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      {/* Header ala matic-app dengan identitas MaRide */}
      <header className="relative overflow-hidden bg-[#013880] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#012a63] via-[#013880] to-[#001a3d]"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-[#EAA32A]">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              MaRide · Berdiri sejak 2024
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5">
              Tarif &amp; Simulasi MaRide
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/85 mt-1">
              Transparan, ramah kantong mahasiswa, dan dihitung berdasarkan jarak di Lawang, Singosari &amp; Malang.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-left shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-blue-100/80">Min. Motor</div>
              <div className="text-xs sm:text-sm font-extrabold text-[#EAA32A] tabular-nums">Rp 8.000</div>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-blue-100/80">Min. Mobil</div>
              <div className="text-xs sm:text-sm font-extrabold text-white tabular-nums">Rp 16.000</div>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-blue-100/80">Servis</div>
              <div className="text-xs sm:text-sm font-extrabold text-emerald-300">Bayar Akhir</div>
            </div>
          </div>
        </div>
      </header>

      <div className="px-4 sm:px-6 mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Pricing Sheet */}
        <section className="lg:col-span-7 bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 bg-slate-50/90 dark:bg-[#0b101b] border-b border-slate-200/80 dark:border-slate-800">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Daftar Tarif MaRide
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  categoryFilter === 'all'
                    ? 'bg-[#013880] text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('ride')}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  categoryFilter === 'ride'
                    ? 'bg-[#013880] text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Antar &amp; Jastip
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('service')}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  categoryFilter === 'service'
                    ? 'bg-[#013880] text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Servis
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 px-4 sm:px-5">
            {visibleServices.map((svc) => {
              const isSelected = svc.id === selectedService;
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => {
                    setSelectedService(svc.id);
                    onOpenOrder(svc.id);
                  }}
                  className={`group w-full flex items-center justify-between gap-3 py-3.5 text-left rounded-xl px-2 -mx-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#eaf1fa]/60 dark:bg-slate-800/60'
                      : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200/80 dark:border-slate-700/80 shrink-0 ${getServiceTileClasses(svc.iconName)}`}
                    >
                      <ServiceIcon name={svc.iconName} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {svc.tarifLabel}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {svc.label}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-[#013880] dark:text-[#EAA32A] tabular-nums whitespace-nowrap">
                      {svc.priceStart}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#013880] dark:group-hover:text-[#EAA32A] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed px-4 sm:px-5 py-3.5 bg-slate-50/60 dark:bg-[#0b101b]/60 border-t border-slate-100 dark:border-slate-800">
            Tarif antar dihitung dari jarak jalan (minimum Rp 8.000 untuk motor/makanan/jastip,
            dan mulai Rp 16.000 untuk mobil). Untuk servis HP &amp; motor, booking dulu dan
            pembayaran/nota otomatis dikonfirmasi setelah pekerjaan selesai.
          </p>
        </section>

        {/* Interactive Estimator */}
        <section className="lg:col-span-5 bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3 mb-4 pb-3.5 border-b border-slate-100 dark:border-slate-800">
            <span className="w-9 h-9 rounded-xl bg-[#eaf1fa] dark:bg-[#0b101b] border border-slate-200/80 dark:border-slate-700 text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                Simulasi Estimasi MaRide
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cek perkiraan biaya sebelum pesan
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Pilih Layanan
              </label>
              <select
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value as ServiceId)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40 focus:border-[#013880] dark:focus:border-[#EAA32A]"
              >
                {SERVICES.filter((s) => s.category !== 'service').map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.tarifLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Perkiraan Jarak (km)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="60"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40 focus:border-[#013880] dark:focus:border-[#EAA32A]"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {DISTANCE_PRESETS.map((preset) => (
                  <button
                    key={preset.km}
                    type="button"
                    onClick={() => setDistanceKm(preset.km)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                      distanceKm === preset.km
                        ? 'bg-[#013880] text-white border-[#013880]'
                        : 'bg-slate-50 dark:bg-[#0b101b] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <MapPin className="w-3 h-3 inline mr-1 -mt-0.5" />
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-baseline justify-between rounded-xl px-4 py-3.5 bg-[#f8fafc] dark:bg-[#0b101b] border border-slate-200/80 dark:border-slate-800">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Perkiraan tarif
                </div>
                <div className="text-[11px] text-slate-400">
                  {selectedServiceMeta.label} · {parsedKm > 0 ? `${parsedKm} km` : '—'}
                </div>
              </div>
              <span className="text-xl font-bold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                {parsedKm > 0 ? formatRupiah(est) : '—'}
              </span>
            </div>

            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-emerald-900 dark:text-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Estimasi awal sebelum potongan/promo. Nota otomatis tersedia di riwayat order setelah selesai.
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenOrder(selectedService)}
              className="w-full h-11 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Pesan {selectedService === 'Ojek Motor' ? 'Antar Motor' : selectedService}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}