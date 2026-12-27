import { useState } from 'react';
import { ArrowRight, Calculator } from 'lucide-react';
import { calculatePrice, formatRupiah, SERVICES } from '../lib/constants';
import type { ServiceId } from '../types';
import { getServiceTileClasses, ServiceIcon } from './ServiceIcon';

interface TarifScreenProps {
  onOpenOrder: (serviceId: ServiceId) => void;
}

export function TarifScreen({ onOpenOrder }: TarifScreenProps) {
  const [selectedService, setSelectedService] = useState<ServiceId>('Ojek Motor');
  const [distanceKm, setDistanceKm] = useState('2.5');

  const parsedKm = Math.max(0, parseFloat(distanceKm) || 0);
  const est = calculatePrice(selectedService, parsedKm);

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      {/* Header */}
      <header className="relative overflow-hidden bg-[#013880] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#012a63] via-[#013880] to-[#001a3d]"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-blue-100/90">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EAA32A]" aria-hidden="true" />
              Transparansi Biaya
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5">
              Tarif Layanan
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/85 mt-1">
              Transparan, ramah kantong mahasiswa, dan dihitung berdasarkan jarak.
            </p>
          </div>
        </div>
      </header>

      <div className="px-4 sm:px-6 mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Pricing Sheet */}
        <section className="lg:col-span-7 bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-4 sm:px-5 py-3 bg-slate-50/90 dark:bg-[#0b101b] border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <span>Layanan</span>
            <span>Mulai Dari</span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 px-4 sm:px-5">
            {SERVICES.map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => onOpenOrder(svc.id)}
                className="group w-full flex items-center justify-between gap-3 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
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
            ))}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed px-4 sm:px-5 py-3.5 bg-slate-50/60 dark:bg-[#0b101b]/60 border-t border-slate-100 dark:border-slate-800">
            Tarif antar dihitung dari jarak jalan (minimum Rp 8.000 untuk motor/makanan/jastip,
            dan mulai Rp 16.000 untuk mobil). Untuk servis motor, harga final dikonfirmasi admin
            setelah pesanan masuk.
          </p>
        </section>

        {/* Interactive Estimator */}
        <section className="lg:col-span-5 bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-3 mb-4 pb-3.5 border-b border-slate-100 dark:border-slate-800">
            <span className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200/80 dark:border-slate-700 text-[#013880] dark:text-[#EAA32A] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                Simulasi Estimasi Tarif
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
            </div>

            <div className="flex items-baseline justify-between rounded-xl px-4 py-3.5 bg-slate-50 dark:bg-[#0b101b] border border-slate-200/80 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Perkiraan tarif
              </span>
              <span className="text-xl font-bold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                {parsedKm > 0 ? formatRupiah(est) : '—'}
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