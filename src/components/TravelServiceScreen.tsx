import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Car,
  Clock,
  MapPin,
  Navigation,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import type { OrderRecord } from '../types';

export interface TravelRouteOption {
  id: string;
  title: string;
  origin: string;
  destination: string;
  departureWindow: string;
  durationLabel: string;
  pricePerSeat: number;
  serviceName: string;
  badge: string;
}

const MARIDE_TRAVEL_ROUTES: TravelRouteOption[] = [
  {
    id: 'mlg-sby-juanda',
    title: 'Malang / Lawang → Bandara Juanda & Surabaya',
    origin: 'Lawang / Singosari / Kota Malang',
    destination: 'Bandara Juanda / Surabaya Kota',
    departureWindow: '04.00 – 20.00 WIB',
    durationLabel: '± 2 jam',
    pricePerSeat: 135000,
    serviceName: 'Travel & Carter',
    badge: 'Door-to-Door',
  },
  {
    id: 'mlg-batu-wisata',
    title: 'Malang / Lawang → Kota Batu',
    origin: 'Area Lawang & Malang',
    destination: 'Pusat Kota Batu',
    departureWindow: '07.00 – 21.00 WIB',
    durationLabel: '± 60 mnt',
    pricePerSeat: 55000,
    serviceName: 'Anjem Mobil',
    badge: 'Lokal',
  },
  {
    id: 'mlg-pasuruan-probolinggo',
    title: 'Malang → Pasuruan / Probolinggo',
    origin: 'Kota Malang / Singosari',
    destination: 'Pasuruan / Probolinggo',
    departureWindow: '06.00 – 18.00 WIB',
    durationLabel: '± 1,5 – 2 jam',
    pricePerSeat: 110000,
    serviceName: 'Travel & Carter',
    badge: 'Antarkota',
  },
];

interface TravelServiceScreenProps {
  onBack: () => void;
  onSelectRouteForOrder: (draft: {
    serviceName: string;
    pickupAddress: string;
    destination: string;
    pickupTime: string;
    priceRaw: number;
    notes: string;
  }) => void;
  activeTravelOrders?: OrderRecord[];
}

export function TravelServiceScreen({
  onBack,
  onSelectRouteForOrder,
  activeTravelOrders = [],
}: TravelServiceScreenProps) {
  const [selectedRouteId, setSelectedRouteId] = useState<string>(MARIDE_TRAVEL_ROUTES[0].id);
  const [travelDate, setTravelDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [seats, setSeats] = useState<number>(1);
  const [pickupDetail, setPickupDetail] = useState<string>('');
  const [dropDetail, setDropDetail] = useState<string>('');

  const selectedRoute = useMemo(
    () =>
      MARIDE_TRAVEL_ROUTES.find((r) => r.id === selectedRouteId) ||
      MARIDE_TRAVEL_ROUTES[0],
    [selectedRouteId]
  );

  const estimatedTotal = selectedRoute.pricePerSeat * seats;

  const handleProceedOrder = () => {
    const pickupAddress = pickupDetail.trim() || selectedRoute.origin;
    const destination = dropDetail.trim() || selectedRoute.destination;
    const pickupTime = `${travelDate} · ${selectedRoute.departureWindow}`;
    const notes = [
      `[Menu Travel MaRide] ${selectedRoute.title}`,
      `Jumlah penumpang/kursi: ${seats}`,
      `Estimasi tarif paket: ${formatRupiah(estimatedTotal)}`,
      'Catatan: Pembayaran QRIS mengikuti verifikasi admin sebelum driver claim.',
    ].join('\n');

    onSelectRouteForOrder({
      serviceName: selectedRoute.serviceName,
      pickupAddress,
      destination,
      pickupTime,
      priceRaw: estimatedTotal,
      notes,
    });
  };

  return (
    <div className="min-h-dvh bg-[#f2f5fa] dark:bg-[#0f172a] pb-24">
      <div className="bg-[#013880] text-white px-4 sm:px-6 py-6">
        <div className="max-w-5xl mx-auto space-y-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EAA32A] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda MaRide
          </button>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-extrabold text-[#EAA32A]">
                <Car className="w-3.5 h-3.5" /> Layanan Travel di Ekosistem MaRide
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold">
                Pesan Travel &amp; Carter Door-to-Door
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 max-w-2xl">
                Pilih rute, tanggal, dan jumlah kursi. Pesanan tetap masuk ke antrean
                order &amp; verifikasi QRIS MaRide—bukan sistem tiket travel terpisah.
              </p>
            </div>
            <div className="rounded-xl bg-white/10 px-3.5 py-2 text-xs">
              <div className="text-slate-300 text-[11px]">Estimasi Total</div>
              <div className="text-base font-extrabold text-[#EAA32A] tabular-nums">
                {formatRupiah(estimatedTotal)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A]">
            1. Pilih Rute Tersedia
          </h2>

          <div className="space-y-2.5">
            {MARIDE_TRAVEL_ROUTES.map((route) => {
              const active = route.id === selectedRoute.id;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => setSelectedRouteId(route.id)}
                  className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#1e293b] border-[#013880] dark:border-[#EAA32A] ring-2 ring-[#013880]/15 dark:ring-[#EAA32A]/20'
                      : 'bg-white/90 dark:bg-[#1e293b]/80 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] text-[10px] font-extrabold">
                        {route.badge}
                      </span>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {route.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {route.departureWindow}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Navigation className="w-3.5 h-3.5" /> {route.durationLabel}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                        {formatRupiah(route.pricePerSeat)}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        / kursi
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {activeTravelOrders.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-4 space-y-2">
              <div className="text-xs font-extrabold text-[#013880] dark:text-[#EAA32A]">
                Pesanan Travel Aktif Kamu ({activeTravelOrders.length})
              </div>
              {activeTravelOrders.slice(0, 3).map((ord) => (
                <div
                  key={ord.orderId}
                  className="flex items-center justify-between text-xs py-1.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                >
                  <span className="font-bold truncate">
                    #{ord.orderId} · {ord.destination}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {ord.stage}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-4 space-y-3.5 h-fit">
          <h2 className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A]">
            2. Detail Jemput &amp; Kursi
          </h2>

          <label className="block space-y-1 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Tanggal Berangkat
            </span>
            <input
              type="date"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-xs"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Jumlah Kursi
            </span>
            <select
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-xs"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} kursi
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Titik Jemput Spesifik
            </span>
            <input
              type="text"
              value={pickupDetail}
              onChange={(e) => setPickupDetail(e.target.value)}
              placeholder={selectedRoute.origin}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-xs"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1">
              <Navigation className="w-3.5 h-3.5 text-[#013880] dark:text-[#EAA32A]" /> Titik Antar Spesifik
            </span>
            <input
              type="text"
              value={dropDetail}
              onChange={(e) => setDropDetail(e.target.value)}
              placeholder={selectedRoute.destination}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-xs"
            />
          </label>

          <div className="rounded-xl bg-[#f8fafc] dark:bg-[#0f172a] p-3 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Setelah klik lanjut, data ini diteruskan ke form order MaRide agar bisa
              dipasangkan dengan koordinat peta, metode bayar, dan antrean partner.
            </span>
          </div>

          <button
            type="button"
            onClick={handleProceedOrder}
            className="w-full min-h-[42px] rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-extrabold cursor-pointer transition-colors"
          >
            Lanjut ke Form Order MaRide
          </button>
        </div>
      </div>
    </div>
  );
}