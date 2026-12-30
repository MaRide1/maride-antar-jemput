import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bike,
  Car,
  ChevronRight,
  Compass,
  MapPin,
  MessageCircle,
  Receipt,
  Search,
  ShoppingBag,
  Smartphone,
  Star,
  Wrench,
} from 'lucide-react';
import { HOW_IT_WORKS, SERVICES } from '../lib/constants';
import type { ReviewRecord, ServiceId, TabName } from '../types';
import { BrandMark } from './BrandMark';
import { getServiceTileClasses, ServiceIcon } from './ServiceIcon';

interface HomeScreenProps {
  onOpenOrder: (serviceId: ServiceId) => void;
  onGoTab: (tab: TabName) => void;
  reviews: ReviewRecord[];
  customerName: string;
}

export function HomeScreen({
  onOpenOrder,
  onGoTab,
  reviews,
  customerName,
}: HomeScreenProps) {
  const [query, setQuery] = useState('');

  const filteredServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SERVICES;
    return SERVICES.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.tarifLabel.toLowerCase().includes(q)
    );
  }, [query]);

  const topReviews = useMemo(() => {
    return reviews.filter((r) => r.rating >= 4 && r.comment.trim().length > 3).slice(0, 4);
  }, [reviews]);

  const avgRating = useMemo(() => {
    if (!reviews.length) return '5.0';
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const handleSelectService = (serviceId: ServiceId) => {
    if (serviceId === 'Open Trip') {
      onGoTab('open-trip');
      return;
    }
    onOpenOrder(serviceId);
  };

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      {/* Hero Header dengan Video Background */}
      <header className="relative overflow-hidden bg-[#013880] text-white rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 px-5 sm:px-7 pt-5 pb-16 lg:py-10 border border-transparent lg:border-slate-200/20">
        <video
          src="/hero-banner.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-100"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#012a63]/75 via-[#013880]/55 to-[#001a3d]/70"
          aria-hidden="true"
        />

        {/* Mobile Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between lg:hidden mb-6">
          <BrandMark variant="light" size="md" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onGoTab('ulasan')}
              className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/15 inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer"
            >
              <Star className="w-3.5 h-3.5 text-[#EAA32A] fill-[#EAA32A]" />
              <span>{avgRating}</span>
            </button>
            <button
              type="button"
              onClick={() => onGoTab('chat')}
              aria-label="Bantuan WhatsApp"
              className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        <div className="relative z-10 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center">
          <div className="lg:col-span-7 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold tracking-wide text-blue-100/95 uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EAA32A]" aria-hidden="true" />
              Halo, {customerName ? customerName : 'Sobat MaRide'} · Lawang, Singosari &amp; Malang
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-balance leading-tight">
              Mau jalan atau servis apa hari ini?
            </h1>
            <p className="hidden lg:block text-sm text-blue-50/90 mt-2 max-w-xl leading-relaxed">
              Antar jemput motor &amp; mobil, travel &amp; carter, jastip kebutuhan kos, katalog servis HP &amp; motor, hingga open trip dengan titik jemput MaRide.
            </p>
          </div>

          {/* Desktop Integrated Booking Card */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md text-slate-900 dark:text-slate-100 rounded-2xl p-4 border border-white/40 dark:border-slate-700/80 shadow-lg shadow-black/15">
              <button
                type="button"
                onClick={() => onOpenOrder('Ojek Motor')}
                className="w-full flex items-center gap-3 text-left bg-slate-50 dark:bg-[#0b101b] hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3.5 transition-colors cursor-pointer"
              >
                <span className="w-8 h-8 rounded-lg bg-[#EAA32A]/15 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-[#d97706] dark:text-[#EAA32A]" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">Mau dijemput di mana?</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Isi lokasi jemput &amp; tujuan dengan peta
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              <div className="grid grid-cols-3 gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => onOpenOrder('Ojek Motor')}
                  className="flex items-center justify-center gap-1.5 h-10 px-2 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#0b101b] text-[#013880] dark:text-[#EAA32A] hover:border-[#013880]/40 dark:hover:border-[#EAA32A]/40 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Bike className="w-3.5 h-3.5 shrink-0" />
                  Motor
                </button>
                <button
                  type="button"
                  onClick={() => onOpenOrder('Anjem Mobil')}
                  className="flex items-center justify-center gap-1.5 h-10 px-2 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#0b101b] text-[#013880] dark:text-[#EAA32A] hover:border-[#013880]/40 dark:hover:border-[#EAA32A]/40 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Car className="w-3.5 h-3.5 shrink-0" />
                  Mobil
                </button>
                <button
                  type="button"
                  onClick={() => onGoTab('open-trip')}
                  className="flex items-center justify-center gap-1.5 h-10 px-2 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#0b101b] text-[#013880] dark:text-[#EAA32A] hover:border-[#013880]/40 dark:hover:border-[#EAA32A]/40 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 shrink-0" />
                  Open Trip
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile/Tablet Floating Booking Card */}
      <div className="lg:hidden relative z-20 -mt-10 mx-4 sm:mx-6 bg-white dark:bg-[#111827] rounded-2xl p-3.5 border border-slate-200/80 dark:border-slate-800 shadow-md shadow-slate-900/10">
        <button
          type="button"
          onClick={() => onOpenOrder('Ojek Motor')}
          className="w-full flex items-center gap-3 text-left bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-3 cursor-pointer"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#EAA32A] ring-4 ring-[#EAA32A]/20 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              Mau dijemput di mana?
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Ketuk untuk isi lokasi jemput &amp; tujuan
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <div className="grid grid-cols-3 gap-2 mt-2.5">
          <button
            type="button"
            onClick={() => onOpenOrder('Ojek Motor')}
            className="flex items-center justify-center gap-1.5 h-10 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#0b101b] text-[#013880] dark:text-[#EAA32A] text-xs font-semibold active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Bike className="w-3.5 h-3.5 shrink-0" />
            Motor
          </button>
          <button
            type="button"
            onClick={() => onOpenOrder('Service HP')}
            className="flex items-center justify-center gap-1.5 h-10 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#0b101b] text-[#013880] dark:text-[#EAA32A] text-xs font-semibold active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            Service HP
          </button>
          <button
            type="button"
            onClick={() => onGoTab('open-trip')}
            className="flex items-center justify-center gap-1.5 h-10 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#0b101b] text-[#013880] dark:text-[#EAA32A] text-xs font-semibold active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            Open Trip
          </button>
        </div>
      </div>

      {/* Layanan Section */}
      <section className="px-4 sm:px-6 mt-7">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Layanan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pilih layanan sesuai kebutuhan kampus, kos, &amp; perjalananmu
            </p>
          </div>
          <label className="relative flex items-center w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari layanan, misal: service hp, trip"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40 focus:border-[#013880] dark:focus:border-[#EAA32A]"
            />
          </label>
        </div>

        {filteredServices.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Belum ada layanan yang cocok dengan kata kunci &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-4 md:grid-cols-7 gap-x-2.5 gap-y-4">
            {filteredServices.map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => handleSelectService(svc.id)}
                className="group flex flex-col items-center gap-2 min-h-[44px] p-1 rounded-2xl transition-transform active:scale-95 cursor-pointer"
              >
                <span
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center border border-slate-200/80 dark:border-slate-700/80 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[#013880]/30 dark:group-hover:border-[#EAA32A]/40 ${getServiceTileClasses(svc.iconName)}`}
                >
                  <ServiceIcon name={svc.iconName} className="w-6 h-6 sm:w-7 sm:h-7" />
                </span>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 text-center leading-tight">
                  {svc.label}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Strip Katalog Sorotan ala matic-app (diadaptasi ke MaRide) */}
      <section className="px-4 sm:px-6 mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onGoTab('open-trip')}
          className="rounded-2xl bg-white dark:bg-[#111827] p-4 border border-slate-200/90 dark:border-slate-800 hover:border-[#013880]/50 dark:hover:border-[#EAA32A]/50 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase text-[#EAA32A]">
              Katalog Rombongan
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
              Open Trip MaRide
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Pilih titik jemput &amp; peserta
            </div>
          </div>
          <Compass className="w-5 h-5 text-[#013880] dark:text-[#EAA32A] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onOpenOrder('Service HP')}
          className="rounded-2xl bg-white dark:bg-[#111827] p-4 border border-slate-200/90 dark:border-slate-800 hover:border-[#013880]/50 dark:hover:border-[#EAA32A]/50 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase text-[#013880] dark:text-[#EAA32A]">
              Katalog Teknisi
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
              Service HP &amp; Motor
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Diagnosa awal &amp; nota chat
            </div>
          </div>
          <Wrench className="w-5 h-5 text-[#013880] dark:text-[#EAA32A] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onGoTab('aktivitas')}
          className="rounded-2xl bg-white dark:bg-[#111827] p-4 border border-slate-200/90 dark:border-slate-800 hover:border-[#013880]/50 dark:hover:border-[#EAA32A]/50 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase text-emerald-600 dark:text-emerald-400">
              Status Real-Time
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
              Order &amp; Verifikasi QRIS
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Pantau driver &amp; chat nota
            </div>
          </div>
          <Receipt className="w-5 h-5 text-[#013880] dark:text-[#EAA32A] shrink-0" />
        </button>
      </section>

      {/* Promo Banners (5 Banner) */}
      <section className="px-4 sm:px-6 mt-7">
        <div className="flex md:grid md:grid-cols-5 gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
          <button
            type="button"
            onClick={() => onOpenOrder('Ojek Motor')}
            className="flex-none w-[78%] sm:w-[56%] md:w-auto snap-center text-left relative overflow-hidden rounded-2xl p-4 min-h-[120px] bg-gradient-to-br from-[#013880] to-[#1d4ed8] text-white cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <h3 className="text-sm font-bold tracking-tight leading-snug max-w-[82%]">
              Telat kelas? Kami jemput.
            </h3>
            <p className="text-[11px] text-blue-100/90 mt-1 max-w-[82%]">
              Antar jemput motor &amp; mobil
            </p>
            <Bike
              className="w-16 h-16 absolute -right-2 -bottom-2 text-white/15"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onOpenOrder('Jasa Belanja (Titip Beli)')}
            className="flex-none w-[78%] sm:w-[56%] md:w-auto snap-center text-left relative overflow-hidden rounded-2xl p-4 min-h-[120px] bg-gradient-to-br from-[#b45309] to-[#EAA32A] text-white cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <h3 className="text-sm font-bold tracking-tight leading-snug max-w-[82%]">
              Mager keluar kos? Titip aja.
            </h3>
            <p className="text-[11px] text-amber-50/90 mt-1 max-w-[82%]">
              Makanan, ATK &amp; kebutuhan kos
            </p>
            <ShoppingBag
              className="w-16 h-16 absolute -right-2 -bottom-2 text-white/15"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onOpenOrder('Servis Motor')}
            className="flex-none w-[78%] sm:w-[56%] md:w-auto snap-center text-left relative overflow-hidden rounded-2xl p-4 min-h-[120px] bg-gradient-to-br from-[#0f766e] to-[#0d9488] text-white cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <h3 className="text-sm font-bold tracking-tight leading-snug max-w-[82%]">
              Motor mogok? Kami bantu.
            </h3>
            <p className="text-[11px] text-teal-50/90 mt-1 max-w-[82%]">
              Teknisi &amp; bantuan ke lokasi
            </p>
            <Wrench
              className="w-16 h-16 absolute -right-2 -bottom-2 text-white/15"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onOpenOrder('Service HP')}
            className="flex-none w-[78%] sm:w-[56%] md:w-auto snap-center text-left relative overflow-hidden rounded-2xl p-4 min-h-[120px] bg-gradient-to-br from-[#15803d] to-[#22c55e] text-white cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <h3 className="text-sm font-bold tracking-tight leading-snug max-w-[82%]">
              HP error atau layar retak?
            </h3>
            <p className="text-[11px] text-emerald-50/90 mt-1 max-w-[82%]">
              Cek &amp; perbaikan praktis
            </p>
            <Smartphone
              className="w-16 h-16 absolute -right-2 -bottom-2 text-white/15"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onGoTab('open-trip')}
            className="flex-none w-[78%] sm:w-[56%] md:w-auto snap-center text-left relative overflow-hidden rounded-2xl p-4 min-h-[120px] bg-gradient-to-br from-[#c2410c] to-[#f97316] text-white cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <h3 className="text-sm font-bold tracking-tight leading-snug max-w-[82%]">
              Liburan bareng? Buka Trip.
            </h3>
            <p className="text-[11px] text-orange-50/90 mt-1 max-w-[82%]">
              Menu open trip dari partner
            </p>
            <Compass
              className="w-16 h-16 absolute -right-2 -bottom-2 text-white/15"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      {/* Cara Order & Kata Mereka */}
      <div className="px-4 sm:px-6 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5">
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white mb-3">
            Cara Order
          </h2>
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800">
            <ol className="space-y-4">
              {HOW_IT_WORKS.map((step, idx) => (
                <li key={step.title} className="relative flex gap-3.5">
                  {idx < HOW_IT_WORKS.length - 1 && (
                    <span
                      className="absolute left-3.5 top-8 bottom-[-18px] w-px bg-slate-200 dark:bg-slate-800"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 w-7 h-7 rounded-lg bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="pt-0.5">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Kata Mereka
            </h2>
            <button
              type="button"
              onClick={() => onGoTab('ulasan')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#013880] dark:text-[#EAA32A] hover:underline cursor-pointer whitespace-nowrap"
            >
              Lihat semua
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {topReviews.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              {topReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between"
                >
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 text-[11px] font-bold flex items-center justify-center shrink-0">
                        {rev.authorName.trim().charAt(0).toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {rev.authorName}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-[#EAA32A] tabular-nums shrink-0">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {rev.rating}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 text-center mb-3">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Belum ada ulasan yang ditampilkan
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Jadilah yang pertama membagikan pengalamanmu memakai MaRide Antar Jemput.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => onGoTab('ulasan')}
            className="w-full h-11 rounded-xl bg-white dark:bg-[#111827] border border-[#013880]/40 dark:border-[#EAA32A]/40 text-[#013880] dark:text-[#EAA32A] text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            Baca &amp; tulis ulasan
          </button>
        </section>
      </div>
    </div>
  );
}