import { useState } from 'react';
import { Calculator } from 'lucide-react';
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
      <div className="bg-[#013880] text-white px-5 sm:px-7 py-5 lg:rounded-t-3xl lg:mx-6 lg:mt-6">
        <h1 className="text-lg sm:text-xl font-extrabold">Tarif Layanan</h1>
        <p className="text-xs sm:text-sm text-blue-100/90 mt-1">
          Transparan, ramah kantong mahasiswa, dan dihitung berdasarkan jarak.
        </p>
      </div>

      <div className="px-4 sm:px-6 mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Price table */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1e293b] rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-100 dark:border-slate-800">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {SERVICES.map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => onOpenOrder(svc.id)}
                className="w-full flex items-center justify-between gap-3 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${getServiceTileClasses(svc.iconName)}`}
                  >
                    <ServiceIcon name={svc.iconName} className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {svc.tarifLabel}
                  </span>
                </div>
                <span className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums whitespace-nowrap shrink-0">
                  {svc.priceStart}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            Tarif antar dihitung dari jarak jalan (Rp 3.000/km untuk motor/makanan/jastip dengan
            minimum Rp 7.000, dan Rp 14.000/km untuk mobil). Untuk servis, remap &amp; scan, harga
            final dikonfirmasi admin setelah pesanan masuk.
          </p>
        </div>

        {/* Interactive Estimator */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1e293b] rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5 mb-4">
            <span className="w-9 h-9 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Simulasi Estimasi Tarif
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cek perkiraan biaya sebelum pesan
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#013880] dark:text-[#EAA32A] mb-1.5">
                Pilih Layanan
              </label>
              <select
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value as ServiceId)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/40"
              >
                {SERVICES.filter((s) => s.category !== 'service').map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.tarifLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#013880] dark:text-[#EAA32A] mb-1.5">
                Perkiraan Jarak (km)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="60"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#013880]/40"
              />
            </div>

            <div className="flex items-baseline justify-between bg-[#eaf1fa] dark:bg-[#0f172a] rounded-xl px-4 py-3">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Perkiraan tarif
              </span>
              <span className="text-xl font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                {parsedKm > 0 ? formatRupiah(est) : '—'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenOrder(selectedService)}
              className="w-full min-h-[44px] rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-sm font-bold transition-colors cursor-pointer"
            >
              Pesan {selectedService === 'Ojek Motor' ? 'Antar Motor' : selectedService}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
